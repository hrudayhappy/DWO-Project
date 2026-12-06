"use client";
// The diagnosis, as a short story: the verdict, a four-tile summary of where the company sits,
// the four frameworks one at a time with the company placed on each, and the four
// recommendations. Evidence, scoring, the basis of the verdict and pros and cons open on demand.
import { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, CircleCheck, CircleDashed, FileSpreadsheet, Info, Minus, Plus, Printer, RotateCcw, Sigma, Target, TriangleAlert } from "lucide-react";
import FlowTop, { useDarkPage } from "./FlowTop";
import Matrix, { Logo, MiniMatrix } from "./Matrix";
import DataModal from "./DataModal";
import { ICONS } from "./icons";
import { LENSES } from "./theory";
import { COPY, WHY, plainMeaning, keyQuotes, ruleChecks, sourceLabel, typeLabel, datasetCsv, CONF } from "./explain";
import { companyShortName, headlineFor } from "@/lib/conclude";

const n1 = (v) => (v == null ? "–" : Number(v).toFixed(1));
const FW = ["F1", "F2", "F3", "F4"];
const SHORT_RESULT = { "Exploration-oriented": "Exploration-led", "Exploitation-oriented": "Exploitation-led", "Balanced at a modest level": "Modest balance", "Not enough evidence": "Not enough evidence" };

function FlatIcon({ name, size = 40 }) {
  const ic = ICONS[name] || ICONS.compass;
  return <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: ic.body }} />;
}

// A small "i" that opens detail in place, and the panel it opens
function InfoButton({ open, onClick, children, controls, strong }) {
  return (
    <button type="button" className={`dn-info ${open ? "on" : ""} ${strong ? "strong" : ""}`} aria-expanded={open} aria-controls={controls} onClick={onClick}>
      <Info size={14} aria-hidden="true" />{children}<ChevronDown size={13} aria-hidden="true" className="chev" />
    </button>
  );
}
function Reveal({ open, id, children }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div id={id} className="dn-reveal" initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0, transition: { duration: 0.18 } }} transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}>
          <div className="dn-reveal-in">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
function Skeleton({ lines = 3 }) {
  return <div className="dn-skel" aria-hidden="true">{Array.from({ length: lines }, (_, i) => <i key={i} style={{ width: `${92 - i * 14}%` }} />)}</div>;
}
function Conf({ level }) {
  return <span className={`dn-conf ${level}`}><i aria-hidden="true" />{CONF[level]}{level !== "insufficient" ? " confidence" : ""}</span>;
}

// ---------- why this verdict (on demand) ----------
function Basis({ result, rules }) {
  const c = result.conclusion;
  const word = { raised: "Raised", clear: "Not raised", untested: "Not tested" };
  const icon = { raised: <TriangleAlert size={14} />, clear: <CircleCheck size={14} />, untested: <CircleDashed size={14} /> };
  return (
    <div className="dn-basis-panel">
      {c ? (
        <ol className="dn-points">
          {c.takeaway.map((t, i) => (
            <li key={i}><span className="n">{i + 1}</span><div><p className="pt">{t.point}</p><p className="bs"><span>Basis</span>{t.basis}</p></div></li>
          ))}
        </ol>
      ) : <Skeleton lines={4} />}
      <p className="dn-r-lead">The verdict comes from six fixed rules, each comparing two of the four frameworks. A rule that holds is a misfit; one that cannot be tested is never read as a fit.</p>
      <ul className="dn-rules">
        {rules.map((r) => (
          <li key={r.id} className={r.status}>
            <span className="ic" aria-hidden="true">{icon[r.status]}</span>
            <b>{r.flag}</b>
            <span className="v">{r.status === "untested" ? r.why.replace("Not tested: ", "") : r.values}</span>
            <span className="st">{word[r.status]}</span>
          </li>
        ))}
      </ul>
      <p className="dn-r-note">{c?.source === "ai" ? "The four points are written by AI from the computed results; the rules, not the AI, make the diagnosis. " : ""}Public documents cannot show who really holds decision rights, the budgets set for new units, informal coordination or culture. Confirm these with management before acting.</p>
    </div>
  );
}

// ---------- the four-tile summary ----------
function Summary({ result, name, onPick }) {
  return (
    <section className="dn-summary" aria-label="Where the company sits on each framework">
      {LENSES.map((l, k) => {
        const F = result.frameworks[l.fw];
        return (
          <button key={l.fw} type="button" className="dn-tile" style={{ "--c": l.color }} onClick={() => onPick(k)}>
            <span className="top"><span className="n">{k + 1}</span>{l.short}<ArrowRight size={14} aria-hidden="true" className="go" /></span>
            <span className="dg dn-tile-plot"><MiniMatrix fw={l.fw} F={F} logo={result.logo} company={name} /></span>
            <b>{SHORT_RESULT[F.output] || F.output}</b>
          </button>
        );
      })}
    </section>
  );
}

