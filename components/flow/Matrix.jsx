"use client";
// Where the company sits on each framework, drawn as a clean matrix with the company's logo
// as the marker. Ember means exploration and organic design, ice means exploitation and
// mechanistic design, as everywhere else in the app.
import { motion, useReducedMotion } from "motion/react";

const W = 400, H = 318, L = 46, R = 390, T = 8, B = 270;
const PW = R - L, PH = B - T;
const n1 = (v) => (v == null ? "–" : Number(v).toFixed(1));
// Keep the marker inside the cell its result belongs to, so a score exactly on a cut-off
// (for example complexity 3.0, which counts as high) never sits on the line or in the wrong cell.
const PAD = 22;
const inside = (x, y, c) => c ? [Math.min(Math.max(x, c.x + PAD), c.x + PW / 2 - PAD), Math.min(Math.max(y, c.y + PAD), c.y + PH / 2 - PAD)] : [x, y];

export function Logo({ logo, company, size = 44 }) {
  const initials = String(company || "?").replace(/\b(limited|ltd|india|the)\b/gi, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <span className="mx-logo" style={{ width: size, height: size }}>
      {logo?.image ? <img src={logo.image} alt="" /> : <b style={{ fontSize: size * 0.36 }}>{initials}</b>}
    </span>
  );
}

// The logo dropped onto the matrix at the company's position, with its scores underneath.
// The outer element holds the position; the inner one animates, so the two transforms never clash.
function Marker({ x, y, vb = [W, H], logo, company, label, style }) {
  const reduce = useReducedMotion();
  return (
    <div className="mx-mark" style={style || { left: `${(x / vb[0]) * 100}%`, top: `${(y / vb[1]) * 100}%` }}>
      <motion.div className="mx-mark-in" initial={reduce ? false : { opacity: 0, scale: 0.4, y: -26 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 240, damping: 17, delay: 0.2 }}>
        <i className="mx-pulse" aria-hidden="true" />
        <Logo logo={logo} company={company} />
        {label && <span className="mx-val">{label}</span>}
      </motion.div>
    </div>
  );
}

function Defs() {
  return (
    <defs>
      <linearGradient id="mx-both" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffc8ac" /><stop offset="1" stopColor="#b9d6f1" /></linearGradient>
      <marker id="mx-head" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 z" fill="#1e1c1b" /></marker>
    </defs>
  );
}
function Axes({ x, y, xLow, xHigh, yLow, yHigh, yDown }) {
  return (
    <g className="mx-axes">
      <line x1={L} y1={B} x2={R + 6} y2={B} markerEnd="url(#mx-head)" />
      <line x1={L} y1={B} x2={L} y2={T - 4} markerEnd="url(#mx-head)" />
      <text x={L} y={B + 18} className="end-l">{xLow}</text>
      <text x={R} y={B + 18} className="end-r">{xHigh}</text>
      <text x={(L + R) / 2} y={B + 40} className="title">{x}</text>
      <text x={L - 10} y={yDown ? T + 10 : B} className="v" transform={`rotate(-90 ${L - 10} ${yDown ? T + 10 : B})`} textAnchor={yDown ? "end" : "start"}>{yDown ? yLow : yLow}</text>
      <text x={L - 10} y={yDown ? B : T + 10} className="v" transform={`rotate(-90 ${L - 10} ${yDown ? B : T + 10})`} textAnchor={yDown ? "start" : "end"}>{yHigh}</text>
      <text x={16} y={(T + B) / 2} className="title" transform={`rotate(-90 16 ${(T + B) / 2})`}>{y}</text>
    </g>
  );
}
function Label({ x, y, anchor, title, sub, on }) {
  return (
    <g className={`mx-lab ${on ? "on" : ""}`}>
      <text x={x} y={y} textAnchor={anchor} className="t">{title}</text>
      {sub && <text x={x} y={y + 15} textAnchor={anchor} className="s">{sub}</text>}
    </g>
  );
}
function Quad({ cells, active }) {
  return cells.map((c) => <rect key={c.k} x={c.x} y={c.y} width={PW / 2} height={PH / 2} rx="2" className={`mx-cell ${c.tone} ${active ? (active === c.k ? "on" : "off") : ""}`} />);
}

