import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { confirmReservation } from "@/features/reservations/actions";
import { OrganizerReservationAction, type ReservationHistoryItem } from "./OrganizerReservationAction";
import { requireOrganizer } from "@/lib/auth/session";
import { getSql } from "@/lib/db/client";
import { env } from "@/lib/env";
import { normalizeSessionNumber } from "../admin-query";

const labels: Record<string, string> = { PENDING_PAYMENT: "입금 대기", CONFIRMED: "예매 확정", CHECKED_IN: "입장 완료", CANCELLED: "취소", WAITLISTED: "대기" };

export async function SinglePerformanceReservationsPage({ defaultStatus = "", title = "예매 관리", sessionNumber = "", searchQuery = "", statusFilter = "", basePath = "/admin/reservations" }: { defaultStatus?: string; title?: string; sessionNumber?: string; searchQuery?: string; statusFilter?: string; basePath?: "/admin/reservations" | "/admin/payments" }) {
  const organizer = await requireOrganizer();
  const sql = getSql();
  const rows = await sql`SELECT e.id,e.title FROM events e WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG} AND e.organizer_id=${organizer.organizerId} LIMIT 1`;
  if (!rows[0]) notFound();
  const event = rows[0];
  const sessions = await sql`SELECT id,session_number,label FROM performance_sessions WHERE event_id=${event.id} ORDER BY session_number`;
  const requestedStatus = (statusFilter.trim() || defaultStatus.trim()) || null;
  const requestedSessionNumber = normalizeSessionNumber(sessionNumber);
  const requestedSearch = searchQuery.trim() || null;
  const reservations = await sql`SELECT r.id,r.reserver_name,r.reserver_phone,r.depositor_name,r.quantity,r.total_price,r.status,r.created_at,ps.label session_label,COALESCE((SELECT h.from_status FROM reservation_status_history h WHERE h.reservation_id=r.id AND h.to_status='CANCELLED' ORDER BY h.created_at DESC LIMIT 1),'') previous_status FROM reservations r JOIN performance_sessions ps ON ps.id=r.session_id WHERE r.event_id=${event.id} AND (${requestedStatus}::text IS NULL OR r.status=${requestedStatus}) AND (${requestedSessionNumber}::integer IS NULL OR ps.session_number=${requestedSessionNumber}) AND (${requestedSearch}::text IS NULL OR r.reserver_name ILIKE ${requestedSearch ? `%${requestedSearch}%` : null} OR r.reserver_phone ILIKE ${requestedSearch ? `%${requestedSearch}%` : null} OR r.depositor_name ILIKE ${requestedSearch ? `%${requestedSearch}%` : null}) ORDER BY r.created_at DESC LIMIT 200`;
  const reservationIds = reservations.map((reservation) => String(reservation.id));
  const historyRows = reservationIds.length ? await sql`SELECT h.id,h.reservation_id,h.from_status,h.to_status,h.actor,h.reason,h.created_at,o.organization_name FROM reservation_status_history h LEFT JOIN organizers o ON o.id=h.organizer_id WHERE h.event_id=${event.id} AND h.reservation_id=ANY(${reservationIds}::uuid[]) ORDER BY h.created_at DESC` : [];
  const historyByReservation = new Map<string, ReservationHistoryItem[]>();
  for (const row of historyRows) {
    const key = String(row.reservation_id);
    const items = historyByReservation.get(key) ?? [];
    items.push({ id: String(row.id), fromStatus: String(row.from_status), toStatus: String(row.to_status), actor: String(row.actor), organizerName: row.organization_name ? String(row.organization_name) : null, reason: row.reason ? String(row.reason) : null, createdAt: String(row.created_at) });
    historyByReservation.set(key, items);
  }
  const query = new URLSearchParams();
  if (requestedSessionNumber !== null) query.set("session", String(requestedSessionNumber));
  if (requestedSearch) query.set("q", requestedSearch);
  if (requestedStatus) query.set("status", requestedStatus);
  const querySuffix = query.toString() ? `?${query.toString()}` : "";
  const csvQuery = new URLSearchParams(query);
  if (requestedStatus) csvQuery.set("status", requestedStatus);
  return <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="ha-kicker">극단 우아 · WOOAH ART LAB #1</p><h1 className="ha-title mt-1 text-3xl">{title}</h1><p className="mt-2 text-sm text-[#5f5a54]">《{String(event.title)}》</p></div><div className="flex flex-wrap gap-2"><Link className="ha-button-primary px-4 py-2 text-sm" href={`/admin/reservations/export/xlsx?${csvQuery.toString()}` as Route}>Excel 다운로드</Link><Link className="ha-button-secondary px-4 py-2 text-sm" href={`/admin/reservations/export?${csvQuery.toString()}` as Route}>CSV 다운로드</Link></div></div>
    <form className="mt-6 flex flex-wrap gap-2" action={basePath}><input className="ha-input min-w-64 flex-1" name="q" defaultValue={requestedSearch ?? ""} placeholder="예매자·연락처·입금자명 검색"/><input name="session" type="hidden" value={requestedSessionNumber === null ? "" : String(requestedSessionNumber)}/><select className="ha-input" defaultValue={requestedStatus ?? ""} name="status"><option value="">전체 상태</option><option value="PENDING_PAYMENT">입금 대기</option><option value="CONFIRMED">예매 확정</option><option value="CANCELLED">취소 완료</option><option value="CHECKED_IN">입장 완료</option></select><button className="ha-button-primary px-4 py-2 text-sm">검색</button></form><div className="mt-3 flex flex-wrap gap-2 text-sm"><Link className="border border-[#B8AE9E] px-3 py-2" href={basePath as Route}>전체</Link>{["PENDING_PAYMENT","CONFIRMED","CANCELLED","CHECKED_IN"].map((status)=><Link className="border border-[#B8AE9E] px-3 py-2" href={`${basePath}?status=${status}${requestedSessionNumber ? `&session=${requestedSessionNumber}` : ""}${requestedSearch ? `&q=${encodeURIComponent(requestedSearch)}` : ""}` as Route} key={status}>{labels[status]}</Link>)}{sessions.map((s)=><Link className="border border-[#B8AE9E] px-3 py-2" href={`${basePath}?session=${String(s.session_number)}${requestedSearch ? `&q=${encodeURIComponent(requestedSearch)}` : ""}` as Route} key={String(s.id)}>{String(s.label)}</Link>)}</div>
    <div className="mt-6 overflow-x-auto border-t border-[#B8AE9E]"><table className="min-w-full text-left text-sm"><thead><tr className="border-b border-[#B8AE9E]"><th className="whitespace-nowrap p-3">신청일</th><th className="min-w-28 p-3">회차</th><th className="min-w-40 p-3">예매자·연락처</th><th className="min-w-28 p-3">입금자명</th><th className="whitespace-nowrap p-3">매수</th><th className="whitespace-nowrap p-3">금액</th><th className="min-w-24 p-3">상태</th><th className="w-36 p-3">처리</th></tr></thead><tbody>{reservations.map((r)=><tr className="border-b border-[#B8AE9E] align-top" key={String(r.id)}><td className="whitespace-nowrap p-3">{new Date(String(r.created_at)).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</td><td className="p-3">{String(r.session_label)}</td><td className="p-3">{String(r.reserver_name)}<br/><span className="whitespace-nowrap text-[#5F5A54]">{String(r.reserver_phone)}</span></td><td className="p-3">{String(r.depositor_name)}</td><td className="whitespace-nowrap p-3">{Number(r.quantity)}매</td><td className="whitespace-nowrap p-3">{Number(r.total_price).toLocaleString("ko-KR")}원</td><td className="p-3">{labels[String(r.status)] ?? String(r.status)}</td><td className="p-3">{r.status === "PENDING_PAYMENT" ? <form action={confirmReservation}><input name="eventId" type="hidden" value={String(event.id)}/><input name="reservationId" type="hidden" value={String(r.id)}/><button className="ha-button-primary whitespace-nowrap px-2 py-1 text-xs">입금 승인</button></form> : null}<OrganizerReservationAction eventId={String(event.id)} reservationId={String(r.id)} name={String(r.reserver_name)} sessionLabel={String(r.session_label)} quantity={Number(r.quantity)} totalPrice={Number(r.total_price)} status={String(r.status)} previousStatus={r.previous_status ? String(r.previous_status) : null} history={historyByReservation.get(String(r.id)) ?? []}/></td></tr>)}</tbody></table>{!reservations.length ? <p className="p-8 text-center text-sm text-[#5F5A54]">조건에 맞는 예매가 없습니다.</p> : null}</div>
  </main>;
}
