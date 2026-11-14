import pytest
from pwc.cli import main
from pwc.gen import generate_corpus


@pytest.fixture(scope="module")
def corpus(tmp_path_factory):
    p = str(tmp_path_factory.mktemp("b") / "c.txt")
    generate_corpus(p, 1, vocab=300, seed=9)
    return p


def test_cli_count(corpus, capsys):
    assert main(["count", corpus, "--workers", "2", "--top", "3"]) == 0
    out = capsys.readouterr().out
    assert "sequential" in out.lower() and "speedup" in out.lower()
    assert "identical" in out.lower()


def test_cli_missing_file(tmp_path, capsys):
    assert main(["count", str(tmp_path / "nope.txt")]) == 2
    assert "not found" in capsys.readouterr().err.lower()


def test_cli_gen(tmp_path, capsys):
    p = tmp_path / "g.txt"
    assert main(["gen", str(p), "--size-mb", "0.5"]) == 0
    assert p.exists() and p.stat().st_size > 0


def test_cli_has_no_bench_command():
    with pytest.raises(SystemExit):
        main(["bench", "x.txt"])
