import "server-only";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requireOrganizer } from "@/lib/auth/session";
import { getSql } from "@/lib/db/client";
import { env } from "@/lib/env";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { normalizePhone } from "@/features/reservations/phone";
import { cancelReservationForAudience } from "@/features/reservations/organizer-lifecycle";
import type { PreviewReservationRecord, SinglePerformanceData, LiveReservationReceipt } from "./types";
import type { LiveBookingState, LiveLookupState } from "./action-types";

export type LivePerformance = SinglePerformanceData & {
  eventId: string;
  eventStatus: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "HIDDEN" | "CANCELLED";
  reservationOpen: boolean;
  reservationCloseAt: string | null;
  depositDeadlineAt: string | null;
  cancellationPolicy: string | null;
  privacyRetentionPeriod: string | null;
  settingsReady: boolean;
};

export type LivePerformanceResult =
  | { status: "ready"; performance: LivePerformance }
  | { status: "not_found" }
  | { status: "error" };

function isConfigured(value: unknown) {
  return typeof value === "string" && value.trim().length > 0;
}

function publicCopy(value: unknown) {
  if (typeof value !== "string") return null;
  const copy = value.trim();
  return copy.length > 0 && !/작성\s*예정|미작성/.test(copy) ? copy : null;
}

function publicCopyArray(value: unknown) {
  return Array.isArray(value) ? value.map(publicCopy).filter((copy): copy is string => Boolean(copy)) : [];
}

export async function getLivePerformanceResult(): Promise<LivePerformanceResult> {
  try {
    const sql = getSql();
    const eventRows = await sql`
      SELECT e.id,e.slug,e.title,e.description,e.poster_image_url,e.genre,
        e.status,
        o.organization_name,s.bank_name,s.account_number,s.account_holder,
        s.ticket_price,s.max_tickets_per_person,s.reservation_open,
        s.reservation_close_at,s.deposit_deadline_at,s.cancellation_policy,
        s.venue,s.runtime_minutes,s.inquiry_contact
        ,s.synopsis,s.project_note,s.privacy_retention_period
      FROM events e
      JOIN organizers o ON o.id=e.organizer_id
      LEFT JOIN single_performance_settings s ON s.event_id=e.id
      WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG}
      LIMIT 1
    `;
    const event = eventRows[0];
    if (!event) return { status: "not_found" };

    const sessions = await sql`
      SELECT ps.id,ps.session_number,ps.label,ps.starts_at,ps.cancel_deadline_at,
        ps.capacity,ps.status,
        GREATEST(COALESCE(ps.capacity,0)-COALESCE((
          SELECT SUM(r.quantity)::int FROM reservations r
          WHERE r.session_id=ps.id AND r.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')
        ),0),0)::int AS remaining_count
      FROM performance_sessions ps
      WHERE ps.event_id=${event.id}
      ORDER BY ps.session_number
    `;
    const hasRequiredSettings = Boolean(
      isConfigured(event.bank_name) &&
      isConfigured(event.account_number) &&
      isConfigured(event.account_holder) &&
      event.ticket_price !== null &&
      event.max_tickets_per_person !== null &&
      sessions.length > 0 &&
      sessions.every((session) => session.capacity !== null),
    );
    const reservationOpen = Boolean(
      event.reservation_open &&
      ["SCHEDULED", "IN_PROGRESS"].includes(String(event.status)) &&
      hasRequiredSettings &&
      sessions.some((session) => session.status === "OPEN" && session.capacity !== null) &&
      (!event.reservation_close_at || new Date(String(event.reservation_close_at)).getTime() > Date.now()),
    );
    const cancellationPolicy = publicCopy(event.cancellation_policy);

    return { status: "ready", performance: {
      id: String(event.id),
      eventId: String(event.id),
      eventStatus: String(event.status) as LivePerformance["eventStatus"],
      slug: String(event.slug),
      title: String(event.title),
      subtitle: "1평의 세계 · 쉬운 실험극 · 단 하루의 창작 실험",
      organizationName: String(event.organization_name),
      genre: String(event.genre ?? "연극"),
      venue: event.venue ? String(event.venue) : undefined,
      runtimeMinutes: event.runtime_minutes ? Number(event.runtime_minutes) : undefined,
      posterImageUrl: String(event.poster_image_url ?? "/poster.png"),
      posterAlt: "WOOAH ART LAB #1 공연 포스터",
      description: publicCopy(event.description) ?? "",
      synopsis: publicCopyArray(event.synopsis),
      projectNote: publicCopyArray(event.project_note),
      noticeItems: cancellationPolicy ? [cancellationPolicy] : [],
      reservationType: "FIRST_COME",
      pricingPolicy: "PAID",
      baseTicketPrice: event.ticket_price === null ? undefined : Number(event.ticket_price),
      maxTicketsPerPerson: event.max_tickets_per_person === null ? undefined : Number(event.max_tickets_per_person),
      bankName: event.bank_name ? String(event.bank_name) : undefined,
      accountNumber: event.account_number ? String(event.account_number) : undefined,
      accountHolder: event.account_holder ? String(event.account_holder) : undefined,
      inquiryContact: event.inquiry_contact ? String(event.inquiry_contact) : undefined,
      sessions: sessions.map((session) => ({
        id: String(session.id),
        sessionNumber: Number(session.session_number),
        dateLabel: new Date(String(session.starts_at)).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short", timeZone: "Asia/Seoul" }),
        timeLabel: new Date(String(session.starts_at)).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" }),
        label: String(session.label),
        startsAt: String(session.starts_at),
        cancelDeadlineAt: session.cancel_deadline_at ? String(session.cancel_deadline_at) : "",
        totalCapacity: session.capacity === null ? undefined : Number(session.capacity),
        remainingCount: Number(session.remaining_count),
        occupiedSeatIds: [],
        status: String(session.status) as "OPEN" | "CLOSED" | "CANCELLED",
      })),
      ticketTypes: [],
      seats: [],
      reservationOpen,
      reservationCloseAt: event.reservation_close_at ? String(event.reservation_close_at) : null,
      depositDeadlineAt: event.deposit_deadline_at ? String(event.deposit_deadline_at) : null,
      cancellationPolicy,
      privacyRetentionPeriod: publicCopy(event.privacy_retention_period),
      settingsReady: hasRequiredSettings,
    } };
  } catch (error) {
    const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
    console.error("[single-performance] live performance read failed", { code });
    return { status: "error" };
  }
}

