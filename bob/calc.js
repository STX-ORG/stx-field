// STX Field "Building With Bob": calculators (and later field info). Every calculator is a definition: fields(v) lists the inputs (it can depend on the
// current values, e.g. the chosen mode) and compute(v) returns the result. One renderer draws them all.
// Inputs accept plain numbers, commas and fractions ("19 1/2", "3/4"). Values are kept on the phone.
"use strict";
const CALC_VERSION = "8";

// ---------- numbers ----------
function parseNum(s) {
  if (s == null) return NaN;
  s = String(s).trim().replace(/,/g, "").replace(/[″"]/g, "");
  if (!s) return NaN;
  let m = s.match(/^(-?\d+(?:\.\d+)?)\s+(\d+)\s*\/\s*(\d+)$/);           // 19 1/2
  if (m) { const w = +m[1], f = +m[2] / +m[3]; return w < 0 ? w - f : w + f; }
  m = s.match(/^(-?\d+)\s*\/\s*(\d+)$/);                                   // 3/4
  if (m) return +m[1] / +m[2];
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : NaN;
}
const ok = (...xs) => xs.every((x) => Number.isFinite(x));
function fmt(n, d = 2) {
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: 0 });
}
const fmtInt = (n) => fmt(Math.round(n), 0);
// inches to the nearest 1/16, e.g. 6 3/8"
function fracIn(inches, den = 16) {
  if (!Number.isFinite(inches)) return "—";
  const neg = inches < 0; let x = Math.abs(inches);
  let whole = Math.floor(x), num = Math.round((x - whole) * den);
  if (num === den) { whole += 1; num = 0; }
  let d = den; while (num && num % 2 === 0 && d > 1) { num /= 2; d /= 2; }
  return (neg ? "-" : "") + (num ? (whole ? whole + " " : "") + num + "/" + d : String(whole)) + '"';
}
// decimal feet to 12' 6 3/8"
function ftIn(ft) {
  if (!Number.isFinite(ft)) return "—";
  const neg = ft < 0; let tot = Math.round(Math.abs(ft) * 12 * 16) / 16;
  const f = Math.floor(tot / 12), i = tot - f * 12;
  const it = fracIn(i);
  return (neg ? "-" : "") + f + "' " + (i > 0 && i < 1 ? "0 " + it : it);
}
// Feet / inches / 16ths entry (three boxes, so nobody has to type a "/" on the number pad)
const FRACS = [["0", "—"]].concat(Array.from({ length: 15 }, (_, i) => {
  let n = i + 1, d = 16; while (n % 2 === 0) { n /= 2; d /= 2; } return [String(i + 1), n + "/" + d];
}));
function readFtIn(v, k) {
  const f = String(v[k + "_ft"] == null ? "" : v[k + "_ft"]).trim(), i = String(v[k + "_in"] == null ? "" : v[k + "_in"]).trim();
  const fr = +(v[k + "_fr"] || 0) / 16;
  if (f === "" && i === "" && !fr) return NaN;
  const ft = f === "" ? 0 : parseNum(f), inch = i === "" ? 0 : parseNum(i);
  if (!ok(ft, inch)) return NaN;
  const sign = ft < 0 ? -1 : 1;
  return ft + sign * (inch + fr) / 12;
}
const DEG = Math.PI / 180;
function dms(deg) { // 2.5 -> 2° 30'
  if (!Number.isFinite(deg)) return "—";
  let d = Math.floor(deg), m = Math.round((deg - d) * 60);
  if (m === 60) { d += 1; m = 0; }
  return d + "° " + String(m).padStart(2, "0") + "'";
}

// 12500 -> "125+00"
function staLabel(ft) {
  const r = Math.round(ft * 100) / 100, neg = r < 0, a = Math.abs(r);
  const hund = Math.floor(a / 100), rest = a - hund * 100;
  const restTxt = (rest < 10 ? "0" : "") + fmt(rest, 2).replace(/,/g, "");
  return (neg ? "-" : "") + hund + "+" + restTxt;
}
function parseSta(s) {
  s = String(s || "").trim(); if (!s) return 0;
  const m = s.match(/^(-?\d+)\s*\+\s*(\d+(?:\.\d+)?)$/);
  if (m) return (+m[1]) * 100 + (m[1].startsWith("-") ? -1 : 1) * (+m[2]);
  return parseNum(s);
}

// ---------- shared tables ----------
// STX Table 3: Expansion Required for Jointed Rail (shims per 39-foot rail). Same table as the Daily Report.
const RAIL_GAPS = [
  { range: "Below 6°F", max: 5, gap: '5/16" in each joint' },
  { range: "6–25°F", max: 25, gap: '1/4" in each joint' },
  { range: "26–45°F", max: 45, gap: '3/16" in each joint' },
  { range: "46–65°F", max: 65, gap: '1/8" in each joint' },
  { range: "66–85°F", max: 85, gap: '1/16" in each joint' },
  { range: "Over 85°F", max: Infinity, gap: "No shims necessary" },
];
// Typical tons per cubic yard (loose, in the truck). Suppliers' numbers vary; use theirs when you have it.
const MATERIALS = [
  ["ballast", "Ballast / crushed stone", 1.4],
  ["57", "#57 stone", 1.4],
  ["abc", "Crusher run (ABC)", 1.5],
  ["gravel", "Gravel", 1.4],
  ["sand", "Sand", 1.35],
  ["fill", "Fill dirt", 1.2],
  ["topsoil", "Topsoil", 1.0],
  ["asphalt", "Asphalt (hot mix)", 2.0],
  ["custom", "Other (enter tons per yard)", null],
];
const UNITS = {
  length: { name: "Length", units: [["ftin", "feet & inches", 1], ["in", "inches", 1 / 12], ["ft", "feet", 1], ["yd", "yards", 3], ["mi", "miles", 5280],
    ["mm", "millimeters", 1 / 304.8], ["cm", "centimeters", 1 / 30.48], ["m", "meters", 1 / 0.3048], ["km", "kilometers", 1000 / 0.3048]] },
  weight: { name: "Weight", units: [["lb", "pounds", 1], ["ton", "tons (US, 2,000 lb)", 2000], ["t", "metric tons", 2204.62262],
    ["lt", "long tons (2,240 lb)", 2240], ["kg", "kilograms", 2.20462262], ["oz", "ounces", 1 / 16]] },
  volume: { name: "Volume", units: [["cy", "cubic yards", 27], ["cf", "cubic feet", 1], ["ci", "cubic inches", 1 / 1728],
    ["gal", "gallons (US)", 0.133680556], ["l", "liters", 0.0353146667], ["m3", "cubic meters", 35.3146667]] },
  area: { name: "Area", units: [["sf", "square feet", 1], ["sy", "square yards", 9], ["ac", "acres", 43560], ["si", "square inches", 1 / 144],
    ["m2", "square meters", 10.7639104], ["ha", "hectares", 107639.104]] },
  temp: { name: "Temperature", units: [["f", "°F"], ["c", "°C"]] },
  speed: { name: "Speed", units: [["mph", "miles per hour", 1], ["kmh", "km per hour", 0.621371192], ["fps", "feet per second", 0.681818182]] },
  pressure: { name: "Pressure", units: [["psi", "psi", 1], ["bar", "bar", 14.5037738], ["kpa", "kPa", 0.145037738]] },
};

const CONVERT_DEFAULTS = { length: ["ftin", "ft"], weight: ["lb", "ton"], volume: ["cy", "cf"], area: ["sf", "ac"],
  temp: ["f", "c"], speed: ["mph", "kmh"], pressure: ["psi", "bar"] };

