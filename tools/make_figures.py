"""Build every figure of the report/slides from deliverables/data/results.json (labels in Albanian)."""
from __future__ import annotations

import json
import os
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Rectangle  # noqa: E402
from matplotlib.ticker import FuncFormatter  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from pwc.analysis import amdahl_speedup  # noqa: E402

DATA = os.path.join(ROOT, "deliverables", "data", "results.json")
OUT = os.path.join(ROOT, "deliverables", "figures")
os.makedirs(OUT, exist_ok=True)

plt.rcParams.update({
    "font.family": "serif", "font.serif": ["Times New Roman", "DejaVu Serif"],
    "font.size": 9, "axes.titlesize": 9.5, "axes.labelsize": 9, "legend.fontsize": 8,
    "axes.spines.top": False, "axes.spines.right": False, "figure.dpi": 100,
})
INDIGO, AMBER, TEAL, GRAY, RED, GREEN = "#4F46E5", "#D97706", "#0D9488", "#6B7280", "#DC2626", "#15803D"
LIGHT = {"A": "#DCFCE7", "B": "#FEF3C7", "C": "#CCFBF1", "G": "#E5E7EB", "P": "#E0E7FF"}
EDGE = {"A": GREEN, "B": AMBER, "C": TEAL, "G": GRAY, "P": INDIGO}

comma = FuncFormatter(lambda v, _: f"{v:g}".replace(".", ","))


def fmt(x, d=2):
    return f"{x:.{d}f}".replace(".", ",")


def save(fig, name):
    fig.savefig(os.path.join(OUT, name), dpi=300, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print("wrote", name)


def box(ax, x, y, w, h, text, kind="G", fs=8.2, bold_first=True):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.25,rounding_size=1.2",
                                fc=LIGHT[kind], ec=EDGE[kind], lw=1.2))
    lines = text.split("\n")
    if bold_first and len(lines) > 1:
        ax.text(x + w / 2, y + h - 2.2, lines[0], ha="center", va="top", fontsize=fs + 0.6, weight="bold")
        ax.text(x + w / 2, y + h - 2.2 - 3.3, "\n".join(lines[1:]), ha="center", va="top", fontsize=fs - 0.4)
    else:
        ax.text(x + w / 2, y + h / 2, text, ha="center", va="center", fontsize=fs)


def arrow(ax, p1, p2, label=None, color="#374151", style="-|>", ls="-", lx=0, ly=1.4, rad=0.0):
    ax.add_patch(FancyArrowPatch(p1, p2, arrowstyle=style, mutation_scale=9, lw=1.1, color=color,
                                 linestyle=ls, connectionstyle=f"arc3,rad={rad}"))
    if label:
        ax.text((p1[0] + p2[0]) / 2 + lx, (p1[1] + p2[1]) / 2 + ly, label, ha="center", fontsize=7.4,
                color=color, style="italic")


# ---------------------------------------------------------------- Fig 1: architecture
def fig_architecture():
    fig, ax = plt.subplots(figsize=(6.5, 3.55))
    ax.set_xlim(0, 100); ax.set_ylim(0, 60); ax.axis("off")
    box(ax, 2, 44, 96, 14, "Shtresa e përdoruesit (e përbashkët)\n"
        "GUI me PySide6: Run · Results · Timeline · Benchmarks · Amdahl\nCLI me argparse: gen · count · bench · gui", "G")
    box(ax, 2, 25, 42, 14, "bench.py · analysis.py · plots.py\nPërshpejtimi, efikasiteti, përshtatja e Amdahl-it,\ngrafikët dhe eksportimi CSV/PNG", "C")
    box(ax, 56, 25, 42, 14, "engine.py\nrun_sequential · run_parallel\nmatjet e fazave, anulimi, bashkimi i rezultateve", "B")
    box(ax, 2, 3, 42, 12, "multiprocessing.Pool\nProceset punëtore (metoda spawn)", "P")
    box(ax, 56, 3, 42, 12, "core.py · gen.py\nplan_chunks · count_range · generate_corpus", "A")
    arrow(ax, (23, 44), (23, 39.4)); arrow(ax, (77, 44), (77, 39.4))
    arrow(ax, (44.4, 32), (55.6, 32), "thërret", ly=1.6)
    arrow(ax, (77, 25), (77, 15.4), "përdor", lx=6, ly=-0.5)
    arrow(ax, (60, 25), (40, 15.4), "krijon", lx=-4, ly=1.0)
    arrow(ax, (44.4, 8), (55.6, 8), "count_range", ly=1.4)
    for i, (k, t) in enumerate((("A", "Anëtarja A"), ("B", "Anëtarja B"), ("C", "Anëtarja C"))):
        ax.add_patch(Rectangle((2 + i * 22, -3.6), 2.4, 2.2, fc=LIGHT[k], ec=EDGE[k], lw=1.1, clip_on=False))
        ax.text(5.2 + i * 22, -2.5, t, va="center", fontsize=7.8)
    save(fig, "fig1_arhitektura.png")


