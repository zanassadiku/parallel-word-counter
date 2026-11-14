"""Command-line interface (module C): gen | count | gui."""
from __future__ import annotations

import argparse
import os
import sys

from .engine import EngineError, run_parallel, run_sequential
from .gen import generate_corpus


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


def main(argv=None) -> int:
    a = build_parser().parse_args(argv)
    try:
        if a.cmd == "gen":
            n = generate_corpus(a.path, a.size_mb, a.vocab, a.seed)
            print(f"Wrote {n / 1e6:.1f} MB to {a.path}")
            return 0
        if a.cmd == "count":
            return _cmd_count(a)
        if a.cmd == "gui":
            from .gui.app import run_gui
            return run_gui()
    except EngineError as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    return 0
