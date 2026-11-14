"""Background execution for the GUI.

The engine's ``multiprocessing.Pool`` is created inside a ``QThread`` so the UI
thread never blocks. Progress travels to the UI as a Qt signal (queued across
threads); cancellation sets a ``threading.Event`` that the engine polls.
"""
from __future__ import annotations

import threading

from PySide6.QtCore import QThread, Signal

from ..bench import run_benchmark
from ..engine import CancelledError, EngineError, run_parallel, run_sequential
from ..gen import generate_corpus


class TaskThread(QThread):
    progress = Signal(object)     # (kind, payload) tuples
    finished_ok = Signal(object)  # the task's return value
    failed = Signal(str)
    cancelled = Signal()

    def __init__(self, fn, parent=None):
        super().__init__(parent)
        self._fn = fn
        self.cancel_event = threading.Event()

    def cancel(self) -> None:
        self.cancel_event.set()

    def run(self) -> None:
        try:
            result = self._fn(self.progress.emit, self.cancel_event)
        except CancelledError:
            self.cancelled.emit()
        except EngineError as e:
            self.failed.emit(str(e))
        except Exception as e:  # never let a thread exception kill the UI
            self.failed.emit(f"{type(e).__name__}: {e}")
        else:
            self.finished_ok.emit(result)


# ---- task factories: each returns fn(emit, cancel_event) -------------------
def compare_task(path, workers, chunks_per_worker, strategy):
    def fn(emit, cancel):
        emit(("phase", "sequential"))
        seq = run_sequential(path, on_progress=lambda e: emit(("seq", e)), cancel_event=cancel)
        emit(("phase", "parallel"))
        par = run_parallel(path, workers, chunks_per_worker, strategy,
                           on_progress=lambda e: emit(("par", e)), cancel_event=cancel)
        return seq, par
    return fn


def bench_task(path, worker_counts, repeats, chunks_per_worker, strategy):
    def fn(emit, cancel):
        emit(("phase", "benchmark"))
        return run_benchmark(path, worker_counts, repeats, chunks_per_worker, strategy,
                             on_row=lambda r: emit(("row", r)), cancel_event=cancel)
    return fn


def gen_task(path, size_mb):
    def fn(emit, cancel):
        emit(("phase", "generate"))
        generate_corpus(path, size_mb)
        return path
    return fn
