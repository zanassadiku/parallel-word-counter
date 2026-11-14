// Builds deliverables/Dokumentimi_Parallel_Word_Counter.docx  (Albanian, Times New Roman 10 pt, ~20-25 pages)
// Run: NODE_PATH=<folder with node_modules/docx> node tools/build_report.js
const fs = require("fs");
const path = require("path");
const { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle, Footer, PageNumber, LevelFormat } = require("docx");
const lib = require("./report_lib");
const { ROOT, FONT, SZ, fm, pc, run, runs, P, H1, H2, H3, B, EQ, Fig, FigRow, Tab, Box, L, CN, F, T, FN, TN, c } = lib;

const d = JSON.parse(fs.readFileSync(path.join(ROOT, "deliverables", "data", "results.json"), "utf8"));
const cliSample = fs.readFileSync(path.join(ROOT, "deliverables", "data", "cli_count_sample.txt"), "utf8").split(/\r?\n/).filter((x, i, a) => !(x === "" && i === a.length - 1));

lib.init(
  ["koncept", "gil", "arch", "kufijte", "rrjedha", "sekuenca", "gjendjet", "teori", "guirun", "guiresults", "guitimeline", "guibench", "guiamdahl",
    "variancat", "perspejtimi", "fazat", "timeline", "punetoret", "berthamat", "kapaciteti", "strategjite", "madhesia", "fije", "fjalori", "zipf"],
  ["hip", "alt", "model", "kompl", "tek", "struct", "api", "timings", "err", "cli", "sig", "tests", "cov", "exp", "scal", "hiprez", "raw", "sizes", "cpwtab", "vocabtab", "e8tab"],
);

lib.defRefs({
  mp: "Python Software Foundation, „multiprocessing — Process-based parallelism“, Python 3.12 Documentation. [Online]. Available: https://docs.python.org/3.12/library/multiprocessing.html",
  amdahl: "G. M. Amdahl, „Validity of the single processor approach to achieving large scale computing capabilities“, in *Proc. AFIPS Spring Joint Computer Conf.*, Atlantic City, NJ, USA, 1967, pp. 483–485.",
  mapred: "J. Dean and S. Ghemawat, „MapReduce: Simplified data processing on large clusters“, *Commun. ACM*, vol. 51, no. 1, pp. 107–113, 2008.",
  gustafson: "J. L. Gustafson, „Reevaluating Amdahl's law“, *Commun. ACM*, vol. 31, no. 5, pp. 532–533, 1988.",
  zipf: "G. K. Zipf, *Human Behavior and the Principle of Least Effort*. Cambridge, MA, USA: Addison-Wesley, 1949.",
  gil: "Python Software Foundation, „Glossary: global interpreter lock“, Python 3.12 Documentation. [Online]. Available: https://docs.python.org/3.12/glossary.html#term-global-interpreter-lock",
  qt: "The Qt Company, „Qt for Python (PySide6) documentation“. [Online]. Available: https://doc.qt.io/qtforpython-6/",
  counter: "Python Software Foundation, „collections — Container datatypes: Counter“, Python 3.12 Documentation. [Online]. Available: https://docs.python.org/3.12/library/collections.html#collections.Counter",
  mpl: "J. D. Hunter, „Matplotlib: A 2D graphics environment“, *Comput. Sci. Eng.*, vol. 9, no. 3, pp. 90–95, 2007.",
  numpy: "C. R. Harris et al., „Array programming with NumPy“, *Nature*, vol. 585, pp. 357–362, 2020.",
  hillmarty: "M. D. Hill and M. R. Marty, „Amdahl's law in the multicore era“, *Computer*, vol. 41, no. 7, pp. 33–38, 2008.",
  pytest: "pytest-dev, „pytest documentation“. [Online]. Available: https://docs.pytest.org",
  intel: "Intel Corporation, „Intel Core i7-1255U Processor — Product Specifications“, Intel ARK. [Online]. Available: https://ark.intel.com",
  beazley: "D. Beazley, „Understanding the Python GIL“, presented at PyCon 2010, Atlanta, GA, USA, Feb. 2010.",
  pike: "R. Pike, „Concurrency is not parallelism“, talk at Waza, Heroku, 2012. [Online]. Available: https://go.dev/blog/waza-talk",
  mattson: "T. G. Mattson, B. A. Sanders, and B. L. Massingill, *Patterns for Parallel Programming*. Boston, MA, USA: Addison-Wesley, 2004.",
  grama: "A. Grama, A. Gupta, G. Karypis, and V. Kumar, *Introduction to Parallel Computing*, 2nd ed. Harlow, U.K.: Addison-Wesley, 2003.",
  tanenbaum: "A. S. Tanenbaum and H. Bos, *Modern Operating Systems*, 4th ed. Boston, MA, USA: Pearson, 2015.",
  hoefler: "T. Hoefler and R. Belli, „Scientific benchmarking of parallel computing systems: Twelve ways to tell the masses when reporting performance results“, in *Proc. Int. Conf. High Performance Computing, Networking, Storage and Analysis (SC '15)*, Austin, TX, USA, 2015, Art. no. 73.",
  karpflatt: "A. H. Karp and H. P. Flatt, „Measuring parallel processor performance“, *Commun. ACM*, vol. 33, no. 5, pp. 539–543, 1990.",
  heaps: "H. S. Heaps, *Information Retrieval: Computational and Theoretical Aspects*. New York, NY, USA: Academic Press, 1978.",
  hennessy: "J. L. Hennessy and D. A. Patterson, *Computer Architecture: A Quantitative Approach*, 6th ed. Cambridge, MA, USA: Morgan Kaufmann, 2017.",
  cf: "Python Software Foundation, „concurrent.futures — Launching parallel tasks“, Python 3.12 Documentation. [Online]. Available: https://docs.python.org/3.12/library/concurrent.futures.html",
  pickle: "Python Software Foundation, „pickle — Python object serialization“, Python 3.12 Documentation. [Online]. Available: https://docs.python.org/3.12/library/pickle.html",
  re: "Python Software Foundation, „re — Regular expression operations“, Python 3.12 Documentation. [Online]. Available: https://docs.python.org/3.12/library/re.html",
  perf: "Python Software Foundation, „time.perf_counter“, Python 3.12 Documentation. [Online]. Available: https://docs.python.org/3.12/library/time.html#time.perf_counter",
  cov: "N. Batchelder, „Coverage.py documentation“. [Online]. Available: https://coverage.readthedocs.io",
});

// ------------------------------------------------------------------ numbers from the measurements
const R = Object.fromEntries(d.scalability.map((r) => [r.workers, r]));
const tseq = R[1].t_seq;
const best = d.scalability.reduce((a, b) => (b.speedup > a.speedup ? b : a));
const ovh = (r) => r.plan + r.startup + r.bootstrap + r.merge;
const share = (r) => ovh(r) / r.t_par;
const sCompute = (r) => r.t_seq / (r.t_par - ovh(r));
const kf = (r) => (1 / r.speedup - 1 / r.workers) / (1 - 1 / r.workers);
const sFit = d.amdahl_s;
const sizes = Object.fromEntries(d.sizes.map((s) => [s.mb, s]));
const st = d.strategies;
const stDiff = Math.abs(st.byte_range.total - st.parent_reads.total) / st.parent_reads.total;
const cpw = d.cpw;
const cpwBest = cpw.reduce((a, b) => (b.total < a.total ? b : a));
const cpw2 = cpw.find((x) => x.cpw === 2);
const cpw32 = cpw.find((x) => x.cpw === 32);
const tl = d.timeline;
const tFirst = Math.min(...tl.spans.map((s) => s[2]));
const bootMin = Math.min(...d.scalability.map((r) => r.bootstrap));
const bootMax = Math.max(...d.scalability.map((r) => r.bootstrap));
const mb = d.meta.file_bytes / 1e6;
const cs = d.affinity.cpu_speeds;
const tP = cs.filter((x) => x.cpu < 4).reduce((a, x) => a + x.t, 0) / 4;
const tE = cs.filter((x) => x.cpu >= 4).reduce((a, x) => a + x.t, 0) / 8;
const ratio = tP / tE;
const cap = 2 + 8 * ratio;
const eRows = d.affinity.E, pRows = d.affinity.P;
const eAt = (p) => eRows.find((r) => r.workers === p);
const pAt = (p) => pRows.find((r) => r.workers === p);
const thr = d.threads.rows.filter((r) => r.kind === "threads");
const prc = d.threads.rows.filter((r) => r.kind === "procs");
const thAt = (p) => thr.find((r) => r.p === p), prAt = (p) => prc.find((r) => r.p === p);
const unp = d.threads_unpinned;
const unpProc1 = unp.rows.find((r) => r.kind === "procs" && r.p === 1);
const vocab = d.vocab;
const v0 = vocab[0], v3 = vocab[3];
// Zipf slope (least squares on log-log)
const rf = d.rank_freq;
let sx = 0, sy = 0, sxx = 0, sxy = 0;
rf.forEach((f, i) => { const x = Math.log(i + 1), y = Math.log(f); sx += x; sy += y; sxx += x * x; sxy += x * y; });
const zipfSlope = (rf.length * sxy - sx * sy) / (rf.length * sxx - sx * sx);

const body = [];
const add = (...x) => x.flat().forEach((e) => body.push(e));

// ------------------------------------------------------------------ title block
add(
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 },
    children: [run("NUMËRUESI PARALEL I FJALËVE: NDARJA E NJË SKEDARI TË MADH NË PJESË DHE NUMËRIMI I FREKUENCAVE ME multiprocessing.Pool", { bold: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 },
    children: [run("Lënda: Programim i Avancuar — Konkurrenca dhe Paralelizmi (Concurrency & Parallelism)")] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 140 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "6B7280", space: 4 } },
    children: [run("Grupi: [Emri i anëtares A], [Emri i anëtares B], [Emri i anëtares C]   |   Data: 11 nëntor 2026")] }),
);

// =================================================================== 1. HYRJE
add(H1("1. Hyrje"), H2("1.1 Konteksti dhe motivimi"));
add(P(`Numërimi i frekuencës së fjalëve në një tekst është një nga problemet më të njohura në përpunimin e të dhënave dhe shërben si shembull themelor i modelit MapReduce ${c("mapred")}. Problemi është i tipit „embarrassingly parallel“: pjesë të ndryshme të tekstit mund të përpunohen plotësisht të pavarura njëra nga tjetra, dhe vetëm rezultatet e pjesshme duhet të bashkohen në fund. Kjo e bën një kandidat të përshtatshëm për të studiuar konceptet bazë të paralelizmit: ndarjen e punës, shpërndarjen e saj te disa procese, bashkimin e rezultateve dhe matjen e përfitimit real.`));
add(P(`Në Python, ekzekutimi paralel i kodit që e ngarkon procesorin (CPU-bound) nuk arrihet me fije (threads) në interpretuesin standard, sepse bllokimi global i interpretuesit (Global Interpreter Lock, GIL) lejon që vetëm një fije të ekzekutojë kod Python në çdo moment ${c("gil")}. Për këtë arsye moduli multiprocessing përdor procese të veçanta, secili me interpretuesin dhe memorien e vet ${c("mp")}. Çmimi i kësaj qasjeje është kostoja e krijimit të proceseve dhe e komunikimit midis tyre, e cila duhet matur dhe jo supozuar.`));
add(P(`Një shtresë e re kompleksiteti vjen nga hardueri modern: procesorët e laptopëve kanë shpesh arkitekturë hibride, me bërthama të shpejta dhe bërthama më të ngadalta ${c("intel")}. Në një makinë të tillë, e njëjta punë mund të zgjasë shumë ndryshe sipas bërthamës ku e vendos sistemi operativ, dhe përshpejtimi real largohet nga ai teorik. Projekti trajton numërimin paralel të fjalëve si një studim të plotë inxhinierik dhe eksperimental: nga algoritmi dhe prova e korrektësisë, te implementimi dhe testimi, deri te matjet e kujdesshme dhe interpretimi i tyre.`));

