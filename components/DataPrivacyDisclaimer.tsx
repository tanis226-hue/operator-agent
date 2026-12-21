"use client";

export function DataPrivacyDisclaimer() {
  return (
    <aside aria-label="Data privacy" className="intake-privacy">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5ZM9 12l2 2 4-5" />
      </svg>
      <p>
        <strong>Data privacy</strong>
        Remove sensitive details before submitting. Live analysis sends your brief and supporting data to Anthropic. OpsAdvisor saves progress in this tab and stores submitted jobs on the server.{" "}
        <a href="/privacy" target="_blank" rel="noopener noreferrer">
          Privacy policy <span aria-hidden="true">↗</span>
        </a>
      </p>
    </aside>
  );
}
