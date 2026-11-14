import os
from pwc.gen import generate_corpus
from pwc.core import count_bytes


def test_size_reached(tmp_path):
    p = str(tmp_path / "c.txt")
    n = generate_corpus(p, 1, vocab=500, seed=1)
    assert os.path.getsize(p) == n
    assert n >= 1_000_000


def test_deterministic(tmp_path):
    a, b = str(tmp_path / "a.txt"), str(tmp_path / "b.txt")
    generate_corpus(a, 0.2, seed=5)
    generate_corpus(b, 0.2, seed=5)
    assert open(a, "rb").read() == open(b, "rb").read()


def test_zipf_skew(tmp_path):
    p = str(tmp_path / "c.txt")
    generate_corpus(p, 0.5, vocab=1000, seed=2)
    counts = sorted(count_bytes(open(p, "rb").read()).values(), reverse=True)
    assert counts[0] > 10 * counts[len(counts) // 2]
