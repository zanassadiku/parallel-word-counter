import pytest
from pwc.analysis import speedup, efficiency


def test_speedup_efficiency():
    assert speedup(10, 2.5) == 4
    assert efficiency(4, 8) == 0.5


def test_bad_input():
    with pytest.raises(ValueError):
        speedup(1, 0)
    with pytest.raises(ValueError):
        efficiency(2, 0)


def test_worker_stats():
    from pwc.analysis import worker_stats
    spans = [(0, 10, 0.0, 2.0), (1, 10, 2.0, 3.0), (2, 20, 0.0, 1.0)]
    st = worker_stats(spans)
    assert st["busy"] == {10: 3.0, 20: 1.0}
    assert st["imbalance"] == pytest.approx(3.0 / 2.0)
    assert st["utilization"] == pytest.approx(4.0 / (2 * 3.0))
    assert worker_stats([]) == {"busy": {}, "imbalance": 1.0, "utilization": 0.0}
