"""The three tabs of the main window: Run, Results, Timeline."""
from __future__ import annotations

import csv
import os

from PySide6.QtCore import Qt, Signal
from PySide6.QtWidgets import (
    QAbstractItemView, QComboBox, QFileDialog, QFormLayout, QGroupBox, QHBoxLayout,
    QHeaderView, QInputDialog, QLabel, QLineEdit, QProgressBar, QPushButton, QScrollArea,
    QSpinBox, QTableWidget, QTableWidgetItem, QVBoxLayout, QWidget,
)

from ..analysis import worker_stats
from ..plots import timeline_figure
from .charts import FigureView
from .worker import compare_task, gen_task

CPUS = os.cpu_count() or 2
STRATEGY_LABELS = {
    "byte_range": "Byte-range workers (workers read the file)",
    "parent_reads": "Parent reads & pickles chunks (baseline)",
}


def _spin(lo, hi, value):
    s = QSpinBox()
    s.setRange(lo, hi)
    s.setValue(value)
    return s


def _table(headers):
    t = QTableWidget(0, len(headers))
    t.setHorizontalHeaderLabels(headers)
    t.setEditTriggers(QAbstractItemView.NoEditTriggers)
    t.setAlternatingRowColors(True)
    t.verticalHeader().setVisible(False)
    t.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
    return t


def _item(text, align_right=True):
    it = QTableWidgetItem(str(text))
    if align_right:
        it.setTextAlignment(Qt.AlignRight | Qt.AlignVCenter)
    return it