add(H2("1.2 Konkurrenca, paralelizmi dhe llojet e tyre"));
add(P(`Konkurrenca (concurrency) është aftësia e një programi për të trajtuar disa detyra që përparojnë gjatë të njëjtës periudhë kohore, edhe kur ekzekutohen në një bërthamë të vetme duke u ndërthurur; paralelizmi (parallelism) është ekzekutimi i disa detyrave në të njëjtin çast në bërthama të ndryshme ${c("pike", "mattson")}. Pra konkurrenca është veti e strukturës së programit, ndërsa paralelizmi është veti e ekzekutimit (${F("koncept")}). Një program konkurrent mund të ekzekutohet paralelisht nëse hardueri e lejon, por nuk është e detyrueshme.`));
add(...Fig("koncept", "fig_koncept_konkurrenca.png", 5.0, "Konkurrenca (detyra të ndërthurura në një bërthamë) kundrejt paralelizmit (detyra njëkohësisht në disa bërthama)."));
add(P(`Brenda paralelizmit dallojmë paralelizmin e të dhënave (i njëjti veprim mbi pjesë të ndryshme të të dhënave) nga paralelizmi i detyrave (veprime të ndryshme njëkohësisht) ${c("grama")}. Numërimi i fjalëve është shembull i paralelizmit të të dhënave: veprimi „numëro fjalët“ zbatohet njësoj mbi pjesë të ndryshme të skedarit. Edhe në një problem të tillë, përshpejtimi kufizohet nga fazat që nuk ndahen (planifikimi, bashkimi) dhe nga kostot e infrastrukturës. Një parametër i rëndësishëm i projektimit është *graniteti* (granularity), pra madhësia e pjesëve: pjesë të vogla ndihmojnë ekuilibrin e ngarkesës, por shtojnë kostot e planifikimit; pjesë të mëdha bëjnë të kundërtën.`));

add(H2("1.3 Proceset, fijet dhe GIL"));
add(P(`Një proces është njësia e ekzekutimit me hapësirë memorieje të vetën; fijet e një procesi ndajnë memorien e tij ${c("tanenbaum")}. Në CPython, interpretuesi përdor një bllokim global (GIL) që lejon vetëm një fije të ekzekutojë kodin e Python në çdo çast ${c("gil", "beazley")}. Pasoja praktike është e dyfishtë: për punë të kufizuar nga hyrje-daljet (I/O-bound) fijet ndihmojnë, sepse GIL lirohet gjatë pritjes; për punë të kufizuar nga procesori fijet nuk japin përshpejtim. Procesat e anashkalojnë GIL, sepse secili ka interpretuesin e vet (${F("gil")}), por komunikimi midis tyre kërkon serializim (pickle) ${c("pickle")}, dhe krijimi i tyre kushton: në Windows përdoret metoda *spawn*, që nis një interpretues të ri dhe i importon modulet ${c("mp")}.`));
add(...Fig("gil", "fig_koncept_gil.png", 5.2, "Modeli i fijeve me GIL (majtas) kundrejt modelit me procese të pavarura (djathtas)."));

add(H2("1.4 Deklarimi i problemit"));
add(P(`Le të jetë *F* një skedar prej *N* bajtesh. Një *fjalë* është varg maksimal karakteresh që janë shkronja ose shifra (Unicode), të lidhura opsionalisht me apostrofe, pas kthimit në shkronja të vogla. Detyra është të llogaritet fjalori i frekuencave *c: V → ℕ*, ku *V* është bashkësia e fjalëve të ndryshme të *F* dhe *c(w)* është numri i dukurive të fjalës *w*. Kërkohet një algoritëm paralel me *p* procese që: (i) jep saktësisht të njëjtin *c* si algoritmi sekuencial; (ii) minimizon kohën e ekzekutimit *T(p)*; (iii) funksionon edhe kur skedari është shumë më i madh se memoria e disponueshme (prandaj leximi bëhet në blloqe); dhe (iv) matet në mënyrë të besueshme kundrejt *T(1)*, kohës së versionit sekuencial.`));

add(H2("1.5 Objektivat dhe hipotezat"));
add(P("Projekti synon:", { spacing: { after: 40 } }));
add(B("të ndajë një skedar të madh teksti në pjesë pa i prerë fjalët në mes, duke ruajtur saktësinë e rezultatit;"));
add(B("të numërojë frekuencat e fjalëve paralelisht me multiprocessing.Pool dhe të bashkojë rezultatet e pjesshme;"));
add(B(`të krahasojë kohën e ekzekutimit me versionin me një proces të vetëm dhe të analizojë përshpejtimin, efikasitetin dhe kufijtë teorikë sipas ligjit të Amdahl-it ${c("amdahl")};`));
add(B("të ofrojë një aplikacion të plotë (komandë, benchmark dhe ndërfaqe grafike), të testuar automatikisht, me matje të riprodhueshme."));
add(P(`Për ta vlerësuar zgjidhjen formulojmë gjashtë hipoteza të testueshme (${T("hip")}); rezultatet e tyre përmblidhen në Seksionin 3.10.9.`, { spacing: { before: 60, after: 60, line: 252 } }));
add(...Tab("hip", "Hipotezat e projektit.", ["ID", "Hipoteza", "Si testohet"], [
  ["H1", "Rezultati paralel është identik me atë sekuencial.", "krahasim i fjalorëve në çdo matje dhe në teste"],
  ["H2", "Strategjia byte_range është më e shpejtë se parent_reads.", "eksperimenti E2"],
  ["H3", "Përshpejtimi rritet me p, por është nën-linear dhe kufizohet nga kostot dhe nga hardueri.", "E1, E5, E8"],
  ["H4", "Paralelizmi me procese paguhet vetëm për skedarë mjaftueshëm të mëdhenj.", "E3"],
  ["H5", "Për punë CPU-bound proceset janë më të shpejta se fijet (GIL).", "E6"],
  ["H6", "Kostoja e bashkimit rritet me numrin e fjalëve të ndryshme dhe bëhet pengesë.", "E7"],
], [700, 5600, 3338]));

add(H2("1.6 Puna e lidhur"));
add(P(`**MapReduce.** Dean dhe Ghemawat ${c("mapred")} paraqitën modelin ku një punë ndahet në funksione *map* (që punojnë mbi pjesë të pavarura) dhe *reduce* (që bashkojnë rezultatet); numërimi i fjalëve është shembulli i tyre kryesor. Ne e zbatojmë të njëjtën ide brenda një makine, duke zëvendësuar skedarët e shpërndarë me intervale bajtesh dhe klasterin me një grup procesesh.`));
add(P(`**Ligjet e përshpejtimit.** Amdahl ${c("amdahl")} tregoi se pjesa serike e një programi kufizon përshpejtimin në 1/s; Gustafson ${c("gustafson")} vuri në dukje se kur madhësia e problemit rritet bashkë me numrin e proceseve përfitimi mund të jetë shumë më i madh; Hill dhe Marty ${c("hillmarty")} e shqyrtuan modelin për procesorë me shumë bërthama, përfshirë ata jo-homogjenë, gjë që lidhet drejtpërdrejt me eksperimentet tona në një procesor hibrid. Karp dhe Flatt ${c("karpflatt")} propozuan një metrikë eksperimentale për ta vlerësuar pjesën serike nga matjet.`));
add(P(`**Metodologjia e matjes.** Hoefler dhe Belli ${c("hoefler")} rekomandojnë raportimin e medianës, përdorimin e ngrohjes, dokumentimin e mjedisit dhe paraqitjen e variancës kur raportohen rezultate performance. I ndjekim këto rekomandime (Seksioni 3.9.2). **GIL.** Beazley ${c("beazley")} analizoi sjelljen e fijeve në CPython në sisteme me shumë bërthama dhe tregoi se për punë CPU-bound ato jo vetëm nuk përshpejtojnë, por mund të ngadalësojnë ekzekutimin; këtë e riprodhojmë në eksperimentin E6.`));

add(H2("1.7 Kontributet dhe rezultatet kryesore"));
add(B(`**Softuer:** një paketë Python (pwc) me ndarje të rregulluar të skedarit, ekzekutues sekuencial dhe paralel, analizë Amdahl, benchmark, komandë dhe ndërfaqe grafike PySide6; 46 teste automatike me mbulim ${88}%.`));
add(B(`**Korrektësi:** argument formal për ndarjen e saktë në pjesë (Seksioni 2.5) dhe verifikim i barazisë paralel = sekuencial në çdo matje.`));
add(B(`**Matje:** në një skedar sintetik prej ${fm(mb, 0)} MB (${fm(d.words_total / 1e6, 1)} milionë fjalë) përshpejtimi maksimal është ${fm(best.speedup, 1)}× me ${best.workers} procese; kostoja jo-llogaritëse (nisje procesesh, bashkim) është ${pc(share(R[8]))}% e kohës me 8 procese.`));
add(B(`**Gjetje analitike:** kufiri i përshpejtimit shpjegohet kryesisht nga procesori hibrid — një bërthamë E është ${fm(1 / ratio, 1)}× më e ngadaltë se një bërthamë P, dhe kapaciteti total i makinës është rreth ${fm(cap, 1)} „bërthama P ekuivalente“; fijet nuk japin asnjë përshpejtim (GIL); bashkimi bëhet pengesë kur fjalori është i madh.`));

add(H2("1.8 Ndarja e punës në grup"));
add(P("Puna u nda midis tri anëtareve sipas moduleve (Figura 3). Anëtarja A është përgjegjëse për ndarjen në pjesë, numërimin dhe gjeneratorin e korpusit (core.py, gen.py); anëtarja B për ekzekutuesit sekuencial dhe paralel, matjen e fazave dhe anulimin (engine.py); anëtarja C për analizën, benchmark-un, grafikët dhe komandat (analysis.py, bench.py, plots.py, cli.py). Ndërfaqja grafike u ndërtua së bashku: A përgjigjet për skedat Run dhe Results, B për Timeline, C për Benchmarks dhe Amdahl. Kontrata midis moduleve, objekti Result, u fiksua që në fillim, prandaj secila mund të punonte dhe të testonte pjesën e vet pa pritur të tjerat."));
add(H2("1.9 Struktura e dokumentit"));
add(P("Kapitulli 2 përshkruan zgjidhjen, alternativat e shqyrtuara dhe arkitekturën; Kapitulli 3 paraqet implementimin, testimin dhe eksperimentet me diskutimin e tyre; Kapitulli 4 përmbledh përfundimet, kufizimet dhe punën e ardhshme; Kapitulli 5 liston referencat."));

// =================================================================== 2. ZGJIDHJA
add(H1("2. Përshkrimi i zgjidhjes, qasja dhe arkitektura"), H2("2.1 Qasja e përgjithshme"));
add(P(`Zgjidhja ndjek modelin map–reduce brenda një makine të vetme ${c("mapred")} dhe ndahet në katër faza: (1) *planifikimi*: procesi prind llogarit intervalet e bajteve (id, start, end) të pjesëve; (2) *map*: çdo proces punëtor numëron fjalët e intervalit të vet dhe kthen një fjalor të vogël fjalë → numër (objekt Counter ${c("counter")}); (3) *reduce*: procesi prind bashkon fjalorët e pjesshëm në një fjalor të vetëm; (4) *verifikimi*: rezultati paralel krahasohet me atë sekuencial. Ndarja e qartë në faza na lejon t'i masim ato veçmas dhe të shohim se ku humbet koha.`));

