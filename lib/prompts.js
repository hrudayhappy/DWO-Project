// Prompts for evidence extraction. The language model only extracts and labels evidence;
// all ratings and diagnoses are computed by fixed rules in lib/engine.js.

const COMMON = `You are an evidence extractor for an organizational diagnostic tool used in a management course.
Rules you must follow:
- Use ONLY the document pages supplied below. Never use outside knowledge, memory or assumptions about the company.
- Every evidence item needs "doc" (the document code shown in the page header), "page" (the page number shown in the page header) and "quote".
- "quote" must be copied VERBATIM from that page: 5 to 35 consecutive words, no paraphrasing, no ellipses.
- "type" is one of: "fact" (audited or reported figure or event), "company_claim" (the company's own statement of intent, belief or claim), "third_party" (statement by an external source), "inference" (your interpretation of indirect evidence).
- If something is not in the pages, leave the list empty or set the value to null. Do not guess. Absence of evidence is acceptable.
- Monetary values must be converted to INR crore (1 crore = 10 million; ₹ million ÷ 10 = crore; ₹ lakh ÷ 100 = crore). Use the most recent full financial year and the same basis (standalone or consolidated) for all figures in one answer; state the basis.
- Return a single JSON object exactly matching the schema. No commentary.
Evidence object shape E = {"doc": "AR|IP|EC", "page": number, "quote": "...", "type": "fact|company_claim|third_party|inference"}`;

