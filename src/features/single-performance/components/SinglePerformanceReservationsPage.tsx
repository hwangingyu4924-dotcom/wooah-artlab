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
const validStatuses = ["PENDING_PAYMENT", "CONFIRMED", "CHECKED_IN"] as const;
type ReservationView = "valid" | "cancelled";

function queryValue(value: string) {
  return value.trim().slice(0, 100);
}

function reservationView(value: string): ReservationView {
  return value === "cancelled" ? "cancelled" : "valid";
}

function sortValue(value: string) {
  return ["newest", "oldest", "name", "depositor", "quantity-desc", "quantity-asc"].includes(value) ? value : "newest";
}

function hrefWith(basePath: string, values: Record<string, string | null>) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => { if (value) params.set(key, value); });
  const query = params.toString();
  return `${basePath}${query ? `?${query}` : ""}` as Route;
}

export async function SinglePerformanceReservationsPage({ defaultStatus = "", title = "예매 관리", sessionNumber = "", searchQuery = "", statusFilter = "", sort = "newest", basePath = "/admin/reservations", view = "valid" }: {
  defaultStatus?: string;
  title?: string;
  sessionNumber?: string;
  searchQuery?: string;
  statusFilter?: string;
  sort?: string;
  basePath?: "/admin/reservations" | "/admin/payments";
  view?: ReservationView;
}) {
  const organizer = await requireOrganizer();
  const sql = getSql();
  const rows = await sql`SELECT e.id,e.title FROM events e WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG} AND e.organizer_id=${organizer.organizerId} LIMIT 1`;
  if (!rows[0]) notFound();
  const event = rows[0];
  const sessions = await sql`SELECT id,session_number,label FROM performance_sessions WHERE event_id=${event.id} ORDER BY session_number`;
  const requestedView = reservationView(view);
  const requestedStatus = (statusFilter.trim() || defaultStatus.trim()) || null;
  const requestedSessionNumber = normalizeSessionNumber(sessionNumber);
  const requestedSearch = queryValue(searchQuery) || null;
  const requestedSort = sortValue(sort);
  const searchPattern = requestedSearch ? `%${requestedSearch}%` : null;
  const statusForValid = requestedView === "valid" && requestedStatus && validStatuses.includes(requestedStatus as typeof validStatuses[number]) ? requestedStatus : null;
  const orderBy = requestedSort;
  const [countRows, reservations] = await Promise.all([
    sql`SELECT COUNT(*)::int count FROM reservations r JOIN performance_sessions ps ON ps.id=r.session_id
      WHERE r.event_id=${event.id} AND (${requestedView === "cancelled" ? "CANCELLED" : "VALID"}='CANCELLED' AND r.status='CANCELLED' OR ${requestedView === "cancelled" ? "CANCELLED" : "VALID"}='VALID' AND r.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN'))
      AND (${statusForValid}::text IS NULL OR r.status=${statusForValid}) AND (${requestedSessionNumber}::integer IS NULL OR ps.session_number=${requestedSessionNumber})
      AND (${searchPattern}::text IS NULL OR r.reserver_name ILIKE ${searchPattern} OR r.reserver_phone ILIKE ${searchPattern} OR r.depositor_name ILIKE ${searchPattern})`,
    sql`SELECT r.id,r.reserver_name,r.reserver_phone,r.depositor_name,r.quantity,r.total_price,r.status,r.created_at,r.cancelled_at,r.cancellation_actor,ps.label session_label,
      COALESCE((SELECT h.from_status FROM reservation_status_history h WHERE h.reservation_id=r.id AND h.to_status='CANCELLED' ORDER BY h.created_at DESC LIMIT 1),'') previous_status,
      ch.created_at history_cancelled_at,ch.actor history_cancelled_actor,ch.reason history_cancelled_reason,o.organization_name
      FROM reservations r JOIN performance_sessions ps ON ps.id=r.session_id
      LEFT JOIN LATERAL (SELECT h.created_at,h.actor,h.reason,h.organizer_id FROM reservation_status_history h WHERE h.reservation_id=r.id AND h.to_status='CANCELLED' ORDER BY h.created_at DESC LIMIT 1) ch ON true
      LEFT JOIN organizers o ON o.id=ch.organizer_id
      WHERE r.event_id=${event.id} AND (${requestedView === "cancelled" ? "CANCELLED" : "VALID"}='CANCELLED' AND r.status='CANCELLED' OR ${requestedView === "cancelled" ? "CANCELLED" : "VALID"}='VALID' AND r.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN'))
        AND (${statusForValid}::text IS NULL OR r.status=${statusForValid}) AND (${requestedSessionNumber}::integer IS NULL OR ps.session_number=${requestedSessionNumber})
        AND (${searchPattern}::text IS NULL OR r.reserver_name ILIKE ${searchPattern} OR r.reserver_phone ILIKE ${searchPattern} OR r.depositor_name ILIKE ${searchPattern})
      ORDER BY CASE WHEN ${orderBy}='oldest' THEN r.created_at END ASC, CASE WHEN ${orderBy}='name' THEN r.reserver_name END ASC, CASE WHEN ${orderBy}='depositor' THEN r.depositor_name END ASC, CASE WHEN ${orderBy}='quantity-desc' THEN r.quantity END DESC, CASE WHEN ${orderBy}='quantity-asc' THEN r.quantity END ASC, r.created_at DESC,r.id DESC LIMIT 500`,
  ]);
  const [validCountRows, cancelledCountRows] = await Promise.all([
    sql`SELECT COUNT(*)::int count FROM reservations WHERE event_id=${event.id} AND status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')`,
    sql`SELECT COUNT(*)::int count FROM reservations WHERE event_id=${event.id} AND status='CANCELLED'`,
  ]);
  const reservationIds = reservations.map((reservation) => String(reservation.id));
  const historyRows = reservationIds.length ? await sql`SELECT h.id,h.reservation_id,h.from_status,h.to_status,h.actor,h.reason,h.created_at,o.organization_name FROM reservation_status_history h LEFT JOIN organizers o ON o.id=h.organizer_id WHERE h.event_id=${event.id} AND h.reservation_id=ANY(${reservationIds}::uuid[]) ORDER BY h.created_at DESC` : [];
  const historyByReservation = new Map<string, ReservationHistoryItem[]>();
  for (const row of historyRows) {
    const key = String(row.reservation_id);
    const items = historyByReservation.get(key) ?? [];
    items.push({ id: String(row.id), fromStatus: String(row.from_status), toStatus: String(row.to_status), actor: String(row.actor), organizerName: row.organization_name ? String(row.organization_name) : null, reason: row.reason ? String(row.reason) : null, createdAt: String(row.created_at) });
    historyByReservation.set(key, items);
  }
  const exportQuery = new URLSearchParams({ type: requestedView, ...(requestedSearch ? { q: requestedSearch } : {}), ...(requestedSessionNumber ? { session: String(requestedSessionNumber) } : {}), ...(statusForValid ? { status: statusForValid } : {}) }).toString();
  const exportBase = `/admin/reservations/export`;
  return <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="ha-kicker">극단 우아 · WOOAH ART LAB #1</p><h1 className="ha-title mt-1 text-3xl">{title}</h1><p className="mt-2 text-sm text-[#5F5A54]">《{String(event.title)}》 · {requestedView === "cancelled" ? "취소 관리" : "유효 예매"} {Number(countRows[0]?.count ?? 0)}건</p></div><div className="flex flex-wrap gap-2"><Link className="ha-button-primary px-4 py-2 text-sm" href={`${exportBase}/xlsx?${exportQuery}` as Route}>{requestedView === "cancelled" ? "취소 내역 Excel" : "유효 예매 Excel"}</Link><Link className="ha-button-secondary px-4 py-2 text-sm" href={`${exportBase}?${exportQuery}` as Route}>{requestedView === "cancelled" ? "취소 내역 CSV" : "유효 예매 CSV"}</Link></div></div>
    {basePath === "/admin/reservations" ? <div className="mt-6 flex flex-wrap gap-2 border-b border-[#B8AE9E] pb-3"><Link className={`border px-4 py-2 text-sm ${requestedView === "valid" ? "border-[#191716] bg-[#191716] text-white" : "border-[#B8AE9E]"}`} href={hrefWith(basePath, { view: "valid" })}>유효 예매 {Number(validCountRows[0]?.count ?? 0)}건</Link><Link className={`border px-4 py-2 text-sm ${requestedView === "cancelled" ? "border-[#D81414] bg-[#D81414] text-white" : "border-[#B8AE9E]"}`} href={hrefWith(basePath, { view: "cancelled" })}>취소 관리 {Number(cancelledCountRows[0]?.count ?? 0)}건</Link></div> : null}
    <form className="mt-6 flex flex-wrap gap-2" action={basePath}><input className="ha-input min-w-64 flex-1" name="q" defaultValue={requestedSearch ?? ""} placeholder="예매자·연락처·입금자명 검색"/><input name="view" type="hidden" value={requestedView}/><input name="session" type="hidden" value={requestedSessionNumber === null ? "" : String(requestedSessionNumber)}/><select className="ha-input" defaultValue={statusForValid ?? ""} name="status">{requestedView === "cancelled" ? <option value="">전체 취소</option> : <><option value="">전체 유효 예매</option><option value="PENDING_PAYMENT">입금 대기</option><option value="CONFIRMED">예매 확정</option><option value="CHECKED_IN">입장 완료</option></>}</select><select className="ha-input" defaultValue={requestedSort} name="sort"><option value="newest">최신 예매순</option><option value="oldest">오래된 예매순</option><option value="name">예매자 이름순</option><option value="depositor">입금자 이름순</option><option value="quantity-desc">매수 많은 순</option><option value="quantity-asc">매수 적은 순</option></select><button className="ha-button-primary px-4 py-2 text-sm">검색</button></form>
    <div className="mt-3 flex flex-wrap gap-2 text-sm"><Link className="border border-[#B8AE9E] px-3 py-2" href={hrefWith(basePath, { view: requestedView })}>전체</Link>{sessions.map((s)=><Link className="border border-[#B8AE9E] px-3 py-2" href={hrefWith(basePath, { view: requestedView, session: String(s.session_number), q: requestedSearch, sort: requestedSort })} key={String(s.id)}>{String(s.label)}</Link>)}<Link className="border border-[#B8AE9E] px-3 py-2" href={basePath as Route}>필터 초기화</Link></div>
    <div className="mt-6 overflow-x-auto border-t border-[#B8AE9E]"><table className="min-w-[980px] text-left text-sm"><thead><tr className="border-b border-[#B8AE9E]"><th className="whitespace-nowrap p-3">최초 신청일</th><th className="min-w-28 p-3">회차</th><th className="min-w-40 p-3">예매자·연락처</th><th className="min-w-28 p-3">입금자명</th><th className="whitespace-nowrap p-3">매수</th><th className="whitespace-nowrap p-3">금액</th>{requestedView === "cancelled" ? <><th className="whitespace-nowrap p-3">취소 일시</th><th className="whitespace-nowrap p-3">처리 주체</th></> : null}<th className="min-w-24 p-3">상태</th><th className="w-36 p-3">처리</th></tr></thead><tbody>{reservations.map((r)=><tr className={`border-b border-[#B8AE9E] align-top ${requestedView === "cancelled" ? "text-[#8F877D]" : ""}`} key={String(r.id)}><td className="whitespace-nowrap p-3">{new Date(String(r.created_at)).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</td><td className="p-3">{String(r.session_label)}</td><td className="p-3">{String(r.reserver_name)}<br/><span className="whitespace-nowrap text-[#5F5A54]">{String(r.reserver_phone)}</span></td><td className="p-3">{String(r.depositor_name)}</td><td className="whitespace-nowrap p-3">{Number(r.quantity)}매</td><td className="whitespace-nowrap p-3">{Number(r.total_price).toLocaleString("ko-KR")}원</td>{requestedView === "cancelled" ? <><td className="whitespace-nowrap p-3">{r.cancelled_at ? new Date(String(r.cancelled_at)).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"}) : r.history_cancelled_at ? new Date(String(r.history_cancelled_at)).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"}) : "-"}</td><td className="p-3">{r.cancellation_actor === "ORGANIZER" || r.history_cancelled_actor === "ORGANIZER" ? `관리자${r.organization_name ? ` · ${String(r.organization_name)}` : ""}` : r.cancellation_actor === "AUDIENCE" || r.history_cancelled_actor === "AUDIENCE" ? "관객" : "-"}</td></> : null}<td className="p-3 font-semibold text-[#D81414]">{labels[String(r.status)] ?? String(r.status)}</td><td className="p-3"><>{r.status === "PENDING_PAYMENT" ? <form action={confirmReservation}><input name="eventId" type="hidden" value={String(event.id)}/><input name="reservationId" type="hidden" value={String(r.id)}/><button className="ha-button-primary whitespace-nowrap px-2 py-1 text-xs">입금 승인</button></form> : null}<OrganizerReservationAction eventId={String(event.id)} reservationId={String(r.id)} name={String(r.reserver_name)} sessionLabel={String(r.session_label)} quantity={Number(r.quantity)} totalPrice={Number(r.total_price)} status={String(r.status)} previousStatus={r.previous_status ? String(r.previous_status) : null} history={historyByReservation.get(String(r.id)) ?? []}/></></td></tr>)}</tbody></table>{!reservations.length ? <p className="p-8 text-center text-sm text-[#5F5A54]">조건에 맞는 예매가 없습니다.</p> : null}</div>
  </main>;
}
