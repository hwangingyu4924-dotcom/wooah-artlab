"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireOrganizer } from "@/lib/auth/session";
import { getSql } from "@/lib/db/client";

export type CheckInResult = {
  status: "success" | "duplicate" | "error";
  message: string;
  checkedInAt?: string;
};

const inputSchema = z.object({
  eventId: z.string().uuid(),
  qrToken: z.string().min(20).max(200),
});

const undoSchema = z.object({
  eventId: z.string().uuid(),
  ticketId: z.string().uuid(),
});

export async function undoTicketCheckIn(formData: FormData) {
  const parsed = undoSchema.safeParse({
    eventId: String(formData.get("eventId") ?? ""),
    ticketId: String(formData.get("ticketId") ?? ""),
  });
  if (!parsed.success) return;

  const session = await requireOrganizer();
  const sql = getSql();
  const rows = await sql`
    UPDATE reservation_tickets rt SET checked_in_at=NULL
    FROM reservations r,events e
    WHERE rt.id=${parsed.data.ticketId} AND rt.reservation_id=r.id
      AND r.event_id=${parsed.data.eventId} AND e.id=r.event_id
      AND e.organizer_id=${session.organizerId} AND rt.checked_in_at IS NOT NULL
    RETURNING rt.reservation_id
  `;
  if (!rows[0]) return;

  await sql`
    UPDATE reservations
    SET status='CONFIRMED',checked_in_at=NULL
    WHERE id=${rows[0].reservation_id} AND status='CHECKED_IN'
  `;
  revalidatePath(`/dashboard/events/${parsed.data.eventId}/check-in`);
  revalidatePath(`/dashboard/events/${parsed.data.eventId}/reservations`);
  revalidatePath("/dashboard");
}

export async function checkInByQr(
  eventId: string,
  qrToken: string,
): Promise<CheckInResult> {
  const parsed = inputSchema.safeParse({ eventId, qrToken });
  if (!parsed.success)
    return { status: "error", message: "올바른 OCC QR 코드가 아닙니다." };

  const session = await requireOrganizer();
  const sql = getSql();
  const owned =
    await sql`SELECT id FROM events WHERE id=${eventId} AND organizer_id=${session.organizerId} LIMIT 1`;
  if (!owned[0])
    return { status: "error", message: "이 공연의 체크인 권한이 없습니다." };

  const checkedIn = await sql`
    WITH locked AS (
      SELECT rt.id,rt.reservation_id,rt.ticket_number,rt.seat_id,r.reserver_name,s.label seat_label
      FROM reservation_tickets rt
      JOIN reservations r ON r.id=rt.reservation_id
      JOIN performance_sessions ps ON ps.id=r.session_id
      LEFT JOIN seats s ON s.id=rt.seat_id
      WHERE r.event_id=${eventId} AND rt.qr_token=${qrToken}
        AND r.status IN('CONFIRMED','CHECKED_IN') AND rt.checked_in_at IS NULL
      FOR UPDATE OF ps,r,rt
    ), updated_ticket AS (
      UPDATE reservation_tickets rt SET checked_in_at=NOW()
      FROM locked l WHERE rt.id=l.id
      RETURNING rt.id,rt.reservation_id,rt.ticket_number,rt.seat_id,rt.checked_in_at
    ), updated_reservation AS (
      UPDATE reservations r
      SET status='CHECKED_IN',checked_in_at=u.checked_in_at
      FROM updated_ticket u
      WHERE r.id=u.reservation_id
        AND NOT EXISTS(SELECT 1 FROM reservation_tickets rt2 WHERE rt2.reservation_id=r.id AND rt2.checked_in_at IS NULL AND rt2.id<>u.id)
      RETURNING r.id
    )
    SELECT u.reservation_id,u.ticket_number,u.seat_id,u.checked_in_at,l.reserver_name,l.seat_label
    FROM updated_ticket u JOIN locked l ON l.id=u.id
  `;
  if (checkedIn[0]) {
    const at = new Date(String(checkedIn[0].checked_in_at)).toISOString();
    revalidatePath(`/dashboard/events/${eventId}/check-in`);
    revalidatePath(`/dashboard/events/${eventId}/reservations`);
    revalidatePath("/dashboard");
    return {
      status: "success",
      message: `${String(checkedIn[0].reserver_name)} · 티켓 ${Number(checkedIn[0].ticket_number)}${checkedIn[0].seat_label ? ` (${String(checkedIn[0].seat_label)})` : ""} 입장 완료`,
      checkedInAt: at,
    };
  }

  const rows = await sql`
    SELECT r.status,rt.checked_in_at
    FROM reservation_tickets rt JOIN reservations r ON r.id=rt.reservation_id
    WHERE r.event_id=${eventId} AND rt.qr_token=${qrToken} LIMIT 1
  `;
  const ticket = rows[0];
  if (!ticket) {
    const otherEvent =
      await sql`SELECT 1 FROM reservation_tickets WHERE qr_token=${qrToken} LIMIT 1`;
    return otherEvent[0]
      ? { status: "error", message: "다른 공연에서 발급된 QR입니다." }
      : { status: "error", message: "등록되지 않았거나 무효화된 QR입니다." };
  }
  if (ticket.checked_in_at)
    return {
      status: "duplicate",
      message: "이미 입장 처리된 QR입니다.",
      checkedInAt: String(ticket.checked_in_at),
    };
  if (ticket.status === "CANCELLED")
    return { status: "error", message: "취소된 예매의 QR입니다." };
  if (!["CONFIRMED", "CHECKED_IN"].includes(String(ticket.status)))
    return { status: "error", message: "입장 가능한 예매 상태가 아닙니다." };
  return { status: "error", message: "체크인할 수 없는 QR입니다." };
}