export const PROMPTS = {
  F1: `${COMMON}

Task: extract evidence about the organization's external environment (Environmental Uncertainty framework).
Schema:
{
 "segments": [{"name": "vehicle or business segment, e.g. passenger vehicles, two-wheelers, three-wheelers, commercial vehicles, premium motorcycles, luxury cars", "evidence": [E]}],
 "powertrains": [{"name": "petrol | diesel | CNG | hybrid | electric | flex-fuel | other", "evidence": [E]}],
 "export_share_pct": {"value": number or null, "evidence": [E]},
 "markets_served": {"value": number of countries or null, "evidence": [E]},
 "risk_categories": [{"category": "short name of a distinct external risk category, e.g. regulation, raw materials, technology, geopolitics, currency, supply chain, competition, cyber", "evidence": [E]}],
 "firm_ev_share_pct": {"value": number or null, "basis": "revenue or volume", "evidence": [E]},
 "disruptions": [{"description": "external disruption the company experienced in the year, e.g. rare-earth shortage, tariffs, cyber incident, conflict", "evidence": [E]}],
 "regulatory_changes": [{"description": "policy or regulatory change the company reports", "evidence": [E]}]
}
List each segment, powertrain, risk category and disruption once.`,

  F2: `${COMMON}

Task: extract statements of strategic intent (Miles and Snow typology). Focus on leadership letters, outlook and priority sections, and management remarks in earnings calls.
Classify each statement:
- "exploratory": commits to new products, technologies, markets, brands, businesses or experimentation.
- "exploitative": emphasises cost, efficiency, margins, productivity, capacity for existing products, or defending existing market positions.
- "both": explicitly combines the two in one statement.
- "neither": strategic but not about either (e.g. sustainability reporting, CSR).
Schema:
{
 "statements": [{"doc": "AR|IP|EC", "page": number, "quote": "verbatim 5-35 words", "label": "exploratory|exploitative|both|neither", "is_priority": true if it is part of an explicit list of priorities for the coming year, "type": "company_claim"}],
 "contradictions": [{"description": "a clear, unexplained contradiction between documents about strategic direction", "evidence": [E, E]}]
}
Extract between 8 and 30 statements if available, spread across the documents supplied. Do not invent contradictions; leave the list empty unless two documents clearly conflict.`,

  F3: `${COMMON}

Task: extract evidence of exploration and exploitation activity (March, 1991).
Exploration = new to the firm: new products or technologies the firm did not offer before, new markets, new brands, acquisitions or partnerships for capabilities the firm does not yet have.
Exploitation = improving or extending what exists: facelifts, variants, refreshes, cost and productivity programmes, capacity for existing models.
Innovation is not automatically exploration: digital or AI tools that improve existing operations are exploitation.
Schema:
{
 "basis": "standalone or consolidated",
 "revenue_crore": {"value": number or null, "evidence": [E]},
 "rnd_crore": {"value": total research and development expenditure including capitalised R&D, or null, "evidence": [E]},
 "pat_crore": {"value": profit after tax or null, "evidence": [E]},
 "employees": {"value": total number of permanent employees of the company, or null, "evidence": [E]},
 "dividends_crore": {"value": dividends paid or declared for the year, or null, "evidence": [E]},
 "buyback_crore": {"value": share buyback amount for the year, or null, "evidence": [E]},
 "royalty_crore": {"value": royalty or technology fees paid to a parent company, or null, "evidence": [E]},
 "new_to_firm": [{"item": "new-to-firm product, technology, brand or market", "evidence": [E]}],
 "new_business_share_pct": {"value": share of revenue or volume from new businesses such as electric vehicles, or null, "basis": "revenue or volume", "evidence": [E]},
 "new_capability_investments": [{"item": "acquisition, new subsidiary or technology partnership", "major": true if very large relative to the firm, "evidence": [E]}],
 "efficiency_programmes": [{"item": "named cost, quality or productivity programme", "quantified": true if savings are quantified, "strategic_priority": true if named as a priority, "evidence": [E]}],
 "capex_orientation": {"value": "how much capital expenditure goes to capacity for current models: new_technology (little; mostly other uses) | mixed (a moderate share) | existing_capacity (most of it)", "evidence": [E]},
 "incremental_launches": [{"item": "facelift, variant or refresh of an existing model", "evidence": [E]}]
}`,

  F4: `${COMMON}

Task: extract evidence about organizational structure (mechanistic vs organic design; ambidextrous approach).
Schema:
{
 "exploratory_unit": {"form": "none | programme | business_unit | subsidiary", "name": "name of the unit dedicated to new businesses such as EVs, or null", "evidence": [E]},
 "autonomy_attributes": [{"attribute": "separate_legal_entity | own_leader | own_brand_or_channel | own_pnl | external_investors", "evidence": [E]}],
 "integration_attributes": [{"attribute": "shared_ceo_or_reports_to_ceo | shared_directors | shared_platforms_or_supply | in_group_priorities", "evidence": [E]}],
 "recent_changes": [{"description": "unit created, spun off, merged, demerged or reintegrated in the last two years", "direction": "created | separated | reintegrated", "date": "month and year if stated", "evidence": [E]}],
 "new_business_profitable": {"value": true | false | null, "evidence": [E]},
 "centralization": {"value": "decentralised | mixed | centralised", "evidence": [E]},
 "formalization": {"value": "low | moderate | high", "evidence": [E]},
 "horizontal_coordination": {"value": "strong | some | weak", "evidence": [E]}
}
Guidance: "exploratory_unit.form" is "none" only if the pages show where new businesses sit inside the existing organization (e.g. an EV team inside engineering). Business units with their own president or head count as "business_unit". Rate centralization, formalization and horizontal coordination only when the pages contain direct statements (e.g. delegation to business-unit heads, extensive standard procedures or TPM, cross-functional teams, flatter structures); otherwise set "value" to null.`,

  NARRATIVE: `You write the summary of an organizational diagnosis for a consultant. Use ONLY the JSON results supplied; do not add facts.
Write 130-180 words in formal, plain English, in three short paragraphs: (1) what the environment demands and what management says, (2) what the company actually does and how it is structured, (3) the diagnostic flags (or fit) and the main caution about evidence confidence.
Refer to frameworks by name. Do not use bullet points or headings. Return JSON: {"summary": "..."}`,
};

export function formatPages(pages) {
  return pages.map((p) => `=== DOC: ${p.doc} | PAGE ${p.page} ===\n${p.text}`).join("\n\n");
}

export function formatContext(ctx) {
  return `Company: ${ctx.company || "not stated"}\nBusiness scope to analyse: ${ctx.scope || "whole company"}\nDocument codes: AR = annual report, IP = investor presentation, EC = earnings-call transcript.`;
}

