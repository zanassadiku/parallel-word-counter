"""Main window and entry point for the PySide6 GUI."""
from __future__ import annotations

import sys

from PySide6.QtWidgets import QApplication, QMainWindow, QTabWidget

from .tabs import AmdahlTab, BenchmarksTab, ResultsTab, RunTab, TimelineTab
from .worker import TaskThread

STYLE = """
QWidget { background: #f6f7f9; color: #1f2430; font-size: 13px; }
QGroupBox { border: 1px solid #d5d9e0; border-radius: 8px; margin-top: 12px; padding: 10px;
            background: #ffffff; font-weight: 600; }
QGroupBox::title { subcontrol-origin: margin; left: 12px; padding: 0 4px; }
QLineEdit, QSpinBox, QComboBox, QTableWidget { background: #ffffff; border: 1px solid #c9ced8;
            border-radius: 6px; padding: 4px; }
QTableWidget { alternate-background-color: #f1f3f8; gridline-color: #e3e6ee; }
QTableWidget::item:selected { background: #dcd9fb; color: #1f2430; }
QPushButton { background: #ffffff; border: 1px solid #c9ced8; border-radius: 6px; padding: 6px 14px; }
QPushButton:hover { background: #eef1f6; }
QPushButton:disabled { color: #9aa1af; }
QPushButton#primary { background: #4f46e5; color: white; border: none; font-weight: 600; }
QPushButton#primary:hover { background: #4338ca; }
QPushButton#primary:disabled { background: #b4b1f0; }
QProgressBar { border: 1px solid #c9ced8; border-radius: 6px; text-align: center; background: #fff; }
QProgressBar::chunk { background: #4f46e5; border-radius: 5px; }
QTabBar::tab { padding: 8px 18px; }
QTabBar::tab:selected { font-weight: 700; color: #4f46e5; }
QHeaderView::section { background: #eef1f6; border: none; padding: 5px; font-weight: 600; }
QLabel#error { color: #b3261e; }
QLabel#placeholder { color: #8a91a1; }
"""


class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Parallel Word Counter — multiprocessing.Pool vs single process")
        self.resize(1000, 760)
        self._thread: TaskThread | None = None

        self.tabs = QTabWidget()
        self.run_tab = RunTab(self)
        self.results_tab = ResultsTab()
        self.timeline_tab = TimelineTab()
        self.bench_tab = BenchmarksTab(self)
        self.amdahl_tab = AmdahlTab()
        for tab, name in ((self.run_tab, "Run"), (self.results_tab, "Results"),
                          (self.timeline_tab, "Timeline"), (self.bench_tab, "Benchmarks"),
                          (self.amdahl_tab, "Amdahl")):
            self.tabs.addTab(tab, name)
        self.setCentralWidget(self.tabs)

        self.run_tab.compared.connect(self._on_compared)
        self.bench_tab.benchmarked.connect(self._on_benchmarked)
        self.statusBar().showMessage("Ready")

    # -- task management (one background task at a time) -------------------
    def start_task(self, fn, on_progress, on_ok) -> None:
        if self._thread is not None:
            return
        self.run_tab.set_error("")
        t = TaskThread(fn, self)
        t.progress.connect(on_progress)
        t.finished_ok.connect(on_ok)
        t.failed.connect(self._on_failed)
        t.cancelled.connect(self._on_cancelled)
        t.finished.connect(self._on_thread_finished)
        self._thread = t
        self._set_busy(True)
        t.start()

    def cancel_task(self) -> None:
        if self._thread is not None:
            self._thread.cancel()
            self.statusBar().showMessage("Cancelling…")

    @property
    def is_busy(self) -> bool:
        """True from start_task() until the worker thread's ``finished`` signal was handled."""
        return self._thread is not None

    def wait_idle(self, timeout_ms: int = 60000) -> None:
        if self._thread is not None:
            self._thread.wait(timeout_ms)

    def _set_busy(self, busy: bool) -> None:
        self.run_tab.set_busy(busy)
        self.bench_tab.set_busy(busy)

    def _on_thread_finished(self) -> None:
        t, self._thread = self._thread, None
        self._set_busy(False)
        if t is not None:
            t.deleteLater()

    def _on_failed(self, msg: str) -> None:
        self.run_tab.set_error(msg)
        self.run_tab.status.setText("Failed.")
        self.bench_tab.status.setText(f"Failed: {msg}")
        self.statusBar().showMessage(f"Error: {msg}")

    def _on_cancelled(self) -> None:
        self.run_tab.status.setText("Cancelled.")
        self.bench_tab.status.setText("Cancelled.")
        self.statusBar().showMessage("Cancelled")

    def _on_compared(self, seq, par) -> None:
        self.results_tab.show_results(seq, par)
        self.timeline_tab.show_run(par)
        self.run_tab.status.setText("Done.")
        self.statusBar().showMessage(
            f"Sequential {seq.timings['total']:.2f}s vs parallel {par.timings['total']:.2f}s "
            f"({seq.timings['total'] / par.timings['total']:.2f}x)")
        self.tabs.setCurrentWidget(self.results_tab)

    def _on_benchmarked(self, rows) -> None:
        self.amdahl_tab.show_rows(rows)
        self.statusBar().showMessage("Benchmark complete")
        self.tabs.setCurrentWidget(self.amdahl_tab)

    def closeEvent(self, event) -> None:
        if self._thread is not None:
            self._thread.cancel()
            self._thread.wait(10000)
        super().closeEvent(event)


def run_gui() -> int:
    app = QApplication.instance() or QApplication(sys.argv)
    app.setStyle("Fusion")
    app.setStyleSheet(STYLE)
    win = MainWindow()
    win.show()
    return app.exec()
