"use client";

import { liveAnalysisEnabled } from "@/lib/analysisMode";

import { useEffect, useState, useRef } from "react";
import { Mark } from "./Mark";

type Props = { onLogo?: () => void; showNav?: boolean; intake?: boolean; onStart?: () => void };

export function Header({ onLogo, showNav, intake, onStart }: Props = {}) {
  const [menu, setMenu] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (!menu) return;
    firstLink.current?.focus();
    // Safari may blur the previous link before the tapped link gets its click.
    function dismissOutside(event: PointerEvent | FocusEvent) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setMenu(false);
    }
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
    };
  }, [menu]);
  const identity = <><Mark/>OpsAdvisor</>;
  return (
    <header ref={header} className="oa-header" onKeyDown={event => {
      if (menu && event.key === "Escape") { setMenu(false); toggle.current?.focus(); }
    }}>
      <div className="oa-width oa-topline">
        {onLogo ? <button onClick={onLogo} className="oa-logo" type="button" aria-label="OpsAdvisor home">{identity}</button>
          : <a className="oa-logo" href={showNav ? "#top" : "/"} onClick={() => setMenu(false)}>{identity}</a>}
        {showNav && (
          <nav aria-label="Main navigation" id="oa-menu" className="oa-nav" data-open={menu} onClick={() => setMenu(false)}>
            <a ref={firstLink} href="#process">How it works</a>
            <a href="#cases">Examples</a>
            <a href="/privacy">Privacy</a>
          </nav>
        )}
        {showNav && onStart ? <>
          <button className="oa-button oa-small" type="button" onClick={() => { setMenu(false); onStart(); }}>
            {liveAnalysisEnabled ? "Start assessment" : "Sample report"}
          </button>
          <button type="button" ref={toggle} className="oa-menu-toggle" aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu} aria-controls="oa-menu" onClick={() => setMenu(!menu)}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d={menu ? "M5 5l14 14M19 5 5 19" : "M3 7h18M3 12h18M3 17h18"}/>
            </svg>
          </button>
        </> : intake ? <a href="/privacy" target="_blank" rel="noopener noreferrer" className="oa-exit">Privacy policy <span aria-hidden="true">↗</span></a>
          : onLogo ? <button type="button" onClick={onLogo} className="oa-exit">Back to home</button>
          : <a href="/" className="oa-exit">Back to home</a>}
      </div>
    </header>
  );
}
