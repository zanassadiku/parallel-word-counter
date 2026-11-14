// Builds deliverables/Sllajdet_Parallel_Word_Counter.pptx  (Albanian, 9 slides ~ 5 minutes)
// Run: NODE_PATH=<folder with node_modules/pptxgenjs> node tools/build_slides.js
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const SKILL = "C:/Users/User/.claude/skills/synced/6739d4b1-bad2-4055-9efa-d171c2ffa890_3ac15968-5d79-490a-9fc3-db5a50eda517/pptx";
const { applyTheme } = require(SKILL + "/scripts/apply_theme.js");

const ROOT = path.resolve(__dirname, "..");
const FIG = path.join(ROOT, "deliverables", "figures");
const d = JSON.parse(fs.readFileSync(path.join(ROOT, "deliverables", "data", "results.json"), "utf8"));
const fm = (x, n = 2) => x.toFixed(n).replace(".", ",");

// ------------------------------------------------------------------ numbers from the data
const R = Object.fromEntries(d.scalability.map((r) => [r.workers, r]));
const best = d.scalability.reduce((a, b) => (b.speedup > a.speedup ? b : a));
const ovh = (r) => r.plan + r.startup + r.bootstrap + r.merge;
const tseq = R[1].t_seq;
const bootMin = Math.min(...d.scalability.map((r) => r.bootstrap));
const bootMax = Math.max(...d.scalability.map((r) => r.bootstrap));
const tFirst = Math.min(...d.timeline.spans.map((s) => s[2]));
const serMin = Math.round((ovh(R[8]) / tseq) * 100);
const serMax = Math.round((ovh(R[12]) / tseq) * 100);
const mb = d.meta.file_bytes / 1e6;
const cs = d.affinity.cpu_speeds;
const tP = cs.filter((x) => x.cpu < 4).reduce((a, x) => a + x.t, 0) / 4;
const tE = cs.filter((x) => x.cpu >= 4).reduce((a, x) => a + x.t, 0) / 8;
const ratio = tP / tE, cap = 2 + 8 * ratio;
const th8 = d.threads.rows.find((r) => r.kind === "threads" && r.p === 8).speedup;
const pr8 = d.threads.rows.find((r) => r.kind === "procs" && r.p === 8).speedup;

// ------------------------------------------------------------------ theme
const THEME = {
  name: "Parallel Word Counter", headFontFace: "Cambria", bodyFontFace: "Calibri",
  colors: { dk1: "1F2937", lt1: "FFFFFF", dk2: "1E1B4B", lt2: "F3F4F6", accent1: "4F46E5", accent2: "D97706",
    accent3: "0D9488", accent4: "DC2626", accent5: "15803D", accent6: "6B7280", hlink: "4F46E5", folHlink: "6B7280" },
};
const pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10 x 5.625 in
pres.title = "Numëruesi Paralel i Fjalëve";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

pres.defineSlideMaster({
  title: "CONTENT", background: { color: "FFFFFF" },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.3, w: 9.0, h: 0.8, fontSize: 30, bold: true,
      color: C.text2, align: "left", valign: "middle", margin: 0 }, text: "" } },
    { text: { text: "Numëruesi Paralel i Fjalëve", options: { x: 0.5, y: 5.2, w: 5, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
  ],
  slideNumber: { x: 9.0, y: 5.2, w: 0.5, h: 0.3, fontSize: 10, color: C.accent6, align: "right" },
});
pres.defineSlideMaster({
  title: "DARK", background: { color: "1E1B4B" },
  objects: [],
});