add(H2("2.2 Alternativat e shqyrtuara"));
add(P(`Para se të zgjidhnim multiprocessing.Pool, shqyrtuam disa qasje të tjera (${T("alt")}). Kriteret ishin: përshpejtim real për punë CPU-bound, kontroll mbi progresin dhe anulimin (që i duhen ndërfaqes grafike), kompleksitet i pranueshëm i kodit dhe mundësi matjeje të fazave.`));
add(...Tab("alt", "Alternativat e dizajnit dhe vendimi.", ["Alternativa", "Avantazhi", "Disavantazhi", "Vendimi"], [
  ["Fije (threading, ThreadPoolExecutor)", "krijim i lirë; memorie e përbashkët", "GIL: pa përshpejtim për punë CPU-bound", "refuzuar; përdoret si krahasim (E6)"],
  [`ProcessPoolExecutor ${c("cf")}`, "API i nivelit të lartë, i qëndrueshëm", "kontroll më i kufizuar mbi progresin dhe anulimin", "refuzuar"],
  [`multiprocessing.Pool ${c("mp")}`, "imap_unordered, shpërndarje dinamike, terminate()", "serializim (pickle) dhe kosto nisjeje", "**zgjedhur**"],
  ["shared_memory / mmap", "shmang kopjimin e të dhënave", "kompleksitet; përfitim i vogël kur puna është CPU-bound", "e shtyrë (punë e ardhshme)"],
  ["asyncio", "mirë për shumë hyrje-dalje njëkohësisht", "nuk përshpejton kodin CPU-bound", "refuzuar"],
  ["Sistem i shpërndarë (MPI, Spark)", "shkallëzohet në shumë makina", "infrastrukturë jashtë shtrirjes së lëndës", "jashtë shtrirjes"],
], [2300, 2600, 2900, 1838]));
add(P(`Vendimi për Pool u mbështet te tri argumente: *imap_unordered* jep rezultatet sipas përfundimit, që mundëson shpërndarje dinamike të punës dhe përditësim të vazhdueshëm të progresit; *terminate()* lejon anulim të sigurt; dhe API-ja është e mjaftueshme për të matur çdo fazë veçmas.`));

add(H2("2.3 Arkitektura e sistemit"));
add(P(`Sistemi është organizuar në shtresa me përgjegjësi të vetme (${F("arch")}). Moduli core.py (anëtarja A) përmban logjikën e ndarjes dhe të numërimit; engine.py (anëtarja B) përmban ekzekutuesit sekuencial dhe paralel si dhe matjen e fazave; analysis.py, bench.py dhe plots.py (anëtarja C) përmbajnë analizën dhe eksperimentet. Varësitë shkojnë vetëm nga lart poshtë: shtresa e ndërfaqes thërret analizën dhe motorin, motori thërret core, dhe asnjë modul i poshtëm nuk e njeh ndërfaqen. Ndërfaqja grafike dhe ajo e komandave janë një shtresë e hollë mbi të njëjtat funksione publike, prandaj çdo funksionalitet mund të testohet pa ndërfaqe.`));
add(...Fig("arch", "fig1_arhitektura.png", 4.9, "Arkitektura e sistemit dhe ndarja e punës midis tri anëtareve të grupit."));

add(H2("2.4 Modeli i të dhënave"));
add(P(`Kontrata midis moduleve përbëhet nga tre struktura të vogla (${T("model")}). Objekti Result është rezultati i vetëm që del nga motori dhe përmban gjithçka që i duhet analizës dhe ndërfaqes.`));
add(...Tab("model", "Strukturat kryesore të të dhënave.", ["Struktura", "Fushat", "Përdorimi"], [
  ["Chunk", "id, start, end", "interval bajtesh i një pjese; krijohet nga plan_chunks"],
  ["ChunkEvent", "chunk_id, pid, t_start, t_end, done, total", "njoftim për ndërfaqen sa herë përfundon një pjesë"],
  ["Result", "counts, timings, workers, n_chunks, spans, strategy", "rezultati i një ekzekutimi: fjalori, kohët e fazave, intervalet kohore të pjesëve"],
  ["timings", "plan, startup, bootstrap, map, merge, total", `fjalor kohësh në sekonda (përkufizimet në Tabelën ${TN("timings")})`],
], [1700, 3600, 4338]));

add(H2("2.5 Ndarja në pjesë me kufij të rregulluar"));
add(P(`Ndarja e thjeshtë e skedarit në *n* pjesë me madhësi të barabartë mund ta presë një fjalë (ose një karakter UTF-8 me disa bajte) në mes dhe të japë rezultat të gabuar. Prandaj çdo kufi nominal *i·N/n* zhvendoset përpara deri te bajti i parë hapësirë (hapësirë, tab ose rresht i ri), siç tregon ${F("kufijte")} dhe Algoritmi 1.`));
add(...Fig("kufijte", "fig3_kufijte.png", 5.2, "Kufiri nominal bie brenda fjalës „paralelisht“ dhe zhvendoset te hapësira e parë pas saj."));
add(...Box("Algoritmi 1. plan_chunks(skedari, n)", [
  "1. madhësia ← madhësia e skedarit në bajte; nëse madhësia = 0, kthe listën bosh.",
  "2. kufijtë ← [0].",
  "3. për i = 1, …, n − 1: nominal ← max((i · madhësia) div n, kufijtë[−1]) (div = pjesëtim i plotë); b ← pozicioni i parë ≥ nominal ku bajti është hapësirë (ose madhësia nëse nuk ka);",
  "    nëse kufijtë[−1] < b < madhësia, shto b te kufijtë.",
  "4. shto madhësinë te kufijtë; kthe pjesët (id = k, start = kufijtë[k], end = kufijtë[k + 1]).",
]));
add(P(`**Lema 1 (mbulim i plotë).** Pjesët e kthyera janë të njëpasnjëshme dhe mbulojnë saktësisht intervalin [0, N). *Prova.* Kufijtë formojnë një varg rreptësisht rritës që fillon me 0 dhe mbaron me N (hapi 3 shton vetëm vlera b me kufijtë[−1] < b < N, hapi 4 shton N); çdo pjesë është [kufijtë[k], kufijtë[k+1]), pra shuma e gjatësive është N dhe nuk ka boshllëqe ose mbivendosje. ∎`));
add(P(`**Lema 2 (asnjë fjalë e ndarë).** Asnjë fjalë nuk shtrihet nëpër dy pjesë. *Prova.* Çdo kufi i brendshëm b është pozicioni i një bajti hapësirë ASCII. Një fjalë është varg maksimal pa hapësira, prandaj nuk mund ta përmbajë bajtin b; pra fjala ose përfundon para b ose fillon pas b. Meqë bajtet e vazhdimit të një karakteri UTF-8 kanë formën 10xxxxxx dhe nuk janë kurrë hapësirë ASCII, as karakteret e shumëbajtshme (p.sh. ë, ç) nuk priten. ∎`));
add(P(`**Pasoja.** Shuma e fjalorëve të pjesëve është e barabartë me fjalorin e skedarit të plotë. *Kompleksiteti:* secili kufi kërkon të lexohen mesatarisht një ose dy blloqe 64 KiB (deri te hapësira e parë), pra planifikimi kushton O(n) lexime blloqesh, pavarësisht nga madhësia e skedarit; në matjet tona koha e planifikimit është rreth 0,001 s. Rastet kufitare (skedar bosh, skedar pa hapësira, n më i madh se madhësia) trajtohen dhe testohen veçmas.`));

add(H2("2.6 Numërimi i fjalëve në blloqe"));
add(P(`Funksioni count_range lexon intervalin e vet në blloqe të vogla (*B* = 64 KiB) në vend që ta ngarkojë të gjithë pjesën. Kjo ka dy arsye: memoria e punëtorit mbetet O(B + |V|) edhe për skedarë shumë të mëdhenj, dhe puna e brendshme ndodh mbi të dhëna që hyjnë në memorien cache të procesorit. Një fjalë mund të shtrihet nëpër dy blloqe të njëpasnjëshme të të njëjtës pjesë, prandaj fundi i secilit bllok (pas hapësirës së fundit) mbartet te blloku tjetër (Algoritmi 2).`));
add(...Box("Algoritmi 2. count_range(skedari, start, end, B)", [
  "1. total ← Counter(); tail ← bosh; mbetja ← end − start; hap skedarin dhe pozicionohu te start.",
  "2. përderisa mbetja > 0: data ← lexo(min(B, mbetja)); mbetja ← mbetja − |data|; data ← tail + data.",
  "3.     nëse mbetja > 0: cut ← pozicioni i hapësirës së fundit në data;",
  "           nëse nuk ka hapësirë: tail ← data dhe vazhdo; përndryshe (data, tail) ← (data[: cut + 1], data[cut + 1 :]);",
  "       përndryshe: tail ← bosh.",
  "4.     total.update(count_bytes(data)).",
  "5. kthe total.",
]));
add(P(`*Invarianti:* tail nuk përmban kurrë hapësirë, pra pjesa e përpunuar përfundon gjithmonë në kufi fjale ose në fund të intervalit (që është tashmë kufi i rregulluar sipas Lemës 2). Fjalët nxirren me një shprehje të rregullt ${c("re")} që pranon shkronja dhe shifra Unicode, të lidhura opsionalisht me apostrofe (p.sh. „cat's“), mbi tekstin e dekoduar me errors="replace" dhe të kthyer në shkronja të vogla. Kjo i bën rezultatet e pavarura nga madhësia e bllokut, gjë që e verifikojmë me teste për blloqe 1, 7, 64 dhe 100 000 bajtesh.`));

add(H2("2.7 Ekzekutimi paralel"));
add(P(`Procesi prind krijon një multiprocessing.Pool me *p* procese dhe përdor imap_unordered mbi *p·k* pjesë, ku *k* është numri i pjesëve për punëtor (${F("rrjedha")}, Algoritmi 3). Metoda imap_unordered jep rezultatet sipas përfundimit dhe jo sipas radhës; kështu një proces që mbaron herët merr menjëherë pjesën tjetër. Kjo është shpërndarje dinamike e punës dhe zvogëlon çekuilibrin e ngarkesës kur pjesët kanë kosto të ndryshme ose bërthamat kanë shpejtësi të ndryshme.`));
add(...Fig("rrjedha", "fig2_rrjedha.png", 5.0, "Rrjedha e të dhënave: prindi dërgon vetëm intervalet, ndërsa punëtorët lexojnë vetë skedarin."));
add(...Box("Algoritmi 3. run_parallel(skedari, p, k, strategjia)", [
  "1. kontrollo hyrjet (skedari ekziston, p ≥ 1, k ≥ 1, strategjia e vlefshme); pjesët ← plan_chunks(skedari, p · k).",
  "2. pool ← Pool(p); total ← Counter().",
  "3. it ← pool.imap_unordered(detyra, detyrat(pjesët)).",
  "4. përderisa nuk kanë mbaruar të gjitha pjesët: nëse cancel_event është vendosur, ngrit CancelledError;",
  "       (id, counts, pid, t0, t1) ← it.next(timeout = 50 ms); total.update(counts); regjistro intervalin (id, pid, t0, t1); thirr on_progress.",
  "5. pool.close(); pool.join(). Në çdo përjashtim: pool.terminate(), pastaj ngrije përjashtimin.",
  "6. llogarit kohët (plan, startup, bootstrap, map, merge, total); kthe Result.",
]));
add(P(`Diagrama e sekuencës (${F("sekuenca")}) tregon bashkëveprimin: prindi planifikon, krijon Pool-in, dhe për çdo pjesë punëtori kthen një përgjigje që prindi e bashkon dhe e raporton te ndërfaqja. Në Windows procesat krijohen me metodën *spawn*; çdo punëtor nis një interpretues të ri dhe i importon modulet ${c("mp")}. Prandaj funksionet punëtore janë funksione të nivelit të lartë (që mund të serializohen me pickle), dhe pika e hyrjes mbrohet me kushtin __name__ == "__main__" dhe freeze_support().`));
add(...Fig("sekuenca", "fig_sekuenca.png", 4.1, "Diagrama e sekuencës së një ekzekutimi paralel."));

