"""Command-line interface (module C): gen | count | bench | gui."""
from __future__ import annotations

import argparse
import os
import sys

from .analysis import amdahl_limit, fit_amdahl
from .bench import run_benchmark, write_csv
from .engine import EngineError, run_parallel, run_sequential
from .gen import generate_corpus
from .plots import phases_figure, speedup_figure


def _parse_workers(text: str) -> list[int]:
    try:
        ws = [int(x) for x in text.split(",") if x.strip()]
    except ValueError:
        raise argparse.ArgumentTypeError("workers must be comma-separated integers")
    if not ws or any(w < 1 for w in ws):
        raise argparse.ArgumentTypeError("workers must be >= 1")
    return ws


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="pwc", description="Parallel Word Counter")
    sub = p.add_subparsers(dest="cmd", required=True)
    g = sub.add_parser("gen", help="generate a synthetic Zipf corpus")
    g.add_argument("path")
    g.add_argument("--size-mb", type=float, default=100)
    g.add_argument("--vocab", type=int, default=5000)
    g.add_argument("--seed", type=int, default=0)
    c = sub.add_parser("count", help="count words sequentially and in parallel, compare")
    c.add_argument("path")
    c.add_argument("--workers", type=int, default=os.cpu_count() or 2)
    c.add_argument("--chunks-per-worker", type=int, default=4)
    c.add_argument("--strategy", choices=["byte_range", "parent_reads"], default="byte_range")
    c.add_argument("--top", type=int, default=10)
    b = sub.add_parser("bench", help="benchmark worker counts, fit Amdahl, export CSV/PNG")
    b.add_argument("path")
    cpu = os.cpu_count() or 2
    b.add_argument("--workers", type=_parse_workers,
                   default=list(range(1, cpu + 1)), help="comma list, e.g. 1,2,4,8")
    b.add_argument("--repeats", type=int, default=3)
    b.add_argument("--chunks-per-worker", type=int, default=4)
    b.add_argument("--strategy", choices=["byte_range", "parent_reads"], default="byte_range")
    b.add_argument("--out", default="results")
    sub.add_parser("gui", help="launch the desktop GUI")
    return p


def _cmd_count(a) -> int:
    seq = run_sequential(a.path)
    par = run_parallel(a.path, a.workers, a.chunks_per_worker, a.strategy)
    same = seq.counts == par.counts
    s = seq.timings["total"] / par.timings["total"]
    print(f"File: {a.path}  ({os.path.getsize(a.path) / 1e6:.1f} MB)")
    print(f"Words: {sum(seq.counts.values()):,} total, {len(seq.counts):,} distinct")
    print(f"Sequential : {seq.timings['total']:.3f} s")
    t = par.timings
    print(f"Parallel   : {t['total']:.3f} s  ({par.workers} workers, {par.n_chunks} chunks, "
          f"{par.strategy})")
    print(f"  plan {t['plan']:.3f}  startup {t['startup']:.3f}  map {t['map']:.3f}  "
          f"merge {t['merge']:.3f}")
    print(f"Speedup    : {s:.2f}x   Efficiency: {s / par.workers:.0%}")
    print("Results are identical" if same else "MISMATCH between sequential and parallel!")
    print(f"\nTop {a.top} words:")
    for w, n in par.counts.most_common(a.top):
        print(f"  {w:<20}{n:>12,}")
    return 0 if same else 1


def _cmd_bench(a) -> int:
    os.makedirs(a.out, exist_ok=True)
    print(f"{'workers':>7} {'t_par(s)':>9} {'speedup':>8} {'effic.':>7}")
    rows = run_benchmark(
        a.path, a.workers, a.repeats, a.chunks_per_worker, a.strategy,
        on_row=lambda r: print(f"{r['workers']:>7} {r['t_par']:>9.3f} {r['speedup']:>8.2f} "
                               f"{r['efficiency']:>7.0%}", flush=True))
    s = fit_amdahl([r["workers"] for r in rows], [r["speedup"] for r in rows])
    print(f"Sequential baseline: {rows[0]['t_seq']:.3f} s")
    print(f"Amdahl fit: serial fraction s = {s:.3f}  (speedup limit {amdahl_limit(s):.1f}x)")
    write_csv(rows, os.path.join(a.out, "benchmark.csv"))
    speedup_figure(rows, s).savefig(os.path.join(a.out, "speedup.png"), dpi=150)
    phases_figure(rows).savefig(os.path.join(a.out, "phases.png"), dpi=150)
    print(f"Wrote benchmark.csv, speedup.png, phases.png to {a.out}/")
    return 0


def main(argv=None) -> int:
    a = build_parser().parse_args(argv)
    try:
        if a.cmd == "gen":
            n = generate_corpus(a.path, a.size_mb, a.vocab, a.seed)
            print(f"Wrote {n / 1e6:.1f} MB to {a.path}")
            return 0
        if a.cmd == "count":
            return _cmd_count(a)
        if a.cmd == "bench":
            return _cmd_bench(a)
        if a.cmd == "gui":
            from .gui.app import run_gui
            return run_gui()
    except EngineError as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    return 0
