"use client";

import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "section-brief", label: "Owner brief", icon: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h4" },
  { id: "section-summary", label: "Executive summary", icon: "M4 18V6m5 12v-6m5 6V9m5 9V4" },
  { id: "section-define", label: "Define", description: "Problem and scope" },
  { id: "section-measure", label: "Measure", description: "Baseline metrics" },
  { id: "section-analyze", label: "Analyze", description: "Root causes" },
  { id: "section-improve", label: "Improve", description: "Action plan" },
  { id: "section-control", label: "Control", description: "Monitoring and alerts" },
  { id: "section-next", label: "Next steps", icon: "M5 12h14m-6-6 6 6-6 6" },
];

type Props = { visible?: boolean };

export function DmaicSidebar({ visible = true }: Props) {
  const [active, setActive] = useState("");
  const [sections, setSections] = useState<typeof SECTIONS>([]);

  useEffect(() => {
    if (!visible) return;
    let frame = 0;
    let targets: HTMLElement[] = [];
    function update() {
      frame = 0;
      if (!targets.length) return;
      const line = Math.max(160, window.innerHeight * 0.28);
      const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      let current: HTMLElement | undefined;
      for (const target of targets) {
        if (!end && target.getBoundingClientRect().top > line) break;
        current = target;
      }
      setActive(current?.id ?? "");
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function locate() {
      // The runner first shows placeholder sections. Observe the finished
      // report separately so unavailable phases never appear in the index.
      const report = document.querySelector(".oa-report");
      const found: HTMLElement[] = [];
      const items = SECTIONS.filter(({ id }) => {
        const target = report?.querySelector<HTMLElement>("#" + id);
        if (target) found.push(target);
        return !!target;
      });
      if (found.length === targets.length && found.every((el, i) => targets[i] === el)) return;
      targets = found;
      setSections(items);
      schedule();
    }
    locate();
    const observer = new MutationObserver(locate);
    observer.observe(document.querySelector(".oa-workflow") ?? document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [visible]);

  function jump(id: string) {
    const target = document.getElementById(id);
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
    setActive(id);
  }

  if (!visible || !sections.length) return null;
  return (
    <nav className="oa-report-nav" aria-label="Report sections">
      <label>
        <span>Report sections</span>
        <select value={active} onChange={(e) => jump(e.target.value)}>
          <option value="" disabled>Jump to section</option>
          {sections.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <ol>
        {sections.map(({id, label, description, icon}) => (
          <li key={id}>
            <button type="button" onClick={() => jump(id)} aria-current={active === id ? "location" : undefined}>
              {icon ? (
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d={icon} />
                </svg>
              ) : <span className="oa-phase-letter" aria-hidden="true">{label[0]}</span>}
              <span>{label}{description && <small>{description}</small>}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