// ---------- calculators ----------
const opt = (pairs) => pairs.map((p) => (Array.isArray(p) ? p : [String(p), String(p)]));
const CALCS = [
  {
    id: "stations", group: "surf", title: "Station take-off", sub: "Even grade between two rod readings, station by station",
    intro: "Enter the rod reading at the first and last station. The app splits the difference evenly, so you get the rod reading the track should have at every station in between.",
    fields: () => [
      { k: "n", label: "Number of stations", def: "20" },
      { k: "sp", label: "Station spacing", unit: "ft", def: "100" },
      { k: "a", label: "Rod reading at the first station", type: "ftin", def: ["2", "6", "0"] },
      { k: "b", label: "Rod reading at the last station", type: "ftin", def: ["5", "7", "0"] },
      { k: "s0", label: "First station number", def: "0+00", text: true, wide: true },
    ],
    compute(v) {
      const n = Math.round(parseNum(v.n)), sp = parseNum(v.sp), a = readFtIn(v, "a"), b = readFtIn(v, "b"), s0 = parseSta(v.s0);
      if (!ok(n, sp, a, b, s0) || n < 1 || n > 500 || sp <= 0) return null;
      const step = (b - a) / n, len = n * sp;
      const list = [];
      for (let i = 0; i <= n; i++) list.push([staLabel(s0 + i * sp), a + step * i]);
      const dir = b > a ? "falls" : b < a ? "rises" : "is level";
      return {
        lab: "Change per station", big: fracIn(Math.abs(step) * 12), unit: step === 0 ? "" : (b > a ? "lower each station" : "higher each station"),
        rows: [
          ["Total change", ftIn(Math.abs(b - a))],
          ["Over", fmt(len, 0) + " ft (" + n + " stations of " + fmt(sp, 1) + " ft)"],
          ["Grade", fmt((Math.abs(b - a) / len) * 100, 3) + "% (track " + dir + ")"],
        ],
        ref: '<table class="ref"><tr><th>Station</th><th>Rod reading</th><th>Decimal ft</th></tr>' +
          list.map((x) => "<tr><td>" + esc(x[0]) + "</td><td><b>" + esc(ftIn(x[1])) + "</b></td><td>" + fmt(x[1], 3) + "</td></tr>").join("") + "</table>",
        note: "A bigger rod reading means lower track. At each station, read the rod on top of rail: if it reads more than the number in the table, raise the track by the difference; if it reads less, the track is high there. Readings are rounded to the nearest 1/16\".",
      };
    },
  },
  {
    id: "ties", group: "rail", title: "Ties & hardware", sub: "Ties for a length of track, plates, spikes, anchors",
    intro: "Ties for a stretch of track at a set spacing, and the hardware that goes with them.",
    fields: () => [
      { k: "len", label: "Track length", unit: "ft", def: "1000" },
      { k: "sp", label: "Tie spacing", unit: "in", def: "19.5" },
      { k: "spt", label: "Spikes per tie", type: "select", def: "4", opts: opt([["4", "4 (2 per plate)"], ["6", "6 (3 per plate)"], ["8", "8 (4 per plate)"]]) },
      { k: "ap", label: "Anchor pattern", type: "select", def: "2", opts: opt([["1", "Every tie"], ["2", "Every other tie"], ["3", "Every 3rd tie"], ["0", "No anchors"]]) },
      { k: "apt", label: "Anchors per anchored tie", type: "select", def: "4", opts: opt([["4", "4 (box anchored)"], ["2", "2"]]), wide: true },
    ],
    compute(v) {
      const L = parseNum(v.len), s = parseNum(v.sp), spt = +v.spt, ap = +v.ap, apt = +v.apt;
      if (!ok(L, s) || L <= 0 || s <= 0) return null;
      const ties = Math.ceil((L * 12) / s);
      const anchored = ap ? Math.ceil(ties / ap) : 0;
      return {
        lab: "Ties needed", big: fmtInt(ties), unit: "ties",
        rows: [
          ["Tie plates (2 per tie)", fmtInt(ties * 2)],
          ["Spikes", fmtInt(ties * spt)],
          ["Anchored ties", fmtInt(anchored)],
          ["Rail anchors", fmtInt(anchored * apt)],
          ["Ties per 39' rail", fmt((39 * 12) / s, 1)],
          ["Ties per mile", fmtInt(Math.ceil(63360 / s))],
        ],
        warn: s > 24 ? "Spacing over 24\" is wider than most railroads allow. Check the spec." : "",
      };
    },
  },
  {
    id: "ballast", group: "surf", title: "Ballast", sub: "Tons and cubic yards for a ballast section or a surfacing raise",
    intro: "Full section: ballast under and between the ties out to the shoulders. Surfacing: stone to raise track that's already there.",
    modes: [["section", "Full section"], ["raise", "Surfacing raise"]],
    fields: (v) => v.mode === "raise" ? [
      { k: "len", label: "Track length", unit: "ft", def: "1000" },
      { k: "lift", label: "Raise", unit: "in", def: "2" },
      { k: "tl", label: "Tie length", type: "select", def: "8.5", opts: opt([["8.5", "8' 6\""], ["9", "9' 0\""], ["10", "10' (switch)"]]) },
      { k: "sh", label: "Shoulder each side", unit: "in", def: "12" },
      { k: "den", label: "Ballast weight", unit: "tons/yd³", def: "1.4", wide: true },
    ] : [
      { k: "len", label: "Track length", unit: "ft", def: "1000" },
      { k: "dep", label: "Depth under tie", unit: "in", def: "12" },
      { k: "tl", label: "Tie length", type: "select", def: "8.5", opts: opt([["8.5", "8' 6\""], ["9", "9' 0\""], ["10", "10' (switch)"]]) },
      { k: "sh", label: "Shoulder each side", unit: "in", def: "12" },
      { k: "th", label: "Tie thickness", unit: "in", def: "7" },
      { k: "tw", label: "Tie width", unit: "in", def: "9" },
      { k: "sp", label: "Tie spacing", unit: "in", def: "19.5" },
      { k: "sl", label: "Side slope (H:1)", unit: ":1", def: "2" },
      { k: "den", label: "Ballast weight", unit: "tons/yd³", def: "1.4", wide: true },
    ],
    compute(v) {
      const L = parseNum(v.len), tl = parseNum(v.tl), sh = parseNum(v.sh) / 12, den = parseNum(v.den);
      if (!ok(L, tl, sh, den) || L <= 0 || den <= 0) return null;
      let cfPerFt;
      if (v.mode === "raise") {
        const lift = parseNum(v.lift) / 12; if (!ok(lift) || lift <= 0) return null;
        cfPerFt = lift * (tl + 2 * sh);
      } else {
        const dep = parseNum(v.dep) / 12, th = parseNum(v.th) / 12, tw = parseNum(v.tw) / 12, sp = parseNum(v.sp) / 12, sl = parseNum(v.sl);
        if (!ok(dep, th, tw, sp, sl) || sp <= 0) return null;
        const H = dep + th, top = tl + 2 * sh, bottom = top + 2 * sl * H;
        const tieVol = (tl * tw * th) / sp;               // cubic feet of tie per foot of track
        cfPerFt = ((top + bottom) / 2) * H - tieVol;
      }
      const cy = (cfPerFt * L) / 27, tons = cy * den;
      return {
        lab: "Ballast", big: fmtInt(tons), unit: "tons",
        rows: [
          ["Cubic yards", fmtInt(cy)],
          ["Tons per track foot", fmt(tons / L, 2)],
          ["Tons per mile at this section", fmtInt((tons / L) * 5280)],
          ["100-ton hopper cars", fmt(tons / 100, 1)],
        ],
        note: v.mode === "raise" ? "Raise estimate covers the tie length plus shoulders. Ballast will make or break a job: order close to this, don't over-order." :
          "Ballast to top of tie with full cribs, sloped shoulders. Ballast will make or break a job: order close to this and conserve it. 1.4 tons per yard is typical for granite ballast; use your supplier's number when you have it.",
      };
    },
  },
  {
    id: "rail", group: "rail", title: "Rail weight & sticks", sub: "Tons of rail, sticks, joint bars and bolts",
    intro: "Rail for a length of track: weight, how many sticks, and the joint hardware for jointed rail.",
    fields: () => [
      { k: "len", label: "Track length", unit: "ft", def: "1000" },
      { k: "wt", label: "Rail weight", unit: "lb/yd", def: "136" },
      { k: "rails", label: "Rails", type: "select", def: "2", opts: opt([["2", "Both rails (track)"], ["1", "One rail"]]) },
      { k: "stick", label: "Stick length", unit: "ft", def: "39" },
      { k: "bolts", label: "Bolts per joint", type: "select", def: "6", opts: opt([["6", "6-hole bars"], ["4", "4-hole bars"]]), wide: true },
    ],
    compute(v) {
      const L = parseNum(v.len), wt = parseNum(v.wt), rails = +v.rails, stick = parseNum(v.stick), bolts = +v.bolts;
      if (!ok(L, wt, stick) || L <= 0 || wt <= 0 || stick <= 0) return null;
      const railFt = L * rails, lbs = (wt / 3) * railFt;
      const sticks = Math.ceil(railFt / stick);
      return {
        lab: "Rail weight", big: fmt(lbs / 2000, 1), unit: "tons",
        rows: [
          ["Pounds", fmtInt(lbs)],
          ["Rail feet", fmtInt(railFt)],
          ["Sticks of " + fmt(stick, 1) + "'", fmtInt(sticks)],
          ["One stick weighs", fmtInt((wt / 3) * stick) + " lb"],
          ["Joints (one per stick)", fmtInt(sticks)],
          ["Joint bars (2 per joint)", fmtInt(sticks * 2)],
          ["Track bolts", fmtInt(sticks * bolts)],
        ],
        note: "Joints count one per stick, as if each stick bolts to the one before it. Welded (CWR) strings don't need bars except at the ends.",
      };
    },
  },
  {
    id: "railtemp", group: "rail", title: "Rail temperature", sub: "Joint gaps for jointed rail, CWR length change",
    intro: "Jointed rail: the gap to leave at each joint for today's rail temperature. CWR: how much a string grows or shrinks between two temperatures.",
    modes: [["gap", "Joint gaps"], ["cwr", "CWR length change"]],
    fields: (v) => v.mode === "cwr" ? [
      { k: "len", label: "String length", unit: "ft", def: "1440" },
      { k: "rt", label: "Rail temp now", unit: "°F", def: "70" },
      { k: "nt", label: "Target neutral temp", unit: "°F", def: "95", wide: true },
    ] : [
      { k: "rt", label: "Rail temp (thermometer on the rail)", unit: "°F", def: "70", wide: true },
    ],
    compute(v) {
      if (v.mode === "cwr") {
        const L = parseNum(v.len), rt = parseNum(v.rt), nt = parseNum(v.nt);
        if (!ok(L, rt, nt) || L <= 0) return null;
        const dT = nt - rt, dL = 0.0000065 * L * 12 * Math.abs(dT);
        const rows = [["Temperature difference", fmt(Math.abs(dT), 1) + "°F"], ["Length change", fmt(dL, 2) + '"  (' + fracIn(dL) + ")"]];
        let note;
        if (dT > 0) note = "Rail is below the target. To anchor it as if it were at " + fmt(nt, 0) + "°F, cut out " + fracIn(dL) + " and pull the gap closed before anchoring.";
        else if (dT < 0) note = "Rail is above the target. It's " + fracIn(dL) + " longer than it would be at " + fmt(nt, 0) + "°F. Check your railroad's allowed laying range before anchoring.";
        else note = "Rail is at the target temperature.";
        return { lab: "Length change", big: fracIn(dL), unit: "", rows, note: note + " Uses 0.0000065 in/in/°F for steel rail. Follow your railroad's CWR plan and its target (PRLT) range." };
      }
      const rt = parseNum(v.rt); if (!ok(rt)) return null;
      const hit = RAIL_GAPS.find((g) => rt <= g.max);
      return {
        lab: "Gap at " + fmt(rt, 0) + "°F", big: hit.gap, unit: "",
        ref: '<table class="ref"><tr><th>Rail temp</th><th>Gap</th></tr>' + RAIL_GAPS.map((g) =>
          '<tr class="' + (g === hit ? "hit" : "") + '"><td>' + g.range + "</td><td>" + g.gap + "</td></tr>").join("") + "</table>",
        note: "STX Table 3: Expansion Required for Jointed Rail (shims per 39-foot rail), the same table as the Daily Report.",
      };
    },
  },
  {
    id: "curve", group: "surf", title: "Curves", sub: "Degree of curve, radius, string-line mid-ordinate",
    intro: "Railroad (chord) definition: degree of curve is the angle on a 100-foot chord. On a 62-foot string line, each inch of mid-ordinate is about 1 degree.",
    modes: [["deg", "I know the degree"], ["mo", "Measured mid-ordinate"], ["rad", "I know the radius"]],
    fields: (v) => v.mode === "mo" ? [
      { k: "mo", label: "Mid-ordinate", unit: "in", def: "2" },
      { k: "ch", label: "String (chord) length", type: "select", def: "62", opts: opt([["62", "62 ft"], ["31", "31 ft"], ["100", "100 ft"]]) },
    ] : v.mode === "rad" ? [
      { k: "r", label: "Radius", unit: "ft", def: "2865", wide: true },
    ] : [
      { k: "d", label: "Degree of curve", unit: "°", def: "2", wide: true },
    ],
    compute(v) {
      let R;
      if (v.mode === "mo") {
        const M = parseNum(v.mo) / 12, C = parseNum(v.ch); if (!ok(M, C) || M <= 0) return null;
        R = ((C / 2) ** 2 + M * M) / (2 * M);
      } else if (v.mode === "rad") {
        R = parseNum(v.r); if (!ok(R)) return null;
      } else {
        const D = parseNum(v.d); if (!ok(D) || D <= 0 || D >= 180) return null;
        R = 50 / Math.sin((D / 2) * DEG);
      }
      if (!(R > 50)) return { lab: "Curve", big: "—", unit: "", warn: "That's sharper than a railroad curve can be (radius under 50 ft)." };
      const D = 2 * Math.asin(50 / R) / DEG;
      const mo = (c) => (R - Math.sqrt(R * R - (c / 2) ** 2)) * 12;
      return {
        lab: "Degree of curve", big: fmt(D, 2) + "°", unit: "",
        rows: [
          ["Degrees & minutes", dms(D)],
          ["Radius", fmt(R, 1) + " ft"],
          ["Mid-ordinate, 62' string", fmt(mo(62), 2) + '"  (' + fracIn(mo(62)) + ")"],
          ["Mid-ordinate, 31' string", fmt(mo(31), 2) + '"  (' + fracIn(mo(31)) + ")"],
          ["Mid-ordinate, 100' chord", fmt(mo(100), 2) + '"'],
        ],
      };
    },
  },
  {
    id: "superel", group: "surf", title: "Superelevation & speed", sub: "Elevation for a speed, max speed for a curve",
    intro: "Uses the FRA formula (49 CFR 213.57): V = √((Ea + Eu) ÷ 0.0007D), with Ea the actual elevation and Eu the unbalance.",
    modes: [["elev", "Elevation for a speed"], ["speed", "Max speed for a curve"]],
    fields: (v) => v.mode === "speed" ? [
      { k: "d", label: "Degree of curve", unit: "°", def: "2" },
      { k: "ea", label: "Actual elevation", unit: "in", def: "2" },
      { k: "eu", label: "Unbalance allowed", type: "select", def: "3", opts: opt([["3", "3 in (standard)"], ["4", "4 in (approved equipment)"], ["5", "5 in"], ["6", "6 in"]]), wide: true },
    ] : [
      { k: "d", label: "Degree of curve", unit: "°", def: "2" },
      { k: "v", label: "Speed", unit: "mph", def: "40" },
      { k: "eu", label: "Unbalance allowed", type: "select", def: "3", opts: opt([["3", "3 in (standard)"], ["4", "4 in (approved equipment)"], ["5", "5 in"], ["6", "6 in"]]), wide: true },
    ],
    compute(v) {
      const D = parseNum(v.d), eu = parseNum(v.eu);
      if (!ok(D, eu) || D <= 0) return null;
      if (v.mode === "speed") {
        const ea = parseNum(v.ea); if (!ok(ea) || ea < 0) return null;
        const V = Math.sqrt((ea + eu) / (0.0007 * D));
        return {
          lab: "Max speed", big: fmt(Math.floor(V), 0), unit: "mph",
          rows: [["Exact", fmt(V, 1) + " mph"], ["Balanced speed (no unbalance)", fmt(Math.sqrt(ea / (0.0007 * D)), 1) + " mph"]],
          note: "The timetable speed and your railroad's rules govern. More than 3 in of unbalance needs approved equipment.",
          warn: ea > 6 ? "FRA allows at most 8 in of elevation on Class 1–2 track and 7 in on Class 3–5. Most railroads set a lower limit." : "",
        };
      }
      const V = parseNum(v.v); if (!ok(V) || V <= 0) return null;
      const eq = 0.0007 * D * V * V, need = Math.max(0, eq - eu);
      return {
        lab: "Equilibrium elevation", big: fmt(eq, 2), unit: "in",
        rows: [["Fraction", fracIn(eq)], ["Least elevation with " + fmt(eu, 0) + " in unbalance", fmt(need, 2) + " in  (" + fracIn(need) + ")"]],
        warn: need > 6 ? "Needs more than 6 in of elevation. Lower the speed or check the curve." : "",
        note: "Equilibrium is the elevation where the train rides balanced at that speed. Your railroad sets the actual elevation.",
      };
    },
  },
  {
    id: "grade", group: "surf", title: "Grade & elevation", sub: "Percent grade, rise, two elevations",
    intro: "Percent grade is feet of rise per 100 feet. A 1% grade rises 1 foot in 100 feet.",
    modes: [["rr", "Rise & run"], ["pr", "Grade & run"], ["el", "Two elevations"]],
    fields: (v) => v.mode === "pr" ? [
      { k: "g", label: "Grade", unit: "%", def: "1" },
      { k: "run", label: "Distance (run)", unit: "ft", def: "500" },
    ] : v.mode === "el" ? [
      { k: "e1", label: "Elevation at start", unit: "ft", def: "100.00" },
      { k: "e2", label: "Elevation at end", unit: "ft", def: "102.50" },
      { k: "run", label: "Distance between", unit: "ft", def: "500", wide: true },
    ] : [
      { k: "rise", label: "Rise", unit: "ft", def: "2.5" },
      { k: "run", label: "Run", unit: "ft", def: "500" },
    ],
    compute(v) {
      const run = parseNum(v.run); if (!ok(run) || run <= 0) return null;
      let rise;
      if (v.mode === "pr") { const g = parseNum(v.g); if (!ok(g)) return null; rise = (g / 100) * run; }
      else if (v.mode === "el") { const a = parseNum(v.e1), b = parseNum(v.e2); if (!ok(a, b)) return null; rise = b - a; }
      else { rise = parseNum(v.rise); if (!ok(rise)) return null; }
      const g = (rise / run) * 100;
      const rows = [
        ["Rise", fmt(rise, 3) + " ft  (" + ftIn(rise) + ")"],
        ["Rise per 100 ft", fmt(g, 3) + " ft"],
        ["Inches per foot", fmt((rise / run) * 12, 3) + '"'],
        ["Ratio", rise === 0 ? "level" : "1 : " + fmt(Math.abs(run / rise), 1)],
        ["Angle", fmt(Math.atan(rise / run) / DEG, 2) + "°"],
      ];
      return { lab: v.mode === "pr" ? "Rise" : "Grade", big: v.mode === "pr" ? fmt(rise, 3) : fmt(g, 3), unit: v.mode === "pr" ? "ft" : "%", rows,
        warn: Math.abs(g) > 2.2 && v.mode !== "pr" ? "Steeper than about 2.2% is unusual on a main line. Double-check the numbers." : "" };
    },
  },
  // ----- general -----
  {
    id: "convert", group: "general", title: "Unit conversions", sub: "Length, weight, volume, area, temperature, speed, pressure",
    intro: "Pick what you're converting, type the number, and see it in every unit.",
    fields: (v) => {
      const cat = UNITS[v.cat] ? v.cat : "length", pair = CONVERT_DEFAULTS[cat];
      const units = UNITS[cat].units.map((u) => [u[0], u[1]]);
      return [
        { k: "cat", label: "Converting", type: "select", def: "length", rerender: true, opts: Object.entries(UNITS).map(([k, c]) => [k, c.name]), wide: true },
        v.from === "ftin" && cat === "length" ? { k: "fv", label: "Amount", type: "ftin", def: ["2", "6", "0"] } : { k: "val", label: "Amount", def: "1", wide: true },
        { k: "from", label: "From", type: "select", def: pair[0], opts: units, resetOn: "cat", rerender: true },
        { k: "to", label: "To", type: "select", def: pair[1], opts: units, resetOn: "cat" },
      ];
    },
    compute(v) {
      const cat = UNITS[v.cat] ? v.cat : "length", U = UNITS[cat].units;
      const from = U.find((u) => u[0] === v.from) || U[0], to = U.find((u) => u[0] === v.to) || U[0];
      const x = from[0] === "ftin" ? readFtIn(v, "fv") : parseNum(v.val);
      if (!ok(x)) return null;
      let vals;
      if (cat === "temp") {
        const f = from[0] === "f" ? x : x * 9 / 5 + 32;
        vals = { f: f, c: (f - 32) * 5 / 9 };
      } else {
        const base = x * from[2]; vals = {};
        U.forEach((u) => { vals[u[0]] = base / u[2]; });
      }
      const show = (n, u) => u === "ftin" ? ftIn(n) : fmt(n, Math.abs(n) < 1 ? 6 : cat === "temp" ? 1 : 3);
      return { lab: (from[0] === "ftin" ? ftIn(x) : fmt(x, 6) + " " + from[1]) + " =", big: show(vals[to[0]], to[0]), unit: to[0] === "ftin" ? "" : to[1],
        rows: U.filter((u) => u[0] !== from[0] && u[0] !== to[0]).map((u) => [u[1], show(vals[u[0]], u[0])]) };
    },
  },
  {
    id: "ftin", group: "general", title: "Feet & inches", sub: "Decimal feet ↔ feet, inches and 16ths",
    intro: "Rod readings and plans come in decimal feet; tapes read feet and inches. Rounded to the nearest 1/16\".",
    modes: [["dec", "Decimal feet → ft-in"], ["fi", "Ft-in → decimal"], ["in", "Inches → ft-in"]],
    fields: (v) => v.mode === "fi" ? [
      { k: "fi", label: "Feet, inches and 16ths", type: "ftin", def: ["12", "6", "6"] },
    ] : v.mode === "in" ? [
      { k: "ins", label: "Inches", unit: "in", def: "150.375", wide: true },
    ] : [
      { k: "dft", label: "Decimal feet", unit: "ft", def: "12.53", wide: true },
    ],
    compute(v) {
      let ft;
      if (v.mode === "fi") { ft = readFtIn(v, "fi"); if (!ok(ft)) return null; }
      else if (v.mode === "in") { const i = parseNum(v.ins); if (!ok(i)) return null; ft = i / 12; }
      else { ft = parseNum(v.dft); if (!ok(ft)) return null; }
      return {
        lab: v.mode === "fi" ? "Decimal feet" : "Feet & inches", big: v.mode === "fi" ? fmt(ft, 4) : ftIn(ft), unit: v.mode === "fi" ? "ft" : "",
        rows: [["Feet & inches", ftIn(ft)], ["Decimal feet", fmt(ft, 4)], ["Inches", fmt(ft * 12, 4)], ["Meters", fmt(ft * 0.3048, 4)]],
      };
    },
  },
  {
    id: "concrete", group: "general", title: "Concrete", sub: "Yards for slabs, footings and round columns, bags",
    intro: "Cubic yards of concrete, with extra for waste, and how many bags if you're mixing it yourself.",
    modes: [["slab", "Slab / pad"], ["foot", "Footing / trench"], ["col", "Round column"]],
    fields: (v) => (v.mode === "col" ? [
      { k: "dia", label: "Diameter", unit: "in", def: "12" },
      { k: "h", label: "Depth / height", unit: "ft", def: "4" },
      { k: "n", label: "How many", def: "1" },
    ] : v.mode === "foot" ? [
      { k: "fl", label: "Length", unit: "ft", def: "20" },
      { k: "fw", label: "Width", unit: "in", def: "16" },
      { k: "fd", label: "Depth", unit: "in", def: "12" },
    ] : [
      { k: "l", label: "Length", unit: "ft", def: "10" },
      { k: "w", label: "Width", unit: "ft", def: "10" },
      { k: "t", label: "Thickness", unit: "in", def: "4" },
    ]).concat([{ k: "waste", label: "Extra for waste", unit: "%", def: "10" }]),
    compute(v) {
      let cf;
      if (v.mode === "col") { const d = parseNum(v.dia) / 12, h = parseNum(v.h), n = parseNum(v.n); if (!ok(d, h, n)) return null; cf = Math.PI * (d / 2) ** 2 * h * n; }
      else if (v.mode === "foot") { const l = parseNum(v.fl), w = parseNum(v.fw) / 12, d = parseNum(v.fd) / 12; if (!ok(l, w, d)) return null; cf = l * w * d; }
      else { const l = parseNum(v.l), w = parseNum(v.w), t = parseNum(v.t) / 12; if (!ok(l, w, t)) return null; cf = l * w * t; }
      const waste = parseNum(v.waste); const k = 1 + (ok(waste) ? waste : 0) / 100;
      if (!(cf > 0)) return null;
      const cy = (cf / 27) * k;
      return {
        lab: "Concrete to order", big: fmt(cy, 2), unit: "yd³",
        rows: [
          ["Without waste", fmt(cf / 27, 2) + " yd³"],
          ["Cubic feet (with waste)", fmt(cf * k, 1)],
          ["80-lb bags (0.60 ft³ each)", fmtInt(Math.ceil((cf * k) / 0.6))],
          ["60-lb bags (0.45 ft³ each)", fmtInt(Math.ceil((cf * k) / 0.45))],
        ],
        note: "Ready-mix is usually ordered to the nearest quarter yard. Bag yields are typical for premixed concrete; check the bag.",
      };
    },
  },
  {
    id: "stone", group: "rail", title: "Stone & fill", sub: "Tons from yards or dimensions, truckloads",
    intro: "Tons of stone, gravel, sand or dirt for an area, or from a number of cubic yards.",
    modes: [["dim", "From dimensions"], ["cy", "From cubic yards"]],
    fields: (v) => (v.mode === "cy" ? [
      { k: "cy", label: "Cubic yards", unit: "yd³", def: "100" },
    ] : [
      { k: "l", label: "Length", unit: "ft", def: "100" },
      { k: "w", label: "Width", unit: "ft", def: "12" },
      { k: "d", label: "Depth", unit: "in", def: "6" },
    ]).concat([{ k: "mat", label: "Material", type: "select", def: "ballast", rerender: true, opts: MATERIALS.map((m) => [m[0], m[1] + (m[2] ? " · " + m[2] + " t/yd³" : "")]), wide: true }])
      .concat(v.mat === "custom" ? [{ k: "den", label: "Tons per cubic yard", unit: "t/yd³", def: "1.4" }] : [])
      .concat([{ k: "load", label: "Truck holds", unit: "tons", def: "20" }]),
    compute(v) {
      const m = MATERIALS.find((x) => x[0] === v.mat) || MATERIALS[0];
      const den = m[2] == null ? parseNum(v.den) : m[2]; if (!ok(den) || den <= 0) return null;
      let cy;
      if (v.mode === "cy") { cy = parseNum(v.cy); if (!ok(cy)) return null; }
      else { const l = parseNum(v.l), w = parseNum(v.w), d = parseNum(v.d) / 12; if (!ok(l, w, d)) return null; cy = (l * w * d) / 27; }
      if (!(cy > 0)) return null;
      const tons = cy * den, load = parseNum(v.load);
      return {
        lab: m[1], big: fmt(tons, 1), unit: "tons",
        rows: [["Cubic yards", fmt(cy, 1)], ["Cubic feet", fmtInt(cy * 27)], ["Truckloads", ok(load) && load > 0 ? fmt(Math.ceil((tons / load) * 10) / 10, 1) : "—"], ["Weight used", den + " tons per yd³"]],
        note: "Weights are typical loose numbers and change with moisture and the quarry. Use your supplier's tons per yard when you have it. Add 10% or so for compaction.",
      };
    },
  },
  {
    id: "area", group: "general", title: "Area & volume", sub: "Rectangles, circles, triangles, trenches, tanks",
    intro: "Square feet and acres for an area, or cubic yards and gallons for a hole, trench or tank.",
    modes: [["rect", "Rectangle"], ["circ", "Circle"], ["tri", "Triangle"], ["box", "Trench / box"], ["cyl", "Round tank / hole"]],
    fields: (v) => ({
      circ: [{ k: "dia", label: "Diameter", unit: "ft", def: "20", wide: true }],
      tri: [{ k: "b", label: "Base", unit: "ft", def: "50" }, { k: "h", label: "Height", unit: "ft", def: "30" }],
      box: [{ k: "bl", label: "Length", unit: "ft", def: "100" }, { k: "bw", label: "Width", unit: "ft", def: "3" }, { k: "bd", label: "Depth", unit: "ft", def: "4", wide: true }],
      cyl: [{ k: "cdia", label: "Diameter", unit: "ft", def: "8" }, { k: "cd", label: "Depth / height", unit: "ft", def: "10" }],
    })[v.mode] || [{ k: "l", label: "Length", unit: "ft", def: "100" }, { k: "w", label: "Width", unit: "ft", def: "50" }],
    compute(v) {
      const P = (k) => parseNum(v[k]);
      if (v.mode === "box" || v.mode === "cyl") {
        const cf = v.mode === "box" ? P("bl") * P("bw") * P("bd") : Math.PI * (P("cdia") / 2) ** 2 * P("cd");
        if (!(cf > 0)) return null;
        return { lab: "Volume", big: fmt(cf / 27, 2), unit: "yd³",
          rows: [["Cubic feet", fmt(cf, 1)], ["Gallons (US)", fmtInt(cf * 7.48052)], ["Cubic meters", fmt(cf * 0.0283168, 2)]] };
      }
      const sf = v.mode === "circ" ? Math.PI * (P("dia") / 2) ** 2 : v.mode === "tri" ? 0.5 * P("b") * P("h") : P("l") * P("w");
      if (!(sf > 0)) return null;
      const rows = [["Square yards", fmt(sf / 9, 1)], ["Acres", fmt(sf / 43560, 3)], ["Square meters", fmt(sf * 0.092903, 1)]];
      if (v.mode === "circ") rows.push(["Around the edge", fmt(Math.PI * P("dia"), 1) + " ft"]);
      if (v.mode === "rect") rows.push(["Around the edge", fmt(2 * (P("l") + P("w")), 1) + " ft"]);
      return { lab: "Area", big: fmtInt(sf), unit: "sq ft", rows };
    },
  },
];
const GROUPS = [["surf", "Surfacing & ballast"], ["rail", "Rail & materials"], ["general", "General construction"]];

