"""Additional figures for the extended report (concepts, sequence/state diagrams, new experiments)."""
from __future__ import annotations

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_figures import (AMBER, DATA, EDGE, GRAY, GREEN, INDIGO, LIGHT, OUT, RED, TEAL, box, arrow, comma,  # noqa: E402
                          fmt, plt, save)
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Rectangle  # noqa: E402

from pwc.analysis import amdahl_speedup  # noqa: E402

PINK = "#DB2777"


# ---------------------------------------------------------------- concurrency vs parallelism
def fig_concurrency():
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(6.5, 2.3), constrained_layout=True)
    cols = {"A": INDIGO, "B": AMBER, "C": TEAL}
    seq = ["A", "B", "A", "C", "B", "C"]
    for i, t in enumerate(seq):
        a1.broken_barh([(i, 1)], (0.1, 0.8), facecolors=cols[t], edgecolor="white")
        a1.text(i + 0.5, 0.5, t, ha="center", va="center", color="white", weight="bold")
    a1.set(xlim=(0, 6), ylim=(0, 1), yticks=[0.5], yticklabels=["Bërthama 1"], xlabel="koha",
           title="Konkurrencë: detyra të ndërthurura")
    for k, t in enumerate("ABC"):
        a2.broken_barh([(0, 6)], (k + 0.1, 0.8), facecolors=cols[t], edgecolor="white")
        a2.text(3, k + 0.5, f"detyra {t}", ha="center", va="center", color="white", weight="bold")
    a2.set(xlim=(0, 6), ylim=(0, 3), yticks=[0.5, 1.5, 2.5], yticklabels=["Bërthama 1", "Bërthama 2", "Bërthama 3"],
           xlabel="koha", title="Paralelizëm: njëkohësisht")
    for a in (a1, a2):
        a.set_xticks([])
        a.spines["left"].set_visible(False)
    save(fig, "fig_koncept_konkurrenca.png")


# ---------------------------------------------------------------- threads + GIL vs processes
def fig_gil():
    fig, ax = plt.subplots(figsize=(6.5, 2.9))
    ax.set_xlim(0, 100); ax.set_ylim(0, 52); ax.axis("off")
    ax.add_patch(FancyBboxPatch((1, 3), 44, 44, boxstyle="round,pad=0.3,rounding_size=1.5", fc="#F9FAFB", ec=GRAY, lw=1.2))
    ax.text(23, 44, "Një proces, disa fije (threads)", ha="center", weight="bold", fontsize=9)
    ax.text(23, 40, "një interpretues, një GIL, memorie e përbashkët", ha="center", fontsize=8, style="italic")
    box(ax, 6, 22, 34, 9, "GIL (bllokimi global)\nvetëm një fije e mban", "B", fs=8, bold_first=False)
    for i, (t, k, txt) in enumerate((("T1", "A", "ekzekuton"), ("T2", "G", "pret GIL"), ("T3", "G", "pret GIL"))):
        box(ax, 4 + i * 14, 6, 12.5, 9, f"{t}\n{txt}", k, fs=7.6, bold_first=False)
    arrow(ax, (10, 15.5), (14, 21.5), color=GREEN)
    ax.add_patch(FancyBboxPatch((54, 3), 45, 44, boxstyle="round,pad=0.3,rounding_size=1.5", fc="#F9FAFB", ec=GRAY, lw=1.2))
    ax.text(76.5, 44, "Disa procese (multiprocessing)", ha="center", weight="bold", fontsize=9)
    ax.text(76.5, 40, "secili me interpretuesin, GIL dhe memorien e vet", ha="center", fontsize=8, style="italic")
    for i in range(3):
        x = 56 + i * 14.3
        box(ax, x, 18, 13, 16, f"Procesi {i + 1}\ninterpretues\n+ GIL\n(ekzekuton)", "A", fs=7.2, bold_first=False)
        arrow(ax, (x + 6.5, 18), (x + 6.5, 12), color=GRAY)
    ax.text(77, 7.5, "komunikim vetëm përmes pipe/pickle", ha="center", fontsize=8, style="italic", color=GRAY)
    save(fig, "fig_koncept_gil.png")


