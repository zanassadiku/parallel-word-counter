"""Matplotlib figure shown in the GUI's Timeline tab."""
from __future__ import annotations

from matplotlib.figure import Figure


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
