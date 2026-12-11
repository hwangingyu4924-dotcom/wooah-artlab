import type { NeonQueryFunction } from "@neondatabase/serverless";

type Sql = NeonQueryFunction<false, false>;

export type OrganizerLifecycleResult =
  | { ok: true; message: string; remaining: number; reservationId: string; restoredStatus?: string }
  | { ok: false; code: "NOT_FOUND" | "FORBIDDEN" | "ALREADY_CANCELLED" | "CHECKED_IN" | "STATE_CHANGED" | "SESSION_UNAVAILABLE" | "CAPACITY" | "PAYMENT_CONFIRMATION_REQUIRED" | "INVALID_STATUS" | "ERROR"; message: string };

function databaseCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
}

export async function cancelReservationForOrganizer(
  sql: Sql,
  input: { eventId: string; reservationId: string; organizerId: string; reason: string },
): Promise<OrganizerLifecycleResult> {
  try {
    const rows = await sql`
      WITH locked_session AS (
        SELECT ps.id,ps.event_id,ps.capacity,ps.status,ps.starts_at
        FROM performance_sessions ps
        JOIN reservations r ON r.session_id=ps.id
        WHERE r.id=${input.reservationId}
        FOR UPDATE OF ps
      ), target AS (
        SELECT r.id,r.event_id,r.session_id,r.status,r.quantity,r.total_price,
          (e.organizer_id=${input.organizerId})::boolean AS owns_event,
          (r.event_id=${input.eventId})::boolean AS matches_event,
          ls.capacity,ls.status session_status,ls.starts_at,
          EXISTS(SELECT 1 FROM reservation_tickets rt WHERE rt.reservation_id=r.id AND rt.checked_in_at IS NOT NULL) AS has_checked_in
        FROM reservations r
        JOIN locked_session ls ON ls.id=r.session_id
        JOIN events e ON e.id=r.event_id
        WHERE r.id=${input.reservationId}
        FOR UPDATE OF r
      ), eligible AS (
        SELECT * FROM target
        WHERE owns_event AND matches_event
          AND status IN ('PENDING_PAYMENT','CONFIRMED','WAITLISTED')
          AND NOT has_checked_in
      ), history AS (
        INSERT INTO reservation_status_history
          (reservation_id,event_id,from_status,to_status,actor,organizer_id,reason,payment_confirmed,quantity,total_price)
        SELECT id,event_id,status,'CANCELLED','ORGANIZER',${input.organizerId},NULLIF(${input.reason},''),status IN ('CONFIRMED','CHECKED_IN'),quantity,total_price
        FROM eligible
        RETURNING reservation_id
      ), updated AS (
        UPDATE reservations r
        SET status='CANCELLED',cancellation_actor='ORGANIZER',cancelled_at=NOW(),
            cancelled_by_organizer=${input.organizerId},reservation_code=NULL,qr_token=NULL,
            qr_image_data=NULL,qr_generation_status='NOT_REQUESTED',qr_generation_error=NULL
        FROM eligible e JOIN history h ON h.reservation_id=e.id
        WHERE r.id=e.id
        RETURNING r.id,r.session_id
      ), released AS (
        UPDATE reservation_seats rs SET released_at=NOW()
        FROM updated u
        WHERE rs.reservation_id=u.id AND rs.released_at IS NULL
        RETURNING rs.reservation_id
      )
      SELECT t.*,u.id updated_id,
        GREATEST(t.capacity-COALESCE((SELECT SUM(r2.quantity) FROM reservations r2 WHERE r2.session_id=t.session_id AND r2.id<>t.id AND r2.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')),0),0)::int remaining
      FROM target t LEFT JOIN updated u ON u.id=t.id
    `;
    const row = rows[0];
    if (!row) return { ok: false, code: "NOT_FOUND", message: "예매 정보를 찾을 수 없습니다." };
    if (!row.owns_event || !row.matches_event) return { ok: false, code: "FORBIDDEN", message: "해당 공연의 예매를 관리할 권한이 없습니다." };
    if (row.status === "CANCELLED") return { ok: false, code: "ALREADY_CANCELLED", message: "이미 취소된 예매입니다." };
    if (row.has_checked_in) return { ok: false, code: "CHECKED_IN", message: "일부 또는 전체 인원이 입장 처리되었습니다." };
    if (!row.updated_id) return { ok: false, code: "STATE_CHANGED", message: "예매 상태가 변경되었습니다. 목록을 새로고침해주세요." };
    return { ok: true, reservationId: String(row.updated_id), remaining: Number(row.remaining), message: `예매가 취소되었습니다. 해당 회차의 잔여 정원이 ${Number(row.remaining)}석입니다.` };
  } catch (error) {
    console.error("[reservation-lifecycle] organizer cancellation failed", { code: databaseCode(error) });
    return { ok: false, code: "ERROR", message: "취소 처리 중 오류가 발생했습니다." };
  }
}