# ---------------------------------------------------------------- Amdahl vs Gustafson (theory)
def fig_amdahl_theory():
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(6.5, 2.7), constrained_layout=True)
    ps = list(range(1, 33))
    for s, col in ((0.0, GRAY), (0.05, INDIGO), (0.1, TEAL), (0.2, AMBER), (0.5, RED)):
        a1.plot(ps, [float(amdahl_speedup(s, p)) for p in ps], color=col, lw=1.5, label=f"s = {fmt(s, 2)}")
        a2.plot(ps, [p - s * (p - 1) for p in ps], color=col, lw=1.5, label=f"s = {fmt(s, 2)}")
    a1.set(xlabel="Numri i proceseve (p)", ylabel="S(p)", title="Amdahl: madhësi fikse", ylim=(0, 33))
    a2.set(xlabel="Numri i proceseve (p)", ylabel="S(p)", title="Gustafson: madhësi e shkallëzuar", ylim=(0, 33))
    a1.legend(frameon=False, fontsize=7.5, loc="upper left")
    for a in (a1, a2):
        a.grid(alpha=.25)
        a.xaxis.set_major_formatter(comma); a.yaxis.set_major_formatter(comma)
    save(fig, "fig_teori_amdahl.png")


# ---------------------------------------------------------------- sequence diagram
def fig_sequence():
    fig, ax = plt.subplots(figsize=(6.5, 4.2))
    ax.set_xlim(0, 103); ax.set_ylim(0, 56); ax.axis("off")
    xs = {"ui": 10, "eng": 36, "pool": 62, "wk": 88}
    names = {"ui": "GUI / CLI", "eng": "Motori (prindi)", "pool": "Pool", "wk": "Punëtorët"}
    kinds = {"ui": "G", "eng": "B", "pool": "P", "wk": "A"}
    for k, x in xs.items():
        box(ax, x - 10, 50, 20, 5, names[k], kinds[k], fs=8.4, bold_first=False)
        ax.plot([x, x], [50, 2], color=GRAY, lw=0.9, ls=(0, (4, 3)))

    def msg(a, b, y, text, dashed=False):
        ax.add_patch(FancyArrowPatch((xs[a], y), (xs[b], y), arrowstyle="-|>", mutation_scale=8, lw=1.0,
                                     color="#374151", linestyle="--" if dashed else "-"))
        ax.text((xs[a] + xs[b]) / 2, y + 0.9, text, ha="center", fontsize=7.4)

    def selfm(a, y, text):
        ax.add_patch(Rectangle((xs[a] - 0.9, y - 2.2), 1.8, 3.4, fc="#E5E7EB", ec=GRAY, lw=0.8))
        if a == "wk":
            ax.text(xs[a] - 2.2, y - 0.6, text, ha="right", fontsize=7.4)
        else:
            ax.text(xs[a] + 2.2, y - 0.6, text, ha="left", fontsize=7.4)

    msg("ui", "eng", 46, "run_parallel(rruga, p, k)")
    selfm("eng", 42, "plan_chunks → p·k pjesë")
    msg("eng", "pool", 37, "Pool(p)")
    msg("eng", "pool", 33, "imap_unordered(task, pjesët)")
    ax.plot([98.5, 98.5], [7.5, 28.5], color=INDIGO, lw=1.6)
    ax.plot([97.5, 98.5], [28.5, 28.5], color=INDIGO, lw=1.6)
    ax.plot([97.5, 98.5], [7.5, 7.5], color=INDIGO, lw=1.6)
    ax.text(100, 18, "për çdo pjesë (cikël)", rotation=90, va="center", ha="left", fontsize=7.6, color=INDIGO, style="italic")
    msg("pool", "wk", 27, "(rruga, start, end)")
    selfm("wk", 23, "count_range → Counter")
    msg("wk", "eng", 17, "(id, Counter, pid, t₀, t₁)", dashed=True)
    selfm("eng", 12.5, "total.update(Counter)")
    msg("eng", "ui", 8, "on_progress(ChunkEvent)", dashed=True)
    msg("eng", "ui", 3.5, "Result (counts, timings, spans)", dashed=True)
    save(fig, "fig_sekuenca.png")


