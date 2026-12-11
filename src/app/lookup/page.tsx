import { LiveLookupView } from "@/features/single-performance/components/LiveLookupView";
import { LivePerformanceShell } from "@/features/single-performance/components/LivePerformanceShell";
import { getLivePerformance } from "@/features/single-performance/live";

export const dynamic = "force-dynamic";

export default async function LookupPage() {
  const performance = await getLivePerformance();
  return <LivePerformanceShell title={performance?.title ?? "WOOAH ART LAB #1"}><LiveLookupView /></LivePerformanceShell>;
}
