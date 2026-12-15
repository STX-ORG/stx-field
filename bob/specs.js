// Building With Bob: Railroad Specs Look-up.
// The PDFs and their page text (specs/specs-index.js, built from the PDFs) live in bob/specs/.
// Type "csx turnout" and it finds the CSX pages about turnouts (and switches, frogs...).
const SPECS_VERSION = "1";
const SPEC_DIR = "specs/";
// Name badges only: we don't copy railroad logos.
const SPEC_MANUALS = [
  { id: "csx2023", badge: "CSX", color: "#1d3c78", file: "csx-2023.pdf", name: "CSX Industrial Sidetrack Manual",
    sub: "Design and Construction of Private Sidetracks", date: "Aug 2023", alias: ["csx", "csxt"] },
  { id: "ns2024", badge: "NS", color: "#222222", file: "ns-2024.pdf", name: "Norfolk Southern Industry Track Standards",
    sub: "Design and Construction of Privately Owned Industry Tracks", date: "Mar 2024", alias: ["ns", "nsr", "norfolk", "norfolk southern"] },
  { id: "bnsf", badge: "BNSF", color: "#d4561b", file: "bnsf-2018.pdf", name: "BNSF Guidelines for Industry Track Projects",
    sub: "Design Guidelines for Industry Track Projects", date: "Aug 2018", alias: ["bnsf", "burlington"] },
  { id: "cn", badge: "CN", color: "#c8102e", file: "cn-2019.pdf", name: "CN Engineering Specifications for Industrial Tracks",
    sub: "Office of Chief Engineer", date: "Jan 2019", alias: ["cn", "canadian national"] },
  { id: "cp", badge: "CPKC", color: "#7a1f2b", file: "cp-2017.pdf", name: "CP Guidelines for Private Siding Construction",
    sub: "Canadian Pacific (now CPKC) Engineering Guidelines", date: "June 2017", alias: ["cp", "cpkc", "cpr", "kcs", "canadian pacific", "kansas city southern"] },
  { id: "gw", badge: "G&W", color: "#2e7d32", file: "gw-2015.pdf", name: "G&W Industrial Track Construction Specifications",
    sub: "Genesee & Wyoming, with details", date: "June 2015", alias: ["gw", "g&w", "gwi", "genesee", "genesee & wyoming", "genesee and wyoming"] },
  { id: "omnitrax", badge: "OmniTRAX", color: "#00788a", file: "omnitrax-2017.pdf", name: "OmniTRAX Track Standards",
    sub: "Track standards for OmniTRAX railroads", date: "Jan 2017", alias: ["omnitrax", "omni"] },
  { id: "conrail", badge: "Conrail", color: "#2f5fa7", file: "conrail-2006.pdf", name: "Conrail Industrial Sidetrack Construction Specifications",
    sub: "Scanned copy: the look-up may miss some words", date: "Sept 2006", alias: ["conrail", "crc"] },
  { id: "fra", badge: "FRA", color: "#4b5563", file: "fra-213.pdf", name: "FRA Track Safety Standards (Part 213)",
    sub: "Compliance Manual, Classes 1 through 5", date: "Jan 2017", alias: ["fra", "federal", "part 213"] },
];
// Words that mean the same thing on a track job. Typing any word in a group finds the whole group
// (the exact word you typed counts more).
const SPEC_SYNONYMS = [
  ["gauge", "gage"],
  ["tie", "crosstie", "cross tie"],
  ["bumping post", "bumper", "end of track", "wheel stop", "car stop"],
  ["geotextile", "geogrid", "filter fabric"],
  ["weld", "welding", "thermite", "cwr", "continuous welded"],
  ["anchor", "anchoring", "rail anchor"],
  ["spike", "spiking", "spiked"],
  ["superelevation", "cant"],
  ["subballast", "sub-ballast", "sub ballast"],
  ["joint bar", "angle bar", "splice bar"],
  ["compaction", "compacted", "proctor"],
];
// Broader words: typing the first word also finds the others (but not the other way round,
// so "frog" doesn't drag in every switch page).
const SPEC_RELATED = {
  turnout: ["switch", "frog", "switch point", "switch stand", "switch tie"],
  crossover: ["turnout"],
  crossing: ["grade crossing", "road crossing", "highway crossing", "crossing surface"],
  ballast: ["subballast", "sub-ballast"],
  subgrade: ["roadbed", "embankment"],
  drainage: ["culvert", "ditch"],
  curve: ["curvature", "degree of curve"],
  grade: ["gradient", "profile", "vertical curve"],
  clearance: ["clearances"],
  joint: ["joint bar", "track bolt"],
  plate: ["tie plate"],
};
const SPEC_STOP = new Set(["the", "a", "an", "of", "for", "and", "in", "on", "to", "what", "how", "show", "me", "find", "spec", "specs",
  "standard", "standards", "manual", "manuals", "page", "pages", "about", "with", "is", "are", "does", "do", "say", "says", "requirements", "requirement"]);

