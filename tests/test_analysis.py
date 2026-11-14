import pytest
from pwc.analysis import speedup, efficiency, amdahl_speedup, fit_amdahl, amdahl_limit


def test_speedup_efficiency():
    assert speedup(10, 2.5) == 4
    assert efficiency(4, 8) == 0.5


def test_amdahl_formula():
    assert amdahl_speedup(0.0, 8) == pytest.approx(8)
    assert amdahl_speedup(1.0, 8) == pytest.approx(1)
    assert amdahl_speedup(0.1, 4) == pytest.approx(1 / (0.1 + 0.9 / 4))


@pytest.mark.parametrize("s", [0.0, 0.05, 0.2, 0.5])
def test_fit_recovers_known_serial_fraction(s):
    ps = [1, 2, 3, 4, 6, 8]
    sp = [amdahl_speedup(s, p) for p in ps]
    assert fit_amdahl(ps, sp) == pytest.approx(s, abs=1e-3)


def test_fit_with_noise_is_close():
    ps = [1, 2, 4, 8]
    noise = [1.0, 1.02, 0.97, 1.03]
    sp = [amdahl_speedup(0.1, p) * n for p, n in zip(ps, noise)]
    assert abs(fit_amdahl(ps, sp) - 0.1) < 0.05


def test_limit():
    assert amdahl_limit(0.25) == 4
    assert amdahl_limit(0) == float("inf")


def test_bad_input():
    with pytest.raises(ValueError):
        fit_amdahl([1, 2], [1.0])
    with pytest.raises(ValueError):
        speedup(1, 0)


def test_worker_stats():
    from pwc.analysis import worker_stats
    spans = [(0, 10, 0.0, 2.0), (1, 10, 2.0, 3.0), (2, 20, 0.0, 1.0)]
    st = worker_stats(spans)
    assert st["busy"] == {10: 3.0, 20: 1.0}
    assert st["imbalance"] == pytest.approx(3.0 / 2.0)
    assert st["utilization"] == pytest.approx(4.0 / (2 * 3.0))
    assert worker_stats([]) == {"busy": {}, "imbalance": 1.0, "utilization": 0.0}
