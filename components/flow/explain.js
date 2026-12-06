// Explains a finished diagnosis in plain terms: how each framework's result was reached
// (the "i" panel), the six diagnostic rules with this company's values, the classification
// tables, and the dataset behind it all. It reads the engine's output and repeats its rules
// (lib/engine.js); it never changes a result.
import { INDICATORS, DOC_LABELS, EVIDENCE_TYPES } from "@/lib/indicators";

export const CONF = { high: "High", medium: "Medium", low: "Low", insufficient: "Not enough evidence" };
const n1 = (v) => (v == null ? "–" : Number(v).toLocaleString("en-IN", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const rated = (list) => list.filter((i) => i && i.score != null);
const byId = (fw, id) => fw.indicators.find((i) => i.id === id);

// "(3 + 5 + 3) ÷ 3 = 3.7", leaving out indicators without evidence
export function meanLine(label, list, value) {
  const r = rated(list);
  if (!r.length) return { label, expr: "no rated indicators", value: null };
  return { label, expr: `(${r.map((i) => i.score).join(" + ")}) ÷ ${r.length}`, value: n1(value), left: list.filter((i) => i && i.score == null).map((i) => i.id) };
}

// Short names for indicator chips
export const SHORT = {
  C1: "Product scope", C2: "Geographic scope", C3: "External dependencies", U1: "Technology change", U2: "Regulatory change", U3: "Disruptions",
  S1: "Exploratory intent", S2: "Exploitative intent", S3: "Declared priorities", S4: "Consistency",
  X1: "R&D intensity", X2: "New to the firm", X3: "New-business revenue", X4: "New capabilities",
  Y1: "Efficiency programmes", Y2: "Capacity for current models", Y3: "Incremental launches", Y4: "Payouts",
  A1: "Separate unit", A2: "Autonomy", A3: "Integration at the top", A4: "Recent changes",
  B1: "Centralization", B2: "Formalization", B3: "Coordination", B4: "Job postings",
};

// The six diagnostic rules (Table 10), each with this company's values and whether it fired
export function ruleChecks(result) {
  const { F1, F2, F3, F4 } = result.frameworks;
  const ok = (f) => f.status === "ok";
  const XI = F3.scores.exploration;
  const uncertain = ["High", "Moderate-high"].includes(F1.quadrant);
  const clear = ok(F2) && ["Prospector", "Analyzer", "Defender"].includes(F2.type);
  const missing = (...fs) => `Not tested: ${fs.filter((f) => !ok(f)).map((f) => ({ F1: "environment", F2: "strategy", F3: "behaviour", F4: "structure" }[f.id])).join(" and ")} lacked evidence`;
  const rules = [
    { id: "deficit", flag: "Exploration deficit", pair: ["F1", "F3"], condition: "High or moderate-high uncertainty, and an exploration score of 2.5 or below",
      test: ok(F1) && ok(F3), values: `${F1.output}; exploration ${n1(XI)}`, fired: ok(F1) && ok(F3) && uncertain && XI <= 2.5, why: missing(F1, F3) },
    { id: "excess", flag: "Exploration excess", pair: ["F1", "F3"], condition: "Low uncertainty, and an exploration-oriented profile",
      test: ok(F1) && ok(F3), values: `${F1.output}; ${F3.output}`, fired: ok(F1) && ok(F3) && F1.quadrant === "Low" && F3.classification === "Exploration-oriented", why: missing(F1, F3) },
    { id: "gap", flag: "Espoused–enacted gap", pair: ["F2", "F3"], condition: "Prospector or Analyzer strategy with an exploitation-oriented profile, or Defender with an exploration-oriented one",
      test: clear && ok(F3), values: `${F2.output}; ${F3.output}`, fired: clear && ok(F3) && ((["Prospector", "Analyzer"].includes(F2.type) && F3.classification === "Exploitation-oriented") || (F2.type === "Defender" && F3.classification === "Exploration-oriented")),
      why: ok(F2) && !clear ? `Not tested: the strategy reads as ${F2.output}, so there is no consistent stated strategy to compare` : missing(F2, F3) },
    { id: "unsupported", flag: "Unsupported exploration", pair: ["F3", "F4"], condition: "Exploration score of 3.5 or above, without an ambidextrous design",
      test: ok(F3) && ok(F4), values: `Exploration ${n1(XI)}; ${F4.output}`, fired: ok(F3) && ok(F4) && XI >= 3.5 && F4.mode === "No ambidextrous design", why: missing(F3, F4) },
    { id: "underused", flag: "Underused structure", pair: ["F3", "F4"], condition: "A separate exploratory unit, with an exploration score of 2.5 or below",
      test: ok(F3) && ok(F4), values: `${F4.unitExists ? "Separate unit" : "No separate unit"}; exploration ${n1(XI)}`, fired: ok(F3) && ok(F4) && F4.unitExists && XI <= 2.5, why: missing(F3, F4) },
    { id: "misfit", flag: "Structural misfit", pair: ["F1", "F4"], condition: "High or moderate-high uncertainty, a mechanistic core (3.5 or above) and no separate exploratory unit",
      test: ok(F1) && F4.scores.core != null, values: `${F1.output}; core ${n1(F4.scores.core)}; ${F4.unitExists ? "separate unit" : "no separate unit"}`, fired: ok(F1) && F4.scores.core != null && uncertain && F4.scores.core >= 3.5 && !F4.unitExists, why: !ok(F1) ? missing(F1) : "Not tested: the core organisation lacked evidence" },
  ];
  return rules.map((r) => ({ ...r, status: !r.test ? "untested" : r.fired ? "raised" : "clear" }));
}

export const indicatorScale = (id) => INDICATORS[id]?.rule || "";

export function sourceLabel(e) {
  if (e.doc === "WEB") { try { return new URL(e.url).hostname.replace(/^www\./, ""); } catch { return "Web"; } }
  if (e.doc === "USER") return "Entered by the user";
  return `${DOC_LABELS[e.doc] || e.doc}${e.page ? `, p.${e.page}` : ""}`;
}
export const typeLabel = (t) => EVIDENCE_TYPES[t] || "Evidence";

// Every indicator, its data, score and sources, as CSV for the Q&A
export function datasetCsv(result) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["Framework", "Group", "Indicator", "Name", "Data", "Score (1-5)", "Confidence", "Evidence pieces", "Sources", "Scale"]];
  for (const F of Object.values(result.frameworks)) {
    for (const i of F.indicators) rows.push([F.id, i.group || "", i.id, i.name, i.value || "", i.score ?? "", CONF[i.confidence] || i.confidence, i.evidence.length, [...new Set(i.evidence.map(sourceLabel))].join("; "), i.rule || ""]);
  }
  rows.push([]);
  rows.push(["Framework", "", "", "Result", "Scores", "", "Confidence"]);
  const sc = (F) => Object.entries(F.scores || {}).map(([k, v]) => `${k} ${v}`).join("; ");
  for (const F of Object.values(result.frameworks)) rows.push([F.id, "", "", F.output, sc(F), "", CONF[F.confidence]]);
  rows.push([]);
  rows.push(["Key figure", "", "", "", "Value", "", "", "", "Source"]);
  for (const [k, f] of Object.entries(result.figures || {})) rows.push([k, "", "", "", f?.value ?? "", "", "", "", (f?.evidence || []).map(sourceLabel).join("; ")]);
  return rows.map((r) => r.map(q).join(",")).join("\n");
}