add(H2("2.8 Bashkimi dhe modeli i kostos"));
add(P(`Bashkimi bëhet me Counter.update sapo mbërrin një rezultat, prandaj prindi punon paralelisht me punëtorët; kostoja e tij për një pjesë është proporcionale me numrin e fjalëve të ndryshme në atë pjesë, jo me madhësinë e tekstit. Në total, bashkimi kushton më së shumti O(p·k·|V|). Sipas ligjit të Heaps ${c("heaps")}, fjalori rritet sublinearisht me madhësinë e tekstit (|V| ≈ K·N^β, me β < 1), por për korpuse reale me emra dhe gabime shkrimi mund të arrijë miliona fjalë; atëherë bashkimi (që është serik) mund të bëhet pengesë. Këtë e testojmë në eksperimentin E7.`));
add(P(`Koha e një ekzekutimi paralel mund të përafrohet me:`, { spacing: { after: 20, line: 252 } }));
add(EQ("T(p) ≈ T_plan + T_pool + T_boot(p) + N / R(p) + T_merge(V)"));
add(P(`ku T_plan është planifikimi, T_pool krijimi i Pool, T_boot koha e nisjes së proceseve (që rritet me p), R(p) shpejtësia e përbashkët e numërimit të p proceseve (në bajte për sekondë), dhe T_merge(V) bashkimi. Në rastin ideal R(p) = p·R(1); në praktikë R(p) kufizohet nga kapaciteti i harduerit (Seksioni 3.10.3). Matjet tona i ndajnë pikërisht këto terma (Seksioni 3.10.2).`));
add(P(`${T("kompl")} përmbledh kompleksitetin kohor dhe hapësinor të komponentëve kryesorë. Dy pika janë vendimtare për projektimin: memoria e secilit punëtor nuk varet nga madhësia e skedarit (vetëm nga blloku B dhe nga fjalori), dhe vetëm bashkimi është një fazë serike që rritet me |V|.`));
add(...Tab("kompl", "Kompleksiteti i komponentëve kryesorë (N = bajtet e skedarit, L = bajtet e një pjese, n = p·k).", ["Komponenti", "Koha", "Memoria", "Vërejtje"], [
  ["plan_chunks", "O(n) lexime blloqesh", "O(n)", "praktikisht rreth 0,001 s"],
  ["count_range (një pjesë)", "O(L)", "O(B + |V_L|)", "B = 64 KiB; V_L = fjalët e ndryshme në pjesë"],
  ["numërimi sekuencial", "O(N)", "O(B + |V|)", "T(1) ≈ N / R(1)"],
  ["numërimi paralel (map)", "O(N / p) në rastin ideal", "O(p · (B + |V|))", "në praktikë kufizohet nga kapaciteti i harduerit"],
  ["bashkimi (merge)", "O(p · k · |V|) në rastin më të keq", "O(|V|)", "serik, në procesin prind"],
  ["byte_range", "O(1) për pjesë", "—", "dërgohen vetëm tri numra"],
  ["parent_reads", "O(L) për pjesë (pickle)", "O(L) në prind dhe punëtor", "serializim dhe kopjim i të dhënave"],
], [2500, 2300, 2100, 2738]));

add(H2("2.9 Strategjitë e kalimit të të dhënave"));
add(P(`Ndërtuam dy strategji. Në *byte_range* te punëtorët dërgohet vetëm (rruga, start, end) dhe secili punëtor e hap vetë skedarin; në *parent_reads* prindi lexon bajtet e pjesës dhe ia dërgon punëtorit përmes serializimit. Kostoja shtesë e parent_reads është leximi në prind (serik) plus serializimi dhe kopjimi i N bajtesh përmes kanaleve të proceseve. Hipoteza fillestare (H2) ishte se byte_range është më i shpejtë; e testuam në eksperimentin E2.`));

add(H2("2.10 Anulimi, gabimet dhe modeli i konkurrencës në GUI"));
add(P(`Ndërfaqja grafike nuk duhet të bllokohet gjatë një ekzekutimi të gjatë, prandaj motori ekzekutohet në një QThread ${c("qt")} që zotëron Pool-in; përparimi dërgohet te dritarja me sinjale Qt (që kalojnë ndërmjet fijeve në radhë ngjarjesh), dhe anulimi realizohet me një threading.Event që cikli i pritjes e kontrollon çdo 50 ms. Në anulim thirret pool.terminate(), prandaj nuk mbeten procese jetime. Në çdo kohë ka maksimumi një detyrë aktive; gjendjet e mundshme tregohen në Figurën ${FN("gjendjet")}.`));
add(...Fig("gjendjet", "fig_gjendjet.png", 4.8, "Gjendjet e një detyre në ndërfaqen grafike dhe kalimet midis tyre."));
add(P(`Gabimet e pritura (skedar që mungon, numër i pavlefshëm punëtorësh, strategji e panjohur, punëtor që dështon) ngrihen si EngineError me mesazh të qartë; ndërfaqja e shfaq mesazhin me të kuqe dhe nuk tregon gjurmën e gabimit. Çdo përjashtim tjetër kapet në fije dhe kthehet si sinjal failed, kështu që një gabim i papritur nuk e mbyll aplikacionin.`));

add(H2("2.11 Metrikat dhe modeli analitik"));
add(P(`Për p procese, përshpejtimi është S(p) = T(1)/T(p) dhe efikasiteti E(p) = S(p)/p, ku T(1) është koha e versionit sekuencial. Ligji i Amdahl-it ${c("amdahl")} thotë se nëse një pjesë s e punës është e pandashme (serike), atëherë:`, { spacing: { after: 20, line: 252 } }));
add(EQ("S(p) = 1 / (s + (1 − s) / p),      S(∞) = 1 / s."));
add(P(`Gustafson ${c("gustafson")} e shikon problemin ndryshe: nëse madhësia e punës rritet me p dhe pjesa serike mbetet fikse në kohë, përshpejtimi i shkallëzuar është S(p) = p − s·(p − 1). Dy ligjet japin parashikime shumë të ndryshme (${F("teori")}), sepse supozojnë madhësi fikse ose të shkallëzuar të problemit; ne matim skedarë me madhësi fikse, prandaj Amdahl-i është modeli kryesor. Parametrin s e vlerësojmë nga matjet me metodën e katrorëve më të vegjël, dhe për çdo p llogarisim edhe metrikën e Karp–Flatt ${c("karpflatt")}:`, { spacing: { after: 20, line: 252 } }));
add(...Fig("teori", "fig_teori_amdahl.png", 5.2, "Parashikimi teorik i përshpejtimit sipas Amdahl-it (madhësi fikse) dhe Gustafson-it (madhësi e shkallëzuar) për pjesë serike të ndryshme."));
add(EQ("e(p) = (1/S(p) − 1/p) / (1 − 1/p)."));
add(P(`Nëse kostoja serike do të ishte konstante, e(p) do të ishte konstante; nëse e(p) rritet me p, humbjet rriten bashkë me numrin e proceseve (kosto nisjeje, konkurrencë për burime). Në procesorët me bërthama jo të barabarta, modeli me një parametër e shpjegon vetëm pjesërisht sjelljen e vërtetë ${c("hillmarty", "hennessy")}; këtë e shqyrtojmë me matje në Seksionin 3.10.3.`));

// =================================================================== 3. IMPLEMENTIMI
add(H1("3. Implementimi"), H2("3.1 Mjedisi dhe teknologjitë"));
add(...Tab("tek", "Mjedisi i zhvillimit dhe i matjeve.", ["Komponenti", "Përshkrimi"], [
  ["Gjuha", "Python 3.12.10"],
  ["Paralelizmi", `multiprocessing.Pool, metoda spawn ${c("mp")}; concurrent.futures për krahasim ${c("cf")}`],
  ["Ndërfaqja grafike", `PySide6 (Qt for Python) ${c("qt")}`],
  ["Grafikët dhe llogaritjet", `matplotlib ${c("mpl")}, NumPy ${c("numpy")}`],
  ["Testimi", `pytest ${c("pytest")}, pytest-qt dhe Coverage.py ${c("cov")}`],
  ["Matja e kohës", `time.perf_counter ${c("perf")}`],
  ["Procesori", `Intel Core i7-1255U: 10 bërthama (2 të performancës + 8 të efikasitetit), 12 fije logjike ${c("intel")}`],
  ["Memoria dhe sistemi", "31,7 GB RAM, Windows 11"],
], [2600, 7038]));

add(H2("3.2 Struktura e projektit"));
add(P(`Projekti përbëhet nga rreth 1 100 rreshta kod burimor dhe rreth 270 rreshta testesh (${T("struct")}; numërohen vetëm rreshtat jo bosh dhe pa komente). Struktura ndjek ndarjen në shtresa të Seksionit 2.3: çdo skedar ka një përgjegjësi të vetme dhe skedarët e mëdhenj (tabs.py) janë ata që përmbajnë vetëm kod ndërfaqeje.`));
add(...Tab("struct", "Skedarët e paketës pwc dhe madhësia e tyre.", ["Skedari", "Rreshta", "Përgjegjësia"], [
  ["pwc/core.py", "88", "ndarja në pjesë, tokenizimi dhe numërimi në blloqe"],
  ["pwc/gen.py", "34", "gjeneratori i korpusit sintetik Zipf"],
  ["pwc/engine.py", "138", "ekzekutuesit sekuencial dhe paralel, kohët, anulimi, gabimet"],
  ["pwc/analysis.py", "50", "përshpejtimi, efikasiteti, përshtatja e Amdahl-it, statistika e punëtorëve"],
  ["pwc/bench.py", "46", "harnesa e benchmark-ut dhe eksportimi CSV"],
  ["pwc/plots.py", "47", "figurat e përbashkëta për CLI dhe GUI"],
  ["pwc/cli.py, __main__.py", "101", "komandat gen, count, bench, gui"],
  ["pwc/gui/app.py", "114", "dritarja kryesore, menaxhimi i detyrës aktive"],
  ["pwc/gui/tabs.py", "389", "pesë skedat (Run, Results, Timeline, Benchmarks, Amdahl)"],
  ["pwc/gui/worker.py, charts.py", "84", "QThread me sinjale dhe widget për figurat matplotlib"],
  ["tests/ (6 skedarë)", "268", "46 teste automatike"],
  ["**Gjithsej pwc**", "**1 091**", ""],
], [3000, 1100, 5538], [L, CN, L]));

add(H2("3.3 Moduli core: ndarja dhe numërimi"));
add(P(`Moduli core.py (anëtarja A) implementon Algoritmat 1 dhe 2. Funksioni plan_chunks lexon skedarin me blloqe prej 64 KiB për të gjetur hapësirën e parë pas çdo kufiri nominal; count_range lexon intervalin e vet në blloqe të vogla dhe mbart fundin e paplotë të secilit bllok; count_bytes është funksioni i pastër që numëron fjalët e një buffer-i. Ndarja e përgjegjësive në këtë mënyrë e bën numërimin të testueshëm pa skedarë (për buffer-a) dhe me skedarë (për intervale). ${T("api")} liston ndërfaqet publike të moduleve core, gen dhe engine.`));
add(P(`Leximi në blloqe të vegjël nuk është vetëm kursim memorieje. Gjatë zhvillimit vumë re se dekodimi i 16 MB njëherësh ishte afërsisht dy herë më i ngadalshëm se blloqet 64 KiB (efekt i memories cache), dhe kjo dha një përshpejtim fals (shih Seksionin 3.11). Madhësia 64 KiB u zgjodh pas matjeve të blloqeve nga 8 deri në 16 384 KiB; vlerat 64–128 KiB ishin më të shpejtat.`));
add(...Tab("api", "Ndërfaqet publike të moduleve core, gen dhe engine.", ["Funksioni", "Hyrja", "Dalja / efekti"], [
  ["plan_chunks(path, n)", "rruga, n ≥ 1", "list[Chunk] (të njëpasnjëshme, të rreshtuara me hapësira); ValueError për n < 1"],
  ["count_bytes(data)", "bytes", "Counter me fjalët në shkronja të vogla"],
  ["count_range(path, start, end, block)", "rruga, interval, madhësia e bllokut", "Counter i intervalit, leximi në blloqe"],
  ["generate_corpus(path, size_mb, vocab, seed)", "rruga, madhësia, fjalori, farë", "numri i bajteve të shkruara; shpërndarje Zipf"],
  ["run_sequential(path, on_progress, cancel_event)", "rruga, callback, Event", "Result me një proces (blloqe 16 MB)"],
  ["run_parallel(path, workers, chunks_per_worker, strategy, on_progress, cancel_event)", "parametrat e Pool", "Result paralel; EngineError / CancelledError"],
], [3300, 2400, 3938]));
add(P(`Gjeneratori gen.py krijon korpuse sintetike me shpërndarje Zipf ${c("zipf")}, ku fjala me rangun *k* ka probabilitet proporcional me 1/k; përdor farë (seed) të fiksuar, kështu që korpusi është i riprodhueshëm. Shpërndarja e korpusit të përdorur në eksperimente verifikohet në Figurën ${FN("zipf")} (Seksioni 3.10.8).`));