// ---------- Environmental uncertainty: complexity across, change down (as in Daft) ----------
function Duncan({ F, logo, company }) {
  const ok = F.status === "ok";
  const X = (v) => L + ((v - 1) / 4) * PW, Y = (v) => T + ((v - 1) / 4) * PH;
  const mx = X(3), my = Y(3);
  const cells = [
    { k: "Low", x: L, y: T, tone: "white", t: "Low uncertainty", s: "simple and stable", at: [L + 12, T + 22, "start"] },
    { k: "Low-moderate", x: mx, y: T, tone: "ice", t: "Low–moderate", s: "complex but stable", at: [R - 12, T + 22, "end"] },
    { k: "Moderate-high", x: L, y: my, tone: "ember", t: "Moderate–high", s: "simple but unstable", at: [L + 12, my + 22, "start"] },
    { k: "High", x: mx, y: my, tone: "both", t: "High uncertainty", s: "complex and unstable", at: [R - 12, my + 22, "end"] },
  ];
  const active = ok ? F.quadrant : null;
  return (
    <div className="mx">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ok ? `Complexity ${n1(F.scores.complexity)} and change ${n1(F.scores.change)}: ${F.output}` : "Not enough evidence"}>
        <Defs />
        <Quad cells={cells} active={active} />
        {cells.map((c) => <Label key={c.k} x={c.at[0]} y={c.at[1]} anchor={c.at[2]} title={c.t} sub={c.s} on={active === c.k} />)}
        <Axes x="Complexity" y="Change" xLow="simple" xHigh="complex" yLow="stable" yHigh="unstable" yDown />
      </svg>
      {ok && (() => { const [x, y] = inside(X(F.scores.complexity), Y(F.scores.change), cells.find((c) => c.k === active)); return <Marker x={x} y={y} logo={logo} company={company} label={`complexity ${n1(F.scores.complexity)} · change ${n1(F.scores.change)}`} />; })()}
    </div>
  );
}

// ---------- Miles and Snow: exploitative share across, exploratory share up, cut at 30% ----------
const sx = (v) => (v <= 30 ? (v / 30) * 0.5 : 0.5 + ((Math.min(v, 100) - 30) / 70) * 0.5);
function MilesSnow({ F, logo, company }) {
  const ok = F.status === "ok";
  const X = (v) => L + sx(v) * PW, Y = (v) => B - sx(v) * PH;
  const mx = X(30), my = Y(30);
  const cells = [
    { k: "Prospector", x: L, y: T, tone: "ember", s: "new products and markets", at: [L + 12, T + 22, "start"] },
    { k: "Analyzer", x: mx, y: T, tone: "both", s: "stable core, selective new bets", at: [R - 12, T + 22, "end"] },
    { k: "Reactor", x: L, y: my, tone: "grey", s: "no consistent strategy", at: [L + 12, my + 22, "start"] },
    { k: "Defender", x: mx, y: my, tone: "ice", s: "efficiency in a niche", at: [R - 12, my + 22, "end"] },
  ];
  const active = ok ? F.type : null;
  return (
    <div className="mx">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ok ? `${F.scores.exploratoryShare}% exploratory and ${F.scores.exploitativeShare}% exploitative statements: ${F.output}` : "Not enough evidence"}>
        <Defs />
        <Quad cells={cells} active={active} />
        <line x1={mx} y1={T} x2={mx} y2={B} className="mx-cut" /><line x1={L} y1={my} x2={R} y2={my} className="mx-cut" />
        {cells.map((c) => <Label key={c.k} x={c.at[0]} y={c.at[1]} anchor={c.at[2]} title={c.k} sub={c.s} on={active === c.k} />)}
        <Axes x="Exploitative statements" y="Exploratory statements" xLow="0%" xHigh="100%" yLow="0%" yHigh="100%" />
        <text x={mx} y={B + 18} className="mx-tick">30%</text>
      </svg>
      {ok && (() => {
        const cell = cells.find((c) => c.k === active);
        if (F.type === "Reactor") {
          const contra = F.indicators.find((i) => i.id === "S4")?.items?.length || 0;
          return <Marker x={cell.x + PW / 4} y={cell.y + PH / 4 + 14} logo={logo} company={company} label={F.scores.statements < 5 ? `only ${F.scores.statements} statements of intent` : `${contra} contradictions`} />;
        }
        const [x, y] = inside(X(F.scores.exploitativeShare), Y(F.scores.exploratoryShare), cell);
        return <Marker x={x} y={y} logo={logo} company={company} label={`${F.scores.exploratoryShare}% explore · ${F.scores.exploitativeShare}% exploit`} />;
      })()}
    </div>
  );
}

