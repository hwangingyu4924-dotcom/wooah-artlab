import { LiveBookingFormView } from "@/features/single-performance/components/LiveBookingFormView";
import { LivePerformanceShell } from "@/features/single-performance/components/LivePerformanceShell";
import { getLivePerformanceResult } from "@/features/single-performance/live";

export const dynamic = "force-dynamic";

export default async function ReservePage() {
  const result = await getLivePerformanceResult();
  if (result.status === "error") return <p className="min-h-screen bg-[var(--paper)] p-8 text-[var(--ink)]">공연 정보를 잠시 불러오지 못했습니다. 잠시 후 다시 시도해주세요.</p>;
  if (result.status === "not_found") return <p className="min-h-screen bg-[var(--paper)] p-8 text-[var(--ink)]">공연 예매 서비스가 아직 준비 중입니다.</p>;
  const performance = result.performance;
  return <LivePerformanceShell title={performance.title}><LiveBookingFormView performance={performance} /></LivePerformanceShell>;
}
