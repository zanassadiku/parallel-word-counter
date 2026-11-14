"""Sequential and multiprocessing.Pool runners (module B)."""
from __future__ import annotations

import math
import multiprocessing as mp
import os
import time
from collections import Counter
from dataclasses import dataclass, field
from typing import Callable, Optional

from .core import Chunk, count_bytes, count_range, plan_chunks

STRATEGIES = ("byte_range", "parent_reads")
SEQ_BLOCK = 16 * 1024 * 1024  # sequential baseline processes the file in 16 MiB steps


class EngineError(Exception):
    """User-facing failure (bad input, worker crash)."""


class CancelledError(Exception):
    """Run cancelled through ``cancel_event``."""


@dataclass
class ChunkEvent:
    chunk_id: int
    pid: int
    t_start: float  # seconds since run start
    t_end: float
    done: int
    total: int


@dataclass
class Result:
    counts: Counter
    timings: dict  # plan, startup, bootstrap, map, merge, total (seconds)
    workers: int
    n_chunks: int
    spans: list = field(default_factory=list)  # (chunk_id, pid, t_start, t_end)
    strategy: str = "sequential"


# ---- top-level (picklable) worker functions -------------------------------
def _task_range(args):
    cid, path, start, end = args
    t0 = time.perf_counter()
    counts = count_range(path, start, end)
    return cid, counts, os.getpid(), t0, time.perf_counter()


def _task_bytes(args):
    cid, data = args
    t0 = time.perf_counter()
    counts = count_bytes(data)
    return cid, counts, os.getpid(), t0, time.perf_counter()


def _check_file(path: str) -> None:
    if not os.path.isfile(path):
        raise EngineError(f"File not found: {path}")
    if not os.access(path, os.R_OK):
        raise EngineError(f"File is not readable: {path}")


def run_sequential(path: str, on_progress: Optional[Callable[[ChunkEvent], None]] = None,
                   cancel_event=None) -> Result:
    """Single-process baseline: same counting code, no Pool."""
    _check_file(path)
    t_run = time.perf_counter()
    n = max(1, math.ceil(os.path.getsize(path) / SEQ_BLOCK))
    chunks = plan_chunks(path, n)
    t_plan = time.perf_counter() - t_run
    total_counts, spans, merge_t = Counter(), [], 0.0
    pid = os.getpid()
    for i, c in enumerate(chunks, 1):
        if cancel_event is not None and cancel_event.is_set():
            raise CancelledError()
        t0 = time.perf_counter()
        counts = count_range(path, c.start, c.end)
        t1 = time.perf_counter()
        total_counts.update(counts)
        merge_t += time.perf_counter() - t1
        spans.append((c.id, pid, t0 - t_run, t1 - t_run))
        if on_progress:
            on_progress(ChunkEvent(c.id, pid, t0 - t_run, t1 - t_run, i, len(chunks)))
    total = time.perf_counter() - t_run
    timings = {"plan": t_plan, "startup": 0.0, "bootstrap": 0.0, "merge": merge_t,
               "map": total - t_plan - merge_t, "total": total}
    return Result(total_counts, timings, 1, len(chunks), spans, "sequential")


def _tasks(path: str, chunks: list[Chunk], strategy: str):
    if strategy == "byte_range":
        for c in chunks:
            yield (c.id, path, c.start, c.end)
    else:  # parent reads each chunk and pickles the bytes to the worker
        with open(path, "rb") as f:
            for c in chunks:
                f.seek(c.start)
                yield (c.id, f.read(c.end - c.start))


def run_parallel(path: str, workers: int, chunks_per_worker: int = 4,
                 strategy: str = "byte_range",
                 on_progress: Optional[Callable[[ChunkEvent], None]] = None,
                 cancel_event=None) -> Result:
    """Count words with ``multiprocessing.Pool`` and merge as results arrive."""
    if workers < 1:
        raise EngineError("workers must be >= 1")
    if chunks_per_worker < 1:
        raise EngineError("chunks_per_worker must be >= 1")
    if strategy not in STRATEGIES:
        raise EngineError(f"unknown strategy {strategy!r}; choose from {STRATEGIES}")
    _check_file(path)

    t_run = time.perf_counter()
    chunks = plan_chunks(path, workers * chunks_per_worker)
    t_plan = time.perf_counter() - t_run
    total_counts, spans, merge_t = Counter(), [], 0.0
    if not chunks:
        t = time.perf_counter() - t_run
        return Result(total_counts, {"plan": t_plan, "startup": 0.0, "bootstrap": 0.0, "map": 0.0,
                                     "merge": 0.0, "total": t}, workers, 0, [], strategy)

    task = _task_range if strategy == "byte_range" else _task_bytes
    t_s = time.perf_counter()
    pool = mp.Pool(processes=workers)
    t_startup = time.perf_counter() - t_s
    try:
        it = pool.imap_unordered(task, _tasks(path, chunks, strategy))
        done = 0
        t_map0 = time.perf_counter()
        while done < len(chunks):
            if cancel_event is not None and cancel_event.is_set():
                raise CancelledError()
            try:
                cid, counts, pid, w0, w1 = it.next(timeout=0.05)
            except mp.TimeoutError:
                continue
            except Exception as exc:  # worker crashed / bad data
                raise EngineError(f"worker failed: {exc}") from exc
            t_m = time.perf_counter()
            total_counts.update(counts)
            merge_t += time.perf_counter() - t_m
            done += 1
            spans.append((cid, pid, w0 - t_run, w1 - t_run))
            if on_progress:
                on_progress(ChunkEvent(cid, pid, w0 - t_run, w1 - t_run, done, len(chunks)))
        t_map = time.perf_counter() - t_map0 - merge_t
        pool.close()
        pool.join()
    except BaseException:
        pool.terminate()
        pool.join()
        raise
    total = time.perf_counter() - t_run
    spans.sort()
    # bootstrap: from the end of Pool() creation until the first chunk really starts. On Windows
    # (spawn) this is the cost of starting fresh interpreters and importing the modules.
    bootstrap = max(0.0, min(s[2] for s in spans) - (t_plan + t_startup))
    timings = {"plan": t_plan, "startup": t_startup, "bootstrap": bootstrap, "map": t_map,
               "merge": merge_t, "total": total}
    return Result(total_counts, timings, workers, len(chunks), spans, strategy)