// ---------- March: exploitation across, exploration up (same orientation as Miles and Snow) ----------
const REGION = { "Exploration-oriented": "em", "Exploitation-oriented": "ic", Ambidextrous: "amb", "Balanced at a modest level": "band" };
function March({ F, logo, company }) {
  const ok = F.status === "ok";
  const X = (s) => L + ((s - 1) / 4) * PW, Y = (s) => B - ((s - 1) / 4) * PH;
  const pts = (list) => list.map(([a, b]) => `${X(a)},${Y(b)}`).join(" ");
  const on = ok ? REGION[F.classification] : null;
  const c = (k, tone) => `mx-cell ${tone} ${on ? (on === k ? "on" : "off") : ""}`;
  return (
    <div className="mx">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ok ? `Exploration ${n1(F.scores.exploration)} and exploitation ${n1(F.scores.exploitation)}: ${F.output}` : "Not enough evidence"}>
        <Defs />
        <polygon points={pts([[1, 1.75], [1, 5], [4.25, 5]])} className={c("em", "ember")} />
        <polygon points={pts([[1.75, 1], [5, 1], [5, 4.25]])} className={c("ic", "ice")} />
        <polygon points={pts([[1, 1], [1.75, 1], [5, 4.25], [5, 5], [4.25, 5], [1, 1.75]])} className={c("band", "white")} />
        <polygon points={pts([[3.5, 3.5], [4.25, 3.5], [5, 4.25], [5, 5], [4.25, 5], [3.5, 4.25]])} className={c("amb", "both")} />
        <Label x={L + 12} y={T + 22} anchor="start" title="Exploration-led" sub="risk: failure trap" on={on === "em"} />
        <Label x={R - 12} y={T + 22} anchor="end" title="Ambidextrous" sub="both high" on={on === "amb"} />
        <Label x={R - 12} y={B - 26} anchor="end" title="Exploitation-led" sub="risk: success trap" on={on === "ic"} />
        <text x={X(2.2)} y={Y(1.95)} className={`mx-diag ${on === "band" ? "on" : ""}`} transform={`rotate(-37 ${X(2.2)} ${Y(1.95)})`}>balanced, at a modest level</text>
        <Axes x="Exploitation score" y="Exploration score" xLow="1" xHigh="5" yLow="1" yHigh="5" />
      </svg>
      {ok && <Marker x={X(F.scores.exploitation)} y={Y(F.scores.exploration)} logo={logo} company={company} label={`explore ${n1(F.scores.exploration)} · exploit ${n1(F.scores.exploitation)}`} />}
    </div>
  );
}