export async function restoreReservationForOrganizer(
  sql: Sql,
  input: { eventId: string; reservationId: string; organizerId: string; restoreStatus: "PENDING_PAYMENT" | "CONFIRMED"; paymentConfirmed: boolean; reason: string },
): Promise<OrganizerLifecycleResult> {
  if (input.restoreStatus === "CONFIRMED" && !input.paymentConfirmed)
    return { ok: false, code: "PAYMENT_CONFIRMATION_REQUIRED", message: "실제 입금이 유지되고 있음을 확인해야 예매 확정으로 복구할 수 있습니다." };
  try {
    const rows = await sql`
      WITH locked_session AS (
        SELECT ps.id,ps.event_id,ps.capacity,ps.status,ps.starts_at
        FROM performance_sessions ps
        JOIN reservations r ON r.session_id=ps.id
        WHERE r.id=${input.reservationId}
        FOR UPDATE OF ps
      ), target AS (
        SELECT r.id,r.event_id,r.session_id,r.status,r.quantity,r.total_price,
          (e.organizer_id=${input.organizerId})::boolean AS owns_event,
          (r.event_id=${input.eventId})::boolean AS matches_event,
          ls.capacity,ls.status session_status,ls.starts_at,
          COALESCE((SELECT h.from_status FROM reservation_status_history h WHERE h.reservation_id=r.id AND h.to_status='CANCELLED' ORDER BY h.created_at DESC LIMIT 1),'') AS previous_status
        FROM reservations r
        JOIN locked_session ls ON ls.id=r.session_id
        JOIN events e ON e.id=r.event_id
        WHERE r.id=${input.reservationId}
        FOR UPDATE OF r
      ), eligible AS (
        SELECT * FROM target
        WHERE owns_event AND matches_event AND status='CANCELLED'
          AND session_status='OPEN' AND starts_at>NOW()
          AND capacity >= quantity + COALESCE((SELECT SUM(r2.quantity) FROM reservations r2 WHERE r2.session_id=target.session_id AND r2.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')),0)
      ), history AS (
        INSERT INTO reservation_status_history
          (reservation_id,event_id,from_status,to_status,actor,organizer_id,reason,payment_confirmed,quantity,total_price)
        SELECT id,event_id,'CANCELLED',${input.restoreStatus},'ORGANIZER',${input.organizerId},NULLIF(${input.reason},''),${input.paymentConfirmed},quantity,total_price
        FROM eligible
        RETURNING reservation_id
      ), updated AS (
        UPDATE reservations r
        SET status=${input.restoreStatus},cancellation_actor=NULL,cancelled_at=NULL,cancelled_by_organizer=NULL
        FROM eligible e JOIN history h ON h.reservation_id=e.id
        WHERE r.id=e.id
        RETURNING r.id,r.session_id,r.quantity
      )
      SELECT t.*,u.id updated_id,
        GREATEST(t.capacity-COALESCE((SELECT SUM(r2.quantity) FROM reservations r2 WHERE r2.session_id=t.session_id AND r2.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')),0),0)::int remaining
      FROM target t LEFT JOIN updated u ON u.id=t.id
    `;
    const row = rows[0];
    if (!row) return { ok: false, code: "NOT_FOUND", message: "예매 정보를 찾을 수 없습니다." };
    if (!row.owns_event || !row.matches_event) return { ok: false, code: "FORBIDDEN", message: "해당 공연의 예매를 관리할 권한이 없습니다." };
    if (row.status !== "CANCELLED") return { ok: false, code: "STATE_CHANGED", message: "예매 상태가 변경되었습니다. 목록을 새로고침해주세요." };
    if (row.session_status !== "OPEN" || new Date(String(row.starts_at)).getTime() <= Date.now()) return { ok: false, code: "SESSION_UNAVAILABLE", message: "취소되었거나 이미 시작된 회차는 복구할 수 없습니다." };
    if (!row.updated_id) return { ok: false, code: "CAPACITY", message: `복구에 필요한 ${Number(row.quantity)}석이 부족합니다. 현재 잔여 정원을 확인해주세요.` };
    return { ok: true, reservationId: String(row.updated_id), remaining: Number(row.remaining), restoredStatus: input.restoreStatus, message: `예매가 ${input.restoreStatus === "CONFIRMED" ? "예매 확정" : "입금 대기"} 상태로 복구되었습니다. 잔여 정원은 ${Number(row.remaining)}석입니다.` };
  } catch (error) {
    console.error("[reservation-lifecycle] organizer restoration failed", { code: databaseCode(error) });
    return { ok: false, code: "ERROR", message: "복구 처리 중 오류가 발생했습니다." };
  }
}

