# OpsAdvisor

[Try the interactive sample](https://opsadvisor.netlify.app/) · [Three-minute walkthrough](docs/demo-script.md) · [Privacy policy](https://opsadvisor.netlify.app/privacy)

Which leads are slipping through the cracks? OpsAdvisor follows 120 fictional sales leads from first contact to a booked meeting. Compare response times, inspect the team's follow-up process and see which change the report recommends first.

**The public site runs in sample mode.** You can explore the report and three example briefs without an account. Live assessments and data imports are paused.

![The OpsAdvisor owner brief shows three actions, their timing and the value of stalled deals in the sample pipeline.](docs/sample-report.png)

## Explore the report

1. On the homepage, switch between **Within 4h** and **Over 24h**. In the first group, 25 of 38 leads booked a meeting (65.8%). In the second, 3 of 19 booked (15.8%).
2. Select **View sample report** for the full 120-lead case. The **Owner brief** starts with a concrete recommendation to flag leads that go four hours without a response.
3. Use **Measure** and **Analyze** to check the evidence. **Improve** and **Control** lay out a procedure, ownership and alert thresholds. The report describes what the team could monitor. It does not run a CRM or send those alerts.
4. Choose **Copy** for plain text or **Save** for a Word document or the print dialog, where you can save a PDF. The sample also offers email delivery and a waitlist for live assessments.

Under **Explore examples**, expand **New hire onboarding**, **Support tickets** or **Contract approvals** to read the problem and success measure for each team. Lead intake is the only complete sample report.

## Run locally

The sample works without API keys or a database. Use Node.js and npm from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000/) and select **View sample report**. Use `npm run typecheck` for TypeScript and `npm run build` followed by `npm start` to check a production build.

## How it works

The Next.js homepage calculates its chart from the [sample CSV](data/acquisition_pipeline_cases.csv). The [sample endpoint](app/api/demo-result/route.ts) combines metrics computed from those records with [prepared report content](data/demo_output.json). Opening the report requires no model call. A homepage filter changes only the chart.

The optional live workflow uses Claude to build a report from a brief and supporting material. Both modes use the same [report structure](lib/outputTypes.ts) and [results view](components/AnalysisResults.tsx). See the [architecture and data flow](docs/current-state-and-purpose.md) for the job lifecycle, storage and export paths.

## Configuration

### Live assessments

The default is off. Keep the switch unset to reproduce the public site. For a separate environment where live analysis is intended, set these values in an untracked `.env.local` before starting the server.

```dotenv
NEXT_PUBLIC_OPSADVISOR_LIVE_ANALYSIS=true
ANTHROPIC_API_KEY=<your server-side key>
```

On Netlify, set the public switch in both **Builds** and **Functions** for the target context. Set the secret `ANTHROPIC_API_KEY` in **Functions** only. Only the exact value `true` enables analysis. Redeploy after changing the switch. To pause, unset it in both scopes and redeploy.

### Email and waitlist

These services operate independently of the live analysis switch. Copy and download work without email configuration.

| Server setting | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Enables report delivery and waitlist requests through Resend. |
| `RESEND_FROM_EMAIL` | Sender address. Use a verified sender for delivery to public recipients. |
| `RESEND_AUDIENCE_ID` | Adds subscribers and report requesters to a configured audience. |
| `OWNER_EMAIL` | Receives notifications of signups and report requests, and serves as the reply address. |

Configure at least one of the audience or owner settings to capture waitlist requests outside the visitor's browser. The [report email template](app/api/email-report/route.ts) includes an optional personal note when both `SENDER_NAME` and `SENDER_EMAIL` are configured. Other `SENDER_*` variables customize the signature, links and note.

## What gets stored

- **Sample report.** The browser uses session storage to reopen the report in the same tab. The public sample uses synthetic data.
- **Email and waitlist.** These actions send information to Resend. A successful waitlist signup also saves the address and signup time in the browser's local storage. Report request notifications can include the business and workflow names.
- **Live mode.** Submitted briefs and supporting data go to Anthropic. The Netlify deployment uses Netlify Blobs for job inputs, progress and results. Closing a tab or starting over does not delete server records. Remove sensitive details before using a live deployment.

See the [privacy policy](https://opsadvisor.netlify.app/privacy) for details.

## Project background

David Tanis built OpsAdvisor for Anthropic's *Built with Opus 4.7* hackathon. The repository retains the original name `operator-agent`. The [MVP plan](docs/mvp-spec.md), [design brief](docs/ui-spec.md) and [build sequence](docs/claude-code-build-plan.md) record the early design. The [data specification](docs/data-spec.md), [prompting guide](docs/prompting-spec.md) and [output contracts](docs/output-contracts.md) describe the underlying workflow.
