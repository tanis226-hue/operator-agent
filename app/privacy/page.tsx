import { liveAnalysisEnabled } from "@/lib/analysisMode";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export const metadata = {
  title: "Privacy policy | OpsAdvisor",
  description: "How OpsAdvisor processes workflow data, reports and contact information.",
};

const sections = [
  {
    title: "What you submit",
    copy: "OpsAdvisor uses your workflow brief, notes and supporting data to identify bottlenecks and recommend improvements. Live analysis sends this information to Anthropic for processing with Claude. The sample report uses example data and opens without a live analysis.",
  },
  {
    title: "Files and databases",
    copy: "If you connect a database, OpsAdvisor uses the connection details to run your query. A cloud file link lets OpsAdvisor retrieve the file contents. Review the results before adding them to a brief. Use a read-only database account and remove personal details, passwords and other sensitive information from your inputs.",
  },
  {
    title: "Where your work is saved",
    copy: "This tab uses browser session storage to restore your progress, submitted brief and report after a refresh. The server also stores job inputs, progress and results to run the analysis in the background. The Netlify deployment uses Netlify Blobs for this storage. Closing the tab or starting over does not delete server records.",
  },
  {
    title: "Email and the waitlist",
    copy: "If you request a report by email or join the waitlist, OpsAdvisor uses Resend to handle your request. Your address may be added to a contact list and shared with the site owner. Report notifications to the owner can include your business and workflow names. A successful waitlist signup also saves your email address and signup time in this browser’s local storage.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <Header />
      <main className="oa-privacy">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-4xl font-semibold tracking-tight mb-2">Privacy policy</h1>
          <p className="text-sm text-ink-muted mb-8">Updated December 20, 2026</p>
          {!liveAnalysisEnabled && <p className="mb-6 text-ink-2">Live analysis and data imports are paused. The examples use sample data. You can still download or email the sample report and join the waitlist.</p>}
          {sections.map(({ title, copy }) => (
            <section key={title} className="border-t border-line py-6">
              <h2 className="text-xl font-semibold tracking-tight mb-2">{title}</h2>
              <p className="text-ink-2 leading-relaxed">{copy}</p>
            </section>
          ))}
          <p className="border-t border-line pt-6 text-ink-2">
            For questions about your information, contact{" "}
            <a className="text-accent underline underline-offset-4" href="https://zldagroup.com/about">David Tanis</a>.
          </p>
        </div>
      </main>
      <Footer muted />
    </div>
  );
}
