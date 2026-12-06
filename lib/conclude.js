// The conclusion of a diagnosis: a one-line headline, four takeaway bullets (what we claim and
// on what basis) and the top four recommendations. The AI writes them from the computed results
// (see PROMPTS.CONCLUDE); if the AI is unavailable, or in test mode, they are written here from
// the same results with fixed templates, so the page is never empty.

export const ICON_KEYS = {
  rocket: "launch a new venture or separate unit",
  "building-construction": "build a new structure or business unit",
  "office-building": "redesign the organisation",
  handshake: "partnership, alliance or acquisition",
  "money-bag": "protected budget or funding",
  microscope: "research and development",
  gear: "operations and process efficiency",
  "bar-chart": "targets, KPIs and measurement",
  link: "link units at the top, integration",
  battery: "electrification and EVs",
  automobile: "product and model portfolio",
  compass: "strategic direction",
  "busts-in-silhouette": "teams, talent and cross-functional work",
  clipboard: "rules, governance and formal process",
  "globe-showing-asia-australia": "new markets and exports",
  "light-bulb": "innovation and new ideas",
  shield: "protect from the core, manage risk",
  "balance-scale": "balance two goals, trade-offs",
  "puzzle-piece": "fit the pieces together",
  ladder: "fewer layers, flatter hierarchy",
  unlocked: "delegate decision rights",
  stopwatch: "faster decisions",
  factory: "manufacturing and capacity",
  seedling: "incubate and grow a new business",
  trophy: "incentives and rewards",
  "spiral-calendar": "staged roadmap",
  "man-technologist": "software and digital capability",
  "satellite-antenna": "sense the environment, scanning",
};

const f1 = (v) => (v == null ? "n/a" : Number(v).toFixed(1));
const short = (s, n = 220) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s\S*$/, "") + "…" : t; };
const ok = (F) => F.status === "ok";
const ind = (F, id) => F.indicators.find((i) => i.id === id);

// "Sample Motors'" rather than "Sample Motors's"
export const poss = (name) => (/s$/i.test(name) ? `${name}'` : `${name}'s`);

export function companyShortName(company = "") {
  return company.replace(/\s+(India\s+)?(Limited|Ltd\.?|Private Limited|Pvt\.? Ltd\.?)$/i, "").replace(/\s+India$/i, "").trim() || company;
}

// What the AI is given: the results, the numbers, and the company's own named initiatives
export function conclusionInput(result) {
  const { F1, F2, F3, F4 } = result.frameworks;
  const measures = (F) => F.indicators.map((i) => ({ measure: i.name, data: i.value || null, score: i.score, items: (i.items || []).slice(0, 6).map((x) => short(x, 120)) })).filter((m) => m.data || m.items.length);
  const quotes = (F, n = 4) => F.indicators.flatMap((i) => i.evidence.slice(0, 2).map((e) => ({ measure: i.name, quote: short(e.quote, 200), type: e.type }))).slice(0, n);
  return {
    company: result.context.company,
    scope: result.context.scope,
    financialYear: result.run?.fy?.long || null,
    industry: "Indian automobile manufacturers",
    environment: { result: F1.output, complexity: F1.scores.complexity, change: F1.scores.change, measures: measures(F1), evidence: quotes(F1) },
    strategy: { result: F2.output, exploratoryShare: F2.scores.exploratoryShare, exploitativeShare: F2.scores.exploitativeShare, statementsClassified: F2.scores.statements,
      statements: (F2.statements || []).slice(0, 10).map((s) => ({ quote: short(s.quote, 200), label: s.label, priority: !!s.is_priority })) },
    behaviour: { result: F3.output, exploration: F3.scores.exploration, exploitation: F3.scores.exploitation, parentTechnologyNote: F3.parentFlag || null, measures: measures(F3), evidence: quotes(F3) },
    structure: { result: F4.output, meaning: F4.meaning, coreScore: F4.scores.core, coreLabel: F4.scores.coreLabel, separateUnit: ind(F4, "A1")?.value || "Not found", measures: measures(F4), evidence: quotes(F4) },
    verdict: result.verdict,
    misfits: result.flags.map((f) => ({ name: f.flag, compares: f.compared, condition: f.condition, meaning: f.meaning, confirmInternally: f.internalCheck, optionsInTheory: f.recommendations.map((r) => r.option) })),
  };
}

