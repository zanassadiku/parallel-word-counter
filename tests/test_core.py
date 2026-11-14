import os
import pytest
from collections import Counter
from pwc.core import plan_chunks, count_bytes, count_range


def write(tmp_path, data: bytes):
    p = tmp_path / "f.txt"
    p.write_bytes(data)
    return str(p)


def test_chunks_cover_file_contiguously(tmp_path):
    data = b"alpha beta gamma delta " * 500
    p = write(tmp_path, data)
    chunks = plan_chunks(p, 7)
    assert chunks[0].start == 0
    assert chunks[-1].end == len(data)
    for a, b in zip(chunks, chunks[1:]):
        assert a.end == b.start
    assert [c.id for c in chunks] == list(range(len(chunks)))


def test_no_word_is_split(tmp_path):
    data = (b"supercalifragilistic extra ordinary " * 300)
    p = write(tmp_path, data)
    total = Counter()
    for c in plan_chunks(p, 13):
        total += count_range(p, c.start, c.end)
    assert total == count_bytes(data)


def test_tiny_file_and_n_larger_than_size(tmp_path):
    p = write(tmp_path, b"hi there")
    chunks = plan_chunks(p, 50)
    total = Counter()
    for c in chunks:
        total += count_range(p, c.start, c.end)
    assert total == Counter({"hi": 1, "there": 1})


def test_no_whitespace_single_chunk(tmp_path):
    p = write(tmp_path, b"x" * 1000)
    chunks = plan_chunks(p, 4)
    total = Counter()
    for c in chunks:
        total += count_range(p, c.start, c.end)
    assert total == Counter({"x" * 1000: 1})


def test_empty_file(tmp_path):
    p = write(tmp_path, b"")
    assert plan_chunks(p, 4) == []


def test_invalid_n(tmp_path):
    p = write(tmp_path, b"a b")
    with pytest.raises(ValueError):
        plan_chunks(p, 0)


def test_count_bytes_normalizes_case_and_punctuation():
    assert count_bytes(b"The the, THE! cat's cat.") == Counter({"the": 3, "cat's": 1, "cat": 1})


def test_utf8_multibyte_not_split(tmp_path):
    data = ("naïve café über " * 400).encode("utf-8")
    p = write(tmp_path, data)
    total = Counter()
    for c in plan_chunks(p, 9):
        total += count_range(p, c.start, c.end)
    assert total == count_bytes(data)


@pytest.mark.parametrize("block", [1, 7, 64, 100_000])
def test_count_range_streaming_blocks_match_whole(tmp_path, block):
    data = ("naïve café über the cat's mat, 42 times\n" * 200).encode("utf-8")
    p = write(tmp_path, data)
    # sub-range that starts/ends on word boundaries
    chunks = plan_chunks(p, 3)
    total = Counter()
    for c in chunks:
        total += count_range(p, c.start, c.end, block=block)
    assert total == count_bytes(data)
