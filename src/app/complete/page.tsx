import Link from "next/link";
import type { Route } from "next";
import { CopyAccountButton } from "@/features/single-performance/components/CopyAccountButton";
import { LivePerformanceShell } from "@/features/single-performance/components/LivePerformanceShell";
import { getLivePerformance, getLiveReservationReceipt } from "@/features/single-performance/live";

export const dynamic = "force-dynamic";

export default async function CompletePage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const [{ id }, performance] = await Promise.all([searchParams, getLivePerformance()]);
  const receipt = id ? await getLiveReservationReceipt(id) : null;
  return (
    <LivePerformanceShell title={performance?.title ?? "WOOAH ART LAB #1"}>
      <div className="mx-auto max-w-2xl space-y-6">
        <header><p className="text-xs font-bold tracking-[0.2em] text-[var(--spb-accent)]">BOOKING RECEIVED</p><h1 className="mt-3 text-3xl font-black">예매 신청이 접수되었습니다.</h1><p className="mt-3 text-sm leading-6" style={{ color: "var(--spb-text-secondary)" }}>현재 상태는 입금 대기입니다. 관리자 입금 확인 후 예매가 확정됩니다.</p></header>
        {receipt ? <>
          <section className="border-y py-5" style={{ borderColor: "var(--spb-border)" }}><dl className="space-y-3 text-sm"><div className="flex justify-between gap-4"><dt>회차</dt><dd className="font-semibold">{receipt.sessionLabel}</dd></div><div className="flex justify-between gap-4"><dt>인원</dt><dd>{receipt.quantity}명</dd></div><div className="flex justify-between gap-4 font-bold"><dt>입금 금액</dt><dd>{receipt.totalPrice.toLocaleString("ko-KR")}원</dd></div><div className="flex justify-between gap-4"><dt>입금자명</dt><dd>{receipt.depositorName}</dd></div></dl></section>
          <section className="space-y-3 bg-[var(--spb-bg-subtle)] p-5 text-sm"><h2 className="font-bold">입금 계좌</h2><p>{receipt.bankName} · {receipt.accountNumber} · {receipt.accountHolder}</p><CopyAccountButton value={receipt.accountNumber} /><p className="leading-6" style={{ color: "var(--spb-text-secondary)" }}>입금 기한: {receipt.depositDeadlineAt ? new Date(receipt.depositDeadlineAt).toLocaleString("ko-KR") : "관리자 안내"}</p></section>
        </> : <p className="border p-5 text-sm" style={{ borderColor: "var(--spb-border)" }}>예매 접수 정보가 없거나 만료되었습니다. 예매 조회에서 확인해주세요.</p>}
        <div className="flex flex-col gap-3 sm:flex-row"><Link className="flex min-h-12 flex-1 items-center justify-center bg-[var(--spb-accent)] px-5 text-sm font-bold !text-white" href={"/lookup" as Route}>예매 조회</Link><Link className="flex min-h-12 flex-1 items-center justify-center border px-5 text-sm font-semibold" href="/">공연 메인</Link></div>
      </div>
    </LivePerformanceShell>
  );
}