export async function getLivePerformance(): Promise<LivePerformance | null> {
  const result = await getLivePerformanceResult();
  return result.status === "ready" ? result.performance : null;
}

const bookingSchema = z.object({
  requestId: z.string().uuid(),
  sessionId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1),
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(8).max(30),
  depositorName: z.string().trim().min(1).max(80),
  lookupPassword: z.string().regex(/^\d{4,6}$/, "조회 비밀번호는 숫자 4~6자리여야 합니다."),
  privacyConsent: z.literal("on"),
});

function formText(formData: FormData, key: string) {
  return String(formData.get(key) ?? "");
}

function parseSeoulDateTime(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const iso = `${trimmed}:00+09:00`;
  return Number.isNaN(new Date(iso).getTime()) ? null : iso;
}

export async function createLiveReservation(
  _: LiveBookingState,
  formData: FormData,
): Promise<LiveBookingState> {
  const parsed = bookingSchema.safeParse({
    requestId: formText(formData, "requestId"),
    sessionId: formText(formData, "sessionId"),
    quantity: formText(formData, "quantity"),
    name: formText(formData, "name"),
    phone: normalizePhone(formText(formData, "phone")),
    depositorName: formText(formData, "depositorName") || formText(formData, "name"),
    lookupPassword: formText(formData, "lookupPassword"),
    privacyConsent: formText(formData, "privacyConsent"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "입력값을 확인해주세요." };
  if (!(await consumeRateLimit("single-performance-booking", `${parsed.data.phone}:${parsed.data.sessionId}`, 8)))
    return { error: "예매 요청이 너무 많습니다. 잠시 후 다시 시도해주세요." };

  const sql = getSql();
  const reservationId = randomUUID();
  const passwordHash = await hashPassword(parsed.data.lookupPassword);
  try {
    const [, rows] = await sql.transaction((tx) => [
      tx`UPDATE performance_sessions SET updated_at=NOW() WHERE id=${parsed.data.sessionId} RETURNING id`,
      tx`
        INSERT INTO reservations (
          id,event_id,session_id,submission_key,reserver_name,reserver_phone,depositor_name,
          lookup_password_hash,quantity,unit_price,total_price,status
        )
        SELECT ${reservationId},e.id,ps.id,${parsed.data.requestId},${parsed.data.name},${parsed.data.phone},${parsed.data.depositorName},
          ${passwordHash},${parsed.data.quantity},s.ticket_price,s.ticket_price*${parsed.data.quantity},'PENDING_PAYMENT'
        FROM events e
        JOIN performance_sessions ps ON ps.event_id=e.id AND ps.id=${parsed.data.sessionId}
        JOIN single_performance_settings s ON s.event_id=e.id
        WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG}
          AND e.status IN ('SCHEDULED','IN_PROGRESS')
          AND s.reservation_open=TRUE
          AND s.bank_name IS NOT NULL AND btrim(s.bank_name) <> ''
          AND s.account_number IS NOT NULL AND btrim(s.account_number) <> ''
          AND s.account_holder IS NOT NULL AND btrim(s.account_holder) <> ''
          AND s.ticket_price IS NOT NULL AND s.max_tickets_per_person IS NOT NULL
          AND ${parsed.data.quantity} <= s.max_tickets_per_person
          AND ps.status='OPEN' AND ps.capacity IS NOT NULL
          AND ps.capacity >= ${parsed.data.quantity} + COALESCE((
            SELECT SUM(r.quantity) FROM reservations r
            WHERE r.session_id=ps.id AND r.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')
          ),0)
          AND (s.reservation_close_at IS NULL OR s.reservation_close_at > NOW())
        RETURNING id
      `,
    ]);
    if (!rows.length) return { error: "선택한 회차가 마감되었거나 예매 조건을 충족하지 않습니다." };
  } catch (error) {
    const databaseCode = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
    if (databaseCode === "23505") {
      const existing = await sql`SELECT id FROM reservations WHERE submission_key=${parsed.data.requestId} LIMIT 1`;
      if (existing[0]) redirect(`/complete?id=${encodeURIComponent(String(existing[0].id))}` as never);
    }
    return { error: "예매 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요." };
  }
  revalidatePath("/");
  revalidatePath("/reserve");
  revalidatePath("/lookup");
  revalidatePath("/complete");
  revalidatePath("/admin");
  revalidatePath("/admin/reservations");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/check-in");
  redirect(`/complete?id=${encodeURIComponent(reservationId)}` as never);
}

export async function getLiveReservationReceipt(id: string): Promise<LiveReservationReceipt | null> {
  if (!z.string().uuid().safeParse(id).success) return null;
  try {
    const row = (await getSql()`
      SELECT r.id,r.quantity,r.total_price,r.reserver_name,r.reserver_phone,r.depositor_name,r.status,r.created_at,
        ps.label session_label,s.bank_name,s.account_number,s.account_holder,s.deposit_deadline_at
      FROM reservations r
      JOIN events e ON e.id=r.event_id AND e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG}
      JOIN performance_sessions ps ON ps.id=r.session_id
      JOIN single_performance_settings s ON s.event_id=e.id
      WHERE r.id=${id} LIMIT 1
    `)[0];
    if (!row) return null;
    return {
      id: String(row.id), sessionLabel: String(row.session_label), quantity: Number(row.quantity), totalPrice: Number(row.total_price),
      reserverName: String(row.reserver_name), reserverPhone: String(row.reserver_phone), depositorName: String(row.depositor_name),
      status: String(row.status), createdAt: String(row.created_at), bankName: String(row.bank_name ?? ""),
      accountNumber: String(row.account_number ?? ""), accountHolder: String(row.account_holder ?? ""),
      depositDeadlineAt: row.deposit_deadline_at ? String(row.deposit_deadline_at) : null,
    };
  } catch (error) {
    const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
    console.error("[single-performance] reservation receipt read failed", { code });
    return null;
  }
}

export async function lookupLiveReservation(_: LiveLookupState, formData: FormData): Promise<LiveLookupState> {
  const name = formText(formData, "name").trim();
  const phone = normalizePhone(formText(formData, "phone"));
  const password = formText(formData, "lookupPassword");
  if (!name || phone.length < 8 || phone.length > 15 || !/^\d{4,6}$/.test(password))
    return { error: "예매 당시 이름, 연락처, 조회 비밀번호를 확인해주세요." };
  if (!(await consumeRateLimit("single-performance-lookup", `${name}:${phone}`, 10)))
    return { error: "조회 시도가 너무 많습니다. 잠시 후 다시 시도해주세요." };
  const rows = await getSql()`
    SELECT r.id,r.lookup_password_hash FROM reservations r JOIN events e ON e.id=r.event_id
    WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG} AND r.reserver_name=${name}
      AND regexp_replace(r.reserver_phone,'[^0-9]','','g')=${phone}
    ORDER BY r.created_at DESC LIMIT 20
  `;
  for (const row of rows) {
    if (await verifyPassword(password, String(row.lookup_password_hash))) {
      const receipt = await getLiveReservationReceipt(String(row.id));
      return receipt ? { receipt } : { error: "예매 정보를 불러오지 못했습니다." };
    }
  }
  return { error: "일치하는 예매를 찾지 못했습니다." };
}

export async function cancelLiveReservation(_: LiveLookupState, formData: FormData): Promise<LiveLookupState> {
  const lookup = await lookupLiveReservation({}, formData);
  if (!lookup.receipt) return lookup;
  const row = await getSql()`
    SELECT r.id,ps.cancel_deadline_at FROM reservations r JOIN performance_sessions ps ON ps.id=r.session_id WHERE r.id=${lookup.receipt.id}
  `;
  if (!row[0] || !["PENDING_PAYMENT", "CONFIRMED"].includes(lookup.receipt.status)) return { error: "현재 상태에서는 취소할 수 없습니다." };
  if (row[0].cancel_deadline_at && new Date(String(row[0].cancel_deadline_at)).getTime() <= Date.now()) return { error: "취소 마감 시간이 지났습니다." };
  const result = await cancelReservationForAudience(getSql(), String(lookup.receipt.id));
  if (result.ok) {
    revalidatePath("/");
    revalidatePath("/reserve");
    revalidatePath("/lookup");
    revalidatePath("/complete");
    revalidatePath("/admin");
    revalidatePath("/admin/reservations");
    revalidatePath("/admin/payments");
    revalidatePath("/admin/check-in");
    return { cancelled: true };
  }
  return { error: "예매를 취소하지 못했습니다." };
}

function optionalNumber(value: string) {
  return value.trim() ? Number(value) : null;
}

export async function updateLiveSettings(formData: FormData) {
  const session = await requireOrganizer();
  const sql = getSql();
  const values = {
    ticketPrice: optionalNumber(formText(formData, "ticketPrice")),
    maxTickets: optionalNumber(formText(formData, "maxTickets")),
    bankName: formText(formData, "bankName").trim() || null,
    accountNumber: formText(formData, "accountNumber").trim() || null,
    accountHolder: formText(formData, "accountHolder").trim() || null,
    venue: formText(formData, "venue").trim() || null,
    runtime: optionalNumber(formText(formData, "runtime")),
    inquiryContact: formText(formData, "inquiryContact").trim() || null,
    depositDeadline: parseSeoulDateTime(formText(formData, "depositDeadline")),
    cancellationPolicy: formText(formData, "cancellationPolicy").trim() || null,
    privacyRetentionPeriod: formText(formData, "privacyRetentionPeriod").trim() || null,
    synopsis: formText(formData, "synopsis").split(/\r?\n\s*\r?\n/).map((item) => item.trim()).filter(Boolean),
    projectNote: formText(formData, "projectNote").split(/\r?\n\s*\r?\n/).map((item) => item.trim()).filter(Boolean),
    reservationClose: parseSeoulDateTime(formText(formData, "reservationClose")),
    reservationOpen: formText(formData, "reservationOpen") === "on",
  };
  if ([values.ticketPrice, values.maxTickets, values.runtime].some((value) => value !== null && (!Number.isInteger(value) || value < 0))) {
    redirect("/admin?view=settings&error=invalid-settings" as never);
  }
  let eventState;
  let sessionStates;
  try {
    eventState = (await sql`
      SELECT e.status FROM events e
      WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG} AND e.organizer_id=${session.organizerId}
      LIMIT 1
    `)[0];
    sessionStates = await sql`
      SELECT ps.status,ps.capacity
      FROM performance_sessions ps
      JOIN events e ON e.id=ps.event_id
      WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG} AND e.organizer_id=${session.organizerId}
    `;
  } catch (error) {
    const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
    console.error("[single-performance] settings state read failed", { code });
    redirect("/admin?view=settings&error=save-failed" as never);
  }
  const settingsReady = Boolean(
    values.bankName && values.accountNumber && values.accountHolder &&
    values.ticketPrice !== null && values.maxTickets !== null &&
    sessionStates.length > 0 && sessionStates.every((item) => item.capacity !== null),
  );
  const canOpen = Boolean(
    eventState && ["SCHEDULED", "IN_PROGRESS"].includes(String(eventState.status)) &&
    settingsReady && sessionStates.some((item) => item.status === "OPEN" && item.capacity !== null) &&
    (!values.reservationClose || new Date(values.reservationClose).getTime() > Date.now()),
  );
  const requestedReservationOpen = values.reservationOpen;
  values.reservationOpen = requestedReservationOpen && canOpen;
  try {
    const saved = await sql`
      INSERT INTO single_performance_settings(event_id,bank_name,account_number,account_holder,ticket_price,max_tickets_per_person,reservation_open,reservation_close_at,deposit_deadline_at,cancellation_policy,venue,runtime_minutes,inquiry_contact,synopsis,project_note,privacy_retention_period)
      SELECT e.id,${values.bankName},${values.accountNumber},${values.accountHolder},${values.ticketPrice},${values.maxTickets},${values.reservationOpen},${values.reservationClose || null},${values.depositDeadline || null},${values.cancellationPolicy},${values.venue},${values.runtime},${values.inquiryContact},${values.synopsis},${values.projectNote},${values.privacyRetentionPeriod}
      FROM events e WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG} AND e.organizer_id=${session.organizerId}
      ON CONFLICT(event_id) DO UPDATE SET bank_name=EXCLUDED.bank_name,account_number=EXCLUDED.account_number,account_holder=EXCLUDED.account_holder,ticket_price=EXCLUDED.ticket_price,max_tickets_per_person=EXCLUDED.max_tickets_per_person,reservation_open=EXCLUDED.reservation_open,reservation_close_at=EXCLUDED.reservation_close_at,deposit_deadline_at=EXCLUDED.deposit_deadline_at,cancellation_policy=EXCLUDED.cancellation_policy,venue=EXCLUDED.venue,runtime_minutes=EXCLUDED.runtime_minutes,inquiry_contact=EXCLUDED.inquiry_contact,synopsis=EXCLUDED.synopsis,project_note=EXCLUDED.project_note,privacy_retention_period=EXCLUDED.privacy_retention_period
      RETURNING event_id
    `;
    if (!saved.length) redirect("/admin?view=settings&error=event-not-found" as never);
  } catch (error) {
    const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
    console.error("[single-performance] settings save failed", { code });
    redirect("/admin?view=settings&error=save-failed" as never);
  }
  revalidatePath("/");
  revalidatePath("/reserve");
  revalidatePath("/lookup");
  revalidatePath("/complete");
  revalidatePath("/admin");
  if (requestedReservationOpen && !canOpen) redirect("/admin?view=settings&error=reservation-not-ready" as never);
  redirect("/admin?view=settings&saved=1" as never);
}

function parseParagraphs(value: string) {
  return value.split(/\r?\n\s*\r?\n/).map((item) => item.trim()).filter(Boolean);
}

function parseOptionalInteger(value: string, minimum: number) {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= minimum ? parsed : undefined;
}

/** Saves the single-performance draft and promotes it only when all booking-critical values exist. */
export async function updateSinglePerformanceDraft(formData: FormData) {
  const organizerSession = await requireOrganizer();
  const sql = getSql();
  const draftId = formText(formData, "draftId");
  const ticketPrice = parseOptionalInteger(formText(formData, "ticketPrice"), 0);
  const maxTickets = parseOptionalInteger(formText(formData, "maxTickets"), 1);
  const runtime = parseOptionalInteger(formText(formData, "runtime"), 1);
  const capacities = [1, 2].map((number) => parseOptionalInteger(formText(formData, `capacity${number}`), 1));
  const invalidNumber = [ticketPrice, maxTickets, runtime, ...capacities].some((value) => value === undefined);
  if (invalidNumber) redirect("/admin?view=settings&error=invalid-settings" as never);

  const values = {
    venue: formText(formData, "venue").trim() || null,
    runtime,
    inquiryContact: formText(formData, "inquiryContact").trim() || null,
    ticketPrice,
    maxTickets,
    bankName: formText(formData, "bankName").trim() || null,
    accountNumber: formText(formData, "accountNumber").trim() || null,
    accountHolder: formText(formData, "accountHolder").trim() || null,
    depositDeadline: parseSeoulDateTime(formText(formData, "depositDeadline")),
    reservationClose: parseSeoulDateTime(formText(formData, "reservationClose")),
    cancellationPolicy: formText(formData, "cancellationPolicy").trim() || null,
    privacyRetentionPeriod: formText(formData, "privacyRetentionPeriod").trim() || null,
    synopsis: parseParagraphs(formText(formData, "synopsis")),
    projectNote: parseParagraphs(formText(formData, "projectNote")),
    reservationOpen: formText(formData, "reservationOpen") === "on",
  };

  const rows = await sql`
    SELECT d.*, e.id AS existing_event_id
    FROM single_performance_drafts d
    LEFT JOIN events e ON e.slug=d.slug
    WHERE d.id=${draftId}
    LIMIT 1
  `;
  const draft = rows[0];
  if (!draft) redirect("/admin?view=settings&error=draft-not-found" as never);
  const draftSessions = await sql`
    SELECT id,session_number,capacity,status FROM single_performance_draft_sessions
    WHERE draft_id=${draftId} ORDER BY session_number
  `;
  if (draftSessions.length !== 2) redirect("/admin?view=settings&error=session-draft-invalid" as never);

  const hasPromotionValues = Boolean(
    values.venue && values.ticketPrice !== null && values.maxTickets !== null &&
    values.bankName && values.accountNumber && values.accountHolder &&
    capacities.every((value) => value !== null),
  );

  await sql.transaction((tx) => [
    tx`
      UPDATE single_performance_drafts SET venue=${values.venue},runtime_minutes=${values.runtime},
        inquiry_contact=${values.inquiryContact},ticket_price=${values.ticketPrice},max_tickets_per_person=${values.maxTickets},
        bank_name=${values.bankName},account_number=${values.accountNumber},account_holder=${values.accountHolder},
        deposit_deadline_at=${values.depositDeadline},reservation_close_at=${values.reservationClose},
        cancellation_policy=${values.cancellationPolicy},privacy_retention_period=${values.privacyRetentionPeriod},
        synopsis=${values.synopsis},project_note=${values.projectNote},reservation_open=${values.reservationOpen}
      WHERE id=${draftId}
    `,
    tx`UPDATE single_performance_draft_sessions SET capacity=${capacities[0]},status=${formText(formData, "status1") || "OPEN"} WHERE id=${draftSessions[0].id}`,
    tx`UPDATE single_performance_draft_sessions SET capacity=${capacities[1]},status=${formText(formData, "status2") || "OPEN"} WHERE id=${draftSessions[1].id}`,
  ]);

  if (hasPromotionValues && !draft.existing_event_id) {
    await sql.transaction((tx) => [
      tx`
        INSERT INTO events (organizer_id,title,slug,venue,description,poster_image_url,genre,ticket_price,bank_name,account_number,account_holder,inquiry_contact,reservation_type,total_capacity,max_tickets_per_person,cancel_deadline_at,event_start_at,status)
        SELECT o.id,d.title,d.slug,d.venue,d.subtitle,'/poster.png','연극',d.ticket_price,d.bank_name,d.account_number,d.account_holder,d.inquiry_contact,'FIRST_COME',
          (SELECT SUM(ds.capacity)::int FROM single_performance_draft_sessions ds WHERE ds.draft_id=d.id),
          d.max_tickets_per_person,(SELECT MIN(ds.starts_at) FROM single_performance_draft_sessions ds WHERE ds.draft_id=d.id),
          (SELECT MIN(ds.starts_at) FROM single_performance_draft_sessions ds WHERE ds.draft_id=d.id),'SCHEDULED'
        FROM single_performance_drafts d JOIN organizers o ON o.id=${organizerSession.organizerId}
        WHERE d.id=${draftId}
        ON CONFLICT(slug) DO NOTHING
      `,
      tx`
        INSERT INTO single_performance_settings(event_id,bank_name,account_number,account_holder,ticket_price,max_tickets_per_person,reservation_open,reservation_close_at,deposit_deadline_at,cancellation_policy,venue,runtime_minutes,inquiry_contact,synopsis,project_note,privacy_retention_period)
        SELECT e.id,d.bank_name,d.account_number,d.account_holder,d.ticket_price,d.max_tickets_per_person,FALSE,d.reservation_close_at,d.deposit_deadline_at,d.cancellation_policy,d.venue,d.runtime_minutes,d.inquiry_contact,d.synopsis,d.project_note,d.privacy_retention_period
        FROM events e JOIN single_performance_drafts d ON d.slug=e.slug WHERE d.id=${draftId}
        ON CONFLICT(event_id) DO NOTHING
      `,
      tx`
        INSERT INTO performance_sessions(event_id,session_number,label,starts_at,capacity,status)
        SELECT e.id,ds.session_number,ds.label,ds.starts_at,ds.capacity,ds.status
        FROM events e JOIN single_performance_drafts d ON d.slug=e.slug
        JOIN single_performance_draft_sessions ds ON ds.draft_id=d.id
        WHERE d.id=${draftId}
        ON CONFLICT(event_id,session_number) DO NOTHING
      `,
    ]);
  }
  revalidatePath("/");
  revalidatePath("/reserve");
  revalidatePath("/lookup");
  revalidatePath("/complete");
  revalidatePath("/admin");
  redirect("/admin?view=settings&saved=1" as never);
}

export async function updateLiveSession(formData: FormData) {
  const session = await requireOrganizer();
  const capacity = optionalNumber(formText(formData, "capacity"));
  const status = formText(formData, "status");
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1)) redirect("/admin?view=settings&error=invalid-session" as never);
  if (!["OPEN", "CLOSED", "CANCELLED"].includes(status)) redirect("/admin?view=settings&error=invalid-session" as never);
  const sql = getSql();
  await sql`UPDATE performance_sessions ps SET capacity=${capacity},status=${status} FROM events e WHERE ps.id=${formText(formData, "sessionId")} AND e.id=ps.event_id AND e.organizer_id=${session.organizerId}`;
  revalidatePath("/"); revalidatePath("/reserve"); revalidatePath("/lookup"); revalidatePath("/complete"); revalidatePath("/admin");
  redirect("/admin?view=settings&saved=1" as never);
}

export async function restoreLivePerformance() {
  const session = await requireOrganizer();
  const sql = getSql();
  const restored = await sql`
    WITH restored_event AS (
      UPDATE events SET status='SCHEDULED',updated_at=NOW()
      WHERE slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG}
        AND organizer_id=${session.organizerId}
        AND status='CANCELLED'
      RETURNING id
    )
    ,updated_settings AS (
      UPDATE single_performance_settings s SET reservation_open=FALSE,updated_at=NOW()
      FROM restored_event e WHERE s.event_id=e.id
      RETURNING s.event_id
    )
    SELECT id FROM restored_event
  `;
  if (!restored.length) redirect("/admin?error=restore-unavailable" as never);
  revalidatePath("/");
  revalidatePath("/reserve");
  revalidatePath("/lookup");
  revalidatePath("/complete");
  revalidatePath("/admin");
  redirect("/admin?restored=1" as never);
}