export async function cancelReservationForAudience(sql: Sql, reservationId: string): Promise<OrganizerLifecycleResult> {
  try {
    const rows = await sql`
      WITH locked_session AS (
        SELECT ps.id,ps.capacity FROM performance_sessions ps JOIN reservations r ON r.session_id=ps.id WHERE r.id=${reservationId} FOR UPDATE OF ps
      ), target AS (
        SELECT r.id,r.event_id,r.session_id,r.status,r.quantity,r.total_price,ls.capacity,
          EXISTS(SELECT 1 FROM reservation_tickets rt WHERE rt.reservation_id=r.id AND rt.checked_in_at IS NOT NULL) AS has_checked_in
        FROM reservations r JOIN locked_session ls ON ls.id=r.session_id
        WHERE r.id=${reservationId} FOR UPDATE OF r
      ), eligible AS (
        SELECT * FROM target WHERE status IN ('PENDING_PAYMENT','CONFIRMED') AND NOT has_checked_in
      ), history AS (
        INSERT INTO reservation_status_history
          (reservation_id,event_id,from_status,to_status,actor,payment_confirmed,quantity,total_price)
        SELECT id,event_id,status,'CANCELLED','AUDIENCE',status='CONFIRMED',quantity,total_price FROM eligible
        RETURNING reservation_id
      ), updated AS (
        UPDATE reservations r SET status='CANCELLED',cancellation_actor='AUDIENCE',cancelled_at=NOW(),cancelled_by_organizer=NULL,reservation_code=NULL,qr_token=NULL,qr_image_data=NULL,qr_generation_status='NOT_REQUESTED',qr_generation_error=NULL
        FROM eligible e JOIN history h ON h.reservation_id=e.id WHERE r.id=e.id RETURNING r.id
      ), released AS (
        UPDATE reservation_seats rs SET released_at=NOW() FROM updated u WHERE rs.reservation_id=u.id AND rs.released_at IS NULL RETURNING rs.reservation_id
      )
      SELECT t.*,u.id updated_id,
        GREATEST(t.capacity-COALESCE((SELECT SUM(r2.quantity) FROM reservations r2 WHERE r2.session_id=t.session_id AND r2.id<>t.id AND r2.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')),0),0)::int remaining
      FROM target t LEFT JOIN updated u ON u.id=t.id
    `;
    const row = rows[0];
    if (!row) return { ok: false, code: "NOT_FOUND", message: "예매 정보를 찾을 수 없습니다." };
    if (row.has_checked_in) return { ok: false, code: "CHECKED_IN", message: "일부 또는 전체 인원이 입장 처리되었습니다." };
    if (row.status === "CANCELLED") return { ok: false, code: "ALREADY_CANCELLED", message: "이미 취소된 예매입니다." };
    if (!row.updated_id) return { ok: false, code: "STATE_CHANGED", message: "예매 상태가 변경되었습니다. 다시 조회해주세요." };
    return { ok: true, reservationId: String(row.updated_id), remaining: Number(row.remaining), message: "예매가 취소되었습니다." };
  } catch (error) {
    console.error("[reservation-lifecycle] audience cancellation failed", { code: databaseCode(error) });
    return { ok: false, code: "ERROR", message: "취소 처리 중 오류가 발생했습니다." };
  }
}