const specState = { loading: null, rr: "all", docs: {}, lower: null };
const specById = (id) => SPEC_MANUALS.find((m) => m.id === id);
const specEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function badgeHtml(m, small) {
  return '<span class="rr' + (small ? " sm" : "") + '" style="background:' + m.color + '">' + specEsc(m.badge) + "</span>";
}

// Load the page text once (about 1.3 MB; the phone keeps it for offline use).
function loadSpecIndex() {
  if (typeof window !== "undefined" && window.SPEC_INDEX) return Promise.resolve(window.SPEC_INDEX);
  if (specState.loading) return specState.loading;
  specState.loading = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = SPEC_DIR + "specs-index.js?v=" + SPECS_VERSION;
    s.onload = () => (window.SPEC_INDEX ? res(window.SPEC_INDEX) : rej(new Error("empty")));
    s.onerror = () => { specState.loading = null; rej(new Error("missing")); };
    document.head.appendChild(s);
  });
  return specState.loading;
}
function lowerIndex(ix) {
  if (specState.lower && specState.lower.ix === ix) return specState.lower;
  const out = { ix, m: {} };
  Object.keys(ix.m).forEach((id) => { out.m[id] = { t: ix.m[id].t.map((x) => x.toLowerCase()), h: ix.m[id].h.map((x) => x.toLowerCase()) }; });
  specState.lower = out;
  return out;
}