# ---------------------------------------------------------------- GUI task state machine
def fig_state():
    fig, ax = plt.subplots(figsize=(6.5, 2.7))
    ax.set_xlim(0, 100); ax.set_ylim(0, 44); ax.axis("off")
    box(ax, 2, 17, 15, 10, "Gati\nis_busy = False", "G", fs=7.8, bold_first=False)
    box(ax, 28, 17, 18, 10, "Në ekzekutim\nQThread + Pool", "P", fs=7.8, bold_first=False)
    outs = (("Përfunduar", "finished_ok", "A", 32), ("Dështuar", "failed(msg)", "B", 17.5), ("Anuluar", "cancelled", "C", 3))
    for name, sig, k, y in outs:
        box(ax, 62, y, 17, 9, f"{name}\n{sig}", k, fs=7.6, bold_first=False)
        arrow(ax, (46.4, 22), (61.6, y + 4.5), color=GRAY)
        arrow(ax, (79.4, y + 4.5), (86.6, 22), color=GRAY)
    box(ax, 87, 17, 12.5, 10, "Gati\n(finished)", "G", fs=7.8, bold_first=False)
    arrow(ax, (17.4, 22), (27.6, 22), "start_task", ly=1.4)
    ax.add_patch(FancyArrowPatch((33, 27.6), (41, 27.6), arrowstyle="-|>", mutation_scale=8, lw=1.0, color=RED,
                                 connectionstyle="arc3,rad=-1.6"))
    ax.text(37, 38.5, "Cancel: Event.set()\n(kontrolli çdo 50 ms)", ha="center", fontsize=7.2, color=RED)
    save(fig, "fig_gjendjet.png")