// Clean what the AI returned; fill gaps from the rule-based version
// A short headline from the rules alone, used when the AI is unavailable or its headline runs long.
export function ruleHeadline(result) {
  const flags = result.flags.map((f) => f.flag);
  if (flags.length) {
    if (flags.includes("Espoused–enacted gap")) return "Talks exploration, funds exploitation.";
    if (flags.includes("Structural misfit") || flags.includes("Unsupported exploration")) return "Not built for the balance it needs.";
    return "Not yet acting on the balance it needs.";
  }
  return result.complete ? "Built for the balance it needs." : "No misfit found, but the picture is incomplete.";
}
const WORDS_MAX = 9;
const words = (s) => String(s || "").trim().split(/\s+/).filter(Boolean).length;
// The headline to show: the AI's if it is short enough, otherwise the rule-based one.
export function headlineFor(result) {
  const h = result.conclusion?.headline;
  return h && words(h) <= WORDS_MAX ? h : ruleHeadline(result);
}

export function tidyConclusion(ai, fallback) {
  const s = (v, n) => short(v, n);
  const arr = (v, n, len) => (Array.isArray(v) ? v : []).map((x) => s(x, len)).filter(Boolean).slice(0, n);
  const take = (Array.isArray(ai?.takeaway) ? ai.takeaway : []).map((t) => ({ point: s(t?.point, 240), basis: s(t?.basis, 260) })).filter((t) => t.point).slice(0, 4);
  const recs = (Array.isArray(ai?.recommendations) ? ai.recommendations : []).map((r, i) => ({
    title: s(r?.title, 90), icon: ICON_KEYS[r?.icon] ? r.icon : fallback.recommendations[i]?.icon || "compass",
    addresses: s(r?.addresses, 80), why: s(r?.why, 320), design: s(r?.design, 400),
    short_term: arr(r?.short_term, 3, 160), long_term: arr(r?.long_term, 3, 160),
    pros: arr(r?.pros, 3, 140), cons: arr(r?.cons, 3, 140), measure: s(r?.measure, 160), theory: s(r?.theory, 90),
  })).filter((r) => r.title && r.why).slice(0, 4);
  return {
    headline: ai?.headline && words(ai.headline) <= WORDS_MAX ? s(ai.headline, 80) : fallback.headline,
    takeaway: take.length === 4 ? take : fallback.takeaway,
    recommendations: recs.length >= 3 ? recs : fallback.recommendations,
    source: take.length === 4 && recs.length >= 3 ? "ai" : "rules",
  };
}

// ---------- rule-based version ----------
function initiative(result) {
  const { F3, F4 } = result.frameworks;
  const a1 = ind(F4, "A1");
  const unit = a1?.value && /:/.test(a1.value) ? a1.value.split(":").slice(1).join(":").trim() : null;
  const newItem = (ind(F3, "X2")?.items || [])[0] || (ind(F3, "X4")?.items || [])[0];
  return { unit, newItem: null, hasNew: !!newItem };
}