// "csx #8 turnout ties" -> railroads [csx2023], terms [#8, turnout, ties] (each with its look-alike words)
function parseSpecQuery(q) {
  let s = " " + String(q || "").toLowerCase().replace(/[“”"]/g, '"') + " ";
  const rrs = [];
  // Railroad names (longest first, so "norfolk southern" wins over "norfolk").
  const al = [];
  SPEC_MANUALS.forEach((m) => m.alias.forEach((a) => al.push([a, m.id])));
  al.sort((a, b) => b[0].length - a[0].length);
  al.forEach(([a, id]) => {
    const re = new RegExp("(^|[\\s,])" + reEsc(a) + "(?=$|[\\s,])", "g");
    if (re.test(s)) { if (!rrs.includes(id)) rrs.push(id); s = s.replace(re, " "); }
  });
  const terms = [];
  // "quoted phrases" stay together
  s = s.replace(/"([^"]+)"/g, (x, p) => { const t = p.trim(); if (t) terms.push(t); return " "; });
  // two-word synonyms typed as words ("bumping post", "tie plate"...) stay together too
  SPEC_SYNONYMS.concat(Object.values(SPEC_RELATED)).forEach((g) => g.filter((w) => w.includes(" ")).forEach((w) => {
    const re = new RegExp("(^|\\s)" + reEsc(w) + "s?(?=\\s|$)");
    if (re.test(s)) { terms.push(w); s = s.replace(re, " "); }
  }));
  s.split(/[\s,;]+/).forEach((w) => {
    w = w.replace(/^[^\w#]+|[^\w"']+$/g, "");
    if (!w || SPEC_STOP.has(w)) return;
    if (/^no\.?$|^number$/.test(w)) return; // "no. 8" -> just the 8 (handled as #8 below)
    terms.push(w);
  });
  return { rrs, terms: terms.map(termVariants) };
}
function singular(w) {
  if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + "y";
  if (w.length > 3 && /[^s]s$/.test(w)) return w.slice(0, -1);
  return w;
}
function termVariants(raw) {
  const w = singular(raw.trim());
  const v = [[w, 1]];
  const num = w.match(/^#?(\d+)$/);
  if (num && w.startsWith("#")) ["no. " + num[1], "no " + num[1], "number " + num[1], "#" + num[1]].forEach((x) => v.push([x, 1]));
  const add = (x) => { const sx = singular(x); if (!v.some((y) => y[0] === sx)) v.push([sx, 0.5]); };
  SPEC_SYNONYMS.forEach((g) => { if (g.some((x) => singular(x) === w)) g.forEach(add); });
  (SPEC_RELATED[w] || []).forEach(add);
  return { raw, vars: v.map(([x, wt]) => ({ x, wt, re: wordRe(x) })) };
}
// Matches the word at a word start, with any ending (turnout -> turnouts; plain numbers must match whole).
function wordRe(x) {
  const body = x.split(/\s+/).map(reEsc).join("[\\s-]+");
  const start = /^[\w]/.test(x) ? "(?:^|[^a-z0-9])" : "";
  const end = /^#?\d+$/.test(x) || /\d$/.test(x) ? "(?![0-9])" : "";
  return new RegExp(start + "(" + body + ")" + end, "g");
}
function countRe(re, s) { re.lastIndex = 0; let n = 0; while (re.exec(s)) { n++; if (n > 50) break; } return n; }

const TOC_RE = /(…[^…]*){8}/;
function searchSpecs(ix, q, rrFilter) {
  const pq = parseSpecQuery(q);
  const L = lowerIndex(ix);
  let ids = SPEC_MANUALS.map((m) => m.id).filter((id) => ix.m[id]);
  if (pq.rrs.length) ids = ids.filter((id) => pq.rrs.includes(id));
  else if (rrFilter && rrFilter !== "all") ids = ids.filter((id) => id === rrFilter);
  const hits = [];
  if (!pq.terms.length) return { pq, ids, hits, partial: false };
  const run = (needAll) => {
    ids.forEach((id) => {
      const T = L.m[id].t, H = L.m[id].h;
      T.forEach((t, i) => {
        let score = 0, got = 0;
        pq.terms.forEach((term) => {
          let s = 0;
          term.vars.forEach((v) => { const n = countRe(v.re, t); if (n) s += v.wt * Math.log2(1 + n); if (v.wt === 1 && H[i] && countRe(v.re, H[i])) s += 2; });
          if (s > 0) { got++; score += s; }
        });
        // Table-of-contents pages list everything; push them down.
        if (needAll ? got === pq.terms.length : got > 0) hits.push({ id, page: i + 1, score: (score + got * 3) * (TOC_RE.test(t) ? 0.3 : 1) });
      });
    });
  };
  run(true);
  let partial = false;
  if (!hits.length && pq.terms.length > 1) { run(false); partial = true; }
  hits.sort((a, b) => b.score - a.score || a.page - b.page);
  return { pq, ids, hits, partial };
}
function snippet(text, pq, len) {
  len = len || 220;
  const low = text.toLowerCase();
  let at = -1;
  for (const term of pq.terms) for (const v of term.vars) { v.re.lastIndex = 0; const m = v.re.exec(low); if (m) { at = m.index + m[0].length - m[1].length; break; } }
  if (at < 0) return specEsc(text.slice(0, len)) + (text.length > len ? "…" : "");
  let a = Math.max(0, at - Math.round(len * 0.35)), b = Math.min(text.length, a + len);
  if (a > 0) { const sp = text.indexOf(" ", a); if (sp > 0 && sp < at) a = sp + 1; }
  return (a > 0 ? "…" : "") + highlight(text.slice(a, b), pq) + (b < text.length ? "…" : "");
}
function highlight(text, pq) {
  let h = specEsc(text);
  if (!pq || !pq.terms.length) return h;
  const alts = [];
  pq.terms.forEach((t) => t.vars.forEach((v) => alts.push(v.x.split(/\s+/).map((p) => reEsc(specEsc(p))).join("[\\s-]+"))));
  alts.sort((a, b) => b.length - a.length);
  const re = new RegExp("(^|[^a-z0-9;])((?:" + alts.join("|") + ")[a-z]*)", "gi");
  return h.replace(re, (m, pre, w) => pre + "<mark>" + w + "</mark>");
}

// ---------- screens ----------
function specHeader(title, kicker, backHref) {
  document.querySelector("#title").textContent = title;
  document.querySelector("#kicker").textContent = kicker;
  const back = document.querySelector("#back"); back.href = backHref || "#"; back.textContent = "‹"; back.setAttribute("aria-label", "Back");
}
function specMissingHtml() {
  return '<div class="card"><b>The manuals aren\'t loaded yet.</b><p class="note" style="margin:6px 0 0">Need signal the first time. If you have signal, the manuals haven\'t been uploaded to bob/specs yet.</p></div>';
}
const SPEC_EXAMPLES = ["csx turnout", "ns ballast", "bnsf derail", "#10 turnout", "tie spacing", "road crossing", "clearance", "fra gage"];

function showSpecs() {
  specHeader("Railroad Specs Look-up", "Building With Bob", "#");
  const q = STORE._specQ || "";
  const rr = STORE._specRR || "all";
  const main = document.querySelector("#main");
  main.innerHTML = '<div class="spec-search"><input id="specQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="Try: csx turnout" value="' + specEsc(q) + '" />' +
    '<button type="button" id="specGo" aria-label="Search">Search</button></div>' +
    '<div class="rr-row" id="rrRow"><button type="button" data-rr="all" class="' + (rr === "all" ? "on" : "") + '">All</button>' +
    SPEC_MANUALS.map((m) => '<button type="button" data-rr="' + m.id + '" class="' + (rr === m.id ? "on" : "") + '" style="--rr:' + m.color + '">' + specEsc(m.badge) + "</button>").join("") + "</div>" +
    '<div id="specOut"><p class="note">Loading the manuals…</p></div>';
  const input = document.querySelector("#specQ");
  const go = () => { STORE._specQ = input.value.trim(); saveStore(); renderSpecResults(); input.blur(); };
  document.querySelector("#specGo").addEventListener("click", go);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  let tmr = 0;
  input.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(() => { STORE._specQ = input.value.trim(); saveStore(); renderSpecResults(); }, 350); });
  main.querySelectorAll("[data-rr]").forEach((b) => b.addEventListener("click", () => {
    STORE._specRR = b.dataset.rr; saveStore();
    main.querySelectorAll("[data-rr]").forEach((x) => x.classList.toggle("on", x === b));
    renderSpecResults();
  }));
  renderSpecResults();
}
function renderSpecResults() {
  const out = document.querySelector("#specOut");
  if (!out) return;
  loadSpecIndex().then((ix) => {
    if (!document.querySelector("#specOut")) return;
    const q = STORE._specQ || "", rr = STORE._specRR || "all";
    if (!q) { out.innerHTML = specHomeHtml(ix, rr); return; }
    const r = searchSpecs(ix, q, rr);
    if (!r.pq.terms.length) { // just a railroad name: show its manual
      out.innerHTML = r.ids.length ? r.ids.map((id) => manualTileHtml(ix, id)).join("") : '<p class="note">No manual for that railroad yet.</p>';
      return;
    }
    if (!r.hits.length) { out.innerHTML = '<div class="card">Nothing found for <b>' + specEsc(q) + "</b>" + (r.ids.length < SPEC_MANUALS.length ? " in " + r.ids.map((id) => specById(id).badge).join(", ") : "") + ". Try a different word (switch, frog, ballast, tie…).</div>"; return; }
    const groups = {};
    r.hits.forEach((h) => { (groups[h.id] = groups[h.id] || []).push(h); });
    const order = Object.keys(groups);
    const single = order.length === 1;
    let h = '<p class="note">' + r.hits.length + " page" + (r.hits.length === 1 ? "" : "s") + (r.partial ? " with some of your words" : "") +
      (order.length > 1 ? " in " + order.length + " manuals" : "") + ". Best matches first.</p>";
    h += order.map((id) => {
      const m = specById(id), list = groups[id], show = single ? 40 : 4;
      return '<section class="rr-group"><div class="rr-gh">' + badgeHtml(m) + '<div><b>' + specEsc(m.name) + "</b><small>" + specEsc(m.date) + " · " + list.length + " page" + (list.length === 1 ? "" : "s") + "</small></div></div>" +
        list.slice(0, show).map((x) => hitHtml(ix, x, r.pq)).join("") +
        (list.length > show ? '<button type="button" class="more" data-more="' + id + '">Show all ' + list.length + " " + specEsc(m.badge) + " pages</button>" : "") + "</section>";
    }).join("");
    out.innerHTML = h;
    out.querySelectorAll("[data-more]").forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.more;
      b.outerHTML = groups[id].slice(4).map((x) => hitHtml(ix, x, r.pq)).join("");
    }));
  }).catch(() => { out.innerHTML = specMissingHtml(); });
}
function hitHtml(ix, x, pq) {
  const d = ix.m[x.id], head = d.h[x.page - 1];
  return '<a class="hit" href="#pg-' + x.id + "-" + x.page + '"><div class="hit-h"><span class="pg">Page ' + x.page + "</span>" + (head ? "<b>" + highlight(head, pq) + "</b>" : "") + "</div>" +
    '<div class="hit-s">' + snippet(d.t[x.page - 1], pq) + "</div></a>";
}
function manualTileHtml(ix, id) {
  const m = specById(id), n = ix.m[id] ? ix.m[id].t.length : 0;
  return '<a class="tile man" href="#m-' + id + '">' + badgeHtml(m) + '<div class="txt"><b>' + specEsc(m.name) + "</b><span>" + specEsc(m.date) + " · " + n + " pages</span></div><div class=\"go\">›</div></a>";
}
function specHomeHtml(ix, rr) {
  return '<p class="note">Type what you\'re looking for. Add a railroad name to search just that one. It finds look-alike words too (turnout finds switch and frog).</p>' +
    '<div class="ex">' + SPEC_EXAMPLES.map((e) => '<button type="button" data-ex="' + specEsc(e) + '">' + specEsc(e) + "</button>").join("") + "</div>" +
    '<h2 class="relh">The manuals</h2><div class="tiles">' + SPEC_MANUALS.filter((m) => rr === "all" || rr === m.id).map((m) => manualTileHtml(ix, m.id)).join("") + "</div>" +
    '<p class="note" style="margin-top:12px">Always check you have the railroad\'s current edition and the project\'s approved plans. The dates are on each manual.</p>';
}
if (typeof document !== "undefined") document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("[data-ex]");
  if (!b) return;
  STORE._specQ = b.dataset.ex; saveStore();
  const i = document.querySelector("#specQ"); if (i) i.value = b.dataset.ex;
  renderSpecResults();
});

