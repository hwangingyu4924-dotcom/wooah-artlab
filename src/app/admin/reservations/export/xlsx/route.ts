import { NextResponse } from "next/server";
import { getOrganizerSession } from "@/lib/auth/session";
import { getSql } from "@/lib/db/client";
import { env } from "@/lib/env";
import { buildAdminCancellationWorkbook, buildAdminWorkbook, type AdminExportData, type AdminExportReservation } from "@/features/single-performance/admin-excel";
import { normalizeSessionNumber } from "@/features/single-performance/admin-query";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const organizer = await getOrganizerSession();
  if (!organizer) return new NextResponse("Unauthorized", { status: 401, headers: { "Cache-Control": "no-store" } });
  const params = new URL(request.url).searchParams;
  const requestedType = ["valid", "confirmed", "cancelled"].includes(params.get("type")?.trim() ?? "") ? params.get("type")!.trim() : "valid";
  const requestedStatus = requestedType === "valid" && ["PENDING_PAYMENT", "CONFIRMED", "CHECKED_IN"].includes(params.get("status")?.trim() ?? "") ? params.get("status")!.trim() : null;
  const requestedSession = normalizeSessionNumber(params.get("session"));
  const search = params.get("q")?.trim() || null;
  const sql = getSql();
  const eventRows = await sql`
    SELECT e.id,e.title,e.event_start_at,s.ticket_price
    FROM events e
    LEFT JOIN single_performance_settings s ON s.event_id=e.id
    WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG} AND e.organizer_id=${organizer.organizerId}
    LIMIT 1
  `;
  if (!eventRows[0]) return new NextResponse("Not Found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const event = eventRows[0];
  const [sessionRows, reservationRows, filteredReservationRows] = await Promise.all([
    sql`SELECT id,session_number,label,starts_at,capacity FROM performance_sessions WHERE event_id=${event.id} ORDER BY session_number`,
    sql`SELECT r.id,ps.session_number,ps.label session_label,r.reserver_name,r.reserver_phone,r.depositor_name,r.quantity,r.unit_price,r.total_price,r.status,r.created_at,r.cancelled_at,r.cancellation_actor,r.checked_in_at,r.request_note,
        ch.created_at cancellation_history_at,ch.actor cancellation_history_actor,ch.reason cancellation_reason,o.organization_name cancellation_processor,
        COALESCE((SELECT COUNT(*)::int FROM reservation_tickets rt WHERE rt.reservation_id=r.id AND rt.checked_in_at IS NOT NULL),0)::int checked_in_count
        FROM reservations r JOIN performance_sessions ps ON ps.id=r.session_id
        LEFT JOIN LATERAL (SELECT h.created_at,h.actor,h.reason,h.organizer_id FROM reservation_status_history h WHERE h.reservation_id=r.id AND h.to_status='CANCELLED' ORDER BY h.created_at DESC LIMIT 1) ch ON true
        LEFT JOIN organizers o ON o.id=ch.organizer_id
        WHERE r.event_id=${event.id} AND ((${requestedType}='cancelled' AND r.status='CANCELLED') OR (${requestedType}='confirmed' AND r.status IN ('CONFIRMED','CHECKED_IN')) OR (${requestedType}='valid' AND r.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN'))) ORDER BY ps.session_number,r.created_at DESC`,
    sql`SELECT r.id,ps.session_number,ps.label session_label,r.reserver_name,r.reserver_phone,r.depositor_name,r.quantity,r.unit_price,r.total_price,r.status,r.created_at,r.cancelled_at,r.cancellation_actor,r.checked_in_at,r.request_note,
        ch.created_at cancellation_history_at,ch.actor cancellation_history_actor,ch.reason cancellation_reason,o.organization_name cancellation_processor,
        COALESCE((SELECT COUNT(*)::int FROM reservation_tickets rt WHERE rt.reservation_id=r.id AND rt.checked_in_at IS NOT NULL),0)::int checked_in_count
        FROM reservations r JOIN performance_sessions ps ON ps.id=r.session_id
        LEFT JOIN LATERAL (SELECT h.created_at,h.actor,h.reason,h.organizer_id FROM reservation_status_history h WHERE h.reservation_id=r.id AND h.to_status='CANCELLED' ORDER BY h.created_at DESC LIMIT 1) ch ON true
        LEFT JOIN organizers o ON o.id=ch.organizer_id
        WHERE r.event_id=${event.id}
          AND ((${requestedType}='cancelled' AND r.status='CANCELLED') OR (${requestedType}='confirmed' AND r.status IN ('CONFIRMED','CHECKED_IN')) OR (${requestedType}='valid' AND r.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')))
          AND (${requestedStatus}::text IS NULL OR r.status=${requestedStatus})
          AND (${requestedSession}::integer IS NULL OR ps.session_number=${requestedSession})
          AND (${search}::text IS NULL OR r.reserver_name ILIKE ${search ? `%${search}%` : null} OR r.reserver_phone ILIKE ${search ? `%${search}%` : null} OR r.depositor_name ILIKE ${search ? `%${search}%` : null})
        ORDER BY ps.session_number,r.created_at DESC`,
  ]);
  const mapReservation = (row: (typeof reservationRows)[number]): AdminExportReservation => ({
    id: String(row.id), sessionNumber: Number(row.session_number), sessionLabel: String(row.session_label), reserverName: String(row.reserver_name), reserverPhone: String(row.reserver_phone), depositorName: String(row.depositor_name), quantity: Number(row.quantity), unitPrice: Number(row.unit_price), totalPrice: Number(row.total_price), status: String(row.status), createdAt: String(row.created_at), checkedInAt: row.checked_in_at ? String(row.checked_in_at) : null, checkedInCount: Number(row.checked_in_count), note: String(row.request_note ?? ""), cancelledAt: row.cancelled_at ? String(row.cancelled_at) : row.cancellation_history_at ? String(row.cancellation_history_at) : null, cancellationActor: row.cancellation_actor ? String(row.cancellation_actor) : row.cancellation_history_actor ? String(row.cancellation_history_actor) : null, cancellationProcessor: row.cancellation_processor ? String(row.cancellation_processor) : null, cancellationReason: row.cancellation_reason ? String(row.cancellation_reason) : null,
  });
  const data: AdminExportData = {
    title: String(event.title),
    eventStartAt: String(event.event_start_at),
    ticketPrice: event.ticket_price === null ? null : Number(event.ticket_price),
    sessions: sessionRows.map((row) => ({ id: String(row.id), sessionNumber: Number(row.session_number), label: String(row.label), startsAt: String(row.starts_at), capacity: row.capacity === null ? null : Number(row.capacity) })),
    reservations: reservationRows.map(mapReservation),
  };
  const filteredRows = filteredReservationRows.map(mapReservation);
  const buffer = requestedType === "cancelled" ? await buildAdminCancellationWorkbook(data, filteredRows) : await buildAdminWorkbook(data, filteredRows);
  return new NextResponse(buffer, { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": "attachment; filename=wooah-reservations.xlsx", "Cache-Control": "private, no-store, max-age=0", "X-Content-Type-Options": "nosniff" } });
}
