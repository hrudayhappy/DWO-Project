// Server-side helpers: Gemini and Tavily calls, passcode check, mock mode for testing.
// API keys are read from environment variables and never sent to the browser.

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3-flash-preview", "gemini-2.5-flash-lite", "gemini-2.5-flash"];
let workingModel = null;

export function checkPasscode(req) {
  const required = process.env.APP_PASSCODE;
  if (!required) return null;
  const given = req.headers.get("x-app-passcode") || "";
  if (given !== required) return Response.json({ error: "The access code is missing or incorrect." }, { status: 401 });
  return null;
}

export const isMock = () => process.env.MOCK_AI === "1";

function parseJson(text) {
  let t = String(text || "").trim();
  t = t.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a !== -1 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
  throw new Error("The AI response was not valid JSON.");
}

// Thinking: extraction and summarising need none, and thinking tokens count against the
// output limit, so a model that thinks at length can cut the JSON off. Gemini 3 models take a
// thinking level (Flash-Lite already defaults to minimal; Flash defaults to high); 2.5 models
// take a budget. Gemini 3 models are also run at their default temperature, as Google advises,
// because low temperatures can make them repeat themselves on long lists.
function generationConfig(model, maxOutputTokens, withThinking) {
  const g3 = /^gemini-3/.test(model);
  const cfg = { maxOutputTokens, responseMimeType: "application/json" };
  if (!g3) cfg.temperature = 0.1;
  if (withThinking) cfg.thinkingConfig = g3 ? { thinkingLevel: "minimal" } : { thinkingBudget: 0 };
  return cfg;
}

// Vercel stops a function at 60 seconds and the browser then sees a bare 504. Keep every call
// inside a budget so the route can always answer with a clear message instead.
const BUDGET_MS = 52000;

export async function gemini({ system, prompt, maxOutputTokens = 16384 }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set on the server.");
  const deadline = Date.now() + BUDGET_MS;
  const left = () => deadline - Date.now();
  const configured = process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : [];
  const candidates = [...new Set([workingModel, ...configured, ...FALLBACK_MODELS].filter(Boolean))];
  let lastErr = null;
  for (const model of candidates) {
    let withThinking = true;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (left() < 4000) throw lastErr || new Error("The AI took too long to answer. Try again.");
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), left() - 1500);
      let res;
      try {
        res = await fetch(`${GEMINI_BASE}/${model}:generateContent`, {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: generationConfig(model, maxOutputTokens, withThinking),
          }),
        });
      } catch (e) {
        clearTimeout(timer);
        if (e.name === "AbortError") throw new Error(`The AI (${model}) took too long to answer. Try again.`);
        lastErr = new Error(`Could not reach Gemini: ${e.message}`);
        continue;
      }
      clearTimeout(timer);
      if (res.status === 404 || res.status === 400 || res.status === 403) {
        const body = await res.text();
        if (res.status === 400 && /api key/i.test(body)) throw new Error("The Gemini API key was rejected. Check GEMINI_API_KEY in the hosting settings.");
        if (res.status === 400 && withThinking && /thinking/i.test(body)) { withThinking = false; attempt--; continue; } // this model takes no thinking setting
        const modelProblem = res.status === 404 || /model|not found|not supported|unsupported|permission/i.test(body);
        if (!modelProblem) throw new Error(`Gemini rejected the request (${res.status}): ${body.slice(0, 200)}`);
        lastErr = new Error(`Model ${model} unavailable (${res.status}): ${body.slice(0, 200)}`);
        break; // try the next model
      }
      if (res.status === 429 || res.status === 503) {
        lastErr = new Error(`Model ${model} is busy or the free-tier limit was reached (${res.status}).`);
        const wait = 3000 * (attempt + 1);
        if (left() - wait < 12000) break; // not enough time to wait here: try the next model now
        await new Promise((r) => setTimeout(r, wait));
        continue;
      }
      if (!res.ok) throw new Error(`Gemini error ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const data = await res.json();
      const cand = data.candidates?.[0];
      const text = (cand?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || "").join("");
      try {
        const json = parseJson(text);
        workingModel = model;
        return { json, model };
      } catch {
        if (cand?.finishReason === "MAX_TOKENS") throw new Error(`The AI's answer was cut off at the length limit (${model}).`);
        throw new Error(`The AI's answer was not valid JSON (${model}${cand?.finishReason ? `, ${cand.finishReason}` : ""}).`);
      }
    }
  }
  throw lastErr || new Error("No Gemini model could be reached.");
}

// Deep searches (for figures) ask for the most relevant passages of each page rather than a
// short snippet, which is where numbers usually are.
export async function tavily(query, { deep = false } = {}) {
  const key = process.env.TAVILY_API_KEY;
  if (!key) throw new Error("TAVILY_API_KEY is not set on the server.");
  const body = { query, max_results: 5, search_depth: deep ? "advanced" : "basic", include_answer: false };
  if (deep) body.chunks_per_source = 3;
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Tavily error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return (data.results || []).map((r) => ({ title: r.title, url: r.url, content: r.content || "" }));
}