const TEMPLATES = {
  separate: (co, t) => ({
    icon: "rocket", title: "Run EV and new businesses as a separate unit",
    why: `${poss(co)} environment demands exploration, but no separate unit protects it from the core's efficiency targets and approvals.`,
    design: "Place the EV and new-technology programmes in one business unit with its own head, profit and loss, and a flat two-level team, reporting to the group CEO.",
    short_term: ["Name a unit head reporting to the group CEO", "Move new-technology teams and budgets into the unit", "Set exploration milestones instead of margin targets"],
    long_term: ["Give the unit its own brand, channel and hiring", "Consider a subsidiary with outside investors once it scales"],
    pros: ["Protects exploration from the core's short-term targets", "Clear accountability for new businesses"],
    cons: ["Set-up cost and some duplication", "Risk of isolation if not joined at the top"],
    measure: "Share of revenue from new businesses rising year on year",
    theory: "Structural ambidexterity · O'Reilly & Tushman",
  }),
  flat: (co, t) => ({
    icon: "ladder", title: "Give the new unit a flat, organic design",
    why: `${poss(co)} core reads as mechanistic: decisions sit at the top and rules are many. Exploration needs the opposite.`,
    design: `Inside ${t.unit || "the new unit"}: two layers, small cross-functional teams, decisions on product and partners delegated to the unit head, and exemption from the core's standard approval routines.`,
    short_term: ["Write the unit's decision rights and spending limits", "Exempt it from core approval layers", "Staff it with cross-functional teams"],
    long_term: ["Hire for autonomy and ambiguity, not compliance", "Review the design yearly as the unit matures"],
    pros: ["Faster decisions and learning", "Attracts talent suited to new businesses"],
    cons: ["Weaker central control", "Two cultures inside one group"],
    measure: "Time from idea to launch falling",
    theory: "Organic design · Burns & Stalker; Daft & Uppal",
  }),
  link: (co, t) => ({
    icon: "link", title: "Join the new and core businesses at the top",
    why: "Separation works only if senior leaders link the units, so the new business can use the core's plants, suppliers and dealers.",
    design: `A steering group of the CEO and both unit heads meets monthly; shared platforms and supply base; ${t.unit || "the new unit"} keeps its own targets.`,
    short_term: ["Form a steering group chaired by the CEO", "Agree which platforms and suppliers are shared"],
    long_term: ["Rotate senior managers between units", "Set group priorities that name both businesses"],
    pros: ["New unit draws on the core's scale", "Avoids isolation"],
    cons: ["Senior time and coordination cost", "Core may pull the unit back to its routines"],
    measure: "Shared platforms used by the new unit",
    theory: "Senior-level integration · O'Reilly & Tushman",
  }),
  budget: (co) => ({
    icon: "money-bag", title: "Ring-fence a budget for exploration",
    why: `${poss(co)} spending leans to exploitation: efficiency programmes and payouts outweigh R&D and new businesses.`,
    design: "Set a fixed share of capital spending for new technologies and markets, approved annually by the board and protected from quarterly cost cuts.",
    short_term: ["Fix an exploration share of the capital budget", "Report it separately to the board"],
    long_term: ["Raise R&D intensity towards industry leaders", "Tie the share to the environment's pace of change"],
    pros: ["Signals real commitment to the stated strategy", "Uses existing capabilities and channels"],
    cons: ["Dilutes short-term margins", "Core priorities may still crowd it out"],
    measure: "R&D and new-business spend as a share of revenue",
    theory: "Exploration versus exploitation · March",
  }),
  targets: (co) => ({
    icon: "bar-chart", title: "Make the stated strategy measurable",
    why: `Management's statements read as ${"a balance of new and existing business"}, but resource allocation does not follow them.`,
    design: "Translate each stated priority into a target with an owner: new-model launches, new markets, EV share; review them in the board's quarterly cycle.",
    short_term: ["List each stated priority with a target and owner", "Publish progress in investor materials"],
    long_term: ["Link top-management pay to new-business milestones", "Retire priorities that are not funded"],
    pros: ["Closes the gap between words and spending", "Credible to investors and staff"],
    cons: ["Targets can be gamed", "Less flexibility to change course"],
    measure: "Stated priorities with funded targets",
    theory: "Espoused versus enacted strategy · Miles & Snow; March",
  }),
  incentives: () => ({
    icon: "trophy", title: "Reward exploration, not only efficiency",
    why: "Where incentives reward cost and margin alone, managers will keep choosing the certain returns of exploitation.",
    design: "Add new-business and learning milestones to the scorecards of the top team and unit heads, weighted alongside margin.",
    short_term: ["Add two exploration measures to leadership scorecards"],
    long_term: ["Extend to middle managers in product and R&D"],
    pros: ["Aligns behaviour with the strategy"], cons: ["Hard to measure early-stage exploration"],
    measure: "Share of leaders with exploration goals",
    theory: "Success trap · March",
  }),
  stage: () => ({
    icon: "spiral-calendar", title: "Stage-gate the exploratory portfolio",
    why: "Exploration runs ahead of what a stable environment rewards, risking the failure trap.",
    design: "Fund new initiatives in stages tied to evidence of progress; stop those that miss two gates.",
    short_term: ["Map every exploratory project to a stage"], long_term: ["Shift released funds to the strongest bets and the core"],
    pros: ["Discipline without ending exploration"], cons: ["Gates can slow promising projects"],
    measure: "Share of projects passing each gate", theory: "Failure trap · March",
  }),
  mandate: (co, t) => ({
    icon: "seedling", title: `Give ${t.unit || "the new unit"} a real mandate`,
    why: "A separate unit exists, but exploration stays low: the structure is not being used.",
    design: "Assign the unit clear growth targets, a multi-year budget and ownership of named new products.",
    short_term: ["Agree a three-year charter for the unit"], long_term: ["Merge it back only if its purpose lapses"],
    pros: ["Turns structure into output"], cons: ["More investment at risk"],
    measure: "New products launched by the unit", theory: "Ambidextrous organisation · O'Reilly & Tushman",
  }),
  sense: (co) => ({
    icon: "satellite-antenna", title: "Keep scanning for shifts in the environment",
    why: `${poss(co)} environment is changing fast; the balance that fits today may not fit in three years.`,
    design: "A small strategy team tracks technology, regulation and competitor moves and reports quarterly to the top team.",
    short_term: ["Set up a quarterly environment review"], long_term: ["Re-run this diagnosis every year"],
    pros: ["Early warning of misfit"], cons: ["Overhead with no direct output"],
    measure: "Issues raised early enough to act", theory: "Environmental uncertainty · Duncan",
  }),
  teams: (co) => ({
    icon: "busts-in-silhouette", title: "Use cross-functional teams for new models",
    why: "Horizontal coordination lets a functional core respond faster without a full restructuring.",
    design: "Product teams with engineering, sourcing, marketing and finance members, led by a product owner with budget authority.",
    short_term: ["Pilot two cross-functional product teams"], long_term: ["Make it the standard for new launches"],
    pros: ["Faster, better-coordinated launches"], cons: ["Tension over reporting lines"],
    measure: "Development time for new models", theory: "Horizontal coordination · Daft & Uppal",
  }),
};

