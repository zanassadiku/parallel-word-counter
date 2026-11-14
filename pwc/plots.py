"""Matplotlib figures shared by the CLI (saved as PNG) and the GUI (embedded)."""
from __future__ import annotations

from matplotlib.figure import Figure

from .analysis import amdahl_speedup


def speedup_figure(rows: list[dict], serial_fraction: float | None = None) -> Figure:
    fig = Figure(figsize=(9, 4), layout="constrained")
    a1, a2 = fig.subplots(1, 2)
    ps = [r["workers"] for r in rows]
    a1.plot(ps, [r["speedup"] for r in rows], "o-", label="measured")
    a1.plot(ps, ps, "--", color="gray", label="ideal (linear)")
    if serial_fraction is not None:
        xs = list(range(1, max(ps) + 1))
        a1.plot(xs, amdahl_speedup(serial_fraction, xs), ":", color="C3",
                label=f"Amdahl fit (s={serial_fraction:.3f})")
    a1.set(xlabel="workers", ylabel="speedup", title="Speedup")
    a1.legend()
    a1.grid(alpha=.3)
    a2.plot(ps, [r["efficiency"] for r in rows], "s-", color="C2")
    a2.set(xlabel="workers", ylabel="efficiency", title="Efficiency", ylim=(0, 1.1))
    a2.grid(alpha=.3)
    return fig


def phases_figure(rows: list[dict]) -> Figure:
    """Stacked bars: where does parallel time go (startup / map / merge)?"""
    fig = Figure(figsize=(6, 4), layout="constrained")
    ax = fig.subplots()
    labels = [str(r["workers"]) for r in rows]
    bottom = [0.0] * len(rows)
    for key, color in (("startup", "C1"), ("map", "C0"), ("merge", "C2")):
        vals = [r[key] for r in rows]
        ax.bar(labels, vals, bottom=bottom, label=key, color=color)
        bottom = [b + v for b, v in zip(bottom, vals)]
    ax.set(xlabel="workers", ylabel="seconds", title="Parallel time breakdown")
    ax.legend()
    return fig


def timeline_figure(result) -> Figure:
    """Gantt chart: one row per worker process, one bar per chunk."""
    fig = Figure(figsize=(9, 3.5), layout="constrained")
    ax = fig.subplots()
    pids = sorted({s[1] for s in result.spans})
    row = {pid: i for i, pid in enumerate(pids)}
    for cid, pid, t0, t1 in result.spans:
        ax.broken_barh([(t0, max(t1 - t0, 1e-6))], (row[pid] - .4, .8),
                       facecolors=f"C{cid % 10}", edgecolor="white")
    ax.set_yticks(range(len(pids)), [f"worker {i + 1}" for i in range(len(pids))])
    ax.set(xlabel="seconds since run start", title="Worker timeline (chunks)")
    ax.grid(axis="x", alpha=.3)
    return fig
