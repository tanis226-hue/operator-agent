"use client";

import { Fragment, useState } from "react";
import { liveAnalysisEnabled } from "@/lib/analysisMode";
import { EXAMPLE_CASES } from "@/lib/exampleCases";
import type { FlowGroup } from "@/lib/demoFlow";

type Props = {
  onStart: () => void;
  onDemo: () => void;
  onPreset: (id: string) => void;
  flow: FlowGroup[];
};

const cases = [
  { id: "demo", title: "Lead intake", team: "Professional services", metric: "Meeting conversion", baseline: "44.2%", target: "55%", icon: "M3 5h18l-7 8v6l-4 2v-8z" },
  { id: "onboarding", title: "New hire onboarding", team: "Vertex Group", metric: "Time to readiness", baseline: "38 days", target: "21 days", icon: "M14 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2 M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M18 6v7m-3.5-3.5h7" },
  { id: "support", title: "Support tickets", team: "Clearline Software", metric: "Customer satisfaction", baseline: "3.3 / 5", target: "4.2 / 5", icon: "M3 13v-2a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-4 M3 11h4v6H5a2 2 0 0 1-2-2z M21 11h-4v6h3" },
  { id: "contracts", title: "Contract approvals", team: "Fortis Capital Partners", metric: "Approval time", baseline: "47 days", target: "14 days", icon: "M14 2H5v20h14V7z M14 2v6h5M9 15l2 2 4-5" },
];

const steps = [
  { title: "Define the workflow", body: "Start with a process, a measurable goal and the point where the team runs into trouble.", icon: "M4 5h16M4 12h16M4 19h16M7 3v4m9 3v4m-6 3v4" },
  { title: "Trace the bottleneck", body: "OpsAdvisor compares records with process notes to identify and rank likely causes.", icon: "M3 18V6M3 18h15M6 13l4-5 3 3 5-6M17 12a4 4 0 1 0 0 8 4 4 0 1 0 0-8m3 7 3 3" },
  { title: "Get an action plan", body: "See what to change first, who should own it and which metrics will show if it works.", icon: "M9 4H5v17h14V4h-4M9 2h6v4H9zM8.5 13l2.5 2.5 5-5" },
];