add(H2("3.4 Moduli engine: ekzekutuesit dhe kohët"));
add(P(`Funksionet run_sequential dhe run_parallel (anëtarja B) kthejnë objektin Result. Versioni sekuencial përdor të njëjtën funksion count_range, duke e përpunuar skedarin në hapa 16 MB, kështu që krahasimi është i drejtë: i njëjti cikël i brendshëm dhe e njëjta memorie cache. Kohët maten me time.perf_counter ${c("perf")}, i cili është monoton dhe i përbashkët për të gjitha proceset në të njëjtën makinë; çdo punëtor kthen edhe (id e pjesës, PID, fillimi, mbarimi), nga të cilat vizatohet diagrama kohore.`));
add(...Tab("timings", "Kohët e matura në çdo ekzekutim paralel (në sekonda).", ["Çelësi", "Çfarë mat"], [
  ["plan", "planifikimi i pjesëve në prind (plan_chunks)"],
  ["startup", "krijimi i objektit Pool (thirrja multiprocessing.Pool)"],
  ["bootstrap", "nga fundi i krijimit të Pool deri kur fillon pjesa e parë: nisja e interpretuesve të rinj dhe importi i moduleve (spawn)"],
  ["map", "koha e murit e fazës së numërimit (përfshin bootstrap)"],
  ["merge", "koha e përbashkët e thirrjeve Counter.update në prind"],
  ["total", "koha totale nga thirrja deri te kthimi i Result"],
], [1500, 8138]));
add(P(`Kohën *bootstrap* e shtuam në një fazë të mëvonshme të projektit: matja fillestare e „startup“ përfshinte vetëm krijimin e Pool (0,04–0,1 s) dhe e fshihte koston reale të spawn, e cila del vetëm kur shikohet momenti kur fillon vërtet pjesa e parë (Seksioni 3.10.2). ${T("err")} tregon se si trajtohen situatat e gabimit.`));
add(...Tab("err", "Situatat e gabimit dhe sjellja e motorit.", ["Situata", "Përjashtimi", "Shembull mesazhi"], [
  ["skedari mungon ose nuk lexohet", "EngineError", "File not found: …"],
  ["workers < 1 ose chunks_per_worker < 1", "EngineError", "workers must be >= 1"],
  ["strategji e panjohur", "EngineError", "unknown strategy 'nope'"],
  ["punëtori dështon gjatë numërimit", "EngineError", "worker failed: …"],
  ["anulim nga përdoruesi", "CancelledError", "pool.terminate() thirret para ngritjes"],
  ["skedar bosh", "—", "kthen Result bosh pa krijuar Pool"],
], [3600, 2000, 4038]));

add(H2("3.5 Analiza, benchmark-u dhe figurat"));
add(P(`Moduli analysis.py (anëtarja C) llogarit përshpejtimin dhe efikasitetin dhe vlerëson s duke minimizuar shumën e katrorëve të gabimeve me kërkim në rrjetë mbi [0, 1] (2 001 pika) dhe përpunim lokal; metoda nuk kërkon vlerë fillestare dhe kostoja është e papërfillshme sepse modeli ka një parametër. Funksioni worker_stats jep çekuilibrin e ngarkesës (koha maksimale e punës ndaj mesatares) dhe shfrytëzimin e punëtorëve (koha totale e punës ndaj numrit të punëtorëve shumëzuar me dritaren e fazës map). Moduli bench.py ekzekuton krahasimet dhe verifikon që çdo rezultat paralel është i barabartë me atë sekuencial; plots.py ndërton figurat që përdoren si nga komanda (PNG), ashtu edhe nga ndërfaqja (të ngulitura).`));

add(H2("3.6 Ndërfaqja e komandave"));
add(P(`Komanda pwc ofron katër nënkomanda (${T("cli")}). Dalja e komandës count tregon kohët e fazave, përshpejtimin, efikasitetin dhe verifikimin e barazisë; çdo gabim i pritur kthen kodin 2 dhe një mesazh në stderr.`));
add(...Tab("cli", "Nënkomandat e ndërfaqes së komandave.", ["Komanda", "Parametrat kryesorë", "Qëllimi"], [
  ["gen", "path, --size-mb, --vocab, --seed", "gjeneron korpus sintetik Zipf"],
  ["count", "path, --workers, --chunks-per-worker, --strategy, --top", "krahason sekuencial me paralel dhe tregon fjalët kryesore"],
  ["bench", "path, --workers 1,2,4,8, --repeats, --out", "matje për disa p, përshtatje Amdahl, eksport CSV dhe PNG"],
  ["gui", "—", "hap ndërfaqen grafike"],
], [1200, 4300, 4138]));
add(...Box("Shembull i daljes së komandës pwc count (skedar 105 MB, 8 procese)", cliSample, true));

add(H2("3.7 Ndërfaqja grafike"));
add(P(`Aplikacioni grafik (Figurat ${FN("guirun")}–${FN("guiamdahl")}) ka pesë skeda: Run, Results, Timeline, Benchmarks dhe Amdahl. Dritarja kryesore mban një detyrë aktive në çdo kohë (is_busy) dhe çaktivizon kontrollet gjatë ekzekutimit. Klasa TaskThread (QThread) ekzekuton një funksion detyre me dy argumente — një funksion emetimi dhe një Event anulimi — dhe e komunikon me dritaren vetëm përmes sinjaleve (${T("sig")}).`));
add(...Tab("sig", "Sinjalet e TaskThread dhe përdorimi i tyre.", ["Sinjali", "Emetohet kur", "Përdoruesi"], [
  ["progress(object)", "përfundon një pjesë ose ndryshon faza", "Run: shiritat; Benchmarks: rreshtat e tabelës"],
  ["finished_ok(object)", "detyra përfundon me sukses", "kalon te Results/Timeline ose Amdahl"],
  ["failed(str)", "EngineError ose përjashtim tjetër", "mesazh i kuq dhe status bar"],
  ["cancelled()", "CancelledError", "statusi „Cancelled“"],
], [2400, 3500, 3738]));
add(P(`Skeda **Run** zgjedh skedarin (ose gjeneron korpus), numrin e punëtorëve, pjesët për punëtor dhe strategjinë, dhe tregon shiritin e përgjithshëm dhe një shirit për secilin proces (numri i pjesëve të përfunduara; shiritat dalin të pabarabartë sepse shpërndarja është dinamike). **Results** tregon kohët, përshpejtimin, kontrollin e saktësisë dhe tabelën e fjalëve më të shpeshta me eksportim CSV.`));
add(...FigRow([
  { key: "guirun", file: "gui_run.png", width: 3.2, caption: "Skeda Run pas një ekzekutimi me 8 procese." },
  { key: "guiresults", file: "gui_results.png", width: 3.2, caption: "Skeda Results: kohët, përshpejtimi dhe kontrolli i saktësisë." },
]));
add(P("Një rrjedhë tipike përdorimi është:", { spacing: { after: 40, line: 252 } }));
add(B("zgjidhet një skedar ekzistues ose gjenerohet një korpus sintetik me butonin Generate corpus;"));
add(B("caktohet numri i punëtorëve (paracaktuar min(CPU, 8)), pjesët për punëtor (4) dhe strategjia e kalimit të të dhënave;"));
add(B("Run comparison ekzekuton fillimisht versionin sekuencial e pastaj atë paralel, kurrë njëkohësisht, që matjet të mos ndikojnë njëra-tjetrën;"));
add(B("shiritat tregojnë përparimin, ndërsa Cancel e ndërpret ekzekutimin dhe e mbyll Pool-in;"));
add(B("te Results shihen përshpejtimi dhe mesazhi i gjelbër i barazisë së rezultateve; te Timeline shihet ndarja e punës;"));
add(B("te Benchmarks jepet lista e numrave të proceseve (p.sh. 1,2,4,8) dhe numri i përsëritjeve; rezultatet eksportohen në CSV ose PNG."));
add(P("Vendimet e ndërfaqes synojnë qëndrueshmëri: gabimet shfaqen si mesazh i kuq pa gjurmë gabimi, kontrollet çaktivizohen gjatë ekzekutimit, numri i paracaktuar i punëtorëve kufizohet në 8 për të mos e mbingarkuar makinën, dhe figurat e matplotlib janë të ngulitura në Qt përmes FigureCanvasQTAgg."));

add(P(`Skeda **Timeline** vizaton diagramën kohore të punëtorëve dhe tregon çekuilibrin dhe shfrytëzimin; **Benchmarks** ekzekuton matje me disa numra procesesh dhe tregon tabelën dhe ndarjen e kohës në faza; **Amdahl** përshtat modelin dhe jep një parashikim „po sikur“ për çdo numër procesesh. Në Figurat ${FN("guibench")} dhe ${FN("guiamdahl")} skedat shfaqin të dhënat e eksperimentit E1 (matur me të njëjtën harnesë), të ngarkuara në skeda; matjet e drejtpërdrejta brenda procesit grafik, kur dritarja nuk është në plan të parë, dhanë një bazë sekuenciale më të ngadaltë dhe nuk janë përdorur (Seksioni 3.11).`));
add(...FigRow([
  { key: "guitimeline", file: "gui_timeline.png", width: 3.2, caption: "Skeda Timeline: një rresht për punëtor, një bllok për pjesë." },
  { key: "guibench", file: "gui_bench.png", width: 3.2, caption: "Skeda Benchmarks me të dhënat e eksperimentit E1." },
]));
add(...Fig("guiamdahl", "gui_amdahl.png", 3.1, "Skeda Amdahl: përshtatja e modelit dhe parashikimi „po sikur“."));