// ---------- saved values ----------
const KEY = "stx-bob-v1";
let STORE = {};
try { STORE = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { STORE = {}; }
function saveStore() { try { localStorage.setItem(KEY, JSON.stringify(STORE)); } catch (e) { /* private mode / full: values just aren't kept */ } }
function valuesFor(c) {
  const v = Object.assign({}, STORE[c.id] || {});
  if (c.modes && !c.modes.some((m) => m[0] === v.mode)) v.mode = c.modes[0][0];
  for (let pass = 0; pass < 2; pass++) {                    // fields can depend on other fields' values
    c.fields(v).forEach((f) => {
      if (f.type === "ftin") { ["ft", "in", "fr"].forEach((s, i) => { if (v[f.k + "_" + s] == null) v[f.k + "_" + s] = f.def[i]; }); return; }
      const allowed = f.type === "select" ? f.opts.map((o) => o[0]) : null;
      if (v[f.k] == null || (allowed && !allowed.includes(v[f.k]))) v[f.k] = f.def;
    });
  }
  return v;
}

// ---------- screens ----------
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const HOME_ICON = '<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/></svg>';

function tileHtml(href, title, sub) {
  return '<a class="tile" href="#' + href + '"><div class="txt"><b>' + esc(title) + "</b>" + (sub ? "<span>" + esc(sub) + "</span>" : "") + '</div><div class="go">›</div></a>';
}
const TURNOUT_TILE = '<a class="tile" href="../turnout/"><div class="txt"><b>Step-by-step turnout builder</b><span>12 steps with pictures and photos. Goes in the daily report</span></div><div class="go">›</div></a>';
// The Building With Bob menu: fold-open groups inside fold-open groups.
function menuTree() {
  const hasBook = typeof BOOKLET !== "undefined";
  const tree = [];
  // Build a Turnout is its own app in ../turnout/ (it keeps photos and makes the turnout reports).
  tree.push({ key: "turnout", title: "Build a Turnout", tiles: [TURNOUT_TILE] });
  if (typeof SPEC_MANUALS !== "undefined") {
    tree.push({ key: "specs", title: "Railroad Specs", tiles: [tileHtml("specs", "Look up the specs", "Search every railroad's manual. Try: csx turnout")]
      .concat(SPEC_MANUALS.map((m) => '<a class="tile man" href="#m-' + m.id + '"><span class="rr" style="background:' + m.color + '">' + esc(m.badge) + '</span><div class="txt"><b>' + esc(m.name) + "</b><span>" + esc(m.date) + '</span></div><div class="go">›</div></a>')) });
  }
  tree.push({ key: "calcs", title: "Calculators", kids: GROUPS.map(([g, name]) => ({ key: "g_" + g, title: name,
    tiles: CALCS.filter((c) => c.group === g).map((c) => tileHtml(c.id, c.title, c.sub)) })) });
  if (hasBook) {
    tree.push({ key: "book", title: BOOKLET.title, kids: BOOKLET.sections.map((sec) => ({ key: "s" + sec.n, title: sec.n + ". " + sec.title,
      tiles: PROCS.filter((p) => p.sec === sec).map((p) => tileHtml(p.id, p.num + " " + p.title, (p.steps ? p.steps.length + " steps" : (p.notes ? p.notes.length + " points" : "")))) }))
      .concat([{ key: "about", title: "About Bob's booklet", tiles: [tileHtml("pabout", "Disclaimer & references", "Read this first")] }]) });
  }
  return tree;
}
function countTiles(n) { return n.tiles ? n.tiles.length : n.kids.reduce((a, k) => a + countTiles(k), 0); }
function nodeHtml(n, level, open) {
  return '<section class="cat lvl' + level + (open[n.key] ? " open" : "") + '" data-g="' + n.key + '"><button type="button" class="cat-h" aria-expanded="' + !!open[n.key] + '">' +
    '<span class="cat-t">' + esc(n.title) + '</span><span class="cat-n">' + countTiles(n) + '</span><span class="chev">›</span></button>' +
    '<div class="cat-b">' + (n.kids ? n.kids.map((k) => nodeHtml(k, level + 1, open)).join("") : '<div class="tiles">' + n.tiles.join("") + "</div>") + "</div></section>";
}
function showList() {
  $("#title").textContent = "Building With Bob"; $("#kicker").textContent = "STX Field";
  const back = $("#back"); back.href = "../"; back.innerHTML = HOME_ICON; back.setAttribute("aria-label", "STX Home");
  const open = STORE._open || {};
  $("#main").innerHTML = menuTree().map((n) => nodeHtml(n, 1, open)).join("");
  $("#main").querySelectorAll(".cat-h").forEach((b) => b.addEventListener("click", () => {
    const sec = b.parentElement, g = sec.dataset.g, on = !sec.classList.contains("open");
    sec.classList.toggle("open", on); b.setAttribute("aria-expanded", on);
    STORE._open = Object.assign({}, STORE._open, { [g]: on }); saveStore();
  }));
  window.scrollTo(0, 0);
}

// A page from Bob's booklet.
function showProc(p) {
  $("#title").textContent = (p.num ? p.num + " " : "") + p.title; $("#kicker").textContent = p.about ? "Bob's booklet" : "Section " + p.sec.n + ": " + p.sec.title;
  const back = $("#back"); back.href = "#"; back.textContent = "‹"; back.setAttribute("aria-label", "Back to the menu");
  const li = (x) => "<li>" + esc(x) + "</li>";
  let h = "";
  if (p.about) {
    h = '<div class="card proc"><p class="by">' + esc(BOOKLET.by) + "</p>" + BOOKLET.disclaimer.map((x) => "<p>" + esc(x) + "</p>").join("") +
      '<h3>Key references</h3><ul>' + BOOKLET.references.map(li).join("") + "</ul></div>";
  } else {
    h = '<div class="card proc">' + (p.intro ? '<p class="lead">' + esc(p.intro) + "</p>" : "") +
      (p.fig && FIGS[p.fig] ? '<div class="fig">' + FIGS[p.fig] + "</div>" : "") +
      (p.notes && p.steps ? "<ul>" + p.notes.map(li).join("") + "</ul>" : "") +
      (p.steps ? (p.stepsTitle ? "<h3>" + esc(p.stepsTitle) + "</h3>" : "") + '<ol class="steps">' + p.steps.map(li).join("") + "</ol>" : "") +
      (p.notes && !p.steps ? "<ul>" + p.notes.map(li).join("") + "</ul>" : "") +
      (p.after ? '<p class="lead">' + esc(p.after) + "</p>" : "") + "</div>";
    const rel = (p.related || []).map((id) => CALCS.find((c) => c.id === id)).filter(Boolean);
    if (rel.length) h += '<h2 class="relh">Calculators for this job</h2><div class="tiles">' + rel.map((c) => tileHtml(c.id, c.title, c.sub)).join("") + "</div>";
    if (p.id === "p61") h = '<div class="tiles" style="margin-bottom:12px">' + TURNOUT_TILE + '</div><p class="note">Building one now? The builder follows this same order, with pictures, measurements and a photo at each step.</p>' + h;
    h += '<p class="note" style="margin-top:14px">General guide from Bob\'s booklet. Follow the site plans, the owning railroad\'s standards and your supervisor.</p>';
  }
  $("#main").innerHTML = h;
}

function fieldHtml(f, v) {
  const id = "f-" + f.k;
  if (f.type === "ftin") {
    const k = f.k;
    return '<div class="f wide"><label for="' + id + '_ft">' + esc(f.label) + '</label><div class="ftin">' +
      '<div class="in"><input id="' + id + '_ft" data-k="' + k + '_ft" inputmode="decimal" autocomplete="off" value="' + esc(v[k + "_ft"]) + '" /><span class="u">ft</span></div>' +
      '<div class="in"><input id="' + id + '_in" data-k="' + k + '_in" inputmode="decimal" autocomplete="off" value="' + esc(v[k + "_in"]) + '" /><span class="u">in</span></div>' +
      '<div class="in"><select id="' + id + '_fr" data-k="' + k + '_fr" aria-label="Sixteenths">' + FRACS.map((o) => '<option value="' + o[0] + '"' + (o[0] === String(v[k + "_fr"]) ? " selected" : "") + ">" + o[1] + "</option>").join("") + "</select></div>" +
      "</div></div>";
  }
  const input = f.type === "select"
    ? '<select id="' + id + '" data-k="' + f.k + '">' + f.opts.map((o) => '<option value="' + esc(o[0]) + '"' + (o[0] === v[f.k] ? " selected" : "") + ">" + esc(o[1]) + "</option>").join("") + "</select>"
    : '<input id="' + id + '" data-k="' + f.k + '" inputmode="' + (f.text ? "text" : "decimal") + '" autocomplete="off" value="' + esc(v[f.k]) + '" />' + (f.unit ? '<span class="u">' + esc(f.unit) + "</span>" : "");
  return '<div class="f' + (f.wide ? " wide" : "") + '"><label for="' + id + '">' + esc(f.label) + '</label><div class="in">' + input + "</div></div>";
}

function resultHtml(r) {
  if (!r) return '<div class="res"><div class="empty">Fill in the numbers above.</div></div>';
  return '<div class="res"><div class="lab">' + esc(r.lab) + '</div><div class="big">' + esc(r.big) + (r.unit ? "<small>" + esc(r.unit) + "</small>" : "") + "</div>" +
    (r.rows && r.rows.length ? '<table class="rows">' + r.rows.map((x) => "<tr><td>" + esc(x[0]) + "</td><td>" + esc(x[1]) + "</td></tr>").join("") + "</table>" : "") +
    (r.warn ? '<div class="warn">' + esc(r.warn) + "</div>" : "") + "</div>" +
    (r.ref ? '<div class="card">' + r.ref + "</div>" : "") +
    (r.note ? '<p class="note">' + esc(r.note) + "</p>" : "");
}

function showCalc(c) {
  $("#title").textContent = c.title; $("#kicker").textContent = "Building With Bob";
  const back = $("#back"); back.href = "#"; back.textContent = "‹"; back.setAttribute("aria-label", "All calculators");
  const v = valuesFor(c);
  const fields = c.fields(v);
  $("#main").innerHTML = '<p class="intro">' + esc(c.intro) + "</p>" +
    (c.modes ? '<div class="seg">' + c.modes.map((m) => '<button type="button" data-mode="' + m[0] + '" class="' + (m[0] === v.mode ? "on" : "") + '">' + esc(m[1]) + "</button>").join("") + "</div>" : "") +
    '<div class="card"><div class="grid">' + fields.map((f) => fieldHtml(f, v)).join("") + "</div></div>" +
    '<div id="out">' + safeResult(c, v) + "</div>" +
    '<button type="button" class="reset" id="reset">Reset to typical values</button>';
  const update = () => { STORE[c.id] = v; saveStore(); $("#out").innerHTML = safeResult(c, v); };
  $("#main").querySelectorAll("input[data-k]").forEach((el) => el.addEventListener("input", () => { v[el.dataset.k] = el.value; update(); }));
  $("#main").querySelectorAll("select[data-k]").forEach((el) => el.addEventListener("change", () => {
    const k = el.dataset.k; v[k] = el.value;
    const f = fields.find((x) => x.k === k);
    if (f && f.rerender) {
      c.fields(v).forEach((g) => { if (g.resetOn === k) delete v[g.k]; });
      STORE[c.id] = v; saveStore(); showCalc(c); return;
    }
    update();
  }));
  $("#main").querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { v.mode = b.dataset.mode; STORE[c.id] = v; saveStore(); showCalc(c); }));
  $("#reset").addEventListener("click", () => { const mode = v.mode; STORE[c.id] = mode ? { mode } : {}; saveStore(); showCalc(c); });
}

