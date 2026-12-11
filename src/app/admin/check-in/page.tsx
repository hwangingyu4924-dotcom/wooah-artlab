import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckInScanner } from "@/features/checkin/components/check-in-scanner";
import { undoTicketCheckIn } from "@/features/checkin/actions";
import { requireOrganizer } from "@/lib/auth/session";
import { getSql } from "@/lib/db/client";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AdminCheckInPage() {
  const organizer = await requireOrganizer();
  const sql = getSql();
  const events = await sql`SELECT e.id,e.title FROM events e WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG} AND e.organizer_id=${organizer.organizerId} LIMIT 1`;
  if (!events[0]) notFound();
  const event = events[0];
  const [stats, logs] = await Promise.all([
    sql`SELECT COUNT(*) FILTER(WHERE rt.checked_in_at IS NULL)::int remaining,COUNT(*) FILTER(WHERE rt.checked_in_at IS NOT NULL)::int checked_in FROM reservation_tickets rt JOIN reservations r ON r.id=rt.reservation_id WHERE r.event_id=${event.id} AND r.status IN ('CONFIRMED','CHECKED_IN')`,
    sql`SELECT rt.id ticket_id,r.reserver_name,r.reserver_phone,rt.ticket_number,rt.checked_in_at,ps.label FROM reservation_tickets rt JOIN reservations r ON r.id=rt.reservation_id JOIN performance_sessions ps ON ps.id=r.session_id WHERE r.event_id=${event.id} AND rt.checked_in_at IS NOT NULL ORDER BY rt.checked_in_at DESC LIMIT 30`,
  ]);
  return <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="ha-kicker">극단 우아 · WOOAH ART LAB #1</p><h1 className="ha-title mt-1 text-3xl">입장 관리</h1><p className="mt-2 text-sm text-[#5f5a54]">《{String(event.title)}》</p></div><Link className="ha-button-secondary px-4 py-2 text-sm" href="/admin">대시보드</Link></div><div className="mt-6 grid grid-cols-2 gap-3"><div className="border border-[#B8AE9E] bg-[#FBF7F0] p-4"><p className="text-xs text-[#5F5A54]">입장 완료</p><p className="mt-2 text-2xl font-bold">{Number(stats[0].checked_in)}명</p></div><div className="border border-[#B8AE9E] bg-[#FBF7F0] p-4"><p className="text-xs text-[#5F5A54]">입장 대기</p><p className="mt-2 text-2xl font-bold">{Number(stats[0].remaining)}명</p></div></div><div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1fr]"><section><h2 className="ha-title text-xl">입장 처리</h2><p className="my-3 text-sm leading-6 text-[#5F5A54]">확정된 예매의 QR을 스캔해 입장 처리합니다. 동일 티켓은 중복 입장할 수 없습니다.</p><CheckInScanner eventId={String(event.id)} /></section><section><h2 className="ha-title text-xl">최근 입장 명단</h2><div className="mt-4 space-y-2">{logs.map((row)=><div className="border-b border-[#B8AE9E] p-3 text-sm" key={String(row.ticket_id)}><div className="flex justify-between gap-3"><span className="font-semibold">{String(row.reserver_name)} · {String(row.label)}</span><span className="text-[#5F5A54]">{new Date(String(row.checked_in_at)).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</span></div><p className="mt-1 text-[#5F5A54]">{String(row.reserver_phone)} · 티켓 {Number(row.ticket_number)}</p><form action={undoTicketCheckIn} className="mt-2 text-right"><input name="eventId" type="hidden" value={String(event.id)}/><input name="ticketId" type="hidden" value={String(row.ticket_id)}/><button className="text-xs text-[#D81414]">입장 처리 취소</button></form></div>)}{!logs.length ? <p className="border border-dashed border-[#B8AE9E] p-5 text-sm text-[#5F5A54]">아직 입장 처리 기록이 없습니다.</p> : null}</div></section></div></main>;
}
