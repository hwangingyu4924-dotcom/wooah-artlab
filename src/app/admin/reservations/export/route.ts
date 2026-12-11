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
  const sessionNumber = normalizeSessionNumber(params.get("session"));
  const search = params.get("q")?.trim() || null;
  const sql = getSql();
  const requestedStatus = status.trim() || null;
  const rows = await sql`SELECT r.reserver_name,r.reserver_phone,r.depositor_name,ps.label session_label,r.quantity,r.total_price,r.status,r.created_at FROM reservations r JOIN events e ON e.id=r.event_id JOIN performance_sessions ps ON ps.id=r.session_id WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG} AND e.organizer_id=${session.organizerId} AND (${requestedStatus}::text IS NULL OR r.status=${requestedStatus}) AND (${sessionNumber}::integer IS NULL OR ps.session_number=${sessionNumber}) AND (${search}::text IS NULL OR r.reserver_name ILIKE ${search ? `%${search}%` : null} OR r.reserver_phone ILIKE ${search ? `%${search}%` : null} OR r.depositor_name ILIKE ${search ? `%${search}%` : null}) ORDER BY r.created_at DESC`;
  const header = ["예매자","연락처","입금자명","회차","매수","금액","상태","신청 시각"];
  const body = rows.map((row) => [row.reserver_name,row.reserver_phone,row.depositor_name,row.session_label,row.quantity,row.total_price,row.status,row.created_at].map(csv).join(","));
  return new NextResponse("\uFEFF" + [header.map(csv).join(","), ...body].join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=wooah-reservations.csv" } });
}
