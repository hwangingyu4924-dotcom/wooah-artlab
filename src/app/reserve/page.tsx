import { LiveBookingFormView } from "@/features/single-performance/components/LiveBookingFormView";
import { LivePerformanceShell } from "@/features/single-performance/components/LivePerformanceShell";
import { getLivePerformance } from "@/features/single-performance/live";

export default async function ReservePage() {
  const performance = await getLivePerformance();
  if (!performance) return <p className="p-8">서비스 설정이 필요합니다.</p>;
  return <LivePerformanceShell title={performance.title}><LiveBookingFormView performance={performance} /></LivePerformanceShell>;
}