// ------------------------------------------------------------------ helpers
function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
function img(slide, file, x, y, w, name) {
  const full = path.join(FIG, file);
  const { w: iw, h: ih } = pngSize(full);
  const h = (w * ih) / iw;
  slide.addImage({ path: full, x, y, w, h, objectName: name || file, altText: name || file });
  return h;
}
const title = (slide, t) => slide.addText(t, { placeholder: "title" });
function card(slide, x, y, w, h, name) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: C.background2 },
    line: { color: C.background2, width: 0 }, objectName: name });
}
function dot(slide, x, y, dia, color, label, name) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: dia, h: dia, fill: { color }, line: { color, width: 0 }, objectName: name });
  slide.addText(label, { x, y, w: dia, h: dia, align: "center", valign: "middle", fontSize: 16, bold: true,
    color: C.background1, margin: 0, isTextBox: true, objectName: name + " text" });
}
const txt = (slide, t, o) => slide.addText(t, { isTextBox: true, margin: 0, color: C.text1, fontSize: 14, valign: "top", ...o });

// ------------------------------------------------------------------ slides
pres.addSection({ title: "Hyrje" });

// 1. Titulli
{
  const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Hyrje" });
  const cols = ["4F46E5", "D97706", "0D9488", "DB2777"];
  for (let i = 0; i < 8; i++) {
    s.addShape(pres.shapes.RECTANGLE, { x: 7.7, y: 0.9 + i * 0.5, w: 1.8, h: 0.42, fill: { color: cols[i % 4] },
      line: { color: cols[i % 4], width: 0 }, objectName: `Pjesa ${i + 1}` });
  }
  s.addText("Numëruesi Paralel i Fjalëve", { x: 0.6, y: 1.2, w: 6.8, h: 1.5, fontFace: "Cambria", fontSize: 40, bold: true,
    color: C.background1, valign: "top", margin: 0, isTextBox: true, objectName: "Titulli" });
  s.addText("Numërimi i frekuencave të fjalëve me multiprocessing.Pool dhe krahasimi me ekzekutimin me një proces", {
    x: 0.6, y: 2.85, w: 6.6, h: 1.0, fontSize: 18, color: "C7D2FE", valign: "top", margin: 0, isTextBox: true, objectName: "Nëntitulli" });
  s.addText("Programim i Avancuar · Konkurrenca dhe Paralelizmi", { x: 0.6, y: 4.3, w: 6.8, h: 0.35, fontSize: 14,
    color: C.background1, margin: 0, isTextBox: true, objectName: "Lënda" });
  s.addText("[Emri A] · [Emri B] · [Emri C]   |   11 nëntor 2026", { x: 0.6, y: 4.7, w: 6.8, h: 0.35, fontSize: 14,
    color: "C7D2FE", margin: 0, isTextBox: true, objectName: "Grupi" });
  s.addNotes("[~10 sekonda] Përshëndetje. Jemi grupi i tri anëtareve dhe do të paraqesim Numëruesin Paralel të Fjalëve: një aplikacion që numëron frekuencat e fjalëve në skedarë të mëdhenj me multiprocessing.Pool dhe e krahason kohën me ekzekutimin me një proces të vetëm.");
}

// 2. Problemi dhe objektivat
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Hyrje" });
  title(s, "Problemi dhe objektivat");
  const items = [
    ["Problemi", "Numërimi i fjalëve në skedarë të mëdhenj është i ngadalshëm me një proces të vetëm.", C.accent1],
    ["Pse procese?", "GIL-i lejon vetëm një fije të ekzekutojë kod Python; procesat e anashkalojnë këtë kufizim.", C.accent2],
    ["Objektivi", "Ndarje e saktë në pjesë, numërim paralel, krahasim i kohës dhe analizë sipas Amdahl-it.", C.accent3],
  ];
  items.forEach(([h, b, col], i) => {
    const x = 0.5 + i * 3.075;
    card(s, x, 1.4, 2.85, 2.95, `Karta ${i + 1}`);
    dot(s, x + 0.25, 1.65, 0.6, col, String(i + 1), `Numri ${i + 1}`);
    txt(s, h, { x: x + 0.25, y: 2.45, w: 2.4, h: 0.4, fontFace: "Cambria", fontSize: 20, bold: true, color: C.text2, objectName: `Titulli ${i + 1}` });
    txt(s, b, { x: x + 0.25, y: 2.95, w: 2.4, h: 1.3, fontSize: 16, objectName: `Teksti ${i + 1}` });
  });
  txt(s, `Skedari i testimit: ${fm(mb, 0)} MB · ${fm(d.words_total / 1e6, 1)} milionë fjalë · laptop me 12 fije logjike`, {
    x: 0.5, y: 4.6, w: 9, h: 0.4, color: C.accent6, objectName: "Konteksti" });
  s.addNotes("[~35 sekonda] Problemi: numërimi i fjalëve është i pavarur midis pjesëve të tekstit, pra shumë i përshtatshëm për paralelizëm. Në Python, GIL-i lejon vetëm një fije të ekzekutojë kod Python, prandaj përdorim procese. Objektivi ynë ishte një zgjidhje e saktë, e matur dhe e testuar: ndarje e saktë, numërim paralel, krahasim i kohës dhe analizë sipas ligjit të Amdahl-it.");
}

