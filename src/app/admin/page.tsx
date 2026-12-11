import Link from "next/link";
import { requireOrganizer } from "@/lib/auth/session";
import { getSql } from "@/lib/db/client";
import { env } from "@/lib/env";
import { restoreLivePerformance, updateLiveSession, updateLiveSettings, updateSinglePerformanceDraft } from "@/features/single-performance/actions";

function formatSeoulDateTime(value: unknown) {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date(String(value)));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requireOrganizer();
  const query = await searchParams;
  const message = typeof query.error === "string"
    ? ({
        "invalid-settings": "숫자 형식을 확인해주세요.",
        "reservation-not-ready": "필수 운영 정보, 공연 상태, 마감 시간, 회차 상태를 확인한 뒤 예매 오픈을 다시 시도해주세요.",
        "invalid-session": "회차 정원과 상태를 확인해주세요.",
        "draft-not-found": "공연 초안을 찾을 수 없습니다.",
        "session-draft-invalid": "공연 회차 초안이 올바르지 않습니다.",
        "restore-unavailable": "취소된 공연을 복구할 수 없습니다. 현재 상태를 확인해주세요.",
      }[query.error] ?? "저장하지 못했습니다. 입력값과 권한을 확인해주세요.")
    : typeof query.restored === "string" ? "공연을 예정 상태로 복구했습니다. 예매 오픈은 비활성 상태입니다."
    : typeof query.saved === "string" ? "설정을 저장했습니다."
    : null;
  const sql = getSql();
  const rows = await sql`
    SELECT e.id,e.title,s.* FROM events e
    LEFT JOIN single_performance_settings s ON s.event_id=e.id
    WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG}
      AND e.organizer_id=${session.organizerId} LIMIT 1
  `;
  if (!rows[0]) {
    const drafts = await sql`
      SELECT d.*,ds.id session_id,ds.session_number,ds.label,ds.starts_at,ds.capacity session_capacity,ds.status session_status
      FROM single_performance_drafts d
      LEFT JOIN single_performance_draft_sessions ds ON ds.draft_id=d.id
      WHERE d.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG}
      ORDER BY ds.session_number
    `;
    const draft = drafts[0];
    if (draft) {
      const sessions = drafts.filter((item) => item.session_id);
      return (
        <main className="mx-auto max-w-5xl px-5 py-8">
          <div className="border-b border-[#b8ae9e] pb-6">
            <p className="ha-kicker">극단 우아 · WOOAH ART LAB #1</p>
            <h1 className="ha-title mt-2 text-3xl">《{String(draft.title)}》 공연 운영 설정</h1>
            <p className="mt-2 text-sm text-[#5f5a54]">{String(draft.project_name)} · {String(draft.subtitle)}</p>
          </div>
          <p className="mt-6 border border-[#b8ae9e] bg-[#fbf7f0] p-4 text-sm leading-6 text-[#5f5a54]">
            현재는 운영 초안 상태입니다. 미확정 값은 비워 둔 채 저장할 수 있으며, 관람료·계좌·정원 등 필수값이 모두 입력되면 실제 공연과 회차가 자동으로 한 번만 생성됩니다. 예매 오픈은 별도로 활성화하지 않습니다.
          </p>
          <form action={updateSinglePerformanceDraft} className="mt-8 grid gap-4 sm:grid-cols-2">
            <input name="draftId" type="hidden" value={String(draft.id)} />
            <h2 className="ha-title text-xl sm:col-span-2">공연 운영 정보</h2>
            <label className="text-sm font-semibold">공연 장소<input className="ha-input mt-1 w-full" defaultValue={draft.venue ?? ""} name="venue" /></label>
            <label className="text-sm font-semibold">러닝타임(분)<input className="ha-input mt-1 w-full" defaultValue={draft.runtime_minutes ?? ""} min="1" name="runtime" type="number" /></label>
            <label className="text-sm font-semibold">공연 문의<input className="ha-input mt-1 w-full" defaultValue={draft.inquiry_contact ?? ""} name="inquiryContact" /></label>
            <label className="text-sm font-semibold">관람료<input className="ha-input mt-1 w-full" defaultValue={draft.ticket_price ?? ""} min="0" name="ticketPrice" type="number" /></label>
            <label className="text-sm font-semibold">1인 최대 예매 인원<input className="ha-input mt-1 w-full" defaultValue={draft.max_tickets_per_person ?? ""} min="1" name="maxTickets" type="number" /></label>
            <label className="text-sm font-semibold">은행명<input className="ha-input mt-1 w-full" defaultValue={draft.bank_name ?? ""} name="bankName" /></label>
            <label className="text-sm font-semibold">계좌번호<input className="ha-input mt-1 w-full" defaultValue={draft.account_number ?? ""} name="accountNumber" /></label>
            <label className="text-sm font-semibold">예금주<input className="ha-input mt-1 w-full" defaultValue={draft.account_holder ?? ""} name="accountHolder" /></label>
            <label className="text-sm font-semibold">입금 기한<input className="ha-input mt-1 w-full" defaultValue={formatSeoulDateTime(draft.deposit_deadline_at)} name="depositDeadline" type="datetime-local" /></label>
            <label className="text-sm font-semibold">예매 마감<input className="ha-input mt-1 w-full" defaultValue={formatSeoulDateTime(draft.reservation_close_at)} name="reservationClose" type="datetime-local" /></label>
            <label className="text-sm font-semibold sm:col-span-2">시놉시스 <span className="font-normal text-[#5f5a54]">(문단 사이 빈 줄)</span><textarea className="ha-input mt-1 min-h-32 w-full" defaultValue={Array.isArray(draft.synopsis) ? draft.synopsis.join("\n\n") : ""} name="synopsis" /></label>
            <label className="text-sm font-semibold sm:col-span-2">기획 의도 <span className="font-normal text-[#5f5a54]">(문단 사이 빈 줄)</span><textarea className="ha-input mt-1 min-h-32 w-full" defaultValue={Array.isArray(draft.project_note) ? draft.project_note.join("\n\n") : ""} name="projectNote" /></label>
            <label className="text-sm font-semibold sm:col-span-2">취소 정책<textarea className="ha-input mt-1 min-h-24 w-full" defaultValue={draft.cancellation_policy ?? ""} name="cancellationPolicy" /></label>
            <label className="text-sm font-semibold sm:col-span-2">개인정보 보유 기간<input className="ha-input mt-1 w-full" defaultValue={draft.privacy_retention_period ?? ""} name="privacyRetentionPeriod" /></label>
            <h2 className="ha-title mt-6 text-xl sm:col-span-2">회차별 정원</h2>
            {sessions.map((item) => <div className="border-b border-[#b8ae9e] py-4 sm:col-span-2" key={String(item.session_id)}>
              <input name={`status${String(item.session_number)}`} type="hidden" value={String(item.session_status ?? "OPEN")} />
              <p className="font-semibold">{String(item.label)} · {new Date(String(item.starts_at)).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" })}</p>
              <label className="mt-2 block max-w-xs text-sm font-semibold">정원<input className="ha-input mt-1 w-full" defaultValue={item.session_capacity ?? ""} min="1" name={`capacity${String(item.session_number)}`} type="number" /></label>
            </div>)}
            <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><input name="reservationOpen" type="checkbox" /> 필수 정보가 모두 입력되어도 예매 오픈은 별도로 검토</label>
            <button className="ha-button-primary px-5 py-3 sm:col-span-2">설정 저장</button>
          </form>
        </main>
      );
    }
    return (
      <main className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="ha-title text-3xl">공연 운영 설정</h1>
        <p className="mt-4 leading-7 text-[#60687a]">
          아직 실제 운영 공연이 생성되지 않았습니다. 미확정 관람료·계좌·정원을 임의로 입력하지 않고 초안 상태로 보존했습니다.
          초기 공연 초안을 찾지 못했습니다. 데이터베이스 시드 상태를 확인해주세요.
        </p>
      </main>
    );
  }
  const event = rows[0];
  const sessions = await sql`
    SELECT ps.*,COALESCE((SELECT SUM(r.quantity)::int FROM reservations r
      WHERE r.session_id=ps.id AND r.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')),0)::int booked
    FROM performance_sessions ps WHERE ps.event_id=${event.id} ORDER BY ps.session_number
  `;
  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      {message ? <p className="mb-6 border border-[#b8ae9e] bg-[#fbf7f0] p-4 text-sm leading-6 text-[#5f5a54]" role="status">{message}</p> : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="ha-kicker">극단 우아 · WOOAH ART LAB #1</p><h1 className="ha-title mt-1 text-3xl">운영 관리</h1><p className="mt-2 text-sm text-[#60687a]">《{String(event.title)}》 · 공연 상태: {String(event.status)}</p></div>
        <div className="flex flex-wrap gap-2">
          <Link className="ha-button-secondary px-4 py-2 text-sm" href="/">관객 화면</Link>
          <Link className="ha-button-primary px-4 py-2 text-sm" href={`/dashboard/events/${String(event.id)}/reservations`}>예매자·입금 관리</Link>
          <Link className="ha-button-secondary px-4 py-2 text-sm" href={`/dashboard/events/${String(event.id)}/check-in`}>입장 처리</Link>
        </div>
      </div>

      {String(event.status) === "CANCELLED" ? <section className="mt-6 border border-[#d81414] bg-[#fff8f5] p-5">
        <p className="font-semibold text-[#d81414]">현재 공연은 취소 상태입니다.</p>
        <p className="mt-2 text-sm leading-6 text-[#5f5a54]">복구해도 기존 예매·입금 기록은 변경하지 않으며, 예매 오픈은 비활성 상태로 유지됩니다.</p>
        <form action={restoreLivePerformance} className="mt-4"><button className="ha-button-primary px-4 py-2 text-sm">공연을 예정 상태로 복구</button></form>
      </section> : null}

      <section className="mt-8"><h2 className="ha-title text-xl">회차별 정원</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">
        {sessions.map((item) => <form action={updateLiveSession} className="ha-card space-y-3 p-5" key={String(item.id)}>
          <p className="font-bold">{String(item.label)}</p><p className="text-sm text-[#60687a]">현재 점유 {Number(item.booked)}명</p>
          <input name="sessionId" type="hidden" value={String(item.id)} />
          <label className="block text-sm font-semibold">정원<input className="ha-input mt-1 w-full" defaultValue={item.capacity === null ? "" : String(item.capacity)} min="1" name="capacity" type="number" /></label>
          <label className="block text-sm font-semibold">상태<select className="ha-input mt-1 w-full" defaultValue={String(item.status)} name="status"><option value="OPEN">예매 가능</option><option value="CLOSED">마감</option><option value="CANCELLED">취소</option></select></label>
          <button className="ha-button-primary px-4 py-2 text-sm">회차 저장</button>
        </form>)}
      </div></section>

      <form action={updateLiveSettings} className="ha-card mt-10 grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="ha-title text-xl sm:col-span-2">공연·입금·콘텐츠 설정</h2>
        <label className="text-sm font-semibold">관람료<input className="ha-input mt-1 w-full" defaultValue={event.ticket_price ?? ""} min="0" name="ticketPrice" type="number" /></label>
        <label className="text-sm font-semibold">1인 최대 매수<input className="ha-input mt-1 w-full" defaultValue={event.max_tickets_per_person ?? ""} min="1" name="maxTickets" type="number" /></label>
        <label className="text-sm font-semibold">은행명<input className="ha-input mt-1 w-full" defaultValue={event.bank_name ?? ""} name="bankName" /></label>
        <label className="text-sm font-semibold">계좌번호<input className="ha-input mt-1 w-full" defaultValue={event.account_number ?? ""} name="accountNumber" /></label>
        <label className="text-sm font-semibold">예금주<input className="ha-input mt-1 w-full" defaultValue={event.account_holder ?? ""} name="accountHolder" /></label>
        <label className="text-sm font-semibold">공연 장소<input className="ha-input mt-1 w-full" defaultValue={event.venue ?? ""} name="venue" /></label>
        <label className="text-sm font-semibold">러닝타임(분)<input className="ha-input mt-1 w-full" defaultValue={event.runtime_minutes ?? ""} min="1" name="runtime" type="number" /></label>
        <label className="text-sm font-semibold">공연 문의<input className="ha-input mt-1 w-full" defaultValue={event.inquiry_contact ?? ""} name="inquiryContact" /></label>
        <label className="text-sm font-semibold">입금 기한<input className="ha-input mt-1 w-full" defaultValue={formatSeoulDateTime(event.deposit_deadline_at)} name="depositDeadline" type="datetime-local" /></label>
        <label className="text-sm font-semibold">예매 마감<input className="ha-input mt-1 w-full" defaultValue={formatSeoulDateTime(event.reservation_close_at)} name="reservationClose" type="datetime-local" /></label>
        <label className="text-sm font-semibold sm:col-span-2">시놉시스 <span className="font-normal text-[#60687a]">(문단 사이 빈 줄)</span><textarea className="ha-input mt-1 min-h-32 w-full" defaultValue={Array.isArray(event.synopsis) ? event.synopsis.join("\n\n") : ""} name="synopsis" /></label>
        <label className="text-sm font-semibold sm:col-span-2">기획 의도 <span className="font-normal text-[#60687a]">(문단 사이 빈 줄)</span><textarea className="ha-input mt-1 min-h-32 w-full" defaultValue={Array.isArray(event.project_note) ? event.project_note.join("\n\n") : ""} name="projectNote" /></label>
        <label className="text-sm font-semibold sm:col-span-2">개인정보 보유 기간<input className="ha-input mt-1 w-full" defaultValue={event.privacy_retention_period ?? ""} name="privacyRetentionPeriod" /></label>
        <label className="text-sm font-semibold sm:col-span-2">취소 정책<textarea className="ha-input mt-1 min-h-24 w-full" defaultValue={event.cancellation_policy ?? ""} name="cancellationPolicy" /></label>
        <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><input defaultChecked={String(event.status) !== "CANCELLED" && Boolean(event.reservation_open)} disabled={String(event.status) === "CANCELLED"} name="reservationOpen" type="checkbox" /> 필수 정보가 모두 입력된 경우에만 예매 오픈</label>
        <button className="ha-button-primary px-5 py-3 sm:col-span-2">설정 저장</button>
      </form>
    </main>
  );
}
