"""Collect all measurements used in the report and slides -> deliverables/data/results.json.

Usage:  python tools/run_experiments.py [e1 e2 e3 e4 e5]     (no argument = everything)

Method (important on laptops): the CPU's power/thermal state changes during a sustained run (a
fresh run can be ~2x faster than a throttled one), so
  * every experiment is INTERLEAVED (round r runs the baseline and every configuration once),
  * round 0 is a discarded WARM-UP, and
  * reported values are medians of the remaining rounds (min/max and every raw run are stored).
Modes never run concurrently. Run it in the foreground, plugged in, with other apps closed.
Set PWC_DATA to a folder outside OneDrive for the generated corpora.
"""
from __future__ import annotations

import json
import multiprocessing
import os
import platform
import statistics
import sys
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from pwc.analysis import fit_amdahl, worker_stats  # noqa: E402
from pwc.core import count_range, plan_chunks  # noqa: E402
from pwc.engine import run_parallel, run_sequential  # noqa: E402
from pwc.gen import generate_corpus  # noqa: E402

REPEATS = 5        # measured rounds for scalability and size experiments
REPEATS_SMALL = 3  # measured rounds for strategy / chunk experiments
DATA = os.environ.get("PWC_DATA", os.path.join(ROOT, "data"))
OUT = os.path.join(ROOT, "deliverables", "data")
PHASES = ("plan", "startup", "bootstrap", "map", "merge")
COOLDOWN = float(os.environ.get("PWC_COOLDOWN", "0"))  # idle seconds before each experiment (laptop cool-down)


def cool(label=""):
    if COOLDOWN > 0:
        print(f"  (cooling down {COOLDOWN:.0f}s {label})", flush=True)
        time.sleep(COOLDOWN)


def med(xs):
    return statistics.median(xs)


def ensure_corpus(mb: int) -> str:
    path = os.path.join(DATA, f"corpus_{mb}mb.txt")
    if not os.path.exists(path):
        generate_corpus(path, mb)
    return path


def bench(path, worker_counts, repeats, cpw=4, strategy="byte_range", log=None):
    """Interleaved benchmark with one discarded warm-up round (see module docstring)."""
    seq_runs = []
    par_runs = {p: [] for p in worker_counts}
    phases = {p: [] for p in worker_counts}
    reference = None
    for rep in range(repeats + 1):
        r = run_sequential(path)
        seq_runs.append(r.timings["total"])
        reference = reference or r.counts
        k = rep % len(worker_counts)
        for p in worker_counts[k:] + worker_counts[:k]:  # rotate the order each round
            rp = run_parallel(path, p, cpw, strategy)
            assert rp.counts == reference, f"parallel result differs from sequential (p={p})"
            par_runs[p].append(rp.timings["total"])
            phases[p].append(rp.timings)
    seq_runs = seq_runs[1:]
    t_seq = med(seq_runs)
    rows = []
    for p in worker_counts:
        runs, ph = par_runs[p][1:], phases[p][1:]
        t_par = med(runs)
        row = {"workers": p, "t_seq": t_seq, "t_par": t_par, "speedup": t_seq / t_par,
               "efficiency": t_seq / t_par / p, "t_par_min": min(runs), "t_par_max": max(runs),
               "seq_runs": seq_runs, "par_runs": runs}
        for k in PHASES:
            row[k] = med([t[k] for t in ph])
        rows.append(row)
        if log:
            log(row)
    return rows


def set_affinity(mask: int) -> None:
    """Pin this process (and the Pool workers it creates; Windows children inherit the mask)."""
    if sys.platform != "win32":
        return
    import ctypes
    k = ctypes.windll.kernel32
    k.GetCurrentProcess.restype = ctypes.c_void_p
    k.SetProcessAffinityMask.argtypes = [ctypes.c_void_p, ctypes.c_size_t]
    k.SetProcessAffinityMask(k.GetCurrentProcess(), mask)


E_CORES, P_CORES, ALL_CPUS = 0xFF0, 0x00F, 0xFFF  # i7-1255U: logical CPUs 0-3 = 2 P-cores (HT), 4-11 = 8 E-cores


