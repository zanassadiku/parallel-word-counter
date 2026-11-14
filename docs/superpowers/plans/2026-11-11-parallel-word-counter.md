# Parallel Word Counter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** CLI + benchmark suite + PySide6 GUI that counts word frequencies with `multiprocessing.Pool` and compares against single-process runtime.

**Architecture:** Byte-range workers (parent sends only offsets; workers open the file), boundary-aligned chunks, flat merge via `imap_unordered`, per-chunk timing spans for a worker timeline, Amdahl fit for analysis. GUI is a thin layer over the same engine API, running the Pool in a `QThread`.

**Tech Stack:** Python 3.12, multiprocessing, PySide6, matplotlib, numpy, pytest.

**Spec:** `docs/superpowers/specs/2026-11-11-parallel-word-counter-design.md`

## Global Constraints
- Python 3.12; Windows `spawn` safe (top-level picklable workers, `__main__` guard, `freeze_support()`).
- Parallel counts must equal sequential counts exactly.
- Chunk boundaries fall on whitespace bytes; work on bytes, decode in worker with `errors="replace"`.
- Benchmarks run modes serially, repeated, report median.
- Package name `pwc`; modules per spec ownership (A core/gen, B engine, C analysis/bench/cli, all gui).

## File Structure
- `pwc/__init__.py`
- `pwc/core.py` (A) — `Chunk`, `plan_chunks`, `count_bytes`, `count_range`
- `pwc/gen.py` (A) — `generate_corpus`
- `pwc/engine.py` (B) — `Result`, `run_sequential`, `run_parallel`, merge, progress callback, cancel
- `pwc/analysis.py` (C) — `speedup`, `efficiency`, `fit_amdahl`
- `pwc/bench.py` (C) — `run_benchmark`, CSV/PNG export
- `pwc/cli.py`, `pwc/__main__.py` (C)
- `pwc/gui/` — `app.py`, `worker.py`, `tabs.py`, `charts.py`
- `tests/` — one test file per module

## Tasks

### Task 1: Core chunking and counting (A)
**Files:** Create `pwc/core.py`, `tests/test_core.py`
**Produces:** `Chunk(id:int,start:int,end:int)`; `plan_chunks(path, n) -> list[Chunk]` (contiguous, covers file, boundaries on whitespace); `count_bytes(data: bytes) -> Counter`; `count_range(path, start, end) -> Counter`.
- [ ] Write tests: coverage/contiguity, no split word, tiny file, no whitespace, n > size, empty file, count correctness.
- [ ] Run (fail), implement, run (pass).

### Task 2: Corpus generator (A)
**Files:** Create `pwc/gen.py`, `tests/test_gen.py`
**Produces:** `generate_corpus(path, size_mb, vocab=5000, seed=0) -> int` (bytes written), Zipf-distributed, deterministic by seed.
- [ ] Tests: size approx reached, deterministic, Zipf skew (top word > median word).
- [ ] Implement, pass.

### Task 3: Engine (B)
**Files:** Create `pwc/engine.py`, `tests/test_engine.py`
**Consumes:** Task 1 API.
**Produces:** `Result(counts, timings, workers, n_chunks, spans, strategy)`; `run_sequential(path)`; `run_parallel(path, workers, chunks_per_worker=4, strategy="byte_range"|"parent_reads", on_progress=None, cancel_event=None)`; `CancelledError`; `EngineError`.
- [ ] Tests: parallel == sequential for both strategies and varying workers; spans recorded; invalid workers / missing file raise `EngineError`; progress callback called per chunk.
- [ ] Implement, pass.

### Task 4: Analysis (C)
**Files:** Create `pwc/analysis.py`, `tests/test_analysis.py`
**Produces:** `speedup(t1, tp)`, `efficiency(s, p)`, `fit_amdahl(ps, speedups) -> float` (serial fraction s in [0,1]).
- [ ] Tests: fit recovers known s from synthetic data; edge values.
- [ ] Implement, pass.

### Task 5: Benchmark + CLI (C)
**Files:** Create `pwc/bench.py`, `pwc/cli.py`, `pwc/__main__.py`, `tests/test_bench_cli.py`
**Produces:** `run_benchmark(path, worker_counts, repeats, chunks_per_worker) -> list[dict]` (median times, speedup, efficiency); `write_csv`, `plot_benchmark`; CLI `gen`, `count`, `bench`.
- [ ] Tests: benchmark rows shape; CLI count prints comparison and exits 0; bad file exits non-zero.
- [ ] Implement, pass.

### Task 6: GUI (all)
**Files:** Create `pwc/gui/*`, `tests/test_gui_smoke.py`
**Produces:** `python -m pwc gui` launching a window with tabs Run, Results, Timeline, Benchmarks, Amdahl; `EngineThread(QThread)` with signals `chunk_done`, `finished`, `failed`; cancel.
- [ ] Offscreen smoke test: thread runs engine and emits `finished` with matching counts.
- [ ] Implement, pass, launch manually.

### Task 7: Docs
**Files:** Create `README.md`, `requirements.txt`
- [ ] Usage, team split, how to run tests, analysis discussion template.