// ---------- plain-language copy for the diagnosis page ----------
// Why each variable is measured: the rationale behind it, in one line
export const WHY = {
  C1: "More products and technologies mean more external elements to manage.",
  C2: "Selling in more countries adds customers, rules and rivals to track.",
  C3: "Each distinct category of risk is another outside dependency.",
  U1: "Fast EV growth means the industry's technology base is shifting.",
  U2: "Frequent policy changes force the company to keep adapting.",
  U3: "Shortages, tariffs and shocks show how unstable the environment is.",
  S1: "What management commits to in public shows the exploration it intends.",
  S2: "Talk of cost, margins and share shows the exploitation it intends.",
  S3: "Declared priorities show where attention goes next year.",
  S4: "A strategy told differently in each document is not a consistent strategy.",
  X1: "R&D spending is the clearest money signal of search for the new.",
  X2: "Products, technologies and markets new to the firm are exploration in action.",
  X3: "Revenue from new businesses shows whether exploration is paying off.",
  X4: "Buying or partnering for missing capabilities is exploration from outside.",
  Y1: "Formal cost, quality and productivity programmes refine what already exists.",
  Y2: "Capacity for current models extends the existing business.",
  Y3: "Facelifts and variants improve existing models rather than create new ones.",
  Y4: "High payouts return cash instead of reinvesting it in new business.",
  A1: "A separate unit protects new businesses from the core's routines.",
  A2: "Its own leader, P&L and brand give the unit room to work differently.",
  A3: "A shared CEO, board or platforms let the unit use the core's resources.",
  A4: "Units created, spun off or merged back show the design is shifting.",
  B1: "Decisions kept at the top mark a mechanistic core; delegation, an organic one.",
  B2: "Many written rules and procedures mark a mechanistic core.",
  B3: "Cross-functional teams and flat structures mark an organic core.",
  B4: "Job ads stressing autonomy read organic; compliance and reporting lines, mechanistic.",
};