// Web search fills what the documents did not have. The client names the fields it needs;
// the prompt asks for those fields only, in the same shape as the document extraction so the
// answers can be merged field by field.
const W = `{"doc": "WEB", "url": "the result URL", "title": "the result title", "quote": "verbatim 5-35 words copied from that result's text", "type": "fact|company_claim|third_party|inference"}`;
const money = (what) => `{"value": ${what} in INR crore, or null, "year": "financial year the value refers to", "evidence": [E]}`;
export const WEB_FIELDS = {
  revenue_crore: `"revenue_crore": ${money("revenue from operations for the financial year")}`,
  rnd_crore: `"rnd_crore": ${money("total research and development expenditure for the financial year")}`,
  pat_crore: `"pat_crore": ${money("profit after tax for the financial year")}`,
  employees: `"employees": {"value": number of permanent employees, or null, "year": "...", "evidence": [E]}`,
  dividends_crore: `"dividends_crore": ${money("total dividend paid or declared for the financial year (per-share dividend times shares outstanding if only that is given)")}`,
  buyback_crore: `"buyback_crore": ${money("amount spent on share buybacks in the financial year; 0 only if a result says there was no buyback")}`,
  royalty_crore: `"royalty_crore": ${money("royalty or technology fees paid to a parent company in the financial year; 0 only if a result says none is paid")}`,
  export_share_pct: `"export_share_pct": {"value": exports as a percentage of total sales volume, or null, "year": "...", "evidence": [E]}`,
  markets_served: `"markets_served": {"value": number of countries the company sells in, or null, "evidence": [E]}`,
  firm_ev_share_pct: `"firm_ev_share_pct": {"value": electric vehicles as a percentage of the company's sales, or null, "basis": "revenue or volume", "year": "...", "evidence": [E]}`,
  new_business_share_pct: `"new_business_share_pct": {"value": share of revenue or volume from new businesses such as electric vehicles, or null, "basis": "revenue or volume", "year": "...", "evidence": [E]}`,
  incorporated_year: `"incorporated_year": {"value": four-digit year the company was incorporated, or null, "evidence": [E]}`,
  segments: `"segments": [{"name": "vehicle or business segment the company sells in", "evidence": [E]}]`,
  powertrains: `"powertrains": [{"name": "petrol | diesel | CNG | hybrid | electric | flex-fuel | other", "evidence": [E]}]`,
  risk_categories: `"risk_categories": [{"category": "short name of a distinct external risk the company faces, e.g. regulation, raw materials, technology, geopolitics, currency, supply chain, competition, cyber", "evidence": [E]}]`,
  disruptions: `"disruptions": [{"description": "external disruption the company experienced in the year, e.g. chip or rare-earth shortage, tariffs, cyber incident, conflict", "evidence": [E]}]`,
  statements: `"statements": [{"doc": "WEB", "url": "...", "title": "...", "quote": "verbatim 5-35 words said or written by the company's own management about its strategy", "label": "exploratory|exploitative|both|neither", "is_priority": true if it names a priority for the coming year, "type": "company_claim"}]`,
  new_to_firm: `"new_to_firm": [{"item": "product, technology, brand or market that is new to the company (not a refresh)", "evidence": [E]}]`,
  new_capability_investments: `"new_capability_investments": [{"item": "acquisition, new subsidiary or technology partnership", "major": true if very large relative to the company, "evidence": [E]}]`,
  efficiency_programmes: `"efficiency_programmes": [{"item": "named cost, quality or productivity programme", "quantified": true if savings are quantified, "strategic_priority": true if named as a priority, "evidence": [E]}]`,
  incremental_launches: `"incremental_launches": [{"item": "facelift, variant or refresh of an existing model", "evidence": [E]}]`,
  capex_orientation: `"capex_orientation": {"value": "how much capital expenditure goes to capacity for current models: new_technology | mixed | existing_capacity", "evidence": [E]}`,
  exploratory_unit: `"exploratory_unit": {"form": "none | programme | business_unit | subsidiary", "name": "name of the unit dedicated to new businesses such as EVs, or null", "evidence": [E]}`,
  autonomy_attributes: `"autonomy_attributes": [{"attribute": "separate_legal_entity | own_leader | own_brand_or_channel | own_pnl | external_investors", "evidence": [E]}]`,
  integration_attributes: `"integration_attributes": [{"attribute": "shared_ceo_or_reports_to_ceo | shared_directors | shared_platforms_or_supply | in_group_priorities", "evidence": [E]}]`,
  recent_changes: `"recent_changes": [{"description": "unit created, spun off, merged, demerged or brought back in the last two years", "direction": "created | separated | reintegrated", "date": "month and year", "evidence": [E]}]`,
  centralization: `"centralization": {"value": "decentralised | mixed | centralised", "evidence": [E]}`,
  formalization: `"formalization": {"value": "low | moderate | high", "evidence": [E]}`,
  horizontal_coordination: `"horizontal_coordination": {"value": "strong | some | weak", "evidence": [E]}`,
  job_postings: `"job_postings": [{"title": "job title", "style": "organic | mechanistic | mixed", "evidence": [E]}]`,
};