// One manual: its sections, each opening the first page of that section.
function showManual(id) {
  const m = specById(id);
  if (!m) return showSpecs();
  specHeader(m.name, m.badge + " · " + m.date, "#specs");
  const main = document.querySelector("#main");
  main.innerHTML = '<p class="note">Loading…</p>';
  loadSpecIndex().then((ix) => {
    const d = ix.m[id]; if (!d) { main.innerHTML = specMissingHtml(); return; }
    const secs = [];
    d.h.forEach((h, i) => { const k = h || "(untitled pages)"; if (!secs.length || secs[secs.length - 1].k !== k) secs.push({ k, from: i + 1, to: i + 1 }); else secs[secs.length - 1].to = i + 1; });
    main.innerHTML = '<div class="card man-head">' + badgeHtml(m) + "<div><b>" + specEsc(m.name) + "</b><small>" + specEsc(m.sub) + " · " + specEsc(m.date) + " · " + d.t.length + " pages</small></div></div>" +
      '<a class="btn-open" href="' + SPEC_DIR + m.file + '" target="_blank" rel="noopener">Open the full PDF</a>' +
      '<a class="btn-find" href="#specs" data-find="' + specEsc(m.alias[0]) + '">Search just ' + specEsc(m.badge) + "</a>" +
      '<h2 class="relh">Contents</h2><div class="secs">' + secs.map((s) => '<a href="#pg-' + id + "-" + s.from + '"><span>' + specEsc(s.k) + "</span><em>" +
      (s.from === s.to ? "p " + s.from : "pp " + s.from + "–" + s.to) + "</em></a>").join("") + "</div>";
    const f = main.querySelector("[data-find]");
    f.addEventListener("click", () => { STORE._specQ = ""; STORE._specRR = id; saveStore(); });
  }).catch(() => { main.innerHTML = specMissingHtml(); });
}

