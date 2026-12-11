import { PerformanceMainView } from "@/features/single-performance/components/PerformanceMainView";
import { LivePerformanceShell } from "@/features/single-performance/components/LivePerformanceShell";
import { getLivePerformance } from "@/features/single-performance/live";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const performance = await getLivePerformance();
  if (!performance) return <SetupRequired />;
  return <LivePerformanceShell title={performance.title}><PerformanceMainView bookingBasePath="" performance={performance} /></LivePerformanceShell>;
}

function SetupRequired() {
  return <main className="flex min-h-screen items-center justify-center bg-[var(--paper)] px-6 text-[var(--ink)]"><section className="max-w-lg border border-[var(--line)] bg-[var(--paper-raised)] p-7"><p className="text-xs font-bold tracking-[0.2em] text-[var(--accent)]">WOOAH ART LAB #1</p><h1 className="mt-3 text-2xl font-black">서비스 준비 중입니다.</h1><p className="mt-3 text-sm leading-7 text-[var(--muted)]">공연 설정 또는 데이터베이스 연결이 아직 완료되지 않았습니다. 운영자가 초기 설정을 마치면 예매 페이지가 열립니다.</p></section></main>;
}
