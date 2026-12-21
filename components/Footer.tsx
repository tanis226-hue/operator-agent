import { MODEL_LABEL } from "@/lib/workflow";
import { Mark } from "./Mark";

export function Footer({ muted }: { muted?: boolean } = {}) {
  return (
    <footer className="oa-footer">
      <div className="oa-width">
        {!muted && <div className="oa-logo"><Mark/>OpsAdvisor</div>}
        <p>Built by <a href="https://zldagroup.com/about" target="_blank" rel="noopener noreferrer">David Tanis</a> for the{" "}
          <a href="https://www.anthropic.com" target="_blank" rel="noopener noreferrer">Anthropic</a> hackathon with {MODEL_LABEL}.</p>
        <a href="/privacy">Privacy policy</a>
      </div>
    </footer>
  );
}
