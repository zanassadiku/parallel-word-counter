"""Chunk planning and word counting primitives (module A).

Design notes
------------
* The parent process only computes *byte offsets*. Workers open the file and read
  their own range, so almost nothing is pickled on the way in.
* Every internal boundary is moved forward to the next ASCII whitespace byte. A
  word (a run of non-whitespace) can therefore never straddle two chunks, and
  because UTF-8 continuation bytes are never ASCII, a multi-byte character can't
  be split either.
"""
from __future__ import annotations

import os
import re
from collections import Counter
from dataclasses import dataclass

_WS = b" \t\n\r\x0b\x0c"
_READ_BLOCK = 64 * 1024
COUNT_BLOCK = 64 * 1024  # streaming read size inside count_range (cache-friendly; ~2x faster than >=256 KiB)
# letters/digits (unicode aware), optionally joined by apostrophes: cat's, don't
_WORD = re.compile(r"[^\W_]+(?:'[^\W_]+)*")


@dataclass(frozen=True)
class Chunk:
    id: int
    start: int
    end: int

    @property
    def size(self) -> int:
        return self.end - self.start


def count_bytes(data: bytes) -> Counter:
    """Count lower-cased words in a bytes buffer."""
    text = data.decode("utf-8", errors="replace").lower()
    return Counter(_WORD.findall(text))


def count_range(path: str, start: int, end: int, block: int = COUNT_BLOCK) -> Counter:
    """Count words in ``path[start:end]``, streaming in ``block``-byte reads.

    Streaming keeps the working set small and cache-friendly (a 16 MB decode
    builds multi-million-element lists and runs measurably slower), and it
    makes the sequential baseline and the workers run the *same* inner loop.
    A trailing partial word is carried over to the next block.
    """
    total: Counter = Counter()
    tail = b""
    remaining = end - start
    with open(path, "rb") as f:
        f.seek(start)
        while remaining > 0:
            data = f.read(min(block, remaining))
            if not data:
                break
            remaining -= len(data)
            data = tail + data
            if remaining > 0:
                cut = max(data.rfind(bytes([w])) for w in _WS)
                if cut == -1:  # no whitespace yet: keep accumulating
                    tail = data
                    continue
                data, tail = data[:cut + 1], data[cut + 1:]
            else:
                tail = b""
            total.update(count_bytes(data))
    return total


def _next_whitespace(f, pos: int, size: int) -> int:
    """Offset of the first whitespace byte at or after ``pos`` (``size`` if none)."""
    f.seek(pos)
    offset = pos
    while offset < size:
        block = f.read(_READ_BLOCK)
        if not block:
            break
        for i, b in enumerate(block):
            if b in _WS:
                return offset + i
        offset += len(block)
    return size


def plan_chunks(path: str, n: int) -> list[Chunk]:
    """Split ``path`` into at most ``n`` contiguous, whitespace-aligned chunks."""
    if n < 1:
        raise ValueError("n must be >= 1")
    size = os.path.getsize(path)
    if size == 0:
        return []
    bounds = [0]
    with open(path, "rb") as f:
        for i in range(1, n):
            nominal = max(i * size // n, bounds[-1])
            b = _next_whitespace(f, nominal, size)
            if bounds[-1] < b < size:
                bounds.append(b)
    bounds.append(size)
    return [Chunk(i, s, e) for i, (s, e) in enumerate(zip(bounds, bounds[1:]))]