// One page: the real PDF page (pdf.js), with the page's words underneath.
let pdfjsLoading = null;
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (pdfjsLoading) return pdfjsLoading;
  pdfjsLoading = new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = "../daily/pdf.min.js";
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = "../daily/pdf.worker.min.js"; res(window.pdfjsLib); };
    s.onerror = () => { pdfjsLoading = null; rej(new Error("pdf.js")); };
    document.head.appendChild(s);
  });
  return pdfjsLoading;
}
function getSpecDoc(m) {
  if (specState.docs[m.id]) return specState.docs[m.id];
  const p = loadPdfJs().then((lib) => lib.getDocument({ url: SPEC_DIR + m.file, disableRange: true, disableAutoFetch: true }).promise);
  p.catch(() => { delete specState.docs[m.id]; });
  specState.docs[m.id] = p;
  return p;
}
let specZoom = 1;
function showSpecPage(id, page) {
  const m = specById(id);
  if (!m) return showSpecs();
  specHeader(m.badge + " · Page " + page, m.name, "#specs");
  const main = document.querySelector("#main");
  main.innerHTML = '<p class="note">Loading…</p>';
  loadSpecIndex().then((ix) => {
    const d = ix.m[id]; if (!d) { main.innerHTML = specMissingHtml(); return; }
    const n = d.t.length; page = Math.max(1, Math.min(n, page));
    const pq = STORE._specQ ? parseSpecQuery(STORE._specQ) : null;
    const nav = '<div class="pg-nav">' + (page > 1 ? '<a href="#pg-' + id + "-" + (page - 1) + '">‹ Page ' + (page - 1) + "</a>" : "<span></span>") +
      '<a href="#m-' + id + '" class="mid">Contents</a>' + (page < n ? '<a href="#pg-' + id + "-" + (page + 1) + '">Page ' + (page + 1) + " ›</a>" : "<span></span>") + "</div>";
    main.innerHTML = '<div class="pg-top">' + badgeHtml(m, true) + "<div><b>" + specEsc(d.h[page - 1] || m.name) + "</b><small>Page " + page + " of " + n + " · " + specEsc(m.date) + "</small></div></div>" + nav +
      '<div class="pdf-wrap" id="pdfWrap"><div class="pdf-msg" id="pdfMsg">Loading the page… (the first time can take a bit on a slow signal)</div><canvas id="pdfCv"></canvas></div>' +
      '<div class="zoom"><button type="button" data-z="-1" aria-label="Zoom out">−</button><span id="zv">' + Math.round(specZoom * 100) + '%</span><button type="button" data-z="1" aria-label="Zoom in">+</button>' +
      '<a href="' + SPEC_DIR + m.file + "#page=" + page + '" target="_blank" rel="noopener">Open full PDF</a></div>' +
      '<details class="pg-text"' + (pq ? " open" : "") + "><summary>Words on this page" + (pq ? " (your search is highlighted)" : "") + "</summary><p>" + (highlight(d.t[page - 1], pq) || "(no words on this page)") + "</p></details>" + nav +
      '<p class="note">From the ' + specEsc(m.name) + " (" + specEsc(m.date) + "). Make sure it's the current edition for your project.</p>";
    const draw = () => renderPdfPage(m, page);
    main.querySelectorAll("[data-z]").forEach((b) => b.addEventListener("click", () => {
      specZoom = Math.max(1, Math.min(3, specZoom + (b.dataset.z === "1" ? 0.5 : -0.5)));
      document.querySelector("#zv").textContent = Math.round(specZoom * 100) + "%"; draw();
    }));
    draw();
  }).catch(() => { main.innerHTML = specMissingHtml(); });
}
let specRenderTask = null;
function renderPdfPage(m, page) {
  const cv = document.querySelector("#pdfCv"), msg = document.querySelector("#pdfMsg"), wrap = document.querySelector("#pdfWrap");
  if (!cv) return;
  getSpecDoc(m).then((doc) => doc.getPage(page)).then((pg) => {
    if (!document.body.contains(cv)) return;
    const cssW = wrap.clientWidth * specZoom;
    const base = pg.getViewport({ scale: 1 });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vp = pg.getViewport({ scale: (cssW / base.width) * dpr });
    cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
    cv.style.width = Math.floor(cssW) + "px";
    if (specRenderTask) { try { specRenderTask.cancel(); } catch (e) { /* already done */ } }
    specRenderTask = pg.render({ canvasContext: cv.getContext("2d"), viewport: vp });
    return specRenderTask.promise.then(() => { if (msg) msg.style.display = "none"; cv.classList.add("on"); });
  }).catch((e) => {
    if (e && e.name === "RenderingCancelledException") return;
    if (msg) msg.textContent = "Couldn't load the PDF page (no signal?). The words from the page are below.";
  });
}

// Routes: #specs, #m-<manual>, #pg-<manual>-<page>. Returns true when it handled the screen.
function specRoute(id) {
  if (id === "specs") { showSpecs(); return true; }
  let x = id.match(/^m-([a-z0-9]+)$/);
  if (x && specById(x[1])) { showManual(x[1]); return true; }
  x = id.match(/^pg-([a-z0-9]+)-(\d+)$/);
  if (x && specById(x[1])) { showSpecPage(x[1], parseInt(x[2], 10)); return true; }
  return false;
}
function isSpecRoute(id) { return id === "specs" || /^(m|pg)-[a-z0-9]+/.test(id); }
if (typeof module !== "undefined") module.exports = { SPEC_MANUALS, SPEC_SYNONYMS, parseSpecQuery, searchSpecs, snippet, highlight, specRoute, isSpecRoute };