// ---------- one framework ----------
function Stats({ fw, F }) {
  const contra = F.indicators.find((i) => i.id === "S4")?.items?.length || 0;
  const items = {
    F1: [["Complexity", n1(F.scores.complexity), "/ 5"], ["Change", n1(F.scores.change), "/ 5"]],
    F2: F.type === "Reactor"
      ? [["Statements of intent", F.scores.statements, F.scores.statements < 5 ? "need 5" : ""], ["Contradictions", contra, contra >= 2 ? "2 or more" : ""]]
      : [["Exploratory statements", `${F.scores.exploratoryShare}%`, ""], ["Exploitative statements", `${F.scores.exploitativeShare}%`, ""]],
    F3: [["Exploration", n1(F.scores.exploration), "/ 5"], ["Exploitation", n1(F.scores.exploitation), "/ 5"]],
    F4: [["Core organisation", n1(F.scores.core), "/ 5"], ["Separate unit", F.unitExists ? "Yes" : "No", ""]],
  }[fw];
  return <dl className="dn-stats">{items.map(([k, v, u]) => <div key={k}><dt>{k}</dt><dd>{v}<small>{u}</small></dd></div>)}</dl>;
}

function Pips({ score }) {
  if (score == null) return <span className="dn-pips none">–</span>;
  return <span className="dn-pips" aria-label={`Score ${score} of 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={score >= i ? "on" : ""} />)}<b>{score}</b></span>;
}
function IndicatorRow({ ind }) {
  const [open, setOpen] = useState(false);
  const n = ind.evidence.length;
  const na = /^Not applicable/.test(ind.note || "");
  return (
    <li className={`dn-ind ${open ? "open" : ""}`}>
      <div className="dn-ind-row">
        <div className="nm"><b>{ind.name}</b><span>{WHY[ind.id]}</span></div>
        <div className="val">{ind.value || <span className="muted">{na ? "Not applicable" : ind.note || "No evidence found"}</span>}</div>
        <Pips score={ind.score} />
        {na ? <span className="dn-conf"><i aria-hidden="true" />Not applicable</span> : <Conf level={ind.confidence} />}
        <button type="button" className="dn-ev-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {n ? `${n} source${n === 1 ? "" : "s"}` : "Scale"}<ChevronDown size={13} aria-hidden="true" />
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div className="dn-ind-more" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
            <p className="dn-scale"><span>Scale</span>{ind.rule}</p>
            {ind.note && ind.value && <p className="dn-ind-note">{ind.note}</p>}
            {n > 0 && (
              <ul className="dn-quotes">
                {ind.evidence.map((e, i) => (
                  <li key={i}><q>{e.quote}</q><span>{e.doc === "WEB" ? <a href={e.url} target="_blank" rel="noreferrer">{sourceLabel(e)}</a> : sourceLabel(e)}<em>{typeLabel(e.type)}</em></span></li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function Frame({ fw, result, name }) {
  const [open, setOpen] = useState(false);
  const F = result.frameworks[fw];
  const lens = LENSES.find((l) => l.fw === fw);
  const quotes = keyQuotes(fw, F, 2);
  const groups = lens.groups.map((g) => ({ title: g.title, inds: g.items.map((it) => F.indicators.find((i) => i.id === it.id)).filter(Boolean) }));
  const rated = F.indicators.filter((i) => i.score != null).length;
  return (
    <div className="dn-frame" style={{ "--c": lens.color }}>
      <div className="dn-frame-top">
        <figure className="dg dn-plot"><Matrix fw={fw} F={F} logo={result.logo} company={name} /></figure>
        <div className="dn-read">
          <p className="dn-q"><span>{lens.name}</span>{COPY[fw].question}</p>
          <h3>{F.output}</h3>
          <p className="dn-plain">{plainMeaning(fw, F)}</p>
          {F.status === "ok" && <Stats fw={fw} F={F} />}
          {quotes.length > 0 && (
            <div className="dn-ev">
              {quotes.map((q, i) => <blockquote key={i}><p>“{q.quote}”</p><cite>{q.measure} · {sourceLabel(q)}</cite></blockquote>)}
            </div>
          )}
          <Conf level={F.confidence} />
        </div>
      </div>
      <div className="dn-evbar">
        <InfoButton strong open={open} onClick={() => setOpen(!open)} controls={`dn-ev-${fw}`}>Evidence and scoring · {fw === "F2" ? `${F.indicators.length} measures, ${F.scores.statements} statements` : `${rated} of ${F.indicators.length} measures rated`}</InfoButton>
      </div>
      <Reveal open={open} id={`dn-ev-${fw}`}>
        <div className="dn-vars">
          <div className="dn-vars-head"><span>Measure, and why it is measured</span><span>Data for {name}</span><span>Score</span><span>Confidence</span><span /></div>
          {groups.map((g) => (
            <div key={g.title} className="dn-vars-group">
              {groups.length > 1 && <h4>{g.title}</h4>}
              <ul>{g.inds.map((ind) => <IndicatorRow key={ind.id} ind={ind} />)}</ul>
            </div>
          ))}
          <p className="dn-vars-foot"><Sigma size={13} aria-hidden="true" />{COPY[fw].rule} Scores run from 1 to 5; a measure without evidence is left out, never scored as zero.</p>
        </div>
      </Reveal>
    </div>
  );
}

function Frameworks({ result, name, i, setI }) {
  const fw = FW[i];
  const reduce = useReducedMotion();
  return (
    <section className="dn-frames" id="dn-frames" aria-labelledby="dn-fw-h">
      <header className="dn-sec-head">
        <h2 id="dn-fw-h">How we got there</h2>
        <p>Four frameworks, one at a time. Each places {name} on a matrix using the evidence in its documents.</p>
      </header>
      <div className="dn-steps" role="tablist" aria-label="Frameworks">
        {LENSES.map((l, k) => (
          <button key={l.fw} type="button" role="tab" aria-selected={i === k} aria-controls="dn-frame" className={`${i === k ? "on" : ""} ${k < i ? "past" : ""}`} style={{ "--c": l.color }} onClick={() => setI(k)}>
            <span className="n">{k + 1}</span>
            <span className="t"><small>{l.short}</small><b>{result.frameworks[l.fw].output}</b></span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={fw} id="dn-frame" role="tabpanel" initial={reduce ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24, transition: { duration: 0.15 } }} transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}>
          <Frame fw={fw} result={result} name={name} />
        </motion.div>
      </AnimatePresence>
      <nav className="dn-nav" aria-label="Framework navigation">
        <button type="button" className="lx-ghost" disabled={i === 0} onClick={() => setI(i - 1)}><ArrowLeft size={14} aria-hidden="true" />{i > 0 ? LENSES[i - 1].short : "Previous"}</button>
        <span>{i + 1} of 4</span>
        {i < 3
          ? <button type="button" className="dn-next" onClick={() => setI(i + 1)}>Next: {LENSES[i + 1].short}<ArrowRight size={15} aria-hidden="true" /></button>
          : <a className="dn-next" href="#dn-recs">See the recommendations<ArrowRight size={15} aria-hidden="true" /></a>}
      </nav>
    </section>
  );
}

// ---------- recommendations ----------
function Rec({ r, i }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="dn-rec">
      <div className="dn-rec-head">
        <span className="ico"><FlatIcon name={r.icon} size={36} /></span>
        <div>
          <p className="meta"><span className="rank">Priority {i + 1}</span>{r.addresses && <span className="fix"><Target size={12} aria-hidden="true" />{r.addresses}</span>}</p>
          <h3>{r.title}</h3>
          <p className="dn-why">{r.why}</p>
        </div>
      </div>
      <div className="dn-rec-body">
        <div className="design"><b>The design</b><p>{r.design}</p></div>
        <div className="plan now"><b>Next 12 months</b><ul>{r.short_term.map((s) => <li key={s}>{s}</li>)}</ul></div>
        <div className="plan later"><b>1 to 3 years</b><ul>{r.long_term.map((s) => <li key={s}>{s}</li>)}</ul></div>
      </div>
      <footer>
        {r.theory && <span className="theory">{r.theory}</span>}
        <InfoButton open={open} onClick={() => setOpen(!open)} controls={`dn-pc-${i}`}>Pros and cons</InfoButton>
      </footer>
      <Reveal open={open} id={`dn-pc-${i}`}>
        <div className="dn-pc">
          <div className="pro"><b><Plus size={13} aria-hidden="true" />Pros</b><ul>{r.pros.map((s) => <li key={s}>{s}</li>)}</ul></div>
          <div className="con"><b><Minus size={13} aria-hidden="true" />Cons</b><ul>{r.cons.map((s) => <li key={s}>{s}</li>)}</ul></div>
          {r.measure && <div className="msr"><b>How we will know it works</b><p>{r.measure}</p></div>}
        </div>
      </Reveal>
    </article>
  );
}
function Recommendations({ result, name }) {
  const c = result.conclusion;
  return (
    <section className="dn-recs" id="dn-recs" aria-labelledby="dn-rec-h">
      <header className="dn-sec-head">
        <h2 id="dn-rec-h">What {name} should do</h2>
        <p>The four most important moves, in order of priority, each tied to a finding above.</p>
      </header>
      <div className="dn-rec-list">
        {c ? c.recommendations.map((r, i) => <Rec key={r.title} r={r} i={i} />) : [0, 1, 2, 3].map((i) => <article key={i} className="dn-rec loading"><Skeleton lines={4} /></article>)}
      </div>
      {c && c.source !== "ai" && <p className="dn-src">Written from the computed results with fixed templates; the AI was unavailable for this run.</p>}
    </section>
  );
}

export default function DiagnosisScreen({ result, onReset, testMode }) {
  useDarkPage();
  const [data, setData] = useState(false);
  const [why, setWhy] = useState(false);
  const [fwIndex, setFwIndex] = useState(0);
  const framesRef = useRef(null);
  const rules = useMemo(() => ruleChecks(result), [result]);
  const name = companyShortName(result.context.company);
  const n = result.flags.length;
  const verdict = n ? { k: "misfit", t: `${n === 1 ? "One misfit" : `${["", "One", "Two", "Three", "Four", "Five", "Six"][n]} misfits`} found`, i: <TriangleAlert size={15} aria-hidden="true" /> }
    : result.complete ? { k: "fit", t: "The four results fit", i: <CircleCheck size={15} aria-hidden="true" /> }
    : { k: "partial", t: "Partial diagnosis", i: <CircleDashed size={15} aria-hidden="true" /> };
  const save = (text, type, ext) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = `${result.context.company.replace(/\W+/g, "_")}_diagnosis.${ext}`;
    a.click();
  };
  const csv = () => save(datasetCsv(result), "text/csv", "csv");
  const pick = (k) => {
    setFwIndex(k);
    document.getElementById("dn-frames")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  };
  return (
    <main className="lx fx dn" style={{ "--ember-k": 0.35, "--ice-k": 0.4 }}>
      <div className="lx-glow" aria-hidden="true"><i className="g1" /><i className="g2" /></div>
      <div className="fx-page">
        <FlowTop step={3}>
          <button type="button" className="dn-primary" onClick={() => setData(true)}><Sigma size={14} aria-hidden="true" />Data and formulas</button>
          <button type="button" className="lx-ghost" onClick={onReset}><RotateCcw size={13} aria-hidden="true" />Start again</button>
        </FlowTop>

        <section className="dn-hero">
          <div className="dn-id">
            <Logo logo={result.logo} company={name} size={52} />
            <div className="dn-id-text"><b>{result.context.company}</b><span>{result.context.scope !== "Whole company" ? `${result.context.scope} · ` : ""}{result.run.fy?.long ? `${result.run.fy.long} · ` : ""}Indian automobile manufacturers</span></div>
            {testMode && <span className="lx-chip lx-test"><i aria-hidden="true" />Test mode: AI responses are simulated</span>}
          </div>
          {result.conclusion ? <h1>{headlineFor(result)}</h1> : <h1 className="dn-h1-wait">{verdict.t}.</h1>}
          <div className="dn-verdict-row">
            <p className={`dn-verdict ${verdict.k}`}>{verdict.i}{verdict.t}{n ? `: ${result.flags.map((f) => f.flag.toLowerCase()).join(" and ")}` : ""}</p>
            <InfoButton open={why} onClick={() => setWhy(!why)} controls="dn-why-panel">Why this verdict</InfoButton>
          </div>
          <Reveal open={why} id="dn-why-panel"><Basis result={result} rules={rules} /></Reveal>
        </section>

        <Summary result={result} name={name} onPick={pick} />
        <div ref={framesRef}><Frameworks result={result} name={name} i={fwIndex} setI={setFwIndex} /></div>
        <Recommendations result={result} name={name} />

        <div className="dn-actions">
          <button type="button" className="dn-primary" onClick={() => setData(true)}><Sigma size={14} aria-hidden="true" />Data and formulas</button>
          <button type="button" className="lx-ghost" onClick={csv}><FileSpreadsheet size={14} aria-hidden="true" />Download the dataset</button>
          <button type="button" className="lx-ghost" onClick={() => window.print()}><Printer size={14} aria-hidden="true" />Print or save as PDF</button>
          <button type="button" className="lx-cta" onClick={onReset}>Analyse another company<span aria-hidden="true"><ArrowUpRight size={18} /></span></button>
        </div>
      </div>
      <AnimatePresence>{data && <DataModal result={result} onClose={() => setData(false)} onCsv={csv} />}</AnimatePresence>
    </main>
  );
}