# --------------------------------------------------------------------------
class RunTab(QWidget):
    """Pick a file, set parallel parameters, run sequential vs parallel."""

    compared = Signal(object, object)  # (sequential Result, parallel Result)

    def __init__(self, host):
        super().__init__()
        self.host = host
        self._bars: dict[int, tuple[QLabel, QProgressBar]] = {}
        lay = QVBoxLayout(self)

        box = QGroupBox("Input file")
        row = QHBoxLayout(box)
        self.path = QLineEdit()
        self.path.setPlaceholderText("Choose a text file, or generate a synthetic corpus…")
        self.browse_btn = QPushButton("Browse…")
        self.gen_btn = QPushButton("Generate corpus…")
        row.addWidget(self.path, 1)
        row.addWidget(self.browse_btn)
        row.addWidget(self.gen_btn)
        lay.addWidget(box)

        box = QGroupBox("Parallel settings")
        form = QFormLayout(box)
        self.workers = _spin(1, 64, min(CPUS, 8))
        self.cpw = _spin(1, 64, 4)
        self.strategy = QComboBox()
        for key, label in STRATEGY_LABELS.items():
            self.strategy.addItem(label, key)
        form.addRow(f"Workers (this machine has {CPUS} logical CPUs)", self.workers)
        form.addRow("Chunks per worker", self.cpw)
        form.addRow("Data-passing strategy", self.strategy)
        lay.addWidget(box)

        row = QHBoxLayout()
        self.run_btn = QPushButton("Run comparison")
        self.run_btn.setObjectName("primary")
        self.cancel_btn = QPushButton("Cancel")
        self.cancel_btn.setEnabled(False)
        row.addWidget(self.run_btn)
        row.addWidget(self.cancel_btn)
        row.addStretch(1)
        lay.addLayout(row)

        self.status = QLabel("Ready.")
        self.error = QLabel("")
        self.error.setObjectName("error")
        self.error.setWordWrap(True)
        self.overall = QProgressBar()
        self.overall.setFormat("%v / %m chunks")
        lay.addWidget(self.status)
        lay.addWidget(self.overall)
        lay.addWidget(self.error)

        box = QGroupBox("Workers (chunks completed per process)")
        outer = QVBoxLayout(box)
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        inner = QWidget()
        self._worker_lay = QVBoxLayout(inner)
        self._worker_lay.setAlignment(Qt.AlignTop)
        scroll.setWidget(inner)
        outer.addWidget(scroll)
        lay.addWidget(box, 1)

        self.browse_btn.clicked.connect(self._browse)
        self.gen_btn.clicked.connect(self._generate)
        self.run_btn.clicked.connect(self.start)
        self.cancel_btn.clicked.connect(host.cancel_task)

    # -- public ---------------------------------------------------------
    def params(self) -> dict | None:
        path = self.path.text().strip()
        if not os.path.isfile(path):
            self.set_error("Choose an existing text file first (or generate a corpus).")
            return None
        self.set_error("")
        return {"path": path, "workers": self.workers.value(), "cpw": self.cpw.value(),
                "strategy": self.strategy.currentData()}

    def set_error(self, msg: str) -> None:
        self.error.setText(msg)

    def set_busy(self, busy: bool) -> None:
        for w in (self.run_btn, self.browse_btn, self.gen_btn, self.path, self.workers,
                  self.cpw, self.strategy):
            w.setEnabled(not busy)
        self.cancel_btn.setEnabled(busy)

    def start(self) -> None:
        p = self.params()
        if p is None:
            return
        self._clear_workers()
        self.overall.setRange(0, 1)
        self.overall.setValue(0)
        fn = compare_task(p["path"], p["workers"], p["cpw"], p["strategy"])
        self.host.start_task(fn, self.on_progress, lambda res: self.compared.emit(*res))

    def on_progress(self, msg) -> None:
        kind, payload = msg
        if kind == "phase":
            labels = {"sequential": "Running single-process baseline…",
                      "parallel": "Running parallel (multiprocessing.Pool)…",
                      "generate": "Generating corpus…"}
            self.status.setText(labels.get(payload, payload))
            if payload == "parallel":
                self._clear_workers()
            self.overall.setRange(0, 0 if payload == "generate" else 1)
            return
        e = payload
        self.overall.setRange(0, e.total)
        self.overall.setValue(e.done)
        if kind == "par":
            self._bump_worker(e.pid, e.total)

    # -- internals ------------------------------------------------------
    def _clear_workers(self) -> None:
        self._bars.clear()
        while self._worker_lay.count():
            w = self._worker_lay.takeAt(0).widget()
            if w is not None:
                w.setParent(None)
                w.deleteLater()

    def _bump_worker(self, pid: int, total: int) -> None:
        if pid not in self._bars:
            holder = QWidget()
            h = QHBoxLayout(holder)
            h.setContentsMargins(0, 0, 0, 0)
            label = QLabel(f"worker {len(self._bars) + 1}  (pid {pid})")
            label.setMinimumWidth(170)
            bar = QProgressBar()
            bar.setFormat("%v chunks")
            bar.setRange(0, total)
            bar.setValue(0)
            h.addWidget(label)
            h.addWidget(bar, 1)
            self._worker_lay.addWidget(holder)
            self._bars[pid] = (label, bar)
        _label, bar = self._bars[pid]
        bar.setRange(0, total)
        bar.setValue(bar.value() + 1)

    def _browse(self) -> None:
        start = os.path.abspath("data") if os.path.isdir("data") else ""
        path, _ = QFileDialog.getOpenFileName(self, "Choose a text file", start,
                                              "Text files (*.txt *.csv *.log *.md);;All files (*)")
        if path:
            self.path.setText(path)

    def _generate(self) -> None:
        mb, ok = QInputDialog.getDouble(self, "Generate corpus", "Size in MB:", 100, 1, 5000, 0)
        if not ok:
            return
        start = os.path.abspath("data") if os.path.isdir("data") else ""
        path, _ = QFileDialog.getSaveFileName(self, "Save corpus as",
                                              os.path.join(start, f"corpus_{int(mb)}mb.txt"),
                                              "Text files (*.txt)")
        if not path:
            return
        self._clear_workers()
        self.host.start_task(gen_task(path, mb), self.on_progress,
                             lambda p: (self.path.setText(p), self.status.setText(
                                 f"Generated {os.path.getsize(p) / 1e6:.1f} MB.")))