add(H2("3.8 Testimi"));
add(P(`Projekti ka 46 teste automatike me pytest ${c("pytest")} (${T("tests")}). Strategjia ka katër nivele: (1) teste njësie për funksionet e pastra (tokenizimi, formulat); (2) teste të bazuara në veti (property-based) për ndarjen e pjesëve, ku çdo korpus dhe çdo numër pjesësh duhet të japë të njëjtin fjalor me versionin pa ndarje; (3) teste integrimi për motorin (paralel = sekuencial për të dy strategjitë dhe 1, 2, 4 procese, gabimet, anulimi); (4) teste të GUI pa dritare (platforma offscreen) që provojnë rrjedhën e plotë të dritares. Testet nuk varen nga skedarë të jashtëm: çdo test krijon korpusin e vet të përkohshëm.`));
add(P("Disa teste të zgjedhura që ruajnë korrektësinë:", { spacing: { after: 40, line: 252 } }));
add(B("test_no_word_is_split: një korpus me fjalë të gjata (p.sh. supercalifragilistic) ndahet në 13 pjesë dhe shuma e fjalorëve të pjesëve duhet të jetë e barabartë me fjalorin e skedarit të plotë;"));
add(B("test_utf8_multibyte_not_split: tekst me karaktere ë, ç dhe ü ndahet në 9 pjesë; asnjë karakter nuk dëmtohet;"));
add(B("test_count_range_streaming_blocks_match_whole: rezultati nuk varet nga madhësia e bllokut (1, 7, 64 dhe 100 000 bajte);"));
add(B("test_parallel_equals_sequential: dy strategji dhe tre numra procesesh (1, 2, 4) kundrejt versionit sekuencial;"));
add(B("test_cancel: një Event i vendosur paraprakisht shkakton CancelledError;"));
add(B("test_fit_recovers_known_serial_fraction: sintetizon përshpejtime me s të njohur (0; 0,05; 0,2; 0,5) dhe kontrollon që përshtatja e rikthen s brenda 0,001."));
add(...Tab("tests", "Testet automatike sipas modulit.", ["Moduli", "Teste", "Çfarë verifikohet"], [
  ["core", "12", "pjesët mbulojnë skedarin pa boshllëqe, asnjë fjalë e ndarë, UTF-8, skedar bosh dhe pa hapësira, n më i madh se madhësia, leximi me blloqe shumë të vogla"],
  ["gen", "3", "madhësia e korpusit, përcaktueshmëria me seed, shpërndarja Zipf"],
  ["engine", "12", "rezultati paralel = sekuencial; kohët (përfshirë bootstrap); përparimi; gabimet; skedari bosh; anulimi"],
  ["analysis", "10", "formulat, përshtatja e Amdahl-it rikthen s të njohur (edhe me zhurmë), worker_stats"],
  ["bench / CLI", "4", "rreshtat e benchmark-ut, eksportimi CSV, komandat gen, count dhe bench"],
  ["GUI", "5", "thread-i emeton rezultate identike, dështimin dhe anulimin; rrjedha e plotë e dritares"],
  ["**Gjithsej**", "**46**", ""],
], [1500, 800, 7338], [L, CN, L]));
add(P(`Mbulimi i kodit i matur me Coverage.py ${c("cov")} është 88% (935 deklarata, 111 të pambuluara; ${T("cov")}). Modulet e logjikës (core, analysis, bench, cli, engine) kanë mbulim mbi 90%; pjesët më pak të mbuluara janë degët e anulimit dhe të gabimeve në GUI dhe pika e hyrjes __main__.`));
add(...Tab("cov", "Mbulimi i kodit sipas modulit.", ["Moduli", "Mbulimi", "Moduli", "Mbulimi"], [
  ["core.py", "96%", "gui/app.py", "76%"],
  ["gen.py", "100%", "gui/tabs.py", "89%"],
  ["engine.py", "90%", "gui/worker.py", "54%"],
  ["analysis.py", "97%", "gui/charts.py", "100%"],
  ["bench.py", "97%", "plots.py", "100%"],
  ["cli.py", "92%", "__main__.py", "0%"],
], [2200, 2000, 2800, 2638], [L, CN, L, CN]));
add(P(`Testet zbuluan edhe një gabim real në vetë testin e GUI: një garë (race condition) midis përfundimit të thread-it dhe nisjes së detyrës tjetër. Pas sinjalit finished_ok, thread-i ende nuk ishte shënuar si i lirë (sinjali finished përpunohet në ciklin e ngjarjeve), kështu që nisja e menjëhershme e benchmark-ut injorohej dhe testi priste pafundësisht. Zgjidhja ishte shtimi i vetisë is_busy dhe pritja e saj me ciklin e ngjarjeve; u verifikua me 6 ekzekutime nën ngarkesë të plotë të CPU-së.`));

add(H2("3.9 Eksperimentet: plani dhe metodologjia"), H3("3.9.1 Plani i eksperimenteve"));
add(P(`Tetë eksperimente (${T("exp")}) i përgjigjen hipotezave të Tabelës 1. Të gjitha përdorin korpuse sintetike Zipf; përveç nëse thuhet ndryshe, skedari kryesor është 105 MB (14,1 milionë fjalë, 5 000 fjalë të ndryshme).`));
add(...Tab("exp", "Plani i eksperimenteve.", ["ID", "Pyetja", "Ndryshorja", "Konfigurimi", "Raunde"], [
  ["E1", "Si shkallëzohet koha me p?", "p ∈ {1, 2, 4, 6, 8, 10, 12}", "105 MB, k = 4", `${d.meta.repeats}`],
  ["E2", "A ndikon strategjia e kalimit?", "byte_range / parent_reads", "p = 8", `${d.meta.repeats_small}`],
  ["E3", "Nga cila madhësi paguhet paralelizmi?", "madhësia 1–100 MB", "p = 8", `${d.meta.repeats}`],
  ["E4", "Sa pjesë për punëtor?", "k ∈ {1, 2, 4, 8, 16, 32}", "p = 8", `${d.meta.repeats_small}`],
  ["E5", "Si ndahet ngarkesa?", "një ekzekutim me intervale kohore", "p = 8, k = 4", "1"],
  ["E6", "Fije apo procese?", "ThreadPool / Pool, p ∈ {1, 2, 4, 8}", "32 MB, 8 bërthama E", `${d.meta.repeats_small}`],
  ["E7", "Ndikimi i fjalorit në bashkim", "V ∈ {1 000, …, 200 000}", "32 MB, p = 8", `${d.meta.repeats_small}`],
  ["E8", "Si ndikon lloji i bërthamës?", "CPU i vetëm; vetëm E; vetëm P", "16 / 32 MB", `${d.meta.repeats_small}`],
], [600, 2900, 2900, 2238, 1000], [CN, L, L, L, CN]));

add(H3("3.9.2 Metodologjia, zhurma dhe variancat"));
add(P(`Të gjitha matjet janë bërë në të njëjtin laptop (${T("tek")}), me skedarë sintetikë të ruajtur jashtë dosjes së sinkronizuar të OneDrive. Procesori i një laptopi ndryshon shpejtësi me temperaturën dhe me burimin e energjisë, dhe (siç do të tregojmë në Seksionin 3.10.3) varet edhe nga lloji i bërthamës ku e vendos sistemi operativ; prandaj kohët absolute të të njëjtit program ndryshuan deri në rreth 30% midis seancave (p.sh. koha sekuenciale për 100 MB: 5,4–7,5 s), ndërsa raportet mbetën shumë më të qëndrueshme (3,3–3,6× me 8 procese). Duke ndjekur rekomandimet e Hoefler dhe Belli ${c("hoefler")}: (i) çdo eksperiment ndërthur ekzekutimet e sekuencialit dhe të çdo konfigurimi paralel në çdo raundë; (ii) raundi i parë hidhet si ngrohje; (iii) raportohet mediana e ${d.meta.repeats} raundave (${d.meta.repeats_small} për eksperimentet e strategjisë dhe të pjesëve); (iv) para çdo eksperimenti bëhet pauzë ftohjeje prej 60–100 s; (v) çdo rezultat paralel verifikohet të jetë i barabartë me atë sekuencial; (vi) ruhen të gjitha matjet individuale. Çdo eksperiment është i vetë-mjaftueshëm: përshpejtimi llogaritet vetëm kundrejt bazës së matur në të njëjtin eksperiment.`));
add(...Fig("variancat", "fig_variancat.png", 5.2, "Të gjitha matjet individuale të eksperimentit E1 (5 raunda pas ngrohjes); vija e kuqe është mediana."));
add(P(`${F("variancat")} tregon se brenda një eksperimenti të ndërthurur, përhapja e matjeve është e vogël (zakonisht nën 5% rreth medianës), prandaj medianat janë të besueshme; ndryshimi i madh ndodh vetëm midis seancave të ndryshme.`));

// ---- 3.10 results
add(H2("3.10 Rezultatet dhe diskutimi"), H3("3.10.1 Shkallëzimi me numrin e proceseve (E1)"));
add(P(`${F("perspejtimi")} dhe ${T("scal")} tregojnë rezultatet për skedarin prej ${fm(mb, 0)} MB, me bazë sekuenciale T(1) = ${fm(tseq)} s. Me 1 proces versioni paralel kërkon ${fm(R[1].t_par)} s (${fm(R[1].speedup)}×), pra kostoja e infrastrukturës së Pool për një proces është e papërfillshme. Përshpejtimi rritet deri në ${fm(best.speedup, 1)}× me ${best.workers} procese dhe pastaj ndalon (me 12 procese: ${fm(R[12].speedup, 1)}×). Efikasiteti bie nga ${pc(R[2].efficiency)}% me 2 procese në ${pc(R[8].efficiency)}% me 8. Përshtatja e Amdahl-it jep s = ${fm(sFit, 3)}, pra kufi teorik 1/s ≈ ${fm(1 / sFit, 1)}×, dhe kurba e përshtatur ndjek mirë pikat e matura. Metrika e Karp–Flatt rritet nga ${fm(kf(R[2]), 2)} me 2 procese në ${fm(kf(R[12]), 2)} me 12: pjesa „serike“ efektive nuk është konstante, pra humbjet rriten me numrin e proceseve dhe nuk vijnë vetëm nga një pjesë serike e fiksuar e kodit.`));
add(...Fig("perspejtimi", "fig4_perspejtimi.png", 5.4, "Përshpejtimi dhe efikasiteti në varësi të numrit të proceseve (skedar 105 MB, mediana e 5 raundave)."));
add(...Tab("scal", "Rezultatet e shkallëzimit (mediana e 5 raundave).", ["p", "T(p) [s]", "S(p)", "E(p) [%]", "Nisja [s]", "Jo-llogaritëse [%]", "Karp–Flatt e"],
  d.scalability.map((r) => [r.workers, fm(r.t_par), fm(r.speedup), pc(r.efficiency), fm(r.bootstrap), pc(share(r)), r.workers === 1 ? "—" : fm(kf(r), 2)]),
  [700, 1400, 1200, 1300, 1400, 1900, 1738], [CN, CN, CN, CN, CN, CN, CN]));

add(H3("3.10.2 Ku humbet koha (E1, E5)"));
add(P(`${F("fazat")} e ndan kohën e ekzekutimit paralel në faza. Planifikimi dhe krijimi i Pool janë të papërfillshëm, por nisja e proceseve (spawn dhe import i moduleve) kushton ${fm(bootMin)}–${fm(bootMax)} s dhe rritet me numrin e proceseve; me 8 procese ajo është ${fm(R[8].bootstrap)} s nga ${fm(R[8].t_par)} s, ndërsa e gjithë kostoja jo-llogaritëse (planifikim, Pool, nisje, bashkim) është ${pc(share(R[8]))}% e kohës. Diagrama kohore (${F("timeline")}) e tregon drejtpërdrejt: asnjë punëtor nuk nis punën para ${fm(tFirst)} s. Kjo është kosto e fiksuar për çdo ekzekutim dhe ndikon sidomos skedarët e vegjël (Seksioni 3.10.6).`));
add(...Fig("fazat", "fig5_fazat.png", 5.4, "Ndarja e kohës së ekzekutimit paralel në faza (skedar 105 MB)."));
add(...Fig("timeline", "fig6_timeline.png", 5.4, "Diagrama kohore me 8 procese: çdo vijë është një proces, çdo bllok një pjesë."));
add(P(`Pasi nisin, punëtorët janë të zënë pothuajse gjatë gjithë kohës: shfrytëzimi gjatë fazës map është ${pc(tl.stats.utilization)}% dhe çekuilibri (koha maksimale e punës ndaj mesatares) është ${fm(tl.stats.imbalance)}. ${F("punetoret")} tregon kohën e zënë për secilin punëtor; shpërndarja dinamike e pjesëve e mban ngarkesën pothuajse të barabartë edhe pse bërthamat nuk janë të barabarta.`));
add(...Fig("punetoret", "fig_punetoret.png", 5.0, "Koha e zënë për secilin nga 8 punëtorët në një ekzekutim."));