pres.addSection({ title: "Zgjidhja" });

// 3. Arkitektura
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Zgjidhja" });
  title(s, "Arkitektura: tri module, tri anëtare");
  const h = img(s, "s_arhitektura.png", 1.0, 1.25, 8.0, "Diagrama e arkitekturës");
  txt(s, "GUI dhe CLI thërrasin të njëjtat funksione, prandaj gjithçka testohet pa ndërfaqe.", {
    x: 0.5, y: 1.25 + h + 0.15, w: 9, h: 0.4, color: C.accent6, objectName: "Shënim" });
  s.addNotes("[~35 sekonda] Sistemi ka tri module, një për secilën nga ne: core për ndarjen dhe numërimin, engine për ekzekutuesin sekuencial dhe paralel, dhe analiza me benchmark-un. Ndërfaqja grafike dhe ajo e komandave thërrasin të njëjtat funksione, kështu që çdo gjë mund të testohet pa dritare. Kontrata midis moduleve është objekti Result.");
}

// 4. Ndarja e saktë
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Zgjidhja" });
  title(s, "Ndarja e saktë në pjesë");
  const h = img(s, "fig3_kufijte.png", 1.2, 1.2, 7.6, "Kufiri nominal dhe kufiri i rregulluar");
  const y = 1.2 + h + 0.15;
  const msgs = [
    ["Asnjë fjalë e prerë", "Kufijtë zhvendosen te hapësira e parë; as karakteret UTF-8 (ë, ç) nuk priten.", C.accent1],
    ["E provuar", "Argument formal dhe 12 teste për modulin core, përfshirë rastet kufitare.", C.accent3],
  ];
  msgs.forEach(([hd, b, col], i) => {
    const x = 0.5 + i * 4.6;
    card(s, x, y, 4.4, 0.95, `Karta ${i + 1}`);
    dot(s, x + 0.2, y + 0.27, 0.4, col, String(i + 1), `Numri ${i + 1}`);
    txt(s, hd, { x: x + 0.8, y: y + 0.1, w: 3.45, h: 0.3, fontFace: "Cambria", fontSize: 15, bold: true, color: C.text2, objectName: `Titulli ${i + 1}` });
    txt(s, b, { x: x + 0.8, y: y + 0.4, w: 3.45, h: 0.5, fontSize: 12, objectName: `Teksti ${i + 1}` });
  });
  s.addNotes("[~40 sekonda] Nëse e presim skedarin në pjesë të barabarta, mund ta presim një fjalë në mes. Prandaj çdo kufi zhvendoset përpara deri te hapësira e parë. Meqë kufijtë bien vetëm te hapësirat, asnjë fjalë nuk ndahet, dhe as karakteret me disa bajte në UTF-8. Këtë e kemi provuar formalisht dhe me 12 teste.");
}