function Icon({ path, size = 20 }: { path: string; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>;
}

const branches = [
  { key: "booked", name: "Booked", color: "#57e6c6" },
  { key: "stalled", name: "Stalled", color: "#81adff" },
  { key: "lost", name: "Lost", color: "#ff997d" },
] as const;

function Ribbons({ values }: { values: FlowGroup }) {
  const weights = branches.map(b => values.total ? values[b.key] / values.total * 90 : 0);
  return <svg className="oa-ribbons" viewBox="0 0 280 204" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      {branches.map(({ key, color }) => <linearGradient key={key} id={"flow-" + key}>
        <stop stopColor="#6795ff" stopOpacity=".57"/><stop offset="1" stopColor={color} stopOpacity=".95"/>
      </linearGradient>)}
    </defs>
    {branches.map(({ key, color }, i) => {
      const y = 57 + weights.slice(0, i).reduce((sum, n) => sum + n, 0);
      const end = 34 + i * 68 - weights[i] / 2;
      const line = (dy: number) => `M6 ${y + dy} C125 ${y + dy} 154 ${end + dy} 274 ${end + dy}`;
      if (!weights[i]) return null;
      return <g key={key}>
        <path d={line(weights[i] / 2)} stroke={"url(#flow-" + key + ")"} strokeWidth={weights[i]} fill="none"/>
        {Array.from({ length: 7 }, (_, k) => <path key={k} d={line(weights[i] * (k + 1) / 8)} fill="none" stroke="#fff" opacity=".17" strokeWidth=".7"/>)}
        <path className="oa-current" d={line(weights[i] * .5)} fill="none" stroke="white" opacity=".85" strokeWidth="1.35" strokeDasharray="4 98" strokeLinecap="round"/>
        <rect x="271" width="7" rx="2" y={end} height={weights[i]} fill={color}/>
      </g>;
    })}
    <rect x="2" width="7" rx="2" y="57" height="90" fill="#9cbdff"/>
  </svg>;
}

function WorkflowPreview({ flow, onDemo }: Pick<Props, "flow" | "onDemo">) {
  const [selected, select] = useState(0);
  const group = flow[selected];
  const rate = group.total ? (100 * group.booked / group.total).toFixed(1) : "0";
  return (
    <section className="oa-sample" aria-label="Interactive sample of lead intake">
      <div className="oa-sample-heading">
        <h2>Lead intake</h2>
        <span>Sample data</span>
      </div>
      <div className="oa-flow" aria-live="polite" aria-atomic="true">
        <div className="oa-input-count"><b>{group.total}</b><span>Leads</span></div>
        <Ribbons values={group}/>
        <div className="oa-outputs">
          {branches.map(b => <div key={b.key}>
            <b style={{ color: b.color }}>{group[b.key]}</b> <span>{b.name}</span>
          </div>)}
        </div>
      </div>
      <div className="oa-time-filter">
        <div id="response-label">First response</div>
        <div role="group" aria-labelledby="response-label" className="oa-filters">
          {flow.map((f, i) => <button key={f.label} type="button" aria-pressed={i === selected} onClick={() => select(i)}>{f.label}</button>)}
        </div>
      </div>
      <div className="oa-sample-foot">
        <p aria-live="polite"><strong>{rate}%</strong> booked a meeting</p>
        <button type="button" onClick={onDemo}>Full report <Icon size={15} path="M6 18 18 6M6 6h12v12"/></button>
      </div>
    </section>
  );
}

export function LandingHero({ flow, onStart, onDemo, onPreset }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeCase = EXAMPLE_CASES.find(c => c.id === activeId);
  return (
    <main className="oa-home">
      <div className="oa-width oa-hero">
        <div className="oa-intro">
          <h1>Find where work <span>gets stuck.</span></h1>
          <p>{liveAnalysisEnabled
            ? "Turn a workflow, a few notes and your data into a clear plan for what to fix first and how to measure progress."
            : "Follow 120 sample leads from first contact to a booked meeting. See where deals stall and what the team can change."}</p>
          <div className="oa-actions">
            {liveAnalysisEnabled ? <>
            <button type="button" onClick={onStart} className="oa-button">Start assessment <Icon path="M4 12h16m-6-6 6 6-6 6" size={18}/></button>
            <button type="button" onClick={onDemo} className="oa-button oa-outline"><Icon path="M6 3h8l5 5v13H5V3zM14 3v6h5M9 13h6M9 17h4" size={18}/>View sample report</button>
            </> : <>
              <button type="button" onClick={onDemo} className="oa-button">View sample report <Icon path="M4 12h16m-6-6 6 6-6 6" size={18}/></button>
              <a className="oa-button oa-outline" href="#cases">Explore examples</a>
            </>}
          </div>
          <div className="oa-meta"><Icon size={16} path="M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2"/>{liveAnalysisEnabled ? "About 3 minutes to set up" : "Live assessments paused"}<span/>No account needed</div>
        </div>
        <WorkflowPreview flow={flow} onDemo={onDemo}/>
      </div>
      <section className="oa-steps" id="process">
        <div className="oa-width">
          <h2>How it works</h2>
          <ol>{steps.map(step => <li key={step.title}><div className="oa-step-icon"><Icon path={step.icon} size={22}/></div>
            <div><h3>{step.title}</h3><p>{step.body}</p></div>
          </li>)}</ol>
        </div>
      </section>
      <section className="oa-width oa-cases" id="cases">
        <h2>Explore a workflow</h2>
        <p>{liveAnalysisEnabled ? "Open the completed sample report or start with a brief you can edit." : "Open the lead intake report or read a sample brief from another team."}</p>
        <div className="oa-examples">
          {cases.map(c => <Fragment key={c.id}>
            <button type="button" aria-expanded={!liveAnalysisEnabled && c.id !== "demo" ? activeId === c.id : undefined}
              onClick={() => {
                if (c.id === "demo") onDemo();
                else if (liveAnalysisEnabled) onPreset(c.id);
                else setActiveId(activeId === c.id ? null : c.id);
              }}>
            <span className="oa-case-icon"><Icon path={c.icon}/></span>
            <span className="oa-case-title"><strong>{c.title}</strong><small>{c.team}</small></span>
            <span className="oa-case-metric">{c.metric}</span>
            <span className="oa-case-amount">{c.baseline}<small>Target {c.target}</small></span>
            <span className="oa-case-action">{c.id === "demo" ? "View report" : liveAnalysisEnabled ? "Use brief" : activeId === c.id ? "Hide brief" : "View brief"}<Icon size={17} path={liveAnalysisEnabled || c.id === "demo" ? "M4 12h16m-6-6 6 6-6 6" : activeId === c.id ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"}/></span>
            </button>
            {activeCase?.id === c.id && <div className="oa-brief-preview">
              <div><strong>Problem</strong><p>{activeCase.brief.painPoint}</p></div>
              <div><strong>Success measure</strong><p>{activeCase.brief.successMetric}</p></div>
            </div>}
          </Fragment>)}
        </div>
      </section>
    </main>
  );
}
