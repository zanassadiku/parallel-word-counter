import threading
import pytest
from pwc.engine import run_sequential, run_parallel, EngineError, CancelledError
from pwc.gen import generate_corpus


@pytest.fixture(scope="module")
def corpus(tmp_path_factory):
    p = str(tmp_path_factory.mktemp("c") / "corpus.txt")
    generate_corpus(p, 2, vocab=800, seed=3)
    return p


@pytest.mark.parametrize("strategy", ["byte_range", "parent_reads"])
@pytest.mark.parametrize("workers", [1, 2, 4])
def test_parallel_equals_sequential(corpus, strategy, workers):
    seq = run_sequential(corpus)
    par = run_parallel(corpus, workers, chunks_per_worker=3, strategy=strategy)
    assert par.counts == seq.counts
    assert par.workers == workers
    assert par.strategy == strategy


def test_result_metadata(corpus):
    r = run_parallel(corpus, 2, chunks_per_worker=4)
    assert r.n_chunks == len(r.spans) >= 2
    for key in ("plan", "startup", "bootstrap", "map", "merge", "total"):
        assert r.timings[key] >= 0
    # bootstrap = time from pool creation until the first chunk starts (process spawn + imports)
    assert r.timings["bootstrap"] <= r.timings["map"] + r.timings["merge"]
    assert r.timings["total"] >= r.timings["map"]
    assert all(t1 >= t0 for (_cid, _pid, t0, t1) in r.spans)


def test_progress_callback_called_per_chunk(corpus):
    events = []
    r = run_parallel(corpus, 2, chunks_per_worker=3, on_progress=events.append)
    assert len(events) == r.n_chunks
    assert events[-1].done == events[-1].total == r.n_chunks


def test_sequential_progress(corpus):
    events = []
    run_sequential(corpus, on_progress=events.append)
    assert events and events[-1].done == events[-1].total


def test_errors(tmp_path, corpus):
    with pytest.raises(EngineError):
        run_parallel(str(tmp_path / "missing.txt"), 2)
    with pytest.raises(EngineError):
        run_parallel(corpus, 0)
    with pytest.raises(EngineError):
        run_parallel(corpus, 2, chunks_per_worker=0)
    with pytest.raises(EngineError):
        run_parallel(corpus, 2, strategy="nope")
    with pytest.raises(EngineError):
        run_sequential(str(tmp_path / "missing.txt"))


def test_empty_file(tmp_path):
    p = tmp_path / "e.txt"
    p.write_bytes(b"")
    r = run_parallel(str(p), 2)
    assert not r.counts and run_sequential(str(p)).counts == r.counts


def test_cancel(corpus):
    ev = threading.Event()
    ev.set()
    with pytest.raises(CancelledError):
        run_parallel(corpus, 2, cancel_event=ev)