# ---------------------------------------------------------------- measurement spread
def fig_runs(d):
    rows = d["scalability"]
    fig, ax = plt.subplots(figsize=(6.5, 2.5), constrained_layout=True)
    labels = ["sekuencial"] + [str(r["workers"]) for r in rows]
    series = [rows[0]["seq_runs"]] + [r["par_runs"] for r in rows]
    for i, vals in enumerate(series):
        col = GRAY if i == 0 else INDIGO
        ax.plot([i, i], [min(vals), max(vals)], color=col, lw=1.2)
        ax.scatter([i] * len(vals), vals, s=14, color=col, zorder=3)
        m = sorted(vals)[len(vals) // 2]
        ax.plot([i - 0.22, i + 0.22], [m, m], color=RED, lw=1.8, zorder=4)
    ax.set_xticks(range(len(labels)), labels)
    ax.set(xlabel="Konfigurimi (numri i proceseve p)", ylabel="Koha (s)", title="Të gjitha matjet individuale (vija e kuqe = mediana)")
    ax.yaxis.set_major_formatter(comma); ax.grid(axis="y", alpha=.25)
    save(fig, "fig_variancat.png")


# ---------------------------------------------------------------- busy time per worker
def fig_busy(d):
    spans = d["timeline"]["spans"]
    pids = sorted({s[1] for s in spans})
    busy = [sum(s[3] - s[2] for s in spans if s[1] == p) for p in pids]
    fig, ax = plt.subplots(figsize=(6.5, 2.2), constrained_layout=True)
    ax.bar([f"W{i + 1}" for i in range(len(pids))], busy, color=INDIGO, width=0.6)
    mean = sum(busy) / len(busy)
    ax.axhline(mean, color=RED, ls="--", lw=1.1)
    ax.text(len(pids) - 0.5, mean * 1.01, f"mesatarja {fmt(mean)} s", color=RED, ha="right", va="bottom", fontsize=8)
    ax.set(ylabel="Koha e punës (s)", title=f"Koha e zënë për punëtor (çekuilibri {fmt(d['timeline']['stats']['imbalance'])})",
           ylim=(0, max(busy) * 1.25))
    ax.yaxis.set_major_formatter(comma)
    save(fig, "fig_punetoret.png")


# ---------------------------------------------------------------- threads vs processes
def fig_threads(d):
    rows = d["threads"]["rows"]
    ps = sorted({r["p"] for r in rows})
    th = {r["p"]: r["speedup"] for r in rows if r["kind"] == "threads"}
    pr = {r["p"]: r["speedup"] for r in rows if r["kind"] == "procs"}
    fig, ax = plt.subplots(figsize=(6.5, 2.6), constrained_layout=True)
    w = 0.36
    xs = list(range(len(ps)))
    ax.bar([x - w / 2 for x in xs], [th[p] for p in ps], w, color=AMBER, label="fije (ThreadPoolExecutor)")
    ax.bar([x + w / 2 for x in xs], [pr[p] for p in ps], w, color=INDIGO, label="procese (Pool)")
    ax.plot(xs, ps, "--", color=GRAY, lw=1.2, label="ideal")
    for x, p in zip(xs, ps):
        ax.text(x - w / 2, th[p] + 0.1, fmt(th[p]), ha="center", fontsize=7.5)
        ax.text(x + w / 2, pr[p] + 0.1, fmt(pr[p]), ha="center", fontsize=7.5)
    ax.set_xticks(xs, [str(p) for p in ps])
    ax.set(xlabel="Numri i punëtorëve (të fiksuar në 8 bërthamat E)", ylabel="Përshpejtimi", ylim=(0, 8.6))
    ax.legend(frameon=False, fontsize=8, loc="upper left")
    ax.yaxis.set_major_formatter(comma)
    save(fig, "fig_fije_procese.png")


# ---------------------------------------------------------------- vocabulary effect
def fig_vocab(d):
    v = d["vocab"]
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(6.5, 2.6), constrained_layout=True)
    xs = [r["distinct"] for r in v]
    a1.loglog(xs, [r["merge"] for r in v], "o-", color=TEAL, lw=1.6)
    ref = [v[0]["merge"] * x / xs[0] for x in xs]
    a1.loglog(xs, ref, "--", color=GRAY, lw=1.0, label="rritje lineare")
    a1.set(xlabel="Fjalë të ndryshme (V)", ylabel="Koha e bashkimit (s)", title="Bashkimi rritet me V")
    a1.legend(frameon=False, fontsize=8)
    a2.bar([str(r["vocab"]) for r in v], [r["speedup"] for r in v], color=INDIGO, width=0.6)
    for i, r in enumerate(v):
        a2.text(i, r["speedup"] + 0.05, fmt(r["speedup"]) + "×", ha="center", fontsize=8)
    a2.set(xlabel="Fjalori i korpusit", ylabel="Përshpejtimi (p = 8)", title="Përshpejtimi bie kur V rritet", ylim=(0, 4.8))
    save(fig, "fig_fjalori.png")


# ---------------------------------------------------------------- Zipf check
def fig_zipf(d):
    rf = d["rank_freq"]
    fig, ax = plt.subplots(figsize=(6.5, 2.5), constrained_layout=True)
    ranks = list(range(1, len(rf) + 1))
    ax.loglog(ranks, rf, ".", ms=3, color=INDIGO, label="korpusi i gjeneruar")
    ax.loglog(ranks, [rf[0] / r for r in ranks], "--", color=RED, lw=1.2, label="C / rangu (Zipf ideal)")
    ax.set(xlabel="Rangu i fjalës (shkallë logaritmike)", ylabel="Frekuenca", title="Shpërndarja Zipf e korpusit sintetik")
    ax.legend(frameon=False, fontsize=8)
    save(fig, "fig_zipf.png")


