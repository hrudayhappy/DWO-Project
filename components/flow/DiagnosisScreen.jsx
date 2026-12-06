"use client";
// The diagnosis, as a short story: the verdict and the four takeaways, the four frameworks one
// at a time with the company placed on each, and the four recommendations. The detail behind
// each part (variables, rationale, scoring, theory, pros and cons, data) opens on demand.
import { useMemo, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, CircleCheck, CircleDashed, FileSpreadsheet, Info, Minus, Plus, Printer, RotateCcw, Sigma, Target, TriangleAlert } from "lucide-react";
import FlowTop, { useDarkPage } from "./FlowTop";
import Matrix, { Logo } from "./Matrix";
import DataModal from "./DataModal";
import { ICONS } from "./icons";
import { LENSES } from "./theory";
import { COPY, WHY, plainMeaning, keyQuotes, scoreFlow, ruleChecks, sourceLabel, datasetCsv, CONF } from "./explain";
import { companyShortName } from "@/lib/conclude";

const n1 = (v) => (v == null ? "–" : Number(v).toFixed(1));
const FW = ["F1", "F2", "F3", "F4"];

function FlatIcon({ name, size = 40 }) {
  const ic = ICONS[name] || ICONS.compass;
  return <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: ic.body }} />;
}

// A small "i" that opens detail in place, and the panel it opens
function InfoButton({ open, onClick, children, controls }) {
  return (
    <button type="button" className={`dn-info ${open ? "on" : ""}`} aria-expanded={open} aria-controls={controls} onClick={onClick}>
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

// ---------- the takeaway ----------
function Takeaway({ result, rules }) {
  const [open, setOpen] = useState(false);
  const c = result.conclusion;
  const word = { raised: "Raised", clear: "Not raised", untested: "Not tested" };
  const icon = { raised: <TriangleAlert size={14} />, clear: <CircleCheck size={14} />, untested: <CircleDashed size={14} /> };
  return (
    <section className="dn-take" aria-labelledby="dn-take-h">
      <header>
        <h2 id="dn-take-h">The takeaway</h2>
        <InfoButton open={open} onClick={() => setOpen(!open)} controls="dn-basis">What this rests on</InfoButton>
      </header>
      {c ? (
        <ol className="dn-points">
          {c.takeaway.map((t, i) => (
            <li key={i}>
              <span className="n">{i + 1}</span>
              <div><p className="pt">{t.point}</p><p className="bs"><span>Basis</span>{t.basis}</p></div>
            </li>
          ))}
        </ol>
      ) : (
        <ol className="dn-points loading" aria-label="Writing the takeaway">{[0, 1, 2, 3].map((i) => <li key={i}><span className="n">{i + 1}</span><Skeleton lines={2} /></li>)}</ol>
      )}
      <Reveal open={open} id="dn-basis">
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
        <p className="dn-r-note">Public documents cannot show who really holds decision rights, the budgets set for new units, informal coordination or culture. Confirm these with management before acting.</p>
      </Reveal>
      {c && <p className="dn-src">{c.source === "ai" ? "Written by AI from the computed results. The rules, not the AI, make the diagnosis." : "Written from the computed results with fixed templates (the AI summary was unavailable)."}</p>}
    </section>
  );
}

// ---------- one framework ----------
function Detail({ fw, result }) {
  const [tab, setTab] = useState("measures");
  const F = result.frameworks[fw];
  const lens = LENSES.find((l) => l.fw === fw);
  const flow = scoreFlow(fw, result);
  const rows = lens.groups.flatMap((g) => g.items.map((it) => ({ g: g.title, ind: F.indicators.find((i) => i.id === it.id) }))).filter((r) => r.ind);
  return (
    <div className="dn-detail">
      <div className="dn-seg" role="tablist" aria-label="Detail">
        {[["measures", "What we measured"], ["scoring", "How we scored it"], ["theory", "The theory"]].map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {tab === "measures" && (
        <ul className="dn-measures">
          {rows.map(({ g, ind }, i) => (
            <li key={ind.id}>
              {(i === 0 || rows[i - 1].g !== g) && lens.groups.length > 1 && <p className="grp">{g}</p>}
              <div className="row">
                <b>{ind.name}</b>
                <span className="val">{ind.value || (/^Not applicable/.test(ind.note || "") ? "Not applicable" : "No evidence")}</span>
                <span className={`sc ${ind.score == null ? "none" : ""}`}>{ind.score ?? "–"}</span>
              </div>
              <p className="dn-why">{WHY[ind.id]}</p>
            </li>
          ))}
          <li className="dn-foot">Scores run from 1 to 5. A measure without evidence is left out, never scored as zero.</li>
        </ul>
      )}
      {tab === "scoring" && (
        <div className="dn-flow">
          <ol>
            {flow.map((s, i) => (
              <li key={s.k} className={i === flow.length - 1 ? "res" : ""}>
                <span className="k">{s.k}</span><b>{s.v}</b><span className="s">{s.s}</span>
              </li>
            ))}
          </ol>
          <p className="dn-rule"><Sigma size={14} aria-hidden="true" />{COPY[fw].rule}</p>
        </div>
      )}
      {tab === "theory" && (
        <div className="dn-theory">
          <p>{COPY[fw].theory}</p>
          <p className="hyp"><span>Our hypothesis</span>{COPY[fw].hypothesis}</p>
          <p className="dn-basis">{lens.basis}</p>
        </div>
      )}
    </div>
  );
}

function Stats({ fw, F }) {
  const items = {
    F1: [["Complexity", n1(F.scores.complexity), "/ 5"], ["Change", n1(F.scores.change), "/ 5"]],
    F2: [["Exploratory statements", `${F.scores.exploratoryShare}%`, ""], ["Exploitative statements", `${F.scores.exploitativeShare}%`, ""]],
    F3: [["Exploration", n1(F.scores.exploration), "/ 5"], ["Exploitation", n1(F.scores.exploitation), "/ 5"]],
    F4: [["Core organisation", n1(F.scores.core), "/ 5"], ["Separate unit", F.unitExists ? "Yes" : "No", ""]],
  }[fw];
  return <dl className="dn-stats">{items.map(([k, v, u]) => <div key={k}><dt>{k}</dt><dd>{v}<small>{u}</small></dd></div>)}</dl>;
}

function Frame({ fw, result, name }) {
  const [open, setOpen] = useState(false);
  const F = result.frameworks[fw];
  const lens = LENSES.find((l) => l.fw === fw);
  const quotes = keyQuotes(fw, F, 2);
  const nEv = F.indicators.reduce((n, i) => n + i.evidence.length, 0) + (fw === "F2" ? (F.statements || []).length : 0);
  return (
    <div className="dn-frame" style={{ "--c": lens.color }}>
      <figure className="dg dn-plot"><Matrix fw={fw} F={F} logo={result.logo} company={name} /></figure>
      <div className="dn-read">
        <p className="dn-q"><span>{lens.name}</span>{COPY[fw].question}</p>
        <h3>{F.output}</h3>
        <p className="dn-plain">{plainMeaning(fw, F)}</p>
        {F.status === "ok" && <Stats fw={fw} F={F} />}
        {quotes.length > 0 && (
          <div className="dn-ev">
            <p className="lbl">From the documents <span>{nEv} pieces of evidence in all</span></p>
            {quotes.map((q, i) => <blockquote key={i}><p>“{q.quote}”</p><cite>{q.measure} · {sourceLabel(q)}</cite></blockquote>)}
          </div>
        )}
        <div className="dn-more">
          <InfoButton open={open} onClick={() => setOpen(!open)} controls={`dn-d-${fw}`}>Measures, scoring and theory</InfoButton>
          <span className={`dn-conf ${F.confidence}`}><i aria-hidden="true" />{CONF[F.confidence]}{F.confidence !== "insufficient" ? " confidence" : ""}</span>
        </div>
        <Reveal open={open} id={`dn-d-${fw}`}><Detail fw={fw} result={result} /></Reveal>
      </div>
    </div>
  );
}

function Frameworks({ result, name }) {
  const [i, setI] = useState(0);
  const fw = FW[i];
  const reduce = useReducedMotion();
  return (
    <section className="dn-frames" aria-labelledby="dn-fw-h">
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
      <div className="dn-rec-top">
        <span className="ico"><FlatIcon name={r.icon} size={34} /></span>
        <span className="rank">{i + 1}</span>
        {r.addresses && <span className="fix"><Target size={12} aria-hidden="true" />{r.addresses}</span>}
      </div>
      <h3>{r.title}</h3>
      <p className="dn-why">{r.why}</p>
      <div className="dn-design"><b>The design</b><p>{r.design}</p></div>
      <div className="dn-plan">
        <div><b>Next 12 months</b><ul>{r.short_term.map((s) => <li key={s}>{s}</li>)}</ul></div>
        <div><b>1 to 3 years</b><ul>{r.long_term.map((s) => <li key={s}>{s}</li>)}</ul></div>
      </div>
      <footer>
        {r.theory && <span className="theory">{r.theory}</span>}
        <InfoButton open={open} onClick={() => setOpen(!open)} controls={`dn-pc-${i}`}>Pros and cons</InfoButton>
      </footer>
      <Reveal open={open} id={`dn-pc-${i}`}>
        <div className="dn-pc">
          <div className="pro"><b><Plus size={13} aria-hidden="true" />Pros</b><ul>{r.pros.map((s) => <li key={s}>{s}</li>)}</ul></div>
          <div className="con"><b><Minus size={13} aria-hidden="true" />Cons</b><ul>{r.cons.map((s) => <li key={s}>{s}</li>)}</ul></div>
        </div>
        {r.measure && <p className="dn-measure"><span>How we will know it works</span>{r.measure}</p>}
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
      <div className="dn-rec-grid">
        {c ? c.recommendations.map((r, i) => <Rec key={r.title} r={r} i={i} />) : [0, 1, 2, 3].map((i) => <article key={i} className="dn-rec loading"><span className="ico" /><Skeleton lines={5} /></article>)}
      </div>
    </section>
  );
}

export default function DiagnosisScreen({ result, onReset, testMode }) {
  useDarkPage();
  const [data, setData] = useState(false);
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
  return (
    <main className="lx fx dn" style={{ "--ember-k": 0.35, "--ice-k": 0.4 }}>
      <div className="lx-glow" aria-hidden="true"><i className="g1" /><i className="g2" /></div>
      <div className="fx-page">
        <FlowTop step={3}>
          <button type="button" className="lx-ghost" onClick={() => setData(true)}><Sigma size={13} aria-hidden="true" />Data and formulas</button>
          <button type="button" className="lx-ghost" onClick={onReset}><RotateCcw size={13} aria-hidden="true" />Start again</button>
        </FlowTop>

        <section className="dn-hero">
          <div className="dn-id">
            <Logo logo={result.logo} company={name} size={52} />
            <div><b>{result.context.company}</b><span>{result.context.scope !== "Whole company" ? `${result.context.scope} · ` : ""}{result.run.fy?.long ? `${result.run.fy.long} · ` : ""}Indian automobile manufacturers</span></div>
            {testMode && <span className="lx-chip lx-test"><i aria-hidden="true" />Test mode: AI responses are simulated</span>}
          </div>
          {result.conclusion ? <h1>{result.conclusion.headline}</h1> : <h1 className="dn-h1-wait">{verdict.t}.</h1>}
          <p className={`dn-verdict ${verdict.k}`}>{verdict.i}{verdict.t}{n ? `: ${result.flags.map((f) => f.flag.toLowerCase()).join(" and ")}` : ""}</p>
        </section>

        <Takeaway result={result} rules={rules} />
        <Frameworks result={result} name={name} />
        <Recommendations result={result} name={name} />

        <div className="dn-actions">
          <button type="button" className="lx-ghost" onClick={() => setData(true)}><Sigma size={14} aria-hidden="true" />Data and formulas</button>
          <button type="button" className="lx-ghost" onClick={csv}><FileSpreadsheet size={14} aria-hidden="true" />Download the dataset</button>
          <button type="button" className="lx-ghost" onClick={() => window.print()}><Printer size={14} aria-hidden="true" />Print or save as PDF</button>
          <button type="button" className="lx-cta" onClick={onReset}>Analyse another company<span aria-hidden="true"><ArrowUpRight size={18} /></span></button>
        </div>
      </div>
      <AnimatePresence>{data && <DataModal result={result} onClose={() => setData(false)} onCsv={csv} />}</AnimatePresence>
    </main>
  );
}