# ---------------------------------------------------------------- Fig 2: data flow
def fig_flow():
    fig, ax = plt.subplots(figsize=(6.5, 3.2))
    ax.set_xlim(0, 100); ax.set_ylim(-7, 46); ax.axis("off")
    ax.add_patch(Rectangle((1, 12), 15, 18, fc="white", ec=GRAY, lw=1.2))
    cols = ["#C7D2FE", "#FDE68A", "#99F6E4", "#FBCFE8"]
    for i in range(8):
        ax.add_patch(Rectangle((1, 12 + i * 2.25), 15, 2.25, fc=cols[i % 4], ec="white", lw=0.8))
    ax.text(8.5, 33, "Skedari tekst\n(p.sh. 100 MB)", ha="center", fontsize=8, weight="bold")
    box(ax, 22, 13, 16, 16, "Procesi prind\nplan_chunks\n→ (id, start, end)", "B", fs=8)
    ys = [38, 28, 18, 8]
    for i, y in enumerate(ys):
        box(ax, 46, y - 3.6, 19, 7.2, f"Worker {i + 1}: seek(start)\nlexo · Counter", "P", fs=7.6, bold_first=False)
        arrow(ax, (38.6, 21), (45.6, y), color=GRAY)
        arrow(ax, (65.4, y), (72.4, 21), color=GRAY)
    ax.text(42, 43.2, "vetëm (path, start, end)", ha="center", fontsize=7.4, style="italic", color=GRAY)
    box(ax, 73, 12, 12.5, 18, "imap_\nunordered\nsipas\npërfundimit", "G", fs=7.6, bold_first=False)
    box(ax, 88, 12, 11.5, 18, "Bashkimi\nCounter\n.update", "C", fs=7.8, bold_first=False)
    arrow(ax, (85.9, 21), (87.6, 21))
    arrow(ax, (16.4, 21), (21.6, 21))
    ax.text(50, -4.5, "Çdo worker e hap vetë skedarin dhe lexon vetëm intervalin e vet; kthen një fjalor të vogël (fjalë → numër).",
            ha="center", fontsize=7.8, style="italic")
    save(fig, "fig2_rrjedha.png")