export function fallbackConclusion(result) {
  const { F1, F2, F3, F4 } = result.frameworks;
  const co = companyShortName(result.context.company);
  const t = initiative(result);
  const flags = result.flags.map((f) => f.flag);
  const order = [];
  const push = (...k) => k.forEach((x) => !order.includes(x) && order.push(x));
  if (flags.includes("Structural misfit") || flags.includes("Unsupported exploration") || flags.includes("Exploration deficit")) push("separate", "flat", "link");
  if (flags.includes("Espoused–enacted gap")) push("budget", "targets");
  if (flags.includes("Exploration deficit")) push("budget");
  if (flags.includes("Exploration excess")) push("stage");
  if (flags.includes("Underused structure")) push("mandate");
  if (F4.mode === "Risk of isolation") push("link");
  if (F4.mode === "Risk of constraint") push("flat");
  push("targets", "teams", "sense", "incentives");
  const recommendations = order.slice(0, 4).map((k, i) => {
    const r = TEMPLATES[k](co, t);
    const addresses = { separate: flags.find((f) => ["Structural misfit", "Unsupported exploration", "Exploration deficit"].includes(f)), flat: F4.scores.coreLabel === "Mechanistic" ? "Mechanistic core" : null, link: "Ambidextrous design", budget: flags.includes("Espoused–enacted gap") ? "Espoused–enacted gap" : "Exploration deficit", targets: "Espoused–enacted gap", stage: "Exploration excess", mandate: "Underused structure" }[k] || F3.output;
    return { ...r, addresses, rank: i + 1 };
  });

  const said = ok(F2) ? `${F2.output} (${F2.scores.exploratoryShare}% exploratory, ${F2.scores.exploitativeShare}% exploitative statements)` : "unclear";
  const did = ok(F3) ? `${F3.output.toLowerCase()} (exploration ${f1(F3.scores.exploration)}, exploitation ${f1(F3.scores.exploitation)})` : "not measurable";
  const takeaway = [
    ok(F1)
      ? { point: `${co} operates in a ${F1.output.toLowerCase()} environment, so it needs ${["High"].includes(F1.quadrant) ? "to explore and exploit at the same time" : F1.quadrant === "Moderate-high" ? "sustained exploration" : "efficiency first, with selective exploration"}.`, basis: `Duncan's matrix: complexity ${f1(F1.scores.complexity)} and change ${f1(F1.scores.change)} out of 5; 3 or more counts as high.` }
      : { point: `The documents do not show enough about ${poss(co)} environment to classify it.`, basis: "Fewer than 60% of the environment measures had medium or high confidence." },
    { point: `Management talks like ${/^[AEIOU]/.test(F2.output) ? "an" : "a"} ${F2.output}, while its spending is ${did}.`, basis: `Miles & Snow from ${F2.scores.statements} statements of intent: ${said}; March from eight spending and activity measures.` },
    { point: F4.status === "ok" ? `Structurally, the result is ${F4.output.toLowerCase()}: ${String(F4.meaning || "").replace(/\.$/, "").toLowerCase()}.` : "There is not enough public evidence to judge whether the structure supports both modes.", basis: `Core organisation ${F4.scores.core == null ? "not rated" : `${f1(F4.scores.core)} (${F4.scores.coreLabel.toLowerCase()})`}; separate unit: ${(ind(F4, "A1")?.value || "not found").toLowerCase()}.` },
    { point: result.flags.length ? `${result.flags.length === 1 ? "One misfit" : `${result.flags.length} misfits`}: ${result.flags.map((f) => f.flag.toLowerCase()).join(" and ")}. The first priority: ${recommendations[0]?.title.charAt(0).toLowerCase()}${recommendations[0]?.title.slice(1)}.` : result.complete ? "The four results are consistent: the company is designed for the balance its environment demands." : F2.status === "ok" && !["Prospector", "Analyzer", "Defender"].includes(F2.type) ? "No misfit was found, but management gives no consistent strategy to test against what the company does." : "No misfit was found among the results with enough evidence, but the diagnosis is partial.", basis: result.flags.length ? result.flags.map((f) => `${f.flag}: ${f.condition}`).join("; ") + "." : "Six fixed rules compare pairs of framework results; none was raised." },
  ];
  return { headline: ruleHeadline(result), takeaway, recommendations, source: "rules" };
}
