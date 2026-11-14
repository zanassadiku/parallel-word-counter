import csv
import pytest
from pwc.bench import run_benchmark, write_csv
from pwc.cli import main
from pwc.gen import generate_corpus


@pytest.fixture(scope="module")
def corpus(tmp_path_factory):
    p = str(tmp_path_factory.mktemp("b") / "c.txt")
    generate_corpus(p, 1, vocab=300, seed=9)
    return p


def test_benchmark_rows(corpus, tmp_path):
    rows = run_benchmark(corpus, [1, 2], repeats=2, chunks_per_worker=2)
    assert [r["workers"] for r in rows] == [1, 2]
    for r in rows:
        for k in ("t_seq", "t_par", "speedup", "efficiency", "startup", "map", "merge",
                  "t_par_min", "t_par_max"):
            assert r[k] >= 0
        assert r["speedup"] == pytest.approx(r["t_seq"] / r["t_par"])
    out = tmp_path / "r.csv"
    write_csv(rows, str(out))
    assert len(list(csv.DictReader(open(out)))) == 2


def test_cli_count(corpus, capsys):
    assert main(["count", corpus, "--workers", "2", "--top", "3"]) == 0
    out = capsys.readouterr().out
    assert "sequential" in out.lower() and "speedup" in out.lower()
    assert "identical" in out.lower()


def test_cli_missing_file(tmp_path, capsys):
    assert main(["count", str(tmp_path / "nope.txt")]) == 2
    assert "not found" in capsys.readouterr().err.lower()


def test_cli_gen_and_bench(tmp_path, capsys):
    p = str(tmp_path / "g.txt")
    assert main(["gen", p, "--size-mb", "0.5"]) == 0
    out = tmp_path / "out"
    assert main(["bench", p, "--workers", "1,2", "--repeats", "1", "--out", str(out)]) == 0
    assert (out / "benchmark.csv").exists()
    assert (out / "speedup.png").exists()