# ---------------------------------------------------------------- Fig 3: boundary alignment
def fig_boundaries():
    s = "fjalët numërohen paralelisht në pjesë të pavarura"
    k_nom = s.index("paralelisht") + 6          # nominal cut inside a word
    k_al = s.index(" ", k_nom)                  # next whitespace
    cw = 100 / (len(s) + 2)
    fig, ax = plt.subplots(figsize=(6.5, 2.15))
    ax.set_xlim(0, 100); ax.set_ylim(0, 22); ax.axis("off")
    x0 = cw
    for i, ch in enumerate(s):
        ax.text(x0 + i * cw + cw / 2, 12, ch, ha="center", va="center", family="DejaVu Sans Mono", fontsize=8.6)
    ax.add_patch(Rectangle((x0, 9.6), len(s) * cw, 5.6, fc="none", ec=GRAY, lw=1))
    xn, xa = x0 + k_nom * cw, x0 + k_al * cw
    ax.plot([xn, xn], [7.5, 17.5], ls="--", color=RED, lw=1.4)
    ax.plot([xa, xa], [7.5, 17.5], color=GREEN, lw=1.8)
    arrow(ax, (xn + 0.3, 17.8), (xa - 0.3, 17.8), color=INDIGO)
    ax.text(xn - 1, 20.6, "kufiri nominal  i·n/N\n(brenda një fjale)", color=RED, ha="right", fontsize=7.6, va="center")
    ax.text(xa + 1, 20.6, "kufiri i rregulluar\n(hapësira e parë pas tij)", color=GREEN, ha="left", fontsize=7.6, va="center")
    ax.annotate("", xy=(x0, 5.2), xytext=(xa, 5.2), arrowprops=dict(arrowstyle="<->", color=INDIGO, lw=1.1))
    ax.annotate("", xy=(xa, 5.2), xytext=(x0 + len(s) * cw, 5.2), arrowprops=dict(arrowstyle="<->", color=AMBER, lw=1.1))
    ax.text((x0 + xa) / 2, 2.2, "Pjesa 1", ha="center", fontsize=8, color=INDIGO, weight="bold")
    ax.text((xa + x0 + len(s) * cw) / 2, 2.2, "Pjesa 2", ha="center", fontsize=8, color=AMBER, weight="bold")
    save(fig, "fig3_kufijte.png")


# ---------------------------------------------------------------- Fig 4: speedup + efficiency
def fig_speedup(d):
    rows, s = d["scalability"], d["amdahl_s"]
    ps = [r["workers"] for r in rows]
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(6.5, 2.7), constrained_layout=True)
    a1.plot(ps, ps, "--", color=GRAY, lw=1.1, label="ideal (linear)")
    xs = [x / 10 for x in range(10, max(ps) * 10 + 1)]
    a1.plot(xs, [float(amdahl_speedup(s, x)) for x in xs], ":", color=RED, lw=1.6,
            label=f"Amdahl, s = {fmt(s, 3)}")
    a1.plot(ps, [r["speedup"] for r in rows], "o-", color=INDIGO, lw=1.6, ms=4, label="e matur")
    a1.axvline(10, color=AMBER, lw=0.9, ls="-.")
    a1.text(10.15, 1.1, "10 bërthama\nfizike", fontsize=7, color=AMBER)
    a1.set(xlabel="Numri i proceseve (p)", ylabel="Përshpejtimi  S = T₁/Tₚ", title="Përshpejtimi")
    a1.legend(loc="upper left", frameon=False)
    a1.xaxis.set_major_formatter(comma); a1.yaxis.set_major_formatter(comma)
    a2.plot(ps, [r["efficiency"] * 100 for r in rows], "s-", color=TEAL, lw=1.6, ms=4)
    a2.set(xlabel="Numri i proceseve (p)", ylabel="Efikasiteti  E = S/p  (%)", title="Efikasiteti", ylim=(0, 110))
    a2.axvline(10, color=AMBER, lw=0.9, ls="-.")
    for p, r in zip(ps, rows):
        a2.text(p, r["efficiency"] * 100 + 4, f"{r['efficiency'] * 100:.0f}".replace(".", ","), ha="center", fontsize=7)
    for a in (a1, a2):
        a.grid(alpha=.25)
    save(fig, "fig4_perspejtimi.png")