// 5. Ekzekutimi paralel
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Zgjidhja" });
  title(s, "Ekzekutimi paralel me Pool");
  const h = img(s, "s_rrjedha.png", 1.2, 1.2, 7.6, "Rrjedha e të dhënave");
  txt(s, "Prindi dërgon vetëm intervalet; punëtorët lexojnë vetë skedarin. imap_unordered shpërndan punën dinamikisht dhe bashkimi bëhet sapo mbërrin çdo rezultat.", {
    x: 0.5, y: 1.2 + h + 0.12, w: 9, h: 0.55, color: C.text1, objectName: "Shënim" });
  s.addNotes("[~40 sekonda] Procesi prind planifikon pjesët dhe dërgon vetëm intervalet e bajteve. Çdo punëtor e hap vetë skedarin, lexon intervalin e vet dhe kthen një fjalor të vogël. Me imap_unordered, një punëtor që mbaron herët merr menjëherë pjesën tjetër, dhe prindi i bashkon rezultatet sapo mbërrijnë. Në Windows çdo punëtor nis një interpretues të ri; kjo kosto do të duket te rezultatet.");
}

pres.addSection({ title: "Rezultatet" });

// 6. Aplikacioni
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Rezultatet" });
  title(s, "Aplikacioni: GUI me PySide6");
  img(s, "gui_run.png", 0.5, 1.2, 3.85, "Skeda Run");
  const h2 = img(s, "gui_results.png", 4.65, 1.2, 4.85, "Skeda Results");
  txt(s, "5 skeda · Pool në QThread · shirit për çdo proces · anulim i sigurt", {
    x: 4.65, y: 1.2 + h2 + 0.2, w: 4.85, h: 0.6, color: C.text1, objectName: "Shënim" });
  s.addNotes("[~30 sekonda] Aplikacioni ka pesë skeda: Run, Results, Timeline, Benchmarks dhe Amdahl. Pool ekzekutohet në një QThread, kështu që dritarja nuk bllokohet. Shohim një shirit për çdo proces, kohët, përshpejtimin dhe kontrollin që rezultati paralel është identik me atë sekuencial.");
}

// 7. Rezultatet
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Rezultatet" });
  title(s, "Rezultatet: përshpejtimi i matur");
  const h = img(s, "s_perspejtimi.png", 0.5, 1.2, 5.6, "Përshpejtimi i matur kundrejt idealit");
  txt(s, `Skedar sintetik ${fm(mb, 0)} MB · mediana e 5 raundave · baza sekuenciale ${fm(tseq)} s`, {
    x: 0.5, y: 1.2 + h + 0.1, w: 5.6, h: 0.3, fontSize: 11, color: C.accent6, objectName: "Burimi" });
  const stats = [
    [`${fm(best.speedup, 1)}×`, `përshpejtimi maksimal (${best.workers} procese)`, C.accent1],
    [`${fm(tFirst)} s`, "kosto fikse e nisjes së proceseve (spawn)", C.accent2],
    ["4–16 MB", "pika e kthesës: nën të paralelizmi humbet", C.accent3],
  ];
  stats.forEach(([big, lab, col], i) => {
    const y = 1.25 + i * 1.3;
    txt(s, big, { x: 6.5, y, w: 3.0, h: 0.65, fontFace: "Cambria", fontSize: 38, bold: true, color: col, valign: "middle", objectName: `Numri ${i + 1}` });
    txt(s, lab, { x: 6.5, y: y + 0.68, w: 3.0, h: 0.5, fontSize: 14, color: C.text1, objectName: `Etiketa ${i + 1}` });
  });
  s.addNotes(`[~60 sekonda] Ky është rezultati kryesor. Përshpejtimi i matur arrin ${fm(best.speedup, 1)} herë me ${best.workers} procese, shumë nën vijën ideale. Modeli i Amdahl-it përshtatet mirë me s afërsisht ${fm(d.amdahl_s, 2)}. Nisja e proceseve kushton rreth ${fm(tFirst)} sekonda për çdo ekzekutim, dhe për skedarë më të vegjël se 4 deri 16 megabajt, versioni paralel është më i ngadalshëm se ai sekuencial.`);
}