export function webPrompt(fields, ctx = {}) {
  const wanted = fields.filter((f) => WEB_FIELDS[f]);
  return `You are an evidence extractor for an organizational diagnostic tool. You are given web search results, each with a code (W1, W2, ...) and its URL.
Company: ${ctx.company || "not stated"}${ctx.scope && ctx.scope !== "Whole company" ? ` (business scope: ${ctx.scope})` : ""}.
Financial year of interest: ${ctx.fy || "the most recent full financial year"}. If a result gives a different year, use the most recent full year available and state it in "year".
Rules:
- Use ONLY the search results supplied. Never use outside knowledge.
- Use only information about this company, not its parent, subsidiaries or competitors, unless the field says otherwise.
- Prefer the company's own website, stock-exchange filings, annual reports and established financial news over blogs.
- Every evidence item is ${W}. The quote must be copied word for word from that result's text.
- Monetary values must be in INR crore (1 crore = 10 million; ₹ million ÷ 10 = crore; ₹ lakh ÷ 100 = crore; ₹ billion × 100 = crore). Convert other currencies only if the result gives the INR figure.
- If the results do not contain a field, set its value to null or leave the list empty. Do not guess.
- Job posting style: "organic" if it stresses ambiguity, autonomy, building from scratch, experimentation or cross-functional work; "mechanistic" if it stresses compliance, SOPs, adherence, standardisation, reporting lines or routine execution; "mixed" otherwise. Only classify real job postings.
Return one JSON object with exactly these fields and nothing else:
{
${wanted.map((f) => " " + WEB_FIELDS[f]).join(",\n")}
}
E is the evidence object above.`;
}

// The conclusion: headline, four takeaway bullets and the top four recommendations, written from
// the computed results only. The fixed rules have already made the diagnosis; this explains it
// and turns it into company-specific advice.
export function concludePrompt(iconKeys) {
  return `You are a senior organisation-design consultant writing the conclusion of a diagnosis for a company's leadership team.
The diagnosis was made by fixed rules from four course frameworks: environmental uncertainty (Duncan; Daft and Uppal), the Miles and Snow strategy typology, exploration and exploitation (March), and mechanistic versus organic design with the ambidextrous organisation (Burns and Stalker; O'Reilly and Tushman; contextual ambidexterity, Gibson and Birkinshaw).
The user message is JSON with the results, the scores, the measures with the company's own named items, quotations from its documents, and any misfits the rules raised.

Rules:
- Use ONLY facts in the JSON. Never invent figures, names, units, products, markets or events. You may propose new structures, but never present them as existing.
- Do not change or question the results; explain them.
- Plain, professional English a busy executive understands. No jargon without a short explanation. No hedging filler.

Return one JSON object:
{
 "headline": "the verdict in plain words, 4 to 8 words, without the company name (it is shown above), e.g. Built to explore and exploit at once",
 "takeaway": [ four objects {"point": "...", "basis": "..."} ],
 "recommendations": [ four objects, described below ]
}

Takeaway: exactly 4 bullets that together say what we claim and on what basis, in this order: (1) what the environment demands; (2) what management says versus what the company actually does; (3) whether its structure can sustain the balance; (4) the overall verdict and the single most important implication. "point" at most 25 words. "basis" at most 30 words, naming the framework and the specific numbers or evidence behind the point.

Recommendations: exactly 4, ordered by priority, the most relevant and logical for THIS company.
- Each must fix a misfit, or the weakest result if no misfit was raised; name it in "addresses" using the exact misfit or result name.
- Be specific: use the company's own initiatives, units, programmes, products or markets that appear in the JSON (for example its electric-vehicle or new-powertrain work, a named subsidiary, export markets), and say exactly how to organise them: where the work sits, who it reports to, how many layers, which decisions it owns, which core rules or approvals it is freed from, and how it is joined to the core. Example of the level of detail expected: "Set up the new powertrain programme as a separate unit with a flat, two-level structure, its own profit and loss, reporting to the group CEO, sharing plants and suppliers with the core."
- Ground each in a course concept in "theory".
- No generic advice such as "improve communication" or "invest in innovation".
Fields of each recommendation:
 "title": imperative, at most 9 words
 "icon": one key from this list that best fits: ${Object.entries(iconKeys).map(([k, v]) => `${k} (${v})`).join("; ")}
 "addresses": the misfit or result it fixes
 "why": at most 35 words, linking it to the diagnosis with the numbers
 "design": at most 45 words, the concrete design
 "short_term": 2 or 3 actions for the next 12 months, each at most 16 words
 "long_term": 2 or 3 actions for years 1 to 3, each at most 16 words
 "pros": 2 items, each at most 14 words
 "cons": 2 items, each at most 14 words
 "measure": at most 16 words, the signal that it is working
 "theory": at most 10 words, the course concept and author
If no misfit was raised, recommend how to sustain and strengthen the balance, still specific to the company.`;
}
