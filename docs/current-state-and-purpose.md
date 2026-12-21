# OpsAdvisor architecture and data flow

The [public demo](https://opsadvisor.netlify.app/) and a fresh checkout both start in **sample mode**. One interactive lead intake case shows how to connect a business metric to a specific action, an owner and a monitoring plan. The [demo script](demo-script.md) follows the public controls.

## What each mode enables

| Capability | Sample mode | Live mode |
| --- | --- | --- |
| Lead intake | Read the prepared report | Read the report or request a new analysis |
| Onboarding, support and contracts | Expand a read-only example brief | Start from an editable brief |
| New workflow | Paused | Complete the six-step assessment |
| Supporting data | Paused | Add notes, upload a text file, run a database query or retrieve a cloud file |
| Copy, Word download and PDF printing | Available | Available |
| Email report and waitlist | Require Resend | Require Resend |

[The mode switch](../lib/analysisMode.ts) checks for the literal string `true`. The [configuration guide](../README.md#configuration) describes the build and function settings. Resend works independently from the analysis switch.

## How the sample reaches the browser

1. [The homepage](../app/page.tsx) calls [demoFlow](../lib/demoFlow.ts) on the server. It groups the [120 synthetic leads](../data/acquisition_pipeline_cases.csv) by response time and passes aggregate counts to [LandingHero](../components/LandingHero.tsx). Filtering only changes the selected group.
2. [OpsAdvisor](../components/OpsAdvisor.tsx) tracks the active screen and opens the sample through [AnalysisRunner](../components/AnalysisRunner.tsx). The other examples come from [exampleCases](../lib/exampleCases.ts) and expand inline.
3. On first open, [GET /api/demo-result](../app/api/demo-result/route.ts) reads [prepared content](../data/demo_output.json). [loadDemoResult](../lib/demoOutput.ts) combines it with the full sample's [computed metrics](../lib/analyzePipeline.ts). There is no AI job, API key or user data needed for this path.
4. [AnalysisResults](../components/AnalysisResults.tsx) presents the owner brief, executive summary and process improvement sections. [Report navigation](../components/DmaicSidebar.tsx) links to the sections present in that report. The browser stores the displayed sample and stage in tab session storage so a refresh can restore them.

Keep the CSV and prepared report consistent if you replace the fixture. Check the homepage totals, response groups, report metrics and written examples together. The [data specification](data-spec.md) describes the original fields.

## What a report contains

The [TypeScript contract](../lib/outputTypes.ts) defines `GeneratedOutputPayload`. [The output guide](output-contracts.md) describes the individual artifacts.

| Section | Question it helps answer |
| --- | --- |
| Define | Whose workflow is affected, and how would they recognize success? |
| Measure | What is the baseline, and how far is it from the target? |
| Analyze | Where is the bottleneck, and which comparisons support the likely causes? |
| Improve | What change should someone try first, and who owns it? |
| Control | What would trigger a review, and what should happen next? |

The dashboard, alert rules and operating procedure are recommendations for a team to implement. OpsAdvisor does not continuously monitor its systems.

## Live analysis path

With live analysis paused, the [job route](../app/api/run-analysis/route.ts), [database connector](../app/api/db-query/route.ts) and [cloud import](../app/api/cloud-fetch/route.ts) return HTTP 503 before reading the request body. The [background function](../netlify/functions/run-analysis-background.mts) also exits before processing a job. The public site hides assessment and import controls.

When explicitly enabled, a live assessment follows these steps.

1. [OnboardingWizard](../components/OnboardingWizard.tsx) collects the sector, team size, process and details. The user reviews a draft brief, adds optional supporting data and reviews the inputs before selecting **Run analysis**. The [privacy notice](../components/DataPrivacyDisclaimer.tsx) appears above data entry.
2. The browser sends the brief and process notes to `POST /api/run-analysis`. The server saves the job and returns a job ID. The browser polls [GET /api/analysis-status](../app/api/analysis-status/route.ts) with this ID for progress, completion or failure.
3. On Netlify, a background function reads the job and writes progress and results through Netlify Blobs. Outside Netlify, the [job store](../lib/jobStore.ts) uses process memory and the route runs the work in process. A restart can discard local jobs.
4. A live rerun of the lead case uses the [lead pipeline](../lib/pipelinePhases.ts), computed statistics and [sample process note](../data/process_note.md). Custom assessments use the [general pipeline](../lib/generalPipeline.ts) with the brief and supporting text. These pipelines send content to Anthropic. A live report may differ from the prepared sample.

## Exports and privacy

Copy and Word export run in the browser. Choosing PDF opens a printable version, and the browser handles saving it. These actions require no Resend configuration.

[Report email](../app/api/email-report/route.ts) sends the requested report through Resend. Depending on configuration, the service may add the address to an audience and notify the owner with the address, business and workflow. The [waitlist route](../app/api/waitlist/route.ts) can add a contact and notify the owner. After a successful response, [the waitlist form](../components/NextStepsCTA.tsx) also records the address and time in browser local storage.

Sample and live workflows use separate session storage keys. A completed brief and report may remain available in the same tab. Closing that tab does not erase waitlist entries or server-side records. In live deployments, review the [privacy policy](https://opsadvisor.netlify.app/privacy) and remove sensitive information before submitting data.