function safeResult(c, v) {
  try { return resultHtml(c.compute(v)); }
  catch (e) { console.error(e); return '<div class="res"><div class="empty">Check the numbers above.</div></div>'; }
}

// ---------- Bob's tips ----------
// One entry per screen ("list" is the main Building With Bob screen). Each tip: a title, an optional
// short intro, then steps (numbered) and/or notes (bullets). Plain text only.
const TIPS = {
  specs: { title: "Railroad specs", intro: "Every railroad thinks their way is the only way. Here's their book, so you can prove 'em wrong. Or right. Mostly right.",
    steps: ["Type the railroad and what you need: csx turnout, ns ballast, bnsf derail.", "Leave the railroad off to search all of them at once.", "Tap a page to see the real page from the manual. Pinch or use + to zoom in on the drawings.", "Open full PDF if you need to read the whole section."],
    notes: ["Typing turnout also finds switch and frog. Gage finds gauge. I taught it that.", "Check the date on the manual. Railroads update these, and the project plans win over all of it.", "The first time you open a manual it needs signal. After that it's saved on the phone."] },
  saw: { title: "Running the rail saw", intro: "That saw will cut rail in a minute and your leg in less. Respect it.",
    notes: ["Face shield, chaps, fire watch. Every cut. I don't want to hear 'just one quick cut.'", "Glazed blade? You're forcing it. Rock it and let it cut.", "CWR: do it the railroad's way. Rail that's pulling or pushing will make a fool out of you fast."] },
  drill: { title: "Running the rail drill", intro: "Clamp it right and feed it steady. That's the whole secret, and now you know it.",
    notes: ["Black bits at 150, carbide at 350. Wrong speed and you're buying bits.", "Coolant is RotaMagic 10:1. Water out of the jug ruins the drill.", "Clean chips off the shoes every hole or your next one's crooked."] },
  booklet: { title: "Bob's booklet", intro: "I wrote this one myself. Decades of doing it right, on one phone. Read it, then go do it.",
    notes: ["Steps are in order for a reason. Don't skip ahead because you think you know better. You don't.", "The site plans, the owning railroad's standards and your supervisor still win.", "Calculators for the job are at the bottom of the page. Use 'em."] },
  list: { title: "Welcome to Building With Bob", intro: "Yeah, it's me. The legend. Open Calculators for the math, or my booklet for how it's done. Tap me when you get stuck. You will.",
    notes: ["Every calculator remembers your last numbers on this phone. Unlike you, it doesn't forget.", "Reset to typical values puts the starting numbers back.", "These are estimates. The spec, the engineer and your railroad's standards win. Then me."] },
  stations: { title: "Setting up the laser and grade rod", intro: "I've shot more grade than you've had hot dinners. Do it my way and do it once. And nobody fouls the track until the job briefing's done and protection is in place.",
    steps: [
      "Set the tripod off the track on firm ground with a clear line to the whole stretch. Stomp each leg in. Wobbly tripod, garbage numbers.",
      "Mount the laser and turn it on in automatic (self-leveling) mode, not manual or grade mode. Let it finish leveling and wait for it to stop blinking before you shoot anything.",
      "Make sure the tilt / HI alarm is on. If somebody bumps it, it stops and tells you instead of feeding you bad numbers.",
      "Clamp the receiver on the rod. Extend the rod all the way and lock every section. A loose section is how rookies end up a foot off.",
      "Stand the rod on top of the grade rail (the one you're setting grade to), centered on the head, right on the station mark.",
      "Hold it plumb. Use the rod bubble. Slide the receiver until it gives you the on-grade tone, lock it, and read the rod at the receiver's on-grade mark.",
      "Shoot the first and last station and punch them into the take-off.",
      "Shoot every station in between. Rod reads more than the table? Track's low. Raise it the difference. Reads less? It's high.",
      "Before you wrap up, shoot the first station again. If it changed, or the laser alarmed, it moved. Re-shoot it.",
    ],
    notes: ["Have to move the laser? Shoot one station before you pick it up and the same one after you set back up. The difference moves every number in the table by that much.",
      "Keep the tripod away from running equipment. Vibration can set off the alarm.",
      "Set the receiver on its fine accuracy for grade work, and keep a spare battery for both. Dead laser, dead day.",
      "Decimal rod? Feet & inches will turn it into a tape reading so you don't have to do math in your head. I know.", "0.01 ft on the rod is about 1/8 inch."] },
  ballast: { title: "Ballast", intro: "Ballast will make or break a job. Don't over-order it, and don't waste a rock of it.",
    steps: ["Check the spec for depth under tie, shoulder and slope before you order.", "Order close to this number. Extra ballast sitting on the right of way is money we threw away.", "Unload hopper cars on the move and put it where it's needed. Don't dump a mountain in one spot and call it a day.", "Conserve it: dress it, don't bury the ties in it. Any left over goes where the next job needs it."],
    notes: ["1.4 tons per yard is typical for granite. Ask the quarry for theirs.", "Surfacing raise: plan stone off your biggest lift, not the average."] },
  curve: { title: "String lining a curve", intro: "Sixty-two feet of string and a tape. That's all a real track man needs to read a curve.",
    steps: ["Work off the outside (high) rail.", "Mark stations every 31 feet along the rail.", "Stretch the string tight on the gauge side, 5/8\" below the top of the rail, from one station to the station 62 feet away.", "At the middle station, measure from the string to the gauge side of the rail. That's your mid-ordinate.", "Punch it into Measured mid-ordinate. On a 62-foot string, each inch is about one degree. Easy."],
    notes: ["A good curve reads about the same at every station. Spirals change a little each station.", "Windy? Wait it out. A flapping string lies.", "Ties fan on a curve: they point at the center, so the spacing is wider on the high rail. Mark tie spacing on the high rail, same rail you string."] },
  superel: { title: "Superelevation", intro: "Elevation's what keeps the train on the rail and your name off a report.",
    steps: ["Measure elevation with a track level at each station on the curve.", "Elevation goes on the outside (high) rail. Yes, every time.", "Run it off even through the spiral, not all at once at the end of the curve."],
    notes: ["Your railroad sets the elevation and speed for each curve. This is for checking.", "More than 3 in of unbalance needs approved equipment."] },
  grade: { title: "Grade", intro: "Water runs downhill. Make sure your track agrees with the plan.",
    notes: ["Percent grade is feet of rise per 100 feet. 1% rises a foot in 100.", "Setting an even grade between two points? Station take-off does it station by station.", "Shoot from one level setup when you can. Every move is another chance to screw it up."] },
  ties: { title: "Ties", intro: "Straight, square and evenly spaced. If it looks drunk from the cab, it's wrong.",
    steps: ["Mark spacing on the rail with paint or a spacing stick before you start.", "Keep ties square to the rail and the cribs even.", "About 24 ties per 39-foot rail at 19 1/2\" spacing. Count 'em."],
    notes: ["Check the spec for spikes per plate on curves. Curves usually get more.", "Order a few extra spikes and anchors. They grow legs."] },
  rail: { title: "Rail", intro: "Rail doesn't care how tough you are. Respect it.",
    notes: ["Rail weight (lb per yard) is rolled into the web. Read it, don't guess.", "Joint bars have to match the section. 115 bars don't fit 136 rail no matter how hard you swing.", "Rail tongs, and keep hands and feet clear when it moves. I want you around to buy me lunch."] },
  railtemp: { title: "Taking rail temperature", intro: "Air temp is for the weatherman. We go by the rail.",
    steps: ["Use a rail thermometer.", "Put it on the rail on the shady side and give it a few minutes.", "Read it again right before you set gaps or cut. Rail heats up fast in the sun."],
    notes: ["Jointed rail: set the gap from the table at today's rail temp.", "CWR: follow your railroad's plan and its target neutral temperature."] },
  stone: { title: "Stone & fill", intro: "Order it right the first time and the trucks keep moving.",
    notes: ["Order by the ton, but check the yards so you know what it'll cover.", "Wet material weighs more. Get the supplier's tons per yard.", "Check how much each truck can legally haul before you count loads."] },
  concrete: { title: "Concrete", intro: "Short on a pour is the worst phone call you'll ever make. Order a little extra.",
    notes: ["Ready-mix is ordered by the quarter yard.", "Hot or cold weather changes how it sets. Talk to the plant ahead of time."] },
  convert: { title: "Conversions", intro: "Math is easy when a legend built the calculator.",
    notes: ["Feet & inches: three boxes, pick the sixteenths from the list. No slash needed.", "1 US ton is 2,000 lb. A metric ton is 2,205 lb.", "1 cubic yard is 27 cubic feet."] },
  ftin: { title: "Feet & inches", intro: "Plans talk in decimals. Tapes talk in inches. I speak both.",
    notes: ["0.1 ft is about 1 3/16 in. 0.01 ft is about 1/8 in.", "Decimal feet × 12 = inches."] },
  area: { title: "Area & volume", intro: "Square it up, add it up, done.",
    notes: ["1 cubic yard is 27 cubic feet. 1 acre is 43,560 square feet.", "Odd shape? Break it into rectangles and triangles and add 'em."] },
};
// Bob being Bob. One shows up at random every time somebody taps him.
const BOB_QUIPS = [
  "Why are you in here? You should be driving a spike.",
  "I've forgotten more about track than you'll ever know.",
  "Back in my day we did this math in the dirt with a stick.",
  "You tapped me again? I'm a legend, not a babysitter.",
  "Measure twice, cut once. Or just ask Bob.",
  "Put the phone down after this. That rail isn't gonna lay itself.",
  "Relax, rookie. Bob's here.",
  "Need help, or just wanted to see this beard up close?",
  "If it was easy, they wouldn't need me.",
  "Hurry up and read this. Break's over.",
  // Bob Adams facts (what we used to say about Chuck Norris over the radio)
  "Bob Adams doesn't need a tamper. He stares at the ballast until it packs itself.",
  "Bob Adams doesn't need a string line. The rail lines up out of respect.",
  "Bob Adams drives a spike in one swing. The second swing is a warning to the next spike.",
  "Rail doesn't sun kink on Bob Adams' track. It's afraid to move.",
  "Bob Adams once gaged a mile of track by eye. 4' 8 1/2\" the whole way.",
  "The laser level checks with Bob Adams before it beeps on grade.",
  "Bob Adams doesn't need a rail thermometer. The rail tells him how hot it is.",
  "Bob Adams counted to infinity. Twice. In ties.",
  "Bob Adams' beard passed FRA inspection before the track did.",
  "Bob Adams doesn't measure twice. He measures once and the rail cuts itself to fit.",
  "Superelevation is just the track standing up straighter when Bob Adams walks by.",
  "Bob Adams can throw a switch with a look. He uses the handle so you feel useful.",
  "Bob Adams' tape measure only reads in exact.",
];
const BOB_TAGS = ["Need Bob?"];
const BOB_IMG = "bob.svg";
function bobTipsHtml(t) {
  return '<div class="bob-sheet-h"><img src="' + BOB_IMG + '" alt="" /><div><small>Bob\'s tips</small><b>' + esc(t.title) + "</b></div>" +
    '<button type="button" class="bob-x" id="bobClose" aria-label="Close tips">×</button></div>' +
    '<div class="bob-sheet-b"><p class="bob-quip">"' + esc(BOB_QUIPS[Math.floor(Math.random() * BOB_QUIPS.length)]) + '"</p>' + (t.intro ? "<p>" + esc(t.intro) + "</p>" : "") +
    (t.steps ? "<ol>" + t.steps.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol>" : "") +
    (t.notes ? "<ul>" + t.notes.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "") + "</div>";
}
function currentTipKey() {
  const id = location.hash.slice(1);
  if (TIPS[id]) return id;
  if (/^p10[1-4]$/.test(id)) return "saw";
  if (/^p10[56]$/.test(id)) return "drill";
  if (typeof PROCS !== "undefined" && PROCS.some((p) => p.id === id)) return "booklet";
  if (typeof isSpecRoute !== "undefined" && isSpecRoute(id)) return "specs";
  return "list";
}
function setupBob() {
  if (document.getElementById("bobBtn")) return;
  const btn = document.createElement("button");
  btn.type = "button"; btn.id = "bobBtn"; btn.className = "bob-btn"; btn.setAttribute("aria-label", "Tips from Bob");
  btn.innerHTML = '<span class="bob-say">' + BOB_TAGS[Math.floor(Math.random() * BOB_TAGS.length)] + '</span><img src="' + BOB_IMG + '" alt="Bob" />';
  const back = document.createElement("div"); back.className = "bob-back"; back.id = "bobBack";
  const sheet = document.createElement("div"); sheet.className = "bob-sheet"; sheet.id = "bobSheet"; sheet.setAttribute("role", "dialog");
  document.body.appendChild(back); document.body.appendChild(sheet); document.body.appendChild(btn);
  const close = () => { document.body.classList.remove("bob-open"); };
  btn.addEventListener("click", () => {
    const k = currentTipKey(); const t = TIPS[k || "list"];
    sheet.innerHTML = bobTipsHtml(t); sheet.scrollTop = 0;
    document.body.classList.add("bob-open");
    document.getElementById("bobClose").addEventListener("click", close);
  });
  back.addEventListener("click", close);
  window.addEventListener("hashchange", close);
}

function route() {
  const id = location.hash.slice(1);
  const c = CALCS.find((x) => x.id === id);
  const p = typeof PROCS !== "undefined" ? PROCS.find((x) => x.id === id) : null;
  if (typeof specRoute !== "undefined" && specRoute(id)) { window.scrollTo(0, 0); return; }
  if (c) { showCalc(c); window.scrollTo(0, 0); }
  else if (p) { showProc(p); window.scrollTo(0, 0); }
  else showList();
}

if (typeof window !== "undefined" && typeof document !== "undefined" && document.getElementById("main")) {
  $("#ver").textContent = "v" + CALC_VERSION;
  window.addEventListener("hashchange", route);
  route();
  setupBob();
}
if (typeof module !== "undefined") module.exports = { CALCS, parseNum, fracIn, ftIn, valuesFor, RAIL_GAPS };