# ---------------------------------------------------------------- Fig 5: phase breakdown
def fig_phases(d):
    rows = d["scalability"]
    fig, ax = plt.subplots(figsize=(6.5, 2.7), constrained_layout=True)
    labels = [str(r["workers"]) for r in rows]
    parts = (("plan", GRAY, "planifikimi"), ("startup", AMBER, "krijimi i Pool"),
             ("bootstrap", RED, "nisja e proceseve (spawn + import)"), ("compute", INDIGO, "numërimi (llogaritja)"),
             ("merge", TEAL, "bashkimi"))
    bottom = [0.0] * len(rows)
    for key, col, name in parts:
        vals = [(r["map"] - r["bootstrap"]) if key == "compute" else r[key] for r in rows]
        ax.bar(labels, vals, bottom=bottom, color=col, label=name, width=0.62)
        bottom = [b + v for b, v in zip(bottom, vals)]
    t1 = rows[0]["t_seq"]
    ax.axhline(t1, color=RED, ls="--", lw=1.1)
    ax.text(len(rows) - 0.5, t1 + 0.1, f"sekuencial: {fmt(t1)} s", color=RED, ha="right", fontsize=8)
    ax.set(xlabel="Numri i proceseve (p)", ylabel="Koha (s)", title="Ku shkon koha e ekzekutimit paralel")
    ax.yaxis.set_major_formatter(comma)
    ax.legend(frameon=False, ncol=3, loc="upper center", bbox_to_anchor=(0.5, -0.27), fontsize=7.6)
    save(fig, "fig5_fazat.png")


# ---------------------------------------------------------------- Fig 6: timeline
def fig_timeline(d):
    spans = d["timeline"]["spans"]
    pids = sorted({s[1] for s in spans})
    idx = {p: i for i, p in enumerate(pids)}
    fig, ax = plt.subplots(figsize=(6.5, 2.7), constrained_layout=True)
    cmap = plt.get_cmap("tab10")
    for cid, pid, t0, t1 in spans:
        ax.barh(idx[pid], t1 - t0, left=t0, height=0.72, color=cmap(idx[pid] % 10), ec="white", lw=0.8)
    ax.set_yticks(range(len(pids)), [f"Worker {i + 1}" for i in range(len(pids))])
    ax.invert_yaxis()
    t_first = min(s[2] for s in spans)
    ax.axvspan(0, t_first, color="#FDE68A", alpha=0.7, lw=0)
    ax.text(t_first / 2, len(pids) / 2 - 0.5, f"nisja e proceseve\n(spawn + import)\n{fmt(t_first)} s", ha="center",
            va="center", fontsize=7.8)
    ax.set_xlim(0, max(s[3] for s in spans) * 1.03)
    st = d["timeline"]["stats"]
    ax.set(xlabel="Koha nga fillimi i ekzekutimit (s)",
           title=f"Çdo vijë = një proces, çdo bllok = një pjesë  (çekuilibri {fmt(st['imbalance'])}, shfrytëzimi {st['utilization'] * 100:.0f}%)".replace(".", ","))
    ax.xaxis.set_major_formatter(comma); ax.grid(axis="x", alpha=.25)
    save(fig, "fig6_timeline.png")


# ---------------------------------------------------------------- Fig 7: input size crossover
def fig_sizes(d):
    sz = d["sizes"]
    fig, ax = plt.subplots(figsize=(6.5, 2.4), constrained_layout=True)
    xs = [r["mb"] for r in sz]; ys = [r["speedup"] for r in sz]
    ax.plot(xs, ys, "o-", color=INDIGO, lw=1.6, ms=5)
    ax.axhline(1, color=RED, ls="--", lw=1.1)
    ax.text(xs[-1], 1.0 + 0.08, "kufiri i përfitimit (S = 1)", color=RED, ha="right", fontsize=8)
    for x, y in zip(xs, ys):
        ax.text(x, y + (0.14 if y > 1.2 else -0.38), fmt(y) + "×", ha="center", fontsize=8)
    ax.set_xscale("log"); ax.set_xticks(xs, [str(x) for x in xs])
    ax.minorticks_off()
    ax.set(xlabel="Madhësia e skedarit (MB, shkallë logaritmike)", ylabel="Përshpejtimi (p = 8)",
           title="Paralelizmi paguhet vetëm kur ka mjaftueshëm punë", ylim=(0, max(ys) + 0.9))
    ax.yaxis.set_major_formatter(comma); ax.grid(alpha=.25)
    save(fig, "fig7_madhesia.png")