export const COPY = {
  F1: {
    question: "What does the environment demand?",
    hypothesis: "The more complex and faster-changing the environment, the more a company must explore as well as exploit.",
    theory: "Duncan, as presented by Daft and Uppal, describes an environment on two dimensions: complexity (how many different outside forces matter, and how different they are) and change (how fast and unpredictably they shift). Together they set the level of uncertainty. High uncertainty calls for an organic, adaptive organisation and for both exploration and exploitation.",
    plain: {
      High: "Many moving parts and fast change: the company has to explore and exploit at the same time.",
      "Moderate-high": "Few forces, but they change fast: adaptability and steady exploration matter most.",
      "Low-moderate": "Many forces, but they change slowly: efficiency first, with selective exploration.",
      Low: "Few forces that change slowly: efficiency is what gets rewarded.",
    },
    rule: "Each average of 3 or more counts as high.",
  },
  F2: {
    question: "What does management say it will do?",
    hypothesis: "Management's own statements reveal the balance it intends. We then test them against what the company actually does.",
    theory: "Miles and Snow found that companies follow one of four strategies. Prospectors chase new products and markets, Defenders protect a niche through efficiency, Analyzers keep a stable core while picking promising new areas, and Reactors have no consistent strategy. Read for exploration and exploitation, the Analyzer is the strategic counterpart of ambidexterity.",
    plain: {
      Prospector: "Management mostly talks about new products, technologies and markets.",
      Analyzer: "Management talks about new business and efficiency in roughly equal measure.",
      Defender: "Management mostly talks about efficiency, margins and defending its position.",
      Reactor: "Management gives no consistent strategic message.",
      Indeterminate: "The statements do not fit a clear pattern.",
    },
    rule: "Each share counts as high at 30% or more of the statements.",
  },
  F3: {
    question: "What does the company actually do?",
    hypothesis: "Where the money and effort go shows the balance actually pursued. Leaning too far either way leads to a trap.",
    theory: "March separates exploration (search, experiment, new products and markets, with uncertain and distant returns) from exploitation (refinement and efficiency in what exists, with quick and certain returns). Because exploitation pays sooner, firms drift towards it and fall into a success trap; too much exploration without payback is a failure trap.",
    plain: {
      Ambidextrous: "The company invests heavily in both new and existing business.",
      "Exploration-oriented": "Money and effort lean to new things. Watch the core business: the failure trap.",
      "Exploitation-oriented": "Money and effort lean to the existing business. Watch for the success trap.",
      "Balanced at a modest level": "Neither new nor existing business gets intensive investment.",
    },
    rule: "A gap of 0.75 or more means one side leads; both 3.5 or more and close means ambidextrous.",
  },
  F4: {
    question: "Is the company built to do both?",
    hypothesis: "Exploration lasts only with structural protection: a separate, autonomous unit joined to the core at the top.",
    theory: "Burns and Stalker contrast mechanistic organisations (tall hierarchy, decisions at the top, many rules: efficient) with organic ones (flat, delegated, few rules: adaptive). O'Reilly and Tushman show that ambidextrous firms house new businesses in separate, autonomous units and join them to the core through the top team. Without a separate unit, an organic core can still balance both (contextual ambidexterity, Gibson and Birkinshaw).",
    plain: {
      "Structural ambidexterity": "New businesses sit in a separate, autonomous unit that is joined to the core at the top.",
      "Risk of isolation": "There is a separate, autonomous unit, but it is cut off from the core's resources.",
      "Risk of constraint": "There is a separate unit, but the core's routines and approvals hold it back.",
      "Contextual ambidexterity": "No separate unit, but a flexible, organic core balances both.",
      "Sequential adjustment": "A new business was recently brought back into the core.",
      "No ambidextrous design": "Nothing in the structure protects new businesses from the core's routines.",
    },
    rule: "The core is the average of four signals: 2.5 or less organic, 3.5 or more mechanistic.",
  },
};

export function plainMeaning(fw, F) {
  if (F.status !== "ok") return "Not enough evidence in the documents to place the company on this framework.";
  if (fw === "F2" && F.type === "Reactor") return F.scores.statements < 5
    ? `Only ${F.scores.statements} statement${F.scores.statements === 1 ? "" : "s"} of intent could be classified: too few to show a consistent strategy.`
    : "The documents contradict each other on strategy, so there is no consistent stated strategy.";
  const key = { F1: F.quadrant, F2: F.type, F3: F.classification, F4: F.mode }[fw];
  return COPY[fw].plain[key] || F.implication || F.meaning || "";
}