add(H3("3.10.3 Procesori hibrid dhe kapaciteti i makinës (E8)"));
add(P(`Rezultati i E1 ngre një pyetje: edhe pa kostot jo-llogaritëse, përshpejtimi i llogaritjes së pastër me 8 procese është ${fm(sCompute(R[8]), 1)}× dhe jo 8×; me 12 procese ${fm(sCompute(R[12]), 1)}×. Kostoja jo-llogaritëse e matur, e shprehur si pjesë e T(1) (si në ligjin e Amdahl-it), është vetëm ${pc(ovh(R[8]) / tseq)}% me 8 procese dhe ${pc(ovh(R[12]) / tseq)}% me 12, shumë më pak se s = ${fm(sFit, 2)} e përshtatur. Pra pjesa serike e kodit nuk e shpjegon kufirin. Për ta testuar hipotezën e harduerit, e fiksuam procesin në një procesor logjik të vetëm në një kohë dhe matëm shpejtësinë e një fije (${F("berthamat")}).`));
add(...Fig("berthamat", "fig_berthamat.png", 5.2, "Koha e numërimit të 16 MB nga një fije e fiksuar në secilin procesor logjik."));
add(P(`CPU 0–3 (dy bërthamat e performancës, P, me hyper-threading) kërkojnë mesatarisht ${fm(tP)} s, ndërsa CPU 4–11 (tetë bërthamat e efikasitetit, E) ${fm(tE)} s: një bërthamë E është ${fm(1 / ratio, 1)}× më e ngadaltë. Kjo shpjegon dy dukuri që na hutuan gjatë matjeve. Së pari, e njëjta punë me një proces të vetëm mund të zgjasë 5,7 s ose 13 s, sipas bërthamës ku e vendos sistemi operativ; në përpjekjen e parë të eksperimentit fije–procese (pa fiksim), Pool me 1 punëtor ishte ${fm(unp.t_seq / unpProc1.t, 2)} herë më i shpejtë se versioni sekuencial në procesin kryesor (${fm(unpProc1.t)} s kundrejt ${fm(unp.t_seq)} s). Së dyti, përshpejtimi nuk i afrohet numrit të proceseve, sepse proceset shtesë ekzekutohen në bërthama më të ngadalta.`));
add(P(`**Modeli i kapacitetit.** Hyper-threading nuk jep përfitim për këtë punë: me 4 procese të fiksuar në bërthamat P përshpejtimi është ${fm(pAt(4).speedup)}×, pothuajse i njëjtë me ${fm(pAt(2).speedup)}× me 2 procese. Prandaj kapaciteti i makinës matet në „bërthama P ekuivalente“: C = n_P + n_E·(t_P/t_E) = 2 + 8·${fm(ratio)} ≈ ${fm(cap, 1)}. Përshpejtimi i llogaritjes së pastër me 10 dhe 12 procese është ${fm(sCompute(R[10]), 1)}× dhe ${fm(sCompute(R[12]), 1)}×, pra ${pc(sCompute(R[10]) / cap)}% dhe ${pc(sCompute(R[12]) / cap)}% e kapacitetit (${F("kapaciteti")}, majtas). Rrjedhimisht, kufiri i përshpejtimit është kapaciteti i harduerit dhe jo pjesa serike e kodit.`));
add(...Fig("kapaciteti", "fig_kapaciteti.png", 5.4, "Majtas: përshpejtimi i llogaritjes së pastër kundrejt kapacitetit të llogaritur. Djathtas: shkallëzimi kur proceset fiksohen vetëm në bërthamat E ose vetëm në bërthamat P."));
add(P(`Kur proceset fiksohen vetëm në tetë bërthamat E (homogjene), përshpejtimi me 8 procese është ${fm(eAt(8).speedup)}× (${F("kapaciteti")}, djathtas), më i dobët se 8 sepse skedari 32 MB është i vogël dhe kostoja fikse e nisjes (rreth 0,4 s) përbën një pjesë të madhe të kohës prej ${fm(eAt(8).t_par)} s. Kjo e konfirmon edhe njëherë ndikimin e kostos fikse (Seksioni 3.10.6). Hipoteza H3 mbështetet, por me kujdes: kapaciteti ${fm(cap, 1)} është llogaritur nga matje me një fije dhe supozon se bërthamat shkallëzohen pa ndërhyrje të ndërsjellë Vlera ${fm(pAt(1).speedup)}× (efikasitet mbi 100%) me 1 proces në bërthamat P është brenda zhurmës së vendosjes së bazës sekuenciale dhe nuk interpretohet (${T("e8tab")}).`));

add(H3("3.10.4 Ekuilibri i ngarkesës dhe numri i pjesëve (E4)"));
add(P(`Për të parë ndikimin e numrit të pjesëve për punëtor e ndryshuam k nga 1 në 32 (${F("strategjite")}, djathtas): koha më e mirë u mat me k = ${cpwBest.cpw} (${fm(cpwBest.total)} s), ndërsa me k = 32 ajo rritet në ${fm(cpw32.total)} s për shkak të kostos së më shumë detyrave. Çekuilibri ndryshon pak (${fm(Math.min(...cpw.map((x) => x.imbalance)))}–${fm(Math.max(...cpw.filter((x) => x.cpw !== 2).map((x) => x.imbalance)))}) për shumicën e vlerave, me përjashtim të k = 2 (${fm(cpw2.imbalance)}); me ${d.meta.repeats_small} përsëritje nuk mund të themi nëse kjo është efekt sistematik apo rastësi e planifikimit nga sistemi operativ. Dallimet midis k = 4, 8 dhe 16 janë të vogla, prandaj e mbajtëm k = 4 si vlerë të paracaktuar.`));

add(H3("3.10.5 Strategjia e kalimit të të dhënave (E2)"));
add(P(`Hipoteza H2 nuk u vërtetua. Me 8 procese, byte_range kërkoi ${fm(st.byte_range.total)} s dhe parent_reads ${fm(st.parent_reads.total)} s (baza sekuenciale në të njëjtin eksperiment: ${fm(st.sequential.total)} s), pra ndryshimi (${fm(stDiff * 100, 1)}%) është brenda zhurmës së matjes (${F("strategjite")}, majtas). Shpjegimi është raporti i ulët komunikim/llogaritje: dërgimi i ${fm(mb, 0)} MB përmes kanaleve të proceseve kushton shumë më pak se numërimi i tyre, dhe skedari ndodhet tashmë në cache-in e sistemit të skedarëve. Pritet që byte_range të ketë avantazh kur leximi nga disku ose rrjeti është i ngadalshëm ose kur numri i proceseve është shumë i madh, por këtë nuk e kemi matur.`));
add(...Fig("strategjite", "fig8_strategjite.png", 5.4, "Majtas: strategjitë e kalimit të të dhënave (p = 8). Djathtas: ndikimi i numrit të pjesëve për punëtor."));

add(H3("3.10.6 Ndikimi i madhësisë së skedarit (E3)"));
add(P(`${F("madhesia")} tregon përshpejtimin me 8 procese për skedarë nga 1 deri në 100 MB. Për 1 MB paralelizmi është shumë më i ngadalshëm (${fm(sizes[1].speedup)}×: ${fm(sizes[1].t_par)} s kundrejt ${fm(sizes[1].t_seq)} s), sepse kostoja fikse e nisjes së proceseve është shumë më e madhe se puna e dobishme. Pika e kthesës (S = 1) ndodhet midis 4 MB (${fm(sizes[4].speedup)}×) dhe 16 MB (${fm(sizes[16].speedup)}×); me 100 MB përshpejtimi arrin ${fm(sizes[100].speedup)}×. Pra paralelizmi me procese paguhet vetëm kur puna e dobishme është shumë më e madhe se kostoja fikse e nisjes (H4).`));
add(...Fig("madhesia", "fig7_madhesia.png", 5.0, "Përshpejtimi me 8 procese në varësi të madhësisë së skedarit."));

add(H3("3.10.7 Fije kundrejt proceseve (E6)"));
add(P(`Për të provuar H5, e ekzekutuam të njëjtën punë (të njëjtat pjesë dhe i njëjti kod numërimi) me ThreadPoolExecutor ${c("cf")} dhe me Pool. Që krahasimi të jetë i drejtë, e fiksuam eksperimentin në tetë bërthamat E (homogjene), për të hequr efektin e bërthamave të ndryshme. Rezultati (${F("fije")}) është i qartë: fijet nuk japin asnjë përshpejtim (${fm(thAt(1).speedup)}×, ${fm(thAt(2).speedup)}×, ${fm(thAt(4).speedup)}× dhe ${fm(thAt(8).speedup)}× me 1, 2, 4 dhe 8 fije) — madje humbasin pak me më shumë fije — ndërsa proceset arrijnë ${fm(prAt(2).speedup)}×, ${fm(prAt(4).speedup)}× dhe ${fm(prAt(8).speedup)}× me 2, 4 dhe 8 procese. Kjo përputhet me sjelljen e GIL-it ${c("gil", "beazley")}: gjatë numërimit fija mban GIL, kështu që fijet e tjera presin.`));
add(...Fig("fije", "fig_fije_procese.png", 5.0, "Përshpejtimi i fijeve kundrejt proceseve për të njëjtën punë (të fiksuara në 8 bërthamat E)."));

add(H3("3.10.8 Ndikimi i madhësisë së fjalorit në bashkim (E7)"));
add(P(`Për H6 gjeneruam korpuse 32 MB me fjalor 1 000, 5 000, 50 000 dhe 200 000 fjalë (në fakt ${vocab.map((v) => v.distinct.toLocaleString("en-US").replace(",", " ")).join(", ")} fjalë të ndryshme). Koha e bashkimit me 8 procese rritet pothuajse lineisht me V: nga ${fm(v0.merge, 3)} s në ${fm(v3.merge, 2)} s (${F("fjalori")}, majtas), kurse përshpejtimi bie nga ${fm(vocab[1].speedup, 1)}× në ${fm(v3.speedup, 1)}×. Me fjalor 200 000, bashkimi serik është ${pc(v3.merge / v3.t_seq)}% e kohës sekuenciale; sipas Amdahl-it kjo është pikërisht pjesa serike që kufizon përshpejtimin. Për korpuse reale me miliona fjalë të ndryshme, bashkimi duhet përmirësuar (reduktim në pemë, ndarje e fjalëve sipas hash-it te disa bashkues).`));
add(...Fig("fjalori", "fig_fjalori.png", 5.2, "Majtas: koha e bashkimit kundrejt numrit të fjalëve të ndryshme (shkallë logaritmike). Djathtas: përshpejtimi me 8 procese."));
add(P(`Korpusi i përdorur në eksperimentet e tjera ka fjalor të vogël (5 000), prandaj bashkimi aty është i lirë (rreth ${fm(R[8].merge * 1000, 0)} ms me 8 procese). Shpërndarja e frekuencave të tij ndjek ligjin Zipf: pjerrësia e drejtëzës në shkallë log–log është ${fm(zipfSlope, 2).replace('-', '−')} (vlera ideale −1) (${F("zipf")}), që e verifikon gjeneratorin.`));
add(...Fig("zipf", "fig_zipf.png", 5.0, "Shpërndarja e frekuencave të korpusit sintetik kundrejt shpërndarjes ideale Zipf."));

add(H3("3.10.9 Përmbledhja e hipotezave"));
add(...Tab("hiprez", "Rezultati i çdo hipoteze.", ["ID", "Rezultati", "Evidenca"], [
  ["H1", "Konfirmuar", "fjalori paralel = sekuencial në çdo matje (mijëra krahasime) dhe në 46 teste"],
  ["H2", "Nuk u konfirmua", `byte_range ${fm(st.byte_range.total)} s kundrejt parent_reads ${fm(st.parent_reads.total)} s (ndryshim ${fm(stDiff * 100, 1)}%)`],
  ["H3", "Konfirmuar", `S max = ${fm(best.speedup, 1)}× me ${best.workers} procese; kapaciteti i harduerit ≈ ${fm(cap, 1)}; e(p) rritet nga ${fm(kf(R[2]), 2)} në ${fm(kf(R[12]), 2)}`],
  ["H4", "Konfirmuar", `pika e kthesës midis 4 MB (${fm(sizes[4].speedup)}×) dhe 16 MB (${fm(sizes[16].speedup)}×)`],
  ["H5", "Konfirmuar", `fije ${fm(thAt(8).speedup)}× kundrejt procese ${fm(prAt(8).speedup)}× me 8 punëtorë`],
  ["H6", "Konfirmuar", `bashkimi ${fm(v0.merge, 3)} s → ${fm(v3.merge, 2)} s; përshpejtimi ${fm(vocab[1].speedup, 1)}× → ${fm(v3.speedup, 1)}×`],
], [700, 1900, 7038], [CN, L, L]));