# ---------------------------------------------------------------- Fig 8: strategy + chunks per worker
def fig_strategies(d):
    st, cpw = d["strategies"], d["cpw"]
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(6.5, 2.7), constrained_layout=True, gridspec_kw={"width_ratios": [1, 1.25]})
    names = ["sekuencial", "byte-range\n(p = 8)", "parent-reads\n(p = 8)"]
    a1.bar(0, st["sequential"]["total"], color=GRAY, width=0.6)
    for i, key in enumerate(("byte_range", "parent_reads"), start=1):
        b = 0
        tot = st[key]["total"]
        for k, col in (("plan", GRAY), ("startup", AMBER), ("map", INDIGO), ("merge", TEAL)):
            a1.bar(i, st[key][k], bottom=b, color=col, width=0.6, label=None)
            b += st[key][k]
        a1.text(i, max(b, tot) + 0.12, fmt(tot) + " s", ha="center", fontsize=8)
    a1.text(0, st["sequential"]["total"] + 0.12, fmt(st["sequential"]["total"]) + " s", ha="center", fontsize=8)
    a1.set_xticks(range(3), names, fontsize=8)
    a1.set(ylabel="Koha totale (s)", title="Strategjia e kalimit të të dhënave")
    a1.yaxis.set_major_formatter(comma)
    a2.bar([str(c["cpw"]) for c in cpw], [c["total"] for c in cpw], color=INDIGO, width=0.6)
    a2.set(xlabel="Pjesë për worker (p = 8)", ylabel="Koha totale (s)", title="Madhësia e pjesëve dhe ekuilibri")
    a2.yaxis.set_major_formatter(comma)
    a3 = a2.twinx()
    a3.spines["right"].set_visible(True)
    a3.plot(range(len(cpw)), [c["imbalance"] for c in cpw], "o-", color=RED, lw=1.5, ms=4)
    a3.set_ylabel("Çekuilibri max/mesatare", color=RED); a3.tick_params(axis="y", colors=RED)
    a3.yaxis.set_major_formatter(comma)
    a3.set_ylim(0.95, max(c["imbalance"] for c in cpw) + 0.1)
    save(fig, "fig8_strategjite.png")



# ================================================================ slide-sized variants (bigger type, fewer words)
def _sbox(ax, x, y, w, h, title, sub, kind, ts=14, ss=11):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.25,rounding_size=1.2",
                                fc=LIGHT[kind], ec=EDGE[kind], lw=1.5))
    if sub:
        ax.text(x + w / 2, y + h * 0.63, title, ha="center", va="center", fontsize=ts, weight="bold")
        ax.text(x + w / 2, y + h * 0.27, sub, ha="center", va="center", fontsize=ss, color=EDGE[kind])
    else:
        ax.text(x + w / 2, y + h / 2, title, ha="center", va="center", fontsize=ts, weight="bold")


def slide_architecture():
    fig, ax = plt.subplots(figsize=(8.8, 3.7))
    ax.set_xlim(0, 100); ax.set_ylim(0, 44); ax.axis("off")
    _sbox(ax, 3, 33, 94, 10, "Ndërfaqja: GUI (PySide6) + CLI", "e përbashkët", "G")
    _sbox(ax, 3, 17, 40, 12, "Analiza dhe benchmark", "Anëtarja C", "C")
    _sbox(ax, 57, 17, 40, 12, "Motori: sekuencial + Pool", "Anëtarja B", "B")
    _sbox(ax, 3, 1, 40, 12, "multiprocessing.Pool", "procese punëtore", "P")
    _sbox(ax, 57, 1, 40, 12, "Core: ndarja + numërimi", "Anëtarja A", "A")
    arrow(ax, (23, 33), (23, 29.5)); arrow(ax, (77, 33), (77, 29.5))
    arrow(ax, (43.6, 23), (56.4, 23))
    arrow(ax, (77, 17), (77, 13.5)); arrow(ax, (62, 17), (40, 13.5))
    arrow(ax, (43.6, 7), (56.4, 7))
    save(fig, "s_arhitektura.png")


