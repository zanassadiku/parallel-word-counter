# Parallel Word Counter — Design Spec

Course: Advanced Programming (Master) — Concurrency & Parallelism. Team of 3.

## Goal
Split a large text file into chunks, count word frequencies in parallel with
`multiprocessing.Pool`, merge the results, and compare runtime against
single-process execution. Deliver a CLI, a benchmark suite with Amdahl analysis,
and a PySide6 desktop GUI.

## Architecture (package `pwc`)
| Owner | Module | Responsibility |
|---|---|---|
| A | `core.py`, `gen.py` | Boundary-aligned chunk planning, tokenizer/counter, synthetic corpus generator |
| B | `engine.py` | Sequential / Pool (byte-range) / Pool (parent-reads baseline) runners, merge, progress events, cancellation |
| C | `analysis.py`, `bench.py`, `cli.py` | Speedup, efficiency, Amdahl fit, benchmark sweeps, CSV/PNG export, CLI |
| All | `gui/` | Tabs: Run, Results (A); Timeline (B); Benchmarks, Amdahl (C) |

Shared contract: `Chunk(id, start, end)` and
`Result(counts, timings{plan,map,merge,total}, workers, n_chunks, spans, strategy)`.

## Key design decisions
- **Byte-range workers (primary):** parent computes `(start, end)` offsets, each
  boundary advanced to the next whitespace byte so no word is split. Workers open the
  file themselves and return a `Counter`; only offsets go in, minimal pickling.
- **Parent-reads baseline:** parent reads and pickles chunk bytes to workers; kept to
  quantify data-passing overhead.
- Work on bytes; decode inside the worker (`errors="replace"`), so UTF-8 sequences are
  never split. Tokenizer: lowercase `[a-z0-9']+`-style words via regex on decoded text.
- Merge: flat merge as results arrive via `imap_unordered`.
- Correctness invariant: parallel counts == sequential counts, asserted everywhere.
- Windows `spawn`: top-level picklable workers, `__main__` guard, `freeze_support()`.
- GUI: engine runs in a `QThread` that owns the Pool; Qt signals (`chunk_done`,
  `finished`, `failed`); cancel -> `pool.terminate()`. Benchmarks run modes serially,
  repeated, reporting median and spread.

## Analysis
`S = T1/Tp`, `E = S/p`; least-squares fit of `S(p)=1/(s+(1-s)/p)` giving serial fraction
`s` and limit `1/s`. Report explains deviations (startup, pickling, merge, memory bw).

## Errors
Missing/unreadable/empty file, invalid worker count, worker crash -> clear message
in CLI and GUI, no traceback in UI.

## Testing (pytest)
Chunks cover file exactly with no split words; parallel == sequential on random
corpora and worker counts; chunker edge cases (tiny file, no whitespace, n > size);
Amdahl fit recovers known `s`; headless engine smoke test.