// ---------- Organisation design: the core on a spectrum, and where new businesses sit ----------
function Glyph({ kind }) {
  return (
    <svg viewBox="0 0 96 52" className="mx-glyph" aria-hidden="true">
      {kind === "none" && <><rect x="8" y="10" width="80" height="34" rx="8" className="g-core" /><rect x="54" y="18" width="24" height="18" rx="5" className="g-ghost" /></>}
      {kind === "constraint" && <><rect x="8" y="10" width="80" height="34" rx="8" className="g-core" /><rect x="50" y="18" width="28" height="18" rx="5" className="g-new" /></>}
      {kind !== "none" && kind !== "constraint" && <>
        <path d={kind === "structural" ? "M48 13 V20 H24 V27 M48 20 H72 V27" : "M48 13 V20 H24 V27"} className="g-link" />
        {kind === "isolation" && <path d="M55 20 H72 V25" className="g-link cut" />}
        <circle cx="48" cy="8" r="5" className="g-lead" />
        <rect x="6" y="27" width="36" height="20" rx="5" className="g-core" />
        <rect x="56" y="27" width="34" height="20" rx="5" className="g-new" />
      </>}
    </svg>
  );
}
const STATES = [
  { k: "none", t: "No separate unit", s: "new work stays in the core" },
  { k: "constraint", t: "Unit held back", s: "inside the core's routines" },
  { k: "isolation", t: "Unit cut off", s: "autonomous, not joined" },
  { k: "structural", t: "Separate, joined at the top", s: "the ambidextrous design" },
];
const STATE_OF = { "Structural ambidexterity": "structural", "Risk of isolation": "isolation", "Risk of constraint": "constraint", "Contextual ambidexterity": "none", "Sequential adjustment": "none", "No ambidextrous design": "none" };
function Design({ F, logo, company }) {
  const core = F.scores.core;
  const st = STATE_OF[F.mode] || null;
  const reduce = useReducedMotion();
  return (
    <div className="mx mx-design">
      <p className="mx-h">How the core is run{core != null && <span>{n1(core)} of 5 · {F.scores.coreLabel.toLowerCase()}</span>}</p>
      <div className="mx-spec">
        <div className="mx-spec-bar"><span className={`org ${F.scores.coreLabel === "Organic" ? "on" : ""}`}>Organic</span><span className={`mix ${F.scores.coreLabel === "Mixed" ? "on" : ""}`}>Mixed</span><span className={`mech ${F.scores.coreLabel === "Mechanistic" ? "on" : ""}`}>Mechanistic</span></div>
        <div className="mx-spec-ticks">{[[1, "1"], [2.5, "2.5"], [3.5, "3.5"], [5, "5"]].map(([v, t]) => <span key={t} style={{ left: `${((v - 1) / 4) * 100}%` }}>{t}</span>)}</div>
        {core != null && <Marker logo={logo} company={company} style={{ left: `${((core - 1) / 4) * 100}%`, top: "32px" }} />}
        {core == null && <p className="mx-none">Not enough evidence on how the core is run.</p>}
      </div>
      <p className="mx-h">Where new businesses sit</p>
      <ol className="mx-states">
        {STATES.map((s) => (
          <motion.li key={s.k} className={st === s.k ? "on" : st ? "off" : ""} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + STATES.indexOf(s) * 0.06 }}>
            <Glyph kind={s.k} />
            <b>{s.t}</b><span>{s.s}</span>
            {st === s.k && <span className="mx-here"><Logo logo={logo} company={company} size={26} /></span>}
          </motion.li>
        ))}
      </ol>
      {F.mode === "Contextual ambidexterity" && <p className="mx-note">No separate unit, but the core is organic enough to balance both.</p>}
      {F.mode === "Sequential adjustment" && <p className="mx-note">A unit for new businesses was recently brought back into the core.</p>}
    </div>
  );
}