def slide_flow():
    fig, ax = plt.subplots(figsize=(8.8, 3.5))
    ax.set_xlim(0, 100); ax.set_ylim(0, 40); ax.axis("off")
    ax.add_patch(Rectangle((1, 9), 11, 22, fc="white", ec=GRAY, lw=1.4))
    cols = ["#C7D2FE", "#FDE68A", "#99F6E4", "#FBCFE8"]
    for i in range(8):
        ax.add_patch(Rectangle((1, 9 + i * 2.75), 11, 2.75, fc=cols[i % 4], ec="white", lw=0.8))
    ax.text(6.5, 34, "Skedari", ha="center", fontsize=14, weight="bold")
    _sbox(ax, 16, 12, 19, 16, "Prindi", "plan_chunks", "B", ts=14, ss=12)
    for y, t in ((33, "Worker 1"), (20, "Worker 2"), (7, "Worker p")):
        _sbox(ax, 41, y - 4.5, 25, 9, t, "lexo + Counter", "P", ts=13, ss=11)
        arrow(ax, (35.6, 20), (40.6, y), color=GRAY)
        arrow(ax, (66.4, y), (71.4, 20), color=GRAY)
    ax.text(53.5, 13.4, "· · ·", ha="center", va="center", fontsize=16, color=GRAY)
    _sbox(ax, 72, 12, 14, 16, "imap_", "unordered", "G", ts=13, ss=12)
    _sbox(ax, 89, 12, 10.5, 16, "Bashkim", None, "C", ts=12)
    arrow(ax, (86.5, 20), (88.5, 20)); arrow(ax, (12.4, 20), (15.6, 20))
    save(fig, "s_rrjedha.png")


def slide_speedup(d):
    rows, sf = d["scalability"], d["amdahl_s"]
    ps = [r["workers"] for r in rows]
    fig, ax = plt.subplots(figsize=(6.0, 3.7), constrained_layout=True)
    plt.rcParams.update({"font.size": 12})
    ax.plot(ps, ps, "--", color=GRAY, lw=1.6, label="ideal (linear)")
    xs = [x / 10 for x in range(10, max(ps) * 10 + 1)]
    ax.plot(xs, [float(amdahl_speedup(sf, x)) for x in xs], ":", color=RED, lw=2.2, label=f"Amdahl (s = {fmt(sf, 2)})")
    ax.plot(ps, [r["speedup"] for r in rows], "o-", color=INDIGO, lw=2.6, ms=7, label="e matur")
    best = max(rows, key=lambda r: r["speedup"])
    ax.annotate(f"{fmt(best['speedup'], 1)}×", (best["workers"], best["speedup"]), xytext=(best["workers"] - 1.2, best["speedup"] + 2.4),
                fontsize=15, weight="bold", color=INDIGO, arrowprops=dict(arrowstyle="-", color=INDIGO))
    ax.set_xlabel("Numri i proceseve (p)", fontsize=13); ax.set_ylabel("Përshpejtimi S(p)", fontsize=13)
    ax.tick_params(labelsize=12)
    ax.legend(loc="upper left", frameon=False, fontsize=12)
    ax.xaxis.set_major_formatter(comma); ax.yaxis.set_major_formatter(comma)
    ax.grid(alpha=.25)
    save(fig, "s_perspejtimi.png")


if __name__ == "__main__":
    fig_architecture(); fig_flow(); fig_boundaries(); slide_architecture(); slide_flow()
    if os.path.exists(DATA):
        d = json.load(open(DATA, encoding="utf-8"))
        fig_speedup(d); fig_phases(d); fig_timeline(d); fig_sizes(d); fig_strategies(d)
        slide_speedup(d)
    else:
        print("results.json missing; only diagrams were built")
