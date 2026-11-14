"""Benchmark harness (module C): sequential vs Pool over several worker counts."""
from __future__ import annotations

import csv
import statistics
from typing import Callable, Optional

from .analysis import efficiency, speedup
from .engine import run_parallel, run_sequential

FIELDS = ["workers", "t_seq", "t_par", "t_par_min", "t_par_max", "speedup",
          "efficiency", "plan", "startup", "map", "merge"]


def run_benchmark(path: str, worker_counts, repeats: int = 3, chunks_per_worker: int = 4,
                  strategy: str = "byte_range",
                  on_row: Optional[Callable[[dict], None]] = None,
                  cancel_event=None) -> list[dict]:
    """Run modes one after another (never concurrently) and report medians.

    The sequential baseline is measured ``repeats`` times; every parallel
    configuration is verified to produce counts identical to the baseline.
    """
    seqs = [run_sequential(path, cancel_event=cancel_event) for _ in range(repeats)]
    t_seq = statistics.median(r.timings["total"] for r in seqs)
    reference = seqs[0].counts
    rows = []
    for p in worker_counts:
        runs = []
        for _ in range(repeats):
            r = run_parallel(path, p, chunks_per_worker, strategy, cancel_event=cancel_event)
            if r.counts != reference:
                raise AssertionError(f"parallel result differs from sequential (p={p})")
            runs.append(r)
        totals = [r.timings["total"] for r in runs]
        t_par = statistics.median(totals)
        s = speedup(t_seq, t_par)
        row = {"workers": p, "t_seq": t_seq, "t_par": t_par,
               "t_par_min": min(totals), "t_par_max": max(totals),
               "speedup": s, "efficiency": efficiency(s, p)}
        for k in ("plan", "startup", "map", "merge"):
            row[k] = statistics.median(r.timings[k] for r in runs)
        rows.append(row)
        if on_row:
            on_row(row)
    return rows


def write_csv(rows: list[dict], path: str) -> None:
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        for r in rows:
            w.writerow({k: r[k] for k in FIELDS})