# ---------------------------------------------------------------- core types
def fig_cpu_speeds(d):
    cs = d["affinity"]["cpu_speeds"]
    fig, ax = plt.subplots(figsize=(6.5, 2.3), constrained_layout=True)
    cols = [INDIGO if c["cpu"] < 4 else AMBER for c in cs]
    ax.bar([str(c["cpu"]) for c in cs], [c["t"] for c in cs], color=cols, width=0.65)
    for i, c in enumerate(cs):
        ax.text(i, c["t"] + 0.03, fmt(c["t"]), ha="center", fontsize=7.5)
    ax.set(xlabel="Procesori logjik (CPU)", ylabel="Koha për 16 MB (s)", ylim=(0, 2.7),
           title="Shpejtësia e një fije në secilin procesor logjik")
    ax.text(1.5, 2.45, "bërthamat e performancës (P)", ha="center", color=INDIGO, fontsize=8)
    ax.text(7.5, 2.45, "bërthamat e efikasitetit (E)", ha="center", color=AMBER, fontsize=8)
    ax.yaxis.set_major_formatter(comma)
    save(fig, "fig_berthamat.png")


def capacity(d):
    cs = d["affinity"]["cpu_speeds"]
    tp = sum(c["t"] for c in cs if c["cpu"] < 4) / 4
    te = sum(c["t"] for c in cs if c["cpu"] >= 4) / 8
    return 2 + 8 * (tp / te), tp / te


def fig_capacity(d):
    rows = d["scalability"]
    cap, ratio = capacity(d)
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(6.5, 2.7), constrained_layout=True)
    ps = [r["workers"] for r in rows]
    sc = [r["t_seq"] / (r["t_par"] - (r["plan"] + r["startup"] + r["bootstrap"] + r["merge"])) for r in rows]
    a1.plot(ps, ps, "--", color=GRAY, lw=1.1, label="ideal")
    a1.axhline(cap, color=RED, lw=1.3, ls=":", label=f"kapaciteti ≈ {fmt(cap, 1)}")
    a1.plot(ps, sc, "o-", color=INDIGO, lw=1.6, ms=4, label="llogaritja e pastër")
    a1.set(xlabel="Numri i proceseve (p)", ylabel="Përshpejtimi pa kostot fikse", title="Kapaciteti i procesorit hibrid", ylim=(0, 12.5))
    a1.legend(frameon=False, fontsize=7.5, loc="upper left")
    e = d["affinity"]["E"]; p_ = d["affinity"]["P"]
    a2.plot([r["workers"] for r in e], [r["speedup"] for r in e], "s-", color=AMBER, lw=1.6, ms=4, label="vetëm 8 bërthama E")
    a2.plot([r["workers"] for r in p_], [r["speedup"] for r in p_], "^-", color=INDIGO, lw=1.6, ms=4, label="vetëm 2 bërthama P (4 fije)")
    a2.plot([1, 8], [1, 8], "--", color=GRAY, lw=1.0)
    a2.set(xlabel="Numri i proceseve (p)", ylabel="Përshpejtimi", title="Të fiksuara sipas llojit të bërthamës", ylim=(0, 8.5))
    a2.legend(frameon=False, fontsize=7.5, loc="upper left")
    for a in (a1, a2):
        a.grid(alpha=.25)
        a.xaxis.set_major_formatter(comma); a.yaxis.set_major_formatter(comma)
    save(fig, "fig_kapaciteti.png")


if __name__ == "__main__":
    fig_concurrency(); fig_gil(); fig_amdahl_theory(); fig_sequence(); fig_state()
    d = json.load(open(DATA, encoding="utf-8"))
    fig_runs(d); fig_busy(d); fig_threads(d); fig_vocab(d); fig_zipf(d); fig_cpu_speeds(d); fig_capacity(d)
    print("capacity model:", capacity(d))
