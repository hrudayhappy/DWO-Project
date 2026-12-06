"use client";
// Data and formulas: for each framework, how the scores become the result (four steps), and
// every measure with its data and score. Click a measure for its scale and why it is measured.
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ChevronDown, FileSpreadsheet, X } from "lucide-react";
import { LENSES } from "./theory";
import { WHY, scoreFlow, ruleChecks, sourceLabel } from "./explain";

function Measures({ fw, result }) {
  const [open, setOpen] = useState(null);
  const F = result.frameworks[fw];
  const lens = LENSES.find((l) => l.fw === fw);
  return (
    <table className="dm-table">
      <thead><tr><th>Measure</th><th>Data for this company</th><th className="r">Score</th></tr></thead>
      <tbody>
        {lens.groups.map((g) => (
          <Group key={g.title} title={lens.groups.length > 1 ? g.title : null}>
            {g.items.map((it) => {
              const ind = F.indicators.find((i) => i.id === it.id);
              if (!ind) return null;
              const on = open === ind.id;
              const src = [...new Set(ind.evidence.map(sourceLabel))];
              return (
                <Row key={ind.id} on={on} onClick={() => setOpen(on ? null : ind.id)} ind={ind}>
                  <p><span>Why</span>{WHY[ind.id]}</p>
                  <p><span>Scale</span>{ind.rule}</p>
                  {src.length > 0 && <p><span>Sources</span>{src.slice(0, 4).join("; ")}{src.length > 4 ? ` and ${src.length - 4} more` : ""}</p>}
                </Row>
              );
            })}
          </Group>
        ))}
      </tbody>
    </table>
  );
}
function Group({ title, children }) {
  return <>{title && <tr className="grp"><td colSpan={3}>{title}</td></tr>}{children}</>;
}
function Row({ ind, on, onClick, children }) {
  return (
    <>
      <tr className={`m ${on ? "on" : ""}`} onClick={onClick}>
        <td><button type="button" aria-expanded={on}><ChevronDown size={13} aria-hidden="true" /><b>{ind.id}</b>{ind.name}</button></td>
        <td>{ind.value || <span className="muted">{/^Not applicable/.test(ind.note || "") ? "Not applicable" : "No evidence; left out"}</span>}</td>
        <td className="r">{ind.score ?? <span className="muted">–</span>}</td>
      </tr>
      {on && <tr className="more"><td colSpan={3}>{children}</td></tr>}
    </>
  );
}

function Verdict({ result }) {
  const rules = ruleChecks(result);
  const word = { raised: "Raised", clear: "Not raised", untested: "Not tested" };
  return (
    <>
      <p className="dm-lead">Six fixed rules compare pairs of results. Any rule that holds is a misfit. With none raised, the company fits only if all four frameworks had enough evidence.</p>
      <table className="dm-table rules">
        <thead><tr><th>Rule</th><th>Condition</th><th>This company</th><th>Result</th></tr></thead>
        <tbody>
          {rules.map((r) => (
            <tr key={r.id} className={r.status}>
              <td><b>{r.flag}</b><small>{r.pair.map((p) => LENSES.find((l) => l.fw === p).short).join(" and ")}</small></td>
              <td>{r.condition}</td>
              <td>{r.status === "untested" ? <span className="muted">{r.why.replace("Not tested: ", "")}</span> : r.values}</td>
              <td><span className={`dm-st ${r.status}`}>{word[r.status]}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="dm-conf">
        <b>How confidence is set</b>
        <p>A measure is high confidence when two or more sources agree, medium with one source, and low when sources conflict or it rests on inference. A framework is reported only when at least 60% of its measures are medium or high, and it takes the confidence of its weakest measure. A misfit takes the lower confidence of the two results it compares.</p>
      </div>
    </>
  );
}

export default function DataModal({ result, onClose, onCsv }) {
  const [tab, setTab] = useState("F1");
  const reduce = useReducedMotion();
  const box = useRef(null);
  useEffect(() => {
    const key = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    box.current?.focus();
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [onClose]);
  const lens = LENSES.find((l) => l.fw === tab);
  const flow = tab !== "V" ? scoreFlow(tab, result) : null;
  return (
    <motion.div className="dm-overlay" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div ref={box} tabIndex={-1} className="dm" role="dialog" aria-modal="true" aria-labelledby="dm-h" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10, transition: { duration: 0.15 } }} transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}>
        <header className="dm-head">
          <div><h2 id="dm-h">Data and formulas</h2><p>Each measure, its data and score, and how the scores become each result.</p></div>
          <button type="button" className="lx-ghost" onClick={onCsv}><FileSpreadsheet size={14} aria-hidden="true" />Download the dataset</button>
          <button type="button" className="dm-x" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <nav className="dm-tabs" role="tablist" aria-label="Sections">
          {LENSES.map((l, i) => (
            <button key={l.fw} type="button" role="tab" aria-selected={tab === l.fw} className={tab === l.fw ? "on" : ""} style={{ "--c": l.color }} onClick={() => setTab(l.fw)}><span className="n">{i + 1}</span>{l.short}</button>
          ))}
          <button type="button" role="tab" aria-selected={tab === "V"} className={tab === "V" ? "on" : ""} onClick={() => setTab("V")}>The verdict</button>
        </nav>
        <div className="dm-body" style={lens ? { "--c": lens.color } : undefined}>
          {tab === "V" ? <Verdict result={result} /> : (
            <>
              <h3>{lens.name}<span>{lens.basis}</span></h3>
              <ol className="dm-flow">
                {flow.map((s, i) => (
                  <li key={s.k} className={i === flow.length - 1 ? "res" : ""}>
                    <span className="k">{s.k}</span><b>{s.v}</b><span className="s">{s.s}</span>
                    {i < flow.length - 1 && <ArrowRight className="arr" size={16} aria-hidden="true" />}
                  </li>
                ))}
              </ol>
              <Measures fw={tab} result={result} />
              <p className="dm-hint">Select a measure to see why it is measured, its scale and its sources.</p>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