# --------------------------------------------------------------------------
class ResultsTab(QWidget):
    def __init__(self):
        super().__init__()
        self._counts = None
        lay = QVBoxLayout(self)
        self.summary = QLabel("Run a comparison to see results.")
        self.summary.setTextFormat(Qt.RichText)
        self.summary.setWordWrap(True)
        lay.addWidget(self.summary)
        row = QHBoxLayout()
        row.addWidget(QLabel("Top N words:"))
        self.top_n = _spin(5, 1000, 20)
        self.export_btn = QPushButton("Export counts to CSV…")
        self.export_btn.setEnabled(False)
        row.addWidget(self.top_n)
        row.addStretch(1)
        row.addWidget(self.export_btn)
        lay.addLayout(row)
        self.table = _table(["Rank", "Word", "Count", "Share"])
        lay.addWidget(self.table, 1)
        self.top_n.valueChanged.connect(self._fill)
        self.export_btn.clicked.connect(self._export)

    def show_results(self, seq, par) -> None:
        same = seq.counts == par.counts
        s = seq.timings["total"] / par.timings["total"]
        t = par.timings
        badge = ('<span style="color:#1b7f3b"><b>✔ Parallel and sequential counts are identical</b></span>'
                 if same else '<span style="color:#b3261e"><b>✘ MISMATCH between runs</b></span>')
        self.summary.setText(
            f"<table cellpadding=4>"
            f"<tr><td><b>Sequential</b></td><td>{seq.timings['total']:.3f} s</td>"
            f"<td>1 process</td></tr>"
            f"<tr><td><b>Parallel</b></td><td>{t['total']:.3f} s</td>"
            f"<td>{par.workers} workers, {par.n_chunks} chunks, {par.strategy}</td></tr>"
            f"<tr><td><b>Speedup</b></td><td>{s:.2f}×</td>"
            f"<td>efficiency {s / par.workers:.0%}</td></tr></table>"
            f"<p>Parallel phases: plan {t['plan']:.3f}s · pool startup {t['startup']:.3f}s · "
            f"map {t['map']:.3f}s · merge {t['merge']:.3f}s</p>"
            f"<p>{sum(par.counts.values()):,} words, {len(par.counts):,} distinct. {badge}</p>")
        self._counts = par.counts
        self.export_btn.setEnabled(True)
        self._fill()

    def _fill(self) -> None:
        if self._counts is None:
            return
        total = sum(self._counts.values())
        top = self._counts.most_common(self.top_n.value())
        self.table.setRowCount(len(top))
        for i, (w, n) in enumerate(top):
            self.table.setItem(i, 0, _item(i + 1))
            self.table.setItem(i, 1, _item(w, False))
            self.table.setItem(i, 2, _item(f"{n:,}"))
            self.table.setItem(i, 3, _item(f"{n / total:.2%}"))

    def _export(self) -> None:
        path, _ = QFileDialog.getSaveFileName(self, "Export counts", "word_counts.csv", "CSV (*.csv)")
        if not path:
            return
        with open(path, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["word", "count"])
            w.writerows(self._counts.most_common())


# --------------------------------------------------------------------------
class TimelineTab(QWidget):
    def __init__(self):
        super().__init__()
        lay = QVBoxLayout(self)
        self.info = QLabel("Run a comparison to see the per-worker timeline.")
        self.info.setWordWrap(True)
        self.chart = FigureView("No parallel run yet")
        lay.addWidget(self.info)
        lay.addWidget(self.chart, 1)

    def show_run(self, par) -> None:
        st = worker_stats(par.spans)
        self.info.setText(
            f"Each row is one worker process, each bar one chunk. "
            f"Load imbalance (max/mean busy time): {st['imbalance']:.2f} · "
            f"worker utilization during map phase: {st['utilization']:.0%}. "
            f"Gaps are idle time (waiting for tasks or the parent).")
        self.chart.set_figure(timeline_figure(par))
