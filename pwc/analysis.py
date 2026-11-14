"""Speedup / efficiency metrics and Amdahl's-law fitting (module C)."""
from __future__ import annotations

import numpy as np


def speedup(t_seq: float, t_par: float) -> float:
    """S = T1 / Tp."""
    if t_par <= 0 or t_seq < 0:
        raise ValueError("times must be positive")
    return t_seq / t_par


def efficiency(s: float, p: int) -> float:
    """E = S / p."""
    if p < 1:
        raise ValueError("p must be >= 1")
    return s / p


def amdahl_speedup(serial_fraction: float, p):
    """S(p) = 1 / (s + (1 - s) / p). Accepts a scalar or a sequence of p."""
    return 1.0 / (serial_fraction + (1.0 - serial_fraction) / np.asarray(p, dtype=float))


def amdahl_limit(serial_fraction: float) -> float:
    """Asymptotic speedup 1/s as p -> infinity."""
    return float("inf") if serial_fraction <= 0 else 1.0 / serial_fraction


def fit_amdahl(ps, speedups) -> float:
    """Least-squares estimate of the serial fraction ``s`` in [0, 1].

    Minimises sum_i (S_i - S_amdahl(s, p_i))^2 with a dense grid search plus a
    local refinement: robust (no initial guess, no scipy) and the model has a
    single parameter, so this is cheap.
    """
    ps = np.asarray(ps, dtype=float)
    sp = np.asarray(speedups, dtype=float)
    if ps.shape != sp.shape or ps.size == 0:
        raise ValueError("ps and speedups must be non-empty and the same length")

    def sse(s):
        return float(np.sum((sp - amdahl_speedup(s, ps)) ** 2))

    grid = np.linspace(0.0, 1.0, 2001)
    best = grid[int(np.argmin([sse(s) for s in grid]))]
    fine = np.linspace(max(0.0, best - 0.001), min(1.0, best + 0.001), 401)
    return float(fine[int(np.argmin([sse(s) for s in fine]))])


def worker_stats(spans) -> dict:
    """Load balance of a parallel run from (chunk_id, pid, t0, t1) spans.

    imbalance   = max busy time / mean busy time (1.0 is perfect balance)
    utilization = total busy time / (workers * wall-clock window of the map phase)
    """
    busy: dict = {}
    for _cid, pid, t0, t1 in spans:
        busy[pid] = busy.get(pid, 0.0) + (t1 - t0)
    if not busy:
        return {"busy": {}, "imbalance": 1.0, "utilization": 0.0}
    wall = max(s[3] for s in spans) - min(s[2] for s in spans)
    mean = sum(busy.values()) / len(busy)
    return {"busy": busy,
            "imbalance": max(busy.values()) / mean if mean else 1.0,
            "utilization": sum(busy.values()) / (len(busy) * wall) if wall else 0.0}
