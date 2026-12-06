import { tavily, checkPasscode, isMock } from "@/lib/server";

export const maxDuration = 30;

// Finds the company's official website with one web search, then fetches its logo icon
// (the site's touch icon if it has one, otherwise its favicon) and returns it as a data URL,
// so the diagnosis can place the company's mark on each matrix. Any failure returns no image
// and the page shows the company's initials instead.
const SKIP = /wikipedia|linkedin|facebook|twitter|x\.com|instagram|youtube|moneycontrol|economictimes|livemint|business-standard|bseindia|nseindia|screener|tickertape|crunchbase|bloomberg|reuters|zaubacorp|tofler|glassdoor|ambitionbox|naukri|indeed|carwale|cardekho|autocar|financialexpress|thehindu|ndtv|forbes|google\./i;
const STOP = new Set(["limited", "ltd", "india", "private", "pvt", "the", "and", "company", "corporation", "co", "motor", "motors", "industries", "group", "auto", "automobiles", "automotive"]);

async function get(url, ms = 6000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { signal: ctl.signal, redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (compatible; AmbidexterityAnalyzer/1.0)", Accept: "*/*" } });
  } finally { clearTimeout(t); }
}

async function asImage(url) {
  try {
    const res = await get(url);
    if (!res.ok) return null;
    const type = (res.headers.get("content-type") || "").split(";")[0];
    if (!/^image\//.test(type) || /svg/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 300 || buf.length > 400_000) return null;
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch { return null; }
}

// Icon links on the home page, largest first
async function iconLinks(origin) {
  try {
    const res = await get(origin, 7000);
    if (!res.ok) return [];
    const html = (await res.text()).slice(0, 300_000);
    const links = [];
    for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
      const tag = m[0];
      const rel = (tag.match(/rel=["']([^"']+)["']/i) || [])[1] || "";
      if (!/icon/i.test(rel)) continue;
      const href = (tag.match(/href=["']([^"']+)["']/i) || [])[1];
      if (!href || /\.svg(\?|$)/i.test(href)) continue;
      const size = Number(((tag.match(/sizes=["'](\d+)x\d+["']/i) || [])[1]) || (/apple/i.test(rel) ? 180 : 32));
      links.push({ url: new URL(href, origin).href, size });
    }
    return links.sort((a, b) => b.size - a.size);
  } catch { return []; }
}

export async function POST(req) {
  const denied = checkPasscode(req);
  if (denied) return denied;
  try {
    const { company } = await req.json();
    if (!company || isMock()) return Response.json({ domain: null, image: null });
    const tokens = company.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w));
    const results = await tavily(`${company} official website`).catch(() => []);
    let domain = null;
    for (const r of results) {
      let host;
      try { host = new URL(r.url).hostname.replace(/^www\./, ""); } catch { continue; }
      if (SKIP.test(host)) continue;
      const bare = host.replace(/[^a-z0-9]/g, "");
      if (tokens.some((t) => bare.includes(t))) { domain = host; break; }
    }
    if (!domain) return Response.json({ domain: null, image: null });
    const origin = `https://${domain}`;
    const candidates = [...(await iconLinks(origin)).filter((l) => l.size >= 64).map((l) => l.url), `${origin}/apple-touch-icon.png`, `https://www.google.com/s2/favicons?domain=${domain}&sz=128`];
    for (const url of candidates) {
      const image = await asImage(url);
      if (image) return Response.json({ domain, image }, { headers: { "Cache-Control": "private, max-age=86400" } });
    }
    return Response.json({ domain, image: null });
  } catch (e) {
    return Response.json({ domain: null, image: null, error: e.message });
  }
}