// ---------- small versions for the summary tiles ----------
const MW = 200, MH = 120;
export function MiniMatrix({ fw, F, logo, company }) {
  const ok = F.status === "ok";
  const l = 4, r = MW - 4, t = 4, b = MH - 4, w = (r - l) / 2, h = (b - t) / 2;
  let cells = [], mark = null, extra = null;
  const clampTo = (x, y, c) => (c ? [Math.min(Math.max(x, c.x + 16), c.x + w - 16), Math.min(Math.max(y, c.y + 16), c.y + h - 16)] : [x, y]);
  if (fw === "F1") {
    cells = [["Low", l, t, "white"], ["Low-moderate", l + w, t, "ice"], ["Moderate-high", l, t + h, "ember"], ["High", l + w, t + h, "both"]].map(([k, x, y, tone]) => ({ k, x, y, tone }));
    if (ok) { const c = cells.find((q) => q.k === F.quadrant); mark = clampTo(l + ((F.scores.complexity - 1) / 4) * (r - l), t + ((F.scores.change - 1) / 4) * (b - t), c); }
  } else if (fw === "F2") {
    cells = [["Prospector", l, t, "ember"], ["Analyzer", l + w, t, "both"], ["Reactor", l, t + h, "grey"], ["Defender", l + w, t + h, "ice"]].map(([k, x, y, tone]) => ({ k, x, y, tone }));
    if (ok) {
      const c = cells.find((q) => q.k === F.type);
      mark = F.type === "Reactor" ? [c.x + w / 2, c.y + h / 2] : clampTo(l + sx(F.scores.exploitativeShare) * (r - l), b - sx(F.scores.exploratoryShare) * (b - t), c);
    }
  } else if (fw === "F3") {
    const X = (v) => l + ((v - 1) / 4) * (r - l), Y = (v) => b - ((v - 1) / 4) * (b - t);
    const pts = (list) => list.map(([a, c]) => `${X(a)},${Y(c)}`).join(" ");
    const on = ok ? REGION[F.classification] : null;
    const c = (k, tone) => `mx-cell ${tone} ${on ? (on === k ? "on" : "off") : ""}`;
    extra = <>
      <polygon points={pts([[1, 1.75], [1, 5], [4.25, 5]])} className={c("em", "ember")} />
      <polygon points={pts([[1.75, 1], [5, 1], [5, 4.25]])} className={c("ic", "ice")} />
      <polygon points={pts([[1, 1], [1.75, 1], [5, 4.25], [5, 5], [4.25, 5], [1, 1.75]])} className={c("band", "white")} />
      <polygon points={pts([[3.5, 3.5], [4.25, 3.5], [5, 4.25], [5, 5], [4.25, 5], [3.5, 4.25]])} className={c("amb", "both")} />
    </>;
    if (ok) mark = [X(F.scores.exploitation), Y(F.scores.exploration)];
  } else {
    const core = F.scores.core, st = STATE_OF[F.mode];
    const X = (v) => l + ((v - 1) / 4) * (r - l);
    extra = <>
      <rect x={l} y={18} width={X(2.5) - l} height={30} rx="8" className={`mx-cell ember ${F.scores.coreLabel === "Organic" ? "on" : "off"}`} />
      <rect x={X(2.5)} y={18} width={X(3.5) - X(2.5)} height={30} className={`mx-cell white ${F.scores.coreLabel === "Mixed" ? "on" : "off"}`} />
      <rect x={X(3.5)} y={18} width={r - X(3.5)} height={30} rx="8" className={`mx-cell ice ${F.scores.coreLabel === "Mechanistic" ? "on" : "off"}`} />
      {STATES.map((q, i) => <rect key={q.k} x={l + i * ((r - l) / 4) + 3} y={70} width={(r - l) / 4 - 6} height={38} rx="7" className={`mx-cell ${q.k === "structural" ? "both" : "white"} ${st === q.k ? "on" : "off"}`} />)}
    </>;
    if (core != null) mark = [X(core), 33];
  }
  return (
    <div className="mx mx-mini">
      <svg viewBox={`0 0 ${MW} ${MH}`} aria-hidden="true">
        <Defs />
        {cells.map((c) => <rect key={c.k} x={c.x} y={c.y} width={w} height={h} rx="2" className={`mx-cell ${c.tone} ${ok ? (c.k === ({ F1: F.quadrant, F2: F.type }[fw]) ? "on" : "off") : ""}`} />)}
        {extra}
      </svg>
      {mark && <span className="mx-mini-dot" style={{ left: `${(mark[0] / MW) * 100}%`, top: `${(mark[1] / MH) * 100}%` }}><Logo logo={logo} company={company} size={26} /></span>}
    </div>
  );
}

export default function Matrix({ fw, F, logo, company }) {
  const P = { F: F, logo, company };
  if (fw === "F1") return <Duncan {...P} />;
  if (fw === "F2") return <MilesSnow {...P} />;
  if (fw === "F3") return <March {...P} />;
  return <Design {...P} />;
}