// 8. Çfarë mësuam
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Rezultatet" });
  title(s, "Çfarë mësuam");
  const items = [
    ["Kosto e fshehur", `Nisja e proceseve kushton ${fm(bootMin)}–${fm(bootMax)} s dhe e kufizon përshpejtimin.`, C.accent2],
    ["Kufiri vjen nga hardueri", `Pjesa serike është ${serMin}–${serMax}%, por një bërthamë E është ${fm(1 / ratio, 1)}× më e ngadaltë: kapaciteti ≈ ${fm(cap, 1)}.`, C.accent1],
    ["Hipoteza jonë dështoi", "byte_range nuk doli më i shpejtë se parent_reads: puna kufizohet nga procesori.", C.accent4],
    ["Skedarët e vegjël humbasin", "Nën 4–16 MB versioni paralel është më i ngadalshëm se sekuenciali.", C.accent3],
  ];
  items.forEach(([h, b, col], i) => {
    const x = 0.5 + (i % 2) * 4.6, y = 1.3 + Math.floor(i / 2) * 1.7;
    card(s, x, y, 4.4, 1.5, `Karta ${i + 1}`);
    dot(s, x + 0.2, y + 0.2, 0.35, col, "", `Pika ${i + 1}`);
    txt(s, h, { x: x + 0.7, y: y + 0.18, w: 3.5, h: 0.4, fontFace: "Cambria", fontSize: 16, bold: true, color: C.text2, valign: "middle", objectName: `Titulli ${i + 1}` });
    txt(s, b, { x: x + 0.25, y: y + 0.7, w: 3.95, h: 0.75, objectName: `Teksti ${i + 1}` });
  });
  txt(s, `46 teste · fije ${fm(th8)}× kundrejt procese ${fm(pr8)}× (GIL) · rezultat identik me sekuencialin`, {
    x: 0.5, y: 4.75, w: 9, h: 0.35, fontSize: 14, bold: true, color: C.accent1, objectName: "Përmbledhja" });
  s.addNotes(`[~50 sekonda] Katër mësime. Një: nisja e proceseve është një kosto e fshehur prej ${fm(bootMin)} deri ${fm(bootMax)} sekondash. Dy: pjesa serike e matur është vetëm ${serMin} deri ${serMax} për qind, por s e përshtatur është ${fm(d.amdahl_s, 2)}. E shpjeguam me matje: një bërthamë e efikasitetit është ${fm(1 / ratio, 1)} herë më e ngadaltë se një bërthamë e performancës, dhe kapaciteti i makinës është rreth ${fm(cap, 1)} bërthama të shpejta ekuivalente; përshpejtimi i llogaritjes së pastër arrin 91 deri 95 për qind të kësaj vlere. Tre: hipoteza jonë se strategjia byte_range është më e shpejtë nuk u vërtetua. Katër: skedarët e vegjël nuk përfitojnë nga paralelizmi. Gjithashtu, fijet japin ${fm(th8)} herë kundrejt ${fm(pr8)} herë për procese, pra GIL-i konfirmohet. Gjithçka është e testuar me 46 teste dhe çdo rezultat paralel është identik me atë sekuencial.`);
}

// 9. Pyetje
{
  const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Rezultatet" });
  s.addText("Faleminderit", { x: 0.6, y: 1.6, w: 8.8, h: 1.1, fontFace: "Cambria", fontSize: 48, bold: true, color: C.background1,
    margin: 0, isTextBox: true, objectName: "Faleminderit" });
  s.addText("Pyetje?", { x: 0.6, y: 2.8, w: 8.8, h: 0.8, fontFace: "Cambria", fontSize: 32, color: "C7D2FE",
    margin: 0, isTextBox: true, objectName: "Pyetje" });
  s.addText("Numëruesi Paralel i Fjalëve · multiprocessing.Pool", { x: 0.6, y: 4.6, w: 8.8, h: 0.35, fontSize: 14, color: "C7D2FE",
    margin: 0, isTextBox: true, objectName: "Nënshkrimi" });
  s.addNotes("[~5 sekonda] Faleminderit për vëmendjen. Jemi të gatshme për pyetje.");
}

const out = path.join(ROOT, "deliverables", "Sllajdet_Parallel_Word_Counter.pptx");
pres.writeFile({ fileName: out }).then(() => applyTheme(out, THEME)).then(() => console.log("wrote", out));