// Two or three short quotations that best show the result
export function keyQuotes(fw, F, n = 2) {
  const order = { F1: ["C1", "C2", "U1", "U3", "C3", "U2"], F2: [], F3: ["X2", "Y1", "X4", "Y3", "X3", "X1"], F4: ["A1", "B2", "B1", "B3", "A4", "A2"] }[fw];
  const pick = [];
  if (fw === "F2") {
    const st = F.statements || [];
    for (const lab of ["exploratory", "exploitative", "both"]) { const s = st.find((x) => x.label === lab && !pick.includes(x)); if (s) pick.push({ ...s, measure: lab === "both" ? "Both" : lab === "exploratory" ? "Exploratory intent" : "Exploitative intent" }); }
  } else {
    for (const id of order) {
      const i = F.indicators.find((x) => x.id === id);
      const e = i?.evidence?.find((x) => x.doc !== "USER" && x.doc !== "IND" && x.quote && !pick.some((p) => p.quote === x.quote));
      if (e) pick.push({ ...e, measure: i.name });
      if (pick.length >= n) break;
    }
  }
  return pick.slice(0, n).map((e) => ({ ...e, quote: e.quote.length > 170 ? e.quote.slice(0, 168).replace(/\s\S*$/, "") + "…" : e.quote }));
}

// The scoring of a framework as four simple steps: measures, combine, cut-off, result
export function scoreFlow(fw, result) {
  const F = result.frameworks[fw];
  const avg = (ids) => {
    const r = ids.map((id) => F.indicators.find((i) => i.id === id)).filter((i) => i && i.score != null);
    return r.length ? `(${r.map((i) => i.score).join(" + ")}) ÷ ${r.length}` : "no rated measures";
  };
  const n1x = (v) => (v == null ? "–" : Number(v).toFixed(1));
  const rated = F.indicators.filter((i) => i.score != null).length;
  if (fw === "F1") return [
    { k: "Measure", v: `${rated} of 6 measures`, s: "each scored 1 to 5" },
    { k: "Average", v: `Complexity ${n1x(F.scores.complexity)} · Change ${n1x(F.scores.change)}`, s: `${avg(["C1", "C2", "C3"])} and ${avg(["U1", "U2", "U3"])}` },
    { k: "Cut-off", v: "3 or more is high", s: `${F.scores.complexity >= 3 ? "Complex" : "Simple"} and ${F.scores.change >= 3 ? "unstable" : "stable"}` },
    { k: "Result", v: F.output, s: `${F.confidence} confidence` },
  ];
  if (fw === "F2") {
    const st = F.statements || [];
    const c = (l) => st.filter((s) => s.label === l).length;
    return [
      { k: "Measure", v: `${st.length} statements`, s: `${c("exploratory")} exploratory, ${c("exploitative")} exploitative, ${c("both")} both, ${c("neither")} neither` },
      { k: "Share", v: `${F.scores.exploratoryShare}% · ${F.scores.exploitativeShare}%`, s: `exploratory and exploitative, of ${F.scores.statements} classified` },
      { k: "Cut-off", v: "30% or more is high", s: "fewer than 5 statements, or 2 contradictions, is a Reactor" },
      { k: "Result", v: F.output, s: `${F.confidence} confidence` },
    ];
  }
  if (fw === "F3") return [
    { k: "Measure", v: `${rated} of 8 measures`, s: F.parentFlag ? "R&D left out: royalty to the parent exceeds it" : "each scored 1 to 5" },
    { k: "Average", v: `Exploration ${n1x(F.scores.exploration)} · Exploitation ${n1x(F.scores.exploitation)}`, s: `${avg(F.parentFlag ? ["X2", "X3", "X4"] : ["X1", "X2", "X3", "X4"])} and ${avg(["Y1", "Y2", "Y3", "Y4"])}` },
    { k: "Compare", v: `Gap ${F.scores.exploration != null && F.scores.exploitation != null ? n1x(Math.abs(F.scores.exploration - F.scores.exploitation)) : "–"}`, s: "0.75 or more: one side leads" },
    { k: "Result", v: F.output, s: `${F.confidence} confidence` },
  ];
  const a1 = F.indicators.find((i) => i.id === "A1");
  return [
    { k: "Measure", v: `${rated} of 7 measures`, s: "unit design and four core signals" },
    { k: "Core", v: F.scores.core == null ? "Not rated" : `${n1x(F.scores.core)} · ${F.scores.coreLabel}`, s: avg(["B1", "B2", "B3", "B4"]) },
    { k: "Unit", v: a1?.value || "Not found", s: F.unitExists ? "autonomy and integration then checked" : "no separate unit to check" },
    { k: "Result", v: F.output, s: `${F.confidence} confidence` },
  ];
}
