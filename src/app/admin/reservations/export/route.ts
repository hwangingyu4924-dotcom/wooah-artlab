import { NextResponse } from "next/server";
import { getSql } from "@/lib/db/client";
import { env } from "@/lib/env";
import { getOrganizerSession } from "@/lib/auth/session";
import { normalizeSessionNumber } from "@/features/single-performance/admin-query";

const csv = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
export async function GET(request: Request) {
  const session = await getOrganizerSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });
  const status = new URL(request.url).searchParams.get("status") ?? "";
  const params = new URL(request.url).searchParams;
  const exportType = ["valid", "confirmed", "cancelled"].includes(params.get("type")?.trim() ?? "") ? params.get("type")!.trim() : "valid";
  const sessionNumber = normalizeSessionNumber(params.get("session"));
  const search = params.get("q")?.trim() || null;
  const sql = getSql();
  const requestedStatus = exportType === "valid" && ["PENDING_PAYMENT", "CONFIRMED", "CHECKED_IN"].includes(status.trim()) ? status.trim() : null;
  const rows = await sql`SELECT r.reserver_name,r.reserver_phone,r.depositor_name,ps.label session_label,r.quantity,r.total_price,r.status,r.created_at,r.cancelled_at,r.cancellation_actor,
    ch.created_at cancellation_history_at,ch.actor cancellation_history_actor,ch.reason cancellation_reason,o.organization_name cancellation_processor
    FROM reservations r JOIN events e ON e.id=r.event_id JOIN performance_sessions ps ON ps.id=r.session_id
    LEFT JOIN LATERAL (SELECT h.created_at,h.actor,h.reason,h.organizer_id FROM reservation_status_history h WHERE h.reservation_id=r.id AND h.to_status='CANCELLED' ORDER BY h.created_at DESC LIMIT 1) ch ON true
    LEFT JOIN organizers o ON o.id=ch.organizer_id
    WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG} AND e.organizer_id=${session.organizerId}
      AND ((${exportType}='cancelled' AND r.status='CANCELLED') OR (${exportType}='confirmed' AND r.status IN ('CONFIRMED','CHECKED_IN')) OR (${exportType}='valid' AND r.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')))
      AND (${requestedStatus}::text IS NULL OR r.status=${requestedStatus}) AND (${sessionNumber}::integer IS NULL OR ps.session_number=${sessionNumber})
      AND (${search}::text IS NULL OR r.reserver_name ILIKE ${search ? `%${search}%` : null} OR r.reserver_phone ILIKE ${search ? `%${search}%` : null} OR r.depositor_name ILIKE ${search ? `%${search}%` : null}) ORDER BY r.created_at DESC,r.id DESC`;
  const header = exportType === "cancelled" ? ["최초 신청일","연락처","예매자","입금자명","회차","매수","기존 예매 금액","취소 시각","처리 주체","취소 사유"] : ["예매자","연락처","입금자명","회차","매수","금액","상태","신청 시각"];
  const body = rows.map((row) => (exportType === "cancelled" ? [row.created_at,row.reserver_phone,row.reserver_name,row.depositor_name,row.session_label,row.quantity,row.total_price,row.cancelled_at ?? row.cancellation_history_at,row.cancellation_actor === "ORGANIZER" ? `관리자${row.cancellation_processor ? ` · ${row.cancellation_processor}` : ""}` : row.cancellation_actor === "AUDIENCE" ? "관객" : "",row.cancellation_reason ?? ""] : [row.reserver_name,row.reserver_phone,row.depositor_name,row.session_label,row.quantity,row.total_price,row.status,row.created_at]).map(csv).join(","));
  return new NextResponse("\uFEFF" + [header.map(csv).join(","), ...body].join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=wooah-reservations.csv" } });
}