add(H3("3.10.10 Kërcënimet ndaj vlefshmërisë"));
add(B("**Të brendshme.** Shpejtësia e procesorit ndryshon me temperaturën, burimin e energjisë dhe vendosjen e proceseve në lloje bërthamash; aplikacione të tjera në sfond (Docker, shfletues) ndajnë procesorin. Masat: ndërthurje, ngrohje, mediana, pauza ftohjeje dhe ruajtje e të gjitha matjeve; megjithatë kohët absolute nuk janë plotësisht të riprodhueshme."));
add(B("**Të jashtme.** Një makinë, një sistem operativ dhe të dhëna sintetike me fjalor të vogël; tokenizues i thjeshtë. Rezultatet nuk gjeneralizohen automatikisht te makina të tjera, korpuse reale ose skedarë shumë më të mëdhenj."));
add(B("**Të konstruktit.** Skedari ndodhet në cache-in e sistemit të skedarëve, prandaj matjet janë optimiste për leximin nga disku; përshpejtimi mund të jetë më i ulët për skedarë që nuk kanë hyrë në cache."));
add(B(`**Statistikore.** Me ${d.meta.repeats} (ose ${d.meta.repeats_small}) raunda raportojmë medianën dhe variancën, por jo intervale besimi; dallimet nën 5% (p.sh. H2) nuk interpretohen.`));

add(H3("3.10.11 Tabelat e plota të matjeve"));
add(P(`Për riprodhueshmëri, tabelat e mëposhtme japin të dhënat pas figurave (të gjitha vlerat janë mediana, përveç Tabelës ${TN("raw")} që jep çdo matje individuale). Skedari i plotë me të gjitha rezultatet ruhet në formë JSON së bashku me skriptet që i prodhojnë (tools/run_experiments.py).`));
add(...Tab("raw", "Eksperimenti E1: të gjitha matjet individuale pas ngrohjes (sekonda) dhe mediana.", ["Konfigurimi", "R1", "R2", "R3", "R4", "R5", "Mediana"],
  [["sekuencial", ...R[1].seq_runs.map((x) => fm(x)), fm(R[1].t_seq)],
    ...d.scalability.map((r) => [`p = ${r.workers}`, ...r.par_runs.map((x) => fm(x)), fm(r.t_par)])],
  [1900, 1150, 1150, 1150, 1150, 1150, 1988], [L, CN, CN, CN, CN, CN, CN]));
add(...Tab("sizes", "Eksperimenti E3: madhësia e skedarit (p = 8).", ["Madhësia [MB]", "Sekuencial [s]", "Paralel [s]", "Përshpejtimi"],
  d.sizes.map((x) => [x.mb, fm(x.t_seq, 3), fm(x.t_par, 3), fm(x.speedup)]), [2400, 2400, 2400, 2438], [CN, CN, CN, CN]));
add(...Tab("cpwtab", "Eksperimenti E4: pjesë për punëtor (p = 8).", ["k", "Koha totale [s]", "Çekuilibri", "Shfrytëzimi [%]"],
  d.cpw.map((x) => [x.cpw, fm(x.total), fm(x.imbalance), pc(x.utilization)]), [2400, 2400, 2400, 2438], [CN, CN, CN, CN]));
add(...Tab("vocabtab", "Eksperimenti E7: madhësia e fjalorit (32 MB, p = 8).", ["V nominal", "V i matur", "Sekuencial [s]", "Paralel [s]", "Bashkimi [s]", "Përshpejtimi"],
  d.vocab.map((x) => [x.vocab, x.distinct, fm(x.t_seq), fm(x.t_par), fm(x.merge, 3), fm(x.speedup)]), [1500, 1500, 1700, 1600, 1700, 1638], [CN, CN, CN, CN, CN, CN]));
add(...Tab("e8tab", "Eksperimenti E8: shkallëzimi kur proceset fiksohen në një lloj bërthame (32 MB).", ["Bërthamat", "p", "Koha [s]", "Përshpejtimi", "Efikasiteti [%]"],
  [...d.affinity.E.map((x) => ["8 × E", x.workers, fm(x.t_par), fm(x.speedup), pc(x.efficiency)]),
    ...d.affinity.P.map((x) => ["2 × P (4 fije)", x.workers, fm(x.t_par), fm(x.speedup), pc(x.efficiency)])],
  [2400, 1200, 1900, 2000, 2138], [L, CN, CN, CN, CN]));

add(H2("3.11 Probleme të hasura dhe mësime"));
add(B("**Bazë e padrejtë.** Në versionin e parë ekzekutuesi sekuencial dekodonte 16 MB njëherësh dhe rezultoi rreth dy herë më i ngadalshëm se punëtorët me pjesë më të vogla. Kjo dha një përshpejtim „super-linear“ të pamundur (rreth 4× me 2 procese). Zgjidhja ishte një cikël i përbashkët me blloqe 64 KiB."));
add(B("**Matje të paqëndrueshme.** Pa raundë ngrohjeje dhe me skedarët brenda OneDrive, koha sekuenciale ndryshonte nga 7,5 në 15 s midis ekzekutimeve të njëpasnjëshme. Shkaku i plotë nuk u izolua në atë çast; më vonë zbuluam se një pjesë e madhe e zhurmës vinte nga vendosja e procesit në bërthama P ose E (Seksioni 3.10.3). Masat e Seksionit 3.9.2 e reduktuan zhurmën."));
add(B("**Kosto e fshehur.** Matja fillestare e „startup“ përfshinte vetëm krijimin e Pool dhe e fshihte koston reale të spawn. Shtuam kohën bootstrap, e cila tregoi se nisja e proceseve është pjesa më e madhe e kostos jo-llogaritëse."));
add(B("**Gara në testin e GUI.** Një test dështoi ndonjëherë nën ngarkesë (Seksioni 3.8); u zgjidh duke pritur gjendjen „jo e zënë“ me ciklin e ngjarjeve."));
add(B("**Matjet brenda GUI.** Kur dritarja e aplikacionit nuk ishte në plan të parë, baza sekuenciale dilte 1,3–1,4× më e ngadaltë se një Pool me një punëtor, çka jep efikasitet mbi 100%. Këto matje nuk u përdorën në raport; skedat Benchmarks dhe Amdahl në figura shfaqin të dhënat e E1."));
add(B("**Mësim i përgjithshëm.** Në një procesor hibrid, një matje e vetme është e pamjaftueshme: duhen përsëritje, ngrohje, dhe njohuri për vendosjen e proceseve; përndryshe përfundimet mund të dalin të gabuara."));

// =================================================================== 4. PËRFUNDIMI
add(H1("4. Përfundimi"), H2("4.1 Përmbledhje"));
add(P(`Ndërtuam një numërues paralel fjalësh me multiprocessing.Pool që ndan skedarin në pjesë me kufij të rregulluar, numëron paralelisht me procese që lexojnë vetë intervalin e tyre dhe bashkon rezultatet. Korrektësia është siguruar me argument formal (Seksioni 2.5) dhe me 46 teste (mbulim 88%), dhe çdo matje verifikon barazinë me versionin sekuencial. Aplikacioni përfshin komandë, benchmark me analizë Amdahl dhe ndërfaqe grafike në PySide6. Për një skedar prej ${fm(mb, 0)} MB, përshpejtimi maksimal i matur është ${fm(best.speedup, 1)}× me ${best.workers} procese.`));
add(H2("4.2 Përgjigjet ndaj hipotezave"));
add(B("**H1** (saktësia) u konfirmua: fjalori paralel është identik me atë sekuencial në çdo matje."));
add(B(`**H2** nuk u konfirmua: strategjia e kalimit të të dhënave nuk ndikoi dukshëm (${fm(stDiff * 100, 1)}%), sepse puna është e kufizuar nga procesori dhe jo nga komunikimi.`));
add(B(`**H3** u konfirmua: përshpejtimi është nën-linear; kostoja e nisjes së proceseve (${fm(bootMin)}–${fm(bootMax)} s) dhe, më shumë, kapaciteti i procesorit hibrid (≈ ${fm(cap, 1)} bërthama P ekuivalente) e kufizojnë atë.`));
add(B("**H4** u konfirmua: paralelizmi nuk paguhet për skedarë të vegjël; pika e kthesës ndodhet midis 4 dhe 16 MB."));
add(B(`**H5** u konfirmua: fijet japin ${fm(thAt(8).speedup)}× dhe proceset ${fm(prAt(8).speedup)}× me 8 punëtorë, për shkak të GIL-it.`));
add(B(`**H6** u konfirmua: bashkimi bëhet pengesë me fjalor të madh (${fm(v3.merge, 2)} s me 190 mijë fjalë).`));
add(H2("4.3 Kufizimet"));
add(P("Matjet janë nga një makinë e vetme (laptop hibrid, i ndjeshëm ndaj temperaturës dhe burimit të energjisë), me të dhëna sintetike dhe një tokenizues të thjeshtë. Modeli i kapacitetit supozon shkallëzim të pavarur të bërthamave dhe është llogaritur nga matje me një fije. Kohët absolute nuk duhen krahasuar me makina të tjera, kurse raportet janë më të qëndrueshme."));
add(H2("4.4 Punë e ardhshme"));
add(B("Reduktim në pemë ose ndarje e bashkimit sipas hash-it, për të zvogëluar pjesën serike me fjalor të madh."));
add(B("Memoria e ndarë (shared_memory) dhe mmap për të shmangur kopjimin kur puna është më e lehtë për bajt."));
add(B("Matje në server me bërthama homogjene dhe me skedarë shumë më të mëdhenj, si dhe me disk të ngadaltë për të testuar avantazhin e byte_range."));
add(B(`Analizë sipas ligjit të Gustafson-it ${c("gustafson")} me madhësi të rritur të problemit dhe numër procesesh të rritur.`));
add(B("Tokenizues më i pasur (rrënjëzim, shenja pikësimi të veçanta) dhe korpuse reale shumëgjuhëshe."));

// =================================================================== 5. REFERENCAT
add(H1("5. Referencat"));
lib.FIGS().done();
lib.TABS().done();
lib.refOrder.forEach((k, i) => add(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 40, line: 252 },
  indent: { left: 460, hanging: 460 }, tabStops: [{ type: "left", position: 460 }], children: [run(`[${i + 1}]\t`), ...runs(lib.refDefs[k])] })));
const unused = Object.keys(lib.refDefs).filter((k) => !lib.refOrder.includes(k));
if (unused.length) console.log("note: unused references (not listed):", unused.join(", "));

const doc = new Document({
  creator: "Grupi", title: "Parallel Word Counter — Dokumentimi",
  styles: {
    default: { document: { run: { font: FONT, size: SZ } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: SZ, bold: true, allCaps: true },
        paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 0, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "9CA3AF", space: 2 } } } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: SZ, bold: true },
        paragraph: { spacing: { before: 120, after: 60 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: SZ, bold: true, italics: true },
        paragraph: { spacing: { before: 100, after: 50 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [{ reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
    style: { run: { font: FONT, size: SZ }, paragraph: { indent: { left: 400, hanging: 240 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run("Faqe "), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: SZ })] })] }) },
    children: body,
  }],
});
const out = path.join(ROOT, "deliverables", "Dokumentimi_Parallel_Word_Counter.docx");
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(out, buf); console.log("wrote", out, buf.length, "bytes;", lib.refOrder.length, "references"); });
