// Helpers for the report builder: styled paragraphs, figures, tables, and ordered figure/table/reference registries.
const fs = require("fs");
const path = require("path");
const {
  Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, BorderStyle, HeadingLevel,
} = require("docx");

const ROOT = path.resolve(__dirname, "..");
const FIG = path.join(ROOT, "deliverables", "figures");
const FONT = "Times New Roman";
const SZ = 20; // 10 pt
const CW = 9638; // content width (A4, 2 cm margins) in DXA

const fm = (x, n = 2) => x.toFixed(n).replace(".", ",");
const pc = (x) => Math.round(x * 100);

// ---------------------------------------------------------------- registries (numbers assigned in order of appearance)
function Registry(keys, label) {
  const order = keys;
  let next = 0;
  return {
    no: (k) => {
      const i = order.indexOf(k);
      if (i < 0) throw new Error(`${label}: unknown key ${k}`);
      return i + 1;
    },
    ref: (k) => `${label} ${order.indexOf(k) + 1}`,
    claim: (k) => {
      next += 1;
      if (order[next - 1] !== k) throw new Error(`${label}: '${k}' used out of order (expected '${order[next - 1]}' at position ${next})`);
      return next;
    },
    done: () => { if (next !== order.length) throw new Error(`${label}: ${order.length - next} entries never used`); },
  };
}

const refDefs = {};
const refOrder = [];
function defRefs(map) { Object.assign(refDefs, map); }
function c(...keys) {
  return keys.map((k) => {
    if (!refDefs[k]) throw new Error("unknown reference " + k);
    if (!refOrder.includes(k)) refOrder.push(k);
    return `[${refOrder.indexOf(k) + 1}]`;
  }).join(", ");
}

// ---------------------------------------------------------------- text
const run = (text, o = {}) => new TextRun({ text, font: FONT, size: SZ, ...o });
function runs(text, base = {}) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map((t) => {
    if (t.startsWith("**")) return run(t.slice(2, -2), { ...base, bold: true });
    if (t.startsWith("*")) return run(t.slice(1, -1), { ...base, italics: true });
    return run(t, base);
  });
}
const P = (text, o = {}) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 80, line: 252 }, ...o, children: Array.isArray(text) ? text : runs(text) });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run(t, { bold: true, allCaps: true })] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [run(t, { bold: true })] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [run(t, { bold: true, italics: true })] });
const B = (text) => new Paragraph({ numbering: { reference: "bul", level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 40, line: 252 }, children: runs(text) });
const EQ = (text) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 40, after: 100 }, children: [run(text, { italics: true })] });

// ---------------------------------------------------------------- figures
function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
let FIGS, TABS;
function init(figKeys, tabKeys) { FIGS = Registry(figKeys, "Figura"); TABS = Registry(tabKeys, "Tabela"); }
const F = (k) => FIGS.ref(k);
const FN = (k) => FIGS.no(k);
const TN = (k) => TABS.no(k);
const T = (k) => TABS.ref(k);

function imgRun(file, widthIn, n, caption) {
  const full = path.join(FIG, file);
  const { w, h } = pngSize(full);
  const wpx = Math.round(widthIn * 96), hpx = Math.round((wpx * h) / w);
  return new ImageRun({ type: "png", data: fs.readFileSync(full), transformation: { width: wpx, height: hpx },
    altText: { title: `Figura ${n}`, description: caption, name: file } });
}
function Fig(key, file, widthIn, caption) {
  const n = FIGS.claim(key);
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 60, after: 40 }, children: [imgRun(file, widthIn, n, caption)] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 140 }, children: [run(`Figura ${n}. `, { bold: true }), ...runs(caption)] }),
  ];
}

const thin = { style: BorderStyle.SINGLE, size: 4, color: "9CA3AF" };
const borders = { top: thin, bottom: thin, left: thin, right: thin };
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders = { top: none, bottom: none, left: none, right: none };

function FigRow(items) {
  const w = Math.floor(CW / items.length);
  const cells = items.map((it) => {
    const n = FIGS.claim(it.key);
    return new TableCell({
      width: { size: w, type: WidthType.DXA }, borders: noBorders, margins: { top: 0, bottom: 0, left: 60, right: 60 },
      children: [
        new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 40, after: 40 }, children: [imgRun(it.file, it.width, n, it.caption)] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [run(`Figura ${n}. `, { bold: true }), ...runs(it.caption)] }),
      ],
    });
  });
  return [
    new Table({ width: { size: w * items.length, type: WidthType.DXA }, columnWidths: items.map(() => w), rows: [new TableRow({ cantSplit: true, children: cells })] }),
    new Paragraph({ spacing: { after: 80 }, children: [] }),
  ];
}

// ---------------------------------------------------------------- tables / boxes
function cell(text, w, o = {}) {
  return new TableCell({
    width: { size: w, type: WidthType.DXA }, borders, margins: { top: 40, bottom: 40, left: 80, right: 80 },
    shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: "auto" } : undefined,
    children: [new Paragraph({ alignment: o.align || AlignmentType.LEFT, children: runs(String(text), o.bold ? { bold: true } : {}) })],
  });
}
const L = AlignmentType.LEFT, CN = AlignmentType.CENTER;
function Tab(key, caption, head, rows, widths, aligns) {
  const n = TABS.claim(key);
  const total = widths.reduce((a, b) => a + b, 0);
  aligns = aligns || widths.map(() => L);
  return [
    new Paragraph({ keepNext: true, spacing: { before: 80, after: 60 }, children: [run(`Tabela ${n}. `, { bold: true }), ...runs(caption)] }),
    new Table({
      width: { size: total, type: WidthType.DXA }, columnWidths: widths,
      rows: [
        new TableRow({ tableHeader: true, cantSplit: true, children: head.map((h, i) => cell(h, widths[i], { fill: "E5E7EB", bold: true, align: aligns[i] })) }),
        ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((x, i) => cell(x, widths[i], { align: aligns[i] })) })),
      ],
    }),
    new Paragraph({ spacing: { after: 100 }, children: [] }),
  ];
}
function Box(title, lines, mono = false) {
  const inner = [
    ...(title ? [new Paragraph({ spacing: { after: 40 }, children: [run(title, { bold: true })] })] : []),
    ...lines.map((l) => new Paragraph({ spacing: { after: 20, line: 240 }, indent: { left: 200 }, children: mono ? [run(l)] : runs(l) })),
  ];
  return [
    new Table({
      width: { size: CW, type: WidthType.DXA }, columnWidths: [CW],
      rows: [new TableRow({ cantSplit: false, children: [new TableCell({ width: { size: CW, type: WidthType.DXA }, borders,
        shading: { fill: "F3F4F6", type: ShadingType.CLEAR, color: "auto" }, margins: { top: 80, bottom: 80, left: 140, right: 140 }, children: inner })] })],
    }),
    new Paragraph({ spacing: { after: 100 }, children: [] }),
  ];
}

module.exports = { ROOT, FIG, FONT, SZ, CW, fm, pc, run, runs, P, H1, H2, H3, B, EQ, Fig, FigRow, Tab, Box, L, CN, init, F, T, FN, TN, FIGS: () => FIGS, TABS: () => TABS, defRefs, c, refOrder, refDefs, Registry };
