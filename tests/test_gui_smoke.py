import os

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")

import pytest

pytest.importorskip("PySide6")
pytest.importorskip("pytestqt")

from pwc.gen import generate_corpus
from pwc.gui.app import MainWindow
from pwc.gui.worker import TaskThread, compare_task


@pytest.fixture(scope="module")
def corpus(tmp_path_factory):
    p = str(tmp_path_factory.mktemp("g") / "c.txt")
    generate_corpus(p, 1, vocab=300, seed=4)
    return p


def test_thread_runs_engine_and_emits_identical_counts(qtbot, corpus):
    t = TaskThread(compare_task(corpus, 2, 2, "byte_range"))
    events = []
    t.progress.connect(events.append)
    with qtbot.waitSignal(t.finished_ok, timeout=60000) as blocker:
        t.start()
    seq, par = blocker.args[0]
    assert seq.counts == par.counts
    assert any(k == "par" for k, _ in events)
    t.wait()


def test_thread_reports_failure_for_missing_file(qtbot, tmp_path):
    t = TaskThread(compare_task(str(tmp_path / "nope.txt"), 2, 2, "byte_range"))
    with qtbot.waitSignal(t.failed, timeout=30000) as blocker:
        t.start()
    assert "not found" in blocker.args[0].lower()
    t.wait()


def test_thread_cancel(qtbot, corpus):
    t = TaskThread(compare_task(corpus, 2, 2, "byte_range"))
    t.cancel()
    with qtbot.waitSignal(t.cancelled, timeout=30000):
        t.start()
    t.wait()


def test_main_window_full_flow(qtbot, corpus):
    win = MainWindow()
    qtbot.addWidget(win)
    win.run_tab.path.setText(corpus)
    win.run_tab.workers.setValue(2)
    win.run_tab.cpw.setValue(2)
    with qtbot.waitSignal(win.run_tab.compared, timeout=60000):
        win.run_tab.start()
    qtbot.waitUntil(lambda: not win.is_busy, timeout=30000)  # runs the event loop
    assert "identical" in win.results_tab.summary.text()
    assert win.results_tab.table.rowCount() == 20
    assert win.timeline_tab.chart.figure is not None
    assert win.run_tab._bars  # per-worker bars were created

    win.bench_tab.workers.setText("1,2")
    win.bench_tab.repeats.setValue(1)
    with qtbot.waitSignal(win.bench_tab.benchmarked, timeout=120000):
        win.bench_tab.start()
    qtbot.waitUntil(lambda: not win.is_busy, timeout=30000)
    assert win.bench_tab.table.rowCount() == 2
    assert "serial fraction" in win.amdahl_tab.info.text()


def test_main_window_missing_file_shows_error(qtbot):
    win = MainWindow()
    qtbot.addWidget(win)
    win.run_tab.path.setText("does-not-exist.txt")
    win.run_tab.start()
    assert "existing text file" in win.run_tab.error.text()
