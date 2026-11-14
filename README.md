# Parallel Word Counter

Split a large text file into chunks, count word frequencies in parallel with
`multiprocessing.Pool`, merge the partial results, and compare the runtime against
single-process execution. Includes a CLI, a benchmark suite with Amdahl's-law analysis,
and a PySide6 desktop GUI. (Advanced Programming — Concurrency & Parallelism.)

## Setup (first time)

Requirements: **Python 3.10 or newer** (developed on 3.12) and **git**. Node.js is only needed
if you want to rebuild the report and slides (see the last section).

**1. Get the code**

```
git clone https://github.com/zanassadiku/parallel-word-counter.git
cd parallel-word-counter
```

**2. Create a virtual environment and install the dependencies**

Windows (PowerShell):
```
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

macOS / Linux:
```
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

(If PowerShell blocks the activation script, run
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use `.venv\Scripts\activate.bat` in cmd.)

**3. Create a test file** (the `data/` folder is not stored in git, so generate your own corpus)

```
python -m pwc gen data/corpus_16mb.txt --size-mb 16
```

Any plain-text file also works. It must be real text (`.txt`, `.csv`, `.log`, `.md`), not a Word
`.docx` or PDF: those are compressed binary formats and would be counted as random junk. In Word use
*Save As -> Plain Text*.

**4. Check that everything works**

```
python -m pytest              # 46 tests should pass
python -m pwc gui             # opens the desktop app
```

In the GUI: **Run** tab -> *Browse...* -> choose your file -> *Run comparison*. Then look at the
**Results** and **Timeline** tabs. Use the **Benchmarks** tab to test several worker counts, and the
**Amdahl** tab for the fitted speedup limit. Use a file of at least ~16 MB: on tiny files the Pool
is slower than a single process because starting the workers costs more than the counting.

Troubleshooting:
- `No module named PySide6` -> the virtual environment is not active, or step 2 was skipped.
- Results show thousands of one-letter "words" -> you loaded a `.docx`/binary file, not plain text.
- The GUI does not open over SSH or on a server without a display: use the CLI commands below.

## Install & run

```
pip install -r requirements.txt
python -m pwc gui                                   # desktop app
python -m pwc gen data/corpus.txt --size-mb 100     # synthetic Zipf corpus
python -m pwc count data/corpus.txt --workers 4     # sequential vs parallel
python -m pwc bench data/corpus.txt --workers 1,2,4,8 --repeats 3 --out results
python -m pytest                                    # 46 tests
```

## How it works

1. **Plan** (`core.plan_chunks`): compute `n` byte ranges. Every internal boundary is moved
   forward to the next ASCII whitespace byte, so no word (and no UTF-8 character) is ever split.
2. **Map** (`engine.run_parallel`): `Pool.imap_unordered` sends only `(path, start, end)`;
   each worker opens the file, reads its own range in 64 KiB blocks and returns a `Counter`.
   Almost nothing is pickled on the way in.
3. **Merge**: partial `Counter`s are merged in the parent as they arrive.
4. **Verify**: parallel counts must equal sequential counts (asserted in every benchmark,
   shown in the CLI and the GUI).

`strategy="parent_reads"` is the alternative design (the parent reads and pickles each chunk) used
to measure data-passing overhead. Measured result: **no significant difference** from byte-range
workers (the job is CPU-bound, so moving 100 MB through pipes is cheap by comparison).

Timings recorded per run: `plan`, pool `startup` (creating the Pool), `bootstrap` (until the first
chunk really starts: on Windows this is process spawn + imports, ~0.3-0.4 s), `map`, `merge`, `total`,
plus a `(chunk, pid, t_start, t_end)` span per chunk for the worker timeline.

## Analysis

`speedup S = T1/Tp`, `efficiency E = S/p`. `analysis.fit_amdahl` least-squares-fits
`S(p) = 1/(s + (1-s)/p)` to the measurements and returns the serial fraction `s`
(limit `1/s`). `worker_stats` reports load imbalance and utilization.

Example (105 MB corpus, Intel i7-1255U laptop: 2 performance + 8 efficiency cores, 12 threads;
median of 5 interleaved rounds after a warm-up round; sequential baseline 5.69 s):

| workers | 1 | 2 | 4 | 6 | 8 | 10 | 12 |
|---|---|---|---|---|---|---|---|
| speedup | 1.01 | 1.89 | 2.61 | 3.09 | 3.56 | 3.69 | 3.60 |

Fitted `s = 0.194` (limit 5.2x). Your numbers will differ; regenerate with `pwc bench`.

### Things worth discussing in the report
- **Small inputs lose.** On an 8 MB file the Pool is *slower* than sequential: process
  spawn (Windows `spawn`), imports and merge cost more than the work saved.
- **Beyond physical cores** the curve flattens (hyper-threads share execution units and memory bandwidth).
- **A fair baseline matters.** An early version decoded 16 MB per step in the sequential
  baseline; that ran ~2× slower than 64 KiB blocks (cache effects) and produced a bogus
  super-linear speedup (4× on 2 workers). Both modes now share the same streaming inner loop.
- **Byte-range vs parent-reads** made no measurable difference: the hypothesis "byte-range is faster" was not confirmed.
- **Measure carefully on laptops.** CPU speed changes with temperature and power source; keep corpora
  outside OneDrive, run in the foreground, plugged in, and use `tools/run_experiments.py` (interleaved
  rounds, discarded warm-up, optional `PWC_COOLDOWN` seconds) instead of single timings.

## Team split

| Member | Modules | GUI tabs |
|---|---|---|
| A | `core.py`, `gen.py` | Run, Results |
| B | `engine.py` | Timeline |
| C | `analysis.py`, `plots.py`, `bench.py`, `cli.py` | Benchmarks, Amdahl |

## Windows note
Windows uses the `spawn` start method: workers are top-level picklable functions and the
entry point is guarded (`__main__` + `freeze_support()`). In the GUI the Pool lives inside a
`QThread`; progress reaches the UI by Qt signals and *Cancel* terminates the pool.

## Deliverables (report + slides)
`deliverables/` holds the Albanian report (`Dokumentimi_...docx`), the slides (`Sllajdet_...pptx`),
all figures and `data/results.json`. Rebuild them from fresh measurements:

```
set PWC_DATA=C:\path\outside\onedrive        # corpora location
set PWC_COOLDOWN=100
python tools/run_experiments.py                # e1..e8 -> deliverables/data/results.json (e8 pins cores: Windows only)
python tools/make_figures.py                   # -> deliverables/figures/*.png
python tools/make_figures2.py                  # concept/sequence diagrams + new experiments
node tools/build_report.js && node tools/build_slides.js   # needs: npm i docx pptxgenjs
```
