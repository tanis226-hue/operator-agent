import { OpsAdvisor } from "@/components/OpsAdvisor";
import { demoFlow } from "@/lib/demoFlow";

export default function HomePage() {
  return <OpsAdvisor flow={demoFlow()} />;
}
