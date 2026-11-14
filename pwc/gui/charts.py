"""Qt widget that embeds a matplotlib Figure."""
from __future__ import annotations

import PySide6  # noqa: F401  (import first so matplotlib picks the PySide6 binding)
from matplotlib.backends.backend_qtagg import FigureCanvasQTAgg
from PySide6.QtCore import Qt
from PySide6.QtWidgets import QLabel, QVBoxLayout, QWidget


class FigureView(QWidget):
    def __init__(self, placeholder: str = "No data yet", parent=None):
        super().__init__(parent)
        self._layout = QVBoxLayout(self)
        self._layout.setContentsMargins(0, 0, 0, 0)
        self.figure = None
        self._show(self._placeholder(placeholder))

    @staticmethod
    def _placeholder(text: str) -> QLabel:
        label = QLabel(text)
        label.setAlignment(Qt.AlignCenter)
        label.setObjectName("placeholder")
        return label

    def _show(self, widget: QWidget) -> None:
        while self._layout.count():
            item = self._layout.takeAt(0)
            w = item.widget()
            if w is not None:
                w.setParent(None)
                w.deleteLater()
        self._layout.addWidget(widget)

    def set_figure(self, fig) -> None:
        self.figure = fig
        self._show(FigureCanvasQTAgg(fig))
