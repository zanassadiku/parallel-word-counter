"""Speedup / efficiency metrics and per-worker load statistics (module C)."""
from __future__ import annotations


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
