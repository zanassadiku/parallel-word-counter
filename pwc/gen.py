"""Synthetic corpus generator (module A): Zipf-distributed vocabulary."""
from __future__ import annotations

import numpy as np

_LETTERS = "abcdefghijklmnopqrstuvwxyz"


def _make_vocab(size: int, rng: np.random.Generator) -> list[str]:
    words, seen = [], set()
    while len(words) < size:
        length = int(rng.integers(3, 10))
        w = "".join(rng.choice(list(_LETTERS), length))
        if w not in seen:
            seen.add(w)
            words.append(w)
    return words


def generate_corpus(path: str, size_mb: float, vocab: int = 5000, seed: int = 0) -> int:
    """Write ~``size_mb`` MiB of text to ``path``; return the bytes written.

    Word ``k`` (rank k+1) is drawn with probability proportional to 1/(k+1),
    which mimics natural language. Output is deterministic for a given seed.
    """
    rng = np.random.default_rng(seed)
    words = _make_vocab(vocab, rng)
    probs = 1.0 / np.arange(1, vocab + 1)
    probs /= probs.sum()
    target = int(size_mb * 1024 * 1024)
    written = 0
    batch = 50_000
    with open(path, "wb") as f:
        while written < target:
            idx = rng.choice(vocab, size=batch, p=probs)
            toks = [words[i] for i in idx]
            lines = [" ".join(toks[i:i + 12]) for i in range(0, batch, 12)]
            data = ("\n".join(lines) + "\n").encode("utf-8")
            f.write(data)
            written += len(data)
    return written