def run_threads(path, workers, cpw=4):
    """Same chunks and counting code as the Pool version, but with threads (GIL demonstration)."""
    t0 = time.perf_counter()
    chunks = plan_chunks(path, workers * cpw)
    total = Counter()
    with ThreadPoolExecutor(max_workers=workers) as ex:
        for part in ex.map(lambda ch: count_range(path, ch.start, ch.end), chunks):
            total.update(part)
    return time.perf_counter() - t0, total


def main(selected: set[str]) -> None:
    os.makedirs(DATA, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    big = ensure_corpus(100)
    path_json = os.path.join(OUT, "results.json")
    res: dict = {}
    if os.path.exists(path_json):
        res = json.load(open(path_json, encoding="utf-8"))
    res["meta"] = {"python": platform.python_version(), "os": platform.platform(),
                   "logical_cpus": os.cpu_count(), "repeats": REPEATS, "repeats_small": REPEATS_SMALL,
                   "interleaved": True, "warmup_rounds": 1, "file_bytes": os.path.getsize(big),
                   "date": time.strftime("%Y-%m-%d")}

    def save():
        with open(path_json, "w", encoding="utf-8") as f:
            json.dump(res, f, indent=2)

    if "e1" in selected:
        cool()
        print("E1 scalability", flush=True)
        rows = bench(big, [1, 2, 4, 6, 8, 10, 12], REPEATS, log=lambda r: print(
            "  p=%2d  t=%.2f  speedup=%.2f  runs=%s" % (r["workers"], r["t_par"], r["speedup"],
                                                      [round(x, 1) for x in r["par_runs"]]), flush=True))
        res["scalability"] = rows
        res["amdahl_s"] = fit_amdahl([r["workers"] for r in rows], [r["speedup"] for r in rows])
        res["t_seq_100mb"] = rows[0]["t_seq"]
        print("  sequential runs:", [round(x, 1) for x in rows[0]["seq_runs"]], flush=True)
        save()

    if "e2" in selected:
        cool()
        print("E2 strategies", flush=True)
        names = ("byte_range", "parent_reads")
        runs = {n: [] for n in names}
        seq_t = []
        for rep in range(REPEATS_SMALL + 1):
            seq_t.append(run_sequential(big).timings["total"])
            for n in (names if rep % 2 == 0 else names[::-1]):
                runs[n].append(run_parallel(big, 8, 4, n).timings)
        res["strategies"] = {n: {k: med([t[k] for t in runs[n][1:]]) for k in PHASES + ("total",)} for n in names}
        res["strategies"]["sequential"] = {"total": med(seq_t[1:])}
        print({n: round(v["total"], 2) for n, v in res["strategies"].items()}, flush=True)
        save()

    if "e3" in selected:
        print("E3 sizes", flush=True)
        sizes = []
        for mb in (1, 4, 16, 64, 100):
            if mb >= 16:
                cool(f"before {mb} MB")
            row = bench(ensure_corpus(mb), [8], REPEATS)[0]
            sizes.append({"mb": mb, "t_seq": row["t_seq"], "t_par": row["t_par"], "speedup": row["speedup"]})
            print("  %3d MB  seq=%.2f par=%.2f speedup=%.2f" % (mb, row["t_seq"], row["t_par"], row["speedup"]), flush=True)
        res["sizes"] = sizes
        save()

    if "e4" in selected:
        cool()
        print("E4 chunks per worker", flush=True)
        cs = (1, 2, 4, 8, 16, 32)
        runs = {c: [] for c in cs}
        for rep in range(REPEATS_SMALL + 1):
            k = rep % len(cs)
            for c in cs[k:] + cs[:k]:
                r = run_parallel(big, 8, c, "byte_range")
                runs[c].append((r.timings["total"], worker_stats(r.spans)))
        res["cpw"] = [{"cpw": c, "total": med([t for t, _ in runs[c][1:]]),
                       "imbalance": med([s["imbalance"] for _, s in runs[c][1:]]),
                       "utilization": med([s["utilization"] for _, s in runs[c][1:]])} for c in cs]
        for x in res["cpw"]:
            print("  cpw=%2d total=%.2f imbalance=%.2f" % (x["cpw"], x["total"], x["imbalance"]), flush=True)
        save()

    if "e6" in selected:
        cool()
        print("E6 threads vs processes (pinned to the 8 E-cores)", flush=True)
        if "threads" in res and "pinned" not in res["threads"]:
            res["threads_unpinned"] = res.pop("threads")
        set_affinity(E_CORES)
        f32 = ensure_corpus(32)
        ps = (1, 2, 4, 8)
        confs = [("threads", p) for p in ps] + [("procs", p) for p in ps]
        runs = {c: [] for c in confs}
        seq_t = []
        ref = None
        for rep in range(REPEATS_SMALL + 1):
            r = run_sequential(f32)
            seq_t.append(r.timings["total"])
            ref = ref or r.counts
            k = rep % len(confs)
            for kind, p in confs[k:] + confs[:k]:
                if kind == "threads":
                    t, counts = run_threads(f32, p)
                else:
                    rr = run_parallel(f32, p, 4, "byte_range")
                    t, counts = rr.timings["total"], rr.counts
                assert counts == ref
                runs[(kind, p)].append(t)
        t_seq = med(seq_t[1:])
        set_affinity(ALL_CPUS)
        res["threads"] = {"pinned": "E-cores", "t_seq": t_seq, "rows": [
            {"kind": k, "p": p, "t": med(v[1:]), "speedup": t_seq / med(v[1:]), "runs": v[1:]} for (k, p), v in runs.items()]}
        for x in res["threads"]["rows"]:
            print("  %-7s p=%d t=%.2f speedup=%.2f" % (x["kind"], x["p"], x["t"], x["speedup"]), flush=True)
        save()

    if "e7" in selected:
        cool()
        print("E7 vocabulary size vs merge cost", flush=True)
        out = []
        for v in (1000, 5000, 50000, 200000):
            path = os.path.join(DATA, f"corpus_v{v}_32mb.txt")
            if not os.path.exists(path):
                generate_corpus(path, 32, vocab=v, seed=7)
            row = bench(path, [8], REPEATS_SMALL)[0]
            distinct = len(run_sequential(path).counts)
            out.append({"vocab": v, "distinct": distinct, "t_seq": row["t_seq"], "t_par": row["t_par"],
                        "merge": row["merge"], "speedup": row["speedup"]})
            print("  V=%d distinct=%d merge=%.3f speedup=%.2f" % (v, distinct, row["merge"], row["speedup"]), flush=True)
        res["vocab"] = out
        save()

    if "e8" in selected:
        cool()
        print("E8 core types (per-CPU speed, E-only and P-only scaling)", flush=True)
        f16, f32 = ensure_corpus(16), ensure_corpus(32)
        speeds = []
        for cpu in range(12):
            set_affinity(1 << cpu)
            count_range(f16, 0, os.path.getsize(f16))  # warm
            ts = []
            for _ in range(3):
                t0 = time.perf_counter(); count_range(f16, 0, os.path.getsize(f16)); ts.append(time.perf_counter() - t0)
            speeds.append({"cpu": cpu, "t": med(ts)})
            print("  cpu %2d  %.2f s" % (cpu, speeds[-1]["t"]), flush=True)
        aff = {"cpu_speeds": speeds}
        for name, mask, ps in (("E", E_CORES, [1, 2, 4, 8]), ("P", P_CORES, [1, 2, 4])):
            set_affinity(mask)
            rows = bench(f32, ps, REPEATS_SMALL)
            aff[name] = [{k: v for k, v in r.items() if k not in ("seq_runs", "par_runs")} for r in rows]
            for r in rows:
                print("  %s-cores p=%d t=%.2f speedup=%.2f" % (name, r["workers"], r["t_par"], r["speedup"]), flush=True)
        set_affinity(ALL_CPUS)
        res["affinity"] = aff
        save()

    if "e5" in selected:
        cool()
        print("E5 timeline + correctness", flush=True)
        run_parallel(big, 8, 4, "byte_range")  # warm-up
        r = run_parallel(big, 8, 4, "byte_range")
        res["timeline"] = {"spans": [list(s) for s in r.spans], "timings": r.timings,
                           "stats": {k: v for k, v in worker_stats(r.spans).items() if k != "busy"}}
        seq = run_sequential(big)
        res["correct"] = bool(seq.counts == r.counts)
        res["words_total"] = sum(seq.counts.values())
        res["words_distinct"] = len(seq.counts)
        res["rank_freq"] = sorted(seq.counts.values(), reverse=True)
        print("  correct =", res["correct"], flush=True)
        save()


if __name__ == "__main__":
    multiprocessing.freeze_support()
    args = {a.lower() for a in sys.argv[1:]} or {"e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8"}
    main(args)
