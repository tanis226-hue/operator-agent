"use client";

import { liveAnalysisEnabled } from "@/lib/analysisMode";

import { useState, useEffect, useRef } from "react";
import type { FlowGroup } from "@/lib/demoFlow";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LandingHero } from "@/components/LandingHero";
import { OnboardingWizard } from "@/components/OnboardingWizard";
import { AnalysisRunner } from "@/components/AnalysisRunner";
import { DmaicSidebar } from "@/components/DmaicSidebar";
import { DEMO_INTAKE_BRIEF } from "@/lib/intakeBrief";
import type { IntakeBrief } from "@/lib/intakeBrief";
import { EXAMPLE_CASES } from "@/lib/exampleCases";

type AppStage = "landing" | "onboarding" | "analyzing";

type WizardResult = {
  brief: IntakeBrief;
  processNote: string;
};

const SESSION_STAGE_KEY = liveAnalysisEnabled ? "oa_stage" : "oa_sample_stage";
const SESSION_RESULT_KEY = liveAnalysisEnabled ? "oa_wizard_result" : "oa_sample_result";
const ANALYSIS_SESSION_KEY = liveAnalysisEnabled ? "oa_analysis" : "oa_sample_analysis";

function readSession(): { stage: AppStage; wizardResult: WizardResult | null } {
  try {
    const stage = (sessionStorage.getItem(SESSION_STAGE_KEY) as AppStage | null) ?? "landing";
    const raw = sessionStorage.getItem(SESSION_RESULT_KEY);
    const wizardResult = raw ? (JSON.parse(raw) as WizardResult) : null;
    return { stage, wizardResult };
  } catch {
    return { stage: "landing", wizardResult: null };
  }
}

export function OpsAdvisor({ flow }: { flow: FlowGroup[] }) {
  const [stage, setStage] = useState<AppStage>("landing");
  const [wizardResult, setWizardResult] = useState<WizardResult | null>(null);
  const returnToExamples = useRef(false);
  const [hydrated, setHydrated] = useState(false);

  // Restore from sessionStorage after first render (client-only)
  useEffect(() => {
    const saved = readSession();
    if ((liveAnalysisEnabled && saved.stage === "onboarding") || saved.stage === "analyzing") {
      setWizardResult(liveAnalysisEnabled ? saved.wizardResult : null);
      setStage(saved.stage);
    }
    setHydrated(true);
  }, []);

  // Persist whenever stage or result changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(SESSION_STAGE_KEY, stage);
      if (wizardResult) {
        sessionStorage.setItem(SESSION_RESULT_KEY, JSON.stringify(wizardResult));
      } else {
        sessionStorage.removeItem(SESSION_RESULT_KEY);
      }
    } catch { /* storage full or unavailable */ }
  }, [stage, wizardResult, hydrated]);

  // Scroll to top whenever the stage changes (landing → onboarding → analyzing
  // and back). Without this, a user who scrolled down the landing page lands
  // mid-page in the wizard / results view.
  useEffect(() => {
    if (!hydrated) return;
    if (stage === "landing" && returnToExamples.current) {
      returnToExamples.current = false;
      document.getElementById("cases")?.scrollIntoView({ behavior: "instant" });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [stage, hydrated]);

  function handleWizardComplete(result: WizardResult) {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    setWizardResult(result);
    setStage("analyzing");
  }

  function handleStartOver() {
    try {
      sessionStorage.removeItem(SESSION_STAGE_KEY);
      sessionStorage.removeItem(SESSION_RESULT_KEY);
      sessionStorage.removeItem(ANALYSIS_SESSION_KEY);
    } catch { /* ignore */ }
    setWizardResult(null);
    setStage("landing");
  }

  function openSample() {
    try { sessionStorage.removeItem(ANALYSIS_SESSION_KEY); } catch { /* storage unavailable */ }
    setWizardResult(null);
    setStage("analyzing");
  }

  function handleRestart() {
    try { sessionStorage.removeItem(ANALYSIS_SESSION_KEY); } catch { /* ignore */ }
    setStage("onboarding");
  }


  return (
    <div id="top" className="oa-app min-h-screen bg-canvas">
      <Header
        onLogo={stage !== "landing" ? handleStartOver : undefined}
        intake={stage === "onboarding"}
        showNav={stage === "landing"}
        onStart={liveAnalysisEnabled ? handleRestart : openSample}
      />

      {stage === "landing" && (
        <LandingHero
          flow={flow}
          onDemo={openSample}
          onStart={() => setStage("onboarding")}
          onPreset={(id) => {
            const preset = EXAMPLE_CASES.find((c) => c.id === id);
            if (!liveAnalysisEnabled || !preset) return;
            try { sessionStorage.removeItem(ANALYSIS_SESSION_KEY); } catch { /* ignore */ }
            setWizardResult({ brief: preset.brief, processNote: preset.processNote });
            setStage("analyzing");
          }}
        />
      )}

      {stage === "onboarding" && (
        <main className="oa-intake">
          <OnboardingWizard
            onComplete={handleWizardComplete}
            onBack={() => setStage("landing")}
          />
        </main>
      )}

      {stage === "analyzing" && (
        <>
          <div className="oa-workspace">
            <div className="oa-workflow">
              <DmaicSidebar />
              <main className="min-w-0 flex-1 flex flex-col gap-5">
                <AnalysisRunner
                  brief={DEMO_INTAKE_BRIEF}
                  externalBrief={wizardResult?.brief}
                  externalNote={wizardResult?.processNote}
                  instantDemo={wizardResult === null}
                  onRestart={liveAnalysisEnabled ? handleRestart : undefined}
                  onAnalyzeOwn={!liveAnalysisEnabled ? undefined : () => {
                    try {
                      sessionStorage.removeItem(SESSION_STAGE_KEY);
                      sessionStorage.removeItem(SESSION_RESULT_KEY);
                      sessionStorage.removeItem(ANALYSIS_SESSION_KEY);
                    } catch { /* ignore */ }
                    setWizardResult(null);
                    setStage("onboarding");
                  }}
                />
              </main>
            </div>
            <div className="pb-4 pt-2">
              <button
                type="button"
                onClick={() => {
                  returnToExamples.current = !liveAnalysisEnabled;
                  handleStartOver();
                }}
                className="text-sm font-medium text-ink-muted hover:text-accent"
                style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
              >
                ← {liveAnalysisEnabled ? "Start over" : "Back to examples"}
              </button>
            </div>
          </div>
        </>
      )}

      <Footer muted={stage === "onboarding"} />
    </div>
  );
}
