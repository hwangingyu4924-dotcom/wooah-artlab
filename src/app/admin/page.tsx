import Link from "next/link";
import type { Route } from "next";
import { requireOrganizer } from "@/lib/auth/session";
import { getSql } from "@/lib/db/client";
import { env } from "@/lib/env";
import { restoreLivePerformance, updateLiveSession, updateLiveSettings, updateSinglePerformanceDraft } from "@/features/single-performance/actions";
import AdminRefreshButton from "./AdminRefreshButton";

function formatSeoulDateTime(value: unknown) {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date(String(value)));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

async function SinglePerformanceSettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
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
        "save-failed": "설정을 저장하지 못했습니다. 잠시 후 다시 시도해주세요. 서버 오류가 반복되면 운영 로그를 확인해주세요.",
        "event-not-found": "운영 공연을 찾지 못했습니다. 공연 초안과 운영 공연 연결 상태를 확인해주세요.",
      }[query.error] ?? "저장하지 못했습니다. 입력값과 권한을 확인해주세요.")
    : typeof query.restored === "string" ? "공연을 예정 상태로 복구했습니다. 예매 오픈은 비활성 상태입니다."
    : typeof query.saved === "string" ? "설정을 저장했습니다."
    : null;
  const sql = getSql();
  const rows = await sql`
    SELECT e.id,e.title,e.status,e.event_start_at,
      s.bank_name,s.account_number,s.account_holder,s.ticket_price,s.max_tickets_per_person,
      s.reservation_open,s.reservation_close_at,s.deposit_deadline_at,s.cancellation_policy,
      s.venue,s.runtime_minutes,s.inquiry_contact,s.synopsis,s.project_note,s.privacy_retention_period
    FROM events e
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
          <Link className="ha-button-primary px-4 py-2 text-sm" href="/admin/reservations">예매자·입금 관리</Link>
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

type DashboardQuery = Record<string, string | string[] | undefined>;

const dashboardStatusValues = ["all", "valid", "pending", "confirmed", "cancelled"] as const;
const dashboardSortValues = ["newest", "oldest", "name", "depositor", "quantity-desc", "quantity-asc"] as const;
type DashboardStatus = typeof dashboardStatusValues[number];
type DashboardSort = typeof dashboardSortValues[number];

function queryText(query: DashboardQuery, key: string) {
  return typeof query[key] === "string" ? query[key].trim() : "";
}

function dashboardStatus(value: string): DashboardStatus {
  if (!value) return "valid";
  return (dashboardStatusValues as readonly string[]).includes(value) ? value as DashboardStatus : "valid";
}

function dashboardSort(value: string): DashboardSort {
  return (dashboardSortValues as readonly string[]).includes(value) ? value as DashboardSort : "newest";
}

function dashboardPage(value: string) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function dashboardSession(value: string, sessionNumbers: number[]) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && sessionNumbers.includes(parsed) ? parsed : null;
}

function dashboardHref(query: DashboardQuery, changes: Record<string, string | null>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === "string" && value) params.set(key, value);
  }
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  params.set("page", "1");
  const search = params.toString();
  return search ? `/admin?${search}` : "/admin";
}

function formatDashboardDate(value: unknown) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).format(new Date(String(value)));
}

function statusLabel(status: string) {
  return ({ PENDING_PAYMENT: "입금 대기", CONFIRMED: "예매 확정", CANCELLED: "취소", CHECKED_IN: "입장 완료" } as Record<string, string>)[status] ?? status;
}

function sessionStatusLabel(status: string) {
  return ({ OPEN: "예매 가능", CLOSED: "마감", CANCELLED: "취소" } as Record<string, string>)[status] ?? status;
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<DashboardQuery> }) {
  const session = await requireOrganizer();
  const query = await searchParams;
  if (query.view === "settings") return <SinglePerformanceSettingsPage searchParams={Promise.resolve(query)} />;
  const sql = getSql();
  const eventRows = await sql`
    SELECT e.id,e.title,e.status,e.event_start_at,s.reservation_open,s.ticket_price,s.max_tickets_per_person
    FROM events e LEFT JOIN single_performance_settings s ON s.event_id=e.id
    WHERE e.slug=${env.SINGLE_PERFORMANCE_EVENT_SLUG} AND e.organizer_id=${session.organizerId}
    LIMIT 1
  `;
  if (!eventRows[0]) {
    return <main className="mx-auto max-w-4xl px-5 py-12"><h1 className="ha-title text-3xl">운영 대시보드</h1><p className="mt-4 leading-7 text-[#5f5a54]">단일 공연 운영 초안을 찾지 못했습니다. 공연 설정에서 데이터베이스 상태를 확인해주세요.</p><Link className="ha-button-primary mt-6 inline-flex px-4 py-2" href={"/admin/settings" as Route}>공연 설정</Link></main>;
  }
  const event = eventRows[0];
  const sessionRows = await sql`SELECT ps.id,ps.session_number,ps.label,ps.starts_at,ps.status,ps.capacity,
    COALESCE(SUM(r.quantity) FILTER(WHERE r.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')),0)::int booked
    FROM performance_sessions ps LEFT JOIN reservations r ON r.session_id=ps.id
    WHERE ps.event_id=${event.id} GROUP BY ps.id ORDER BY ps.session_number`;
  const sessionNumbers = sessionRows.map((item) => Number(item.session_number)).filter(Number.isInteger);
  const search = queryText(query, "q").slice(0, 100);
  const status = dashboardStatus(queryText(query, "status"));
  const sort = dashboardSort(queryText(query, "sort"));
  const sessionNumber = dashboardSession(queryText(query, "session"), sessionNumbers);
  const requestedPage = dashboardPage(queryText(query, "page"));
  const pageSize = 20;
  const searchPattern = search ? `%${search}%` : null;
  const statusParam = status === "all" ? "" : status === "valid" ? "VALID" : status === "pending" ? "PENDING_PAYMENT" : status === "confirmed" ? "CONFIRMED" : "CANCELLED";
  const [summaryRows, countRows] = await Promise.all([
    sql`SELECT
      COUNT(*)::int total_reservations,
      COALESCE(SUM(quantity),0)::int total_quantity,
      COUNT(*) FILTER(WHERE status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN'))::int valid_reservations,
      COALESCE(SUM(quantity) FILTER(WHERE status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')),0)::int valid_quantity,
      COUNT(*) FILTER(WHERE status='PENDING_PAYMENT')::int pending_reservations,
      COALESCE(SUM(quantity) FILTER(WHERE status='PENDING_PAYMENT'),0)::int pending_quantity,
      COUNT(*) FILTER(WHERE status IN ('CONFIRMED','CHECKED_IN'))::int confirmed_reservations,
      COALESCE(SUM(quantity) FILTER(WHERE status IN ('CONFIRMED','CHECKED_IN')),0)::int confirmed_quantity,
      COUNT(*) FILTER(WHERE status='CANCELLED')::int cancelled_reservations,
      COALESCE(SUM(quantity) FILTER(WHERE status='CANCELLED'),0)::int cancelled_quantity,
      COALESCE(SUM(total_price) FILTER(WHERE status IN ('CONFIRMED','CHECKED_IN')),0)::int confirmed_revenue
      FROM reservations WHERE event_id=${event.id}`,
    sql`SELECT COUNT(*)::int count FROM reservations r JOIN performance_sessions ps ON ps.id=r.session_id
      WHERE r.event_id=${event.id}
        AND (${searchPattern}::text IS NULL OR r.reserver_name ILIKE ${searchPattern} OR r.depositor_name ILIKE ${searchPattern})
        AND (${sessionNumber}::int IS NULL OR ps.session_number=${sessionNumber})
        AND (${statusParam}='' OR (${statusParam}='VALID' AND r.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')) OR (${statusParam}='CONFIRMED' AND r.status IN ('CONFIRMED','CHECKED_IN')) OR r.status=${statusParam})`,
  ]);
  const totalResults = Number(countRows[0]?.count ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalResults / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const offset = (page - 1) * pageSize;
  const reservations = await sql`SELECT r.id,r.reserver_name,r.depositor_name,r.quantity,r.total_price,r.status,r.created_at,ps.label session_label
    FROM reservations r JOIN performance_sessions ps ON ps.id=r.session_id
    WHERE r.event_id=${event.id}
      AND (${searchPattern}::text IS NULL OR r.reserver_name ILIKE ${searchPattern} OR r.depositor_name ILIKE ${searchPattern})
      AND (${sessionNumber}::int IS NULL OR ps.session_number=${sessionNumber})
      AND (${statusParam}='' OR (${statusParam}='VALID' AND r.status IN ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN')) OR (${statusParam}='CONFIRMED' AND r.status IN ('CONFIRMED','CHECKED_IN')) OR r.status=${statusParam})
    ORDER BY
      CASE WHEN ${sort}='newest' THEN r.created_at END DESC,
      CASE WHEN ${sort}='oldest' THEN r.created_at END ASC,
      CASE WHEN ${sort}='name' THEN r.reserver_name END ASC,
      CASE WHEN ${sort}='depositor' THEN r.depositor_name END ASC,
      CASE WHEN ${sort}='quantity-desc' THEN r.quantity END DESC,
      CASE WHEN ${sort}='quantity-asc' THEN r.quantity END ASC,
      r.created_at DESC,r.id DESC
    LIMIT ${pageSize} OFFSET ${offset}`;
  const summary = summaryRows[0] ?? {};
  const sessionStatusValues = sessionRows;
  const statusLabels: Record<string, string> = { SCHEDULED: "공연 예정", IN_PROGRESS: "공연 진행", COMPLETED: "공연 종료", HIDDEN: "비공개", CANCELLED: "공연 취소" };
  const notice = typeof query.restored === "string" ? "공연을 예정 상태로 복구했습니다. 예매 오픈은 비활성 상태입니다." : typeof query.saved === "string" ? "설정을 저장했습니다." : null;
  return <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
    {notice ? <p className="mb-6 border border-[#b8ae9e] bg-[#fbf7f0] p-4 text-sm" role="status">{notice}</p> : null}
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="ha-kicker">극단 우아 · WOOAH ART LAB #1</p><h1 className="ha-title mt-1 text-3xl">운영 대시보드</h1><p className="mt-2 text-sm text-[#5f5a54]">《{String(event.title)}》 · {statusLabels[String(event.status)] ?? String(event.status)}</p></div><div className="flex gap-2"><AdminRefreshButton /><Link className="ha-button-secondary px-4 py-2 text-sm" href="/">관객 화면</Link></div></div>
    <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
      {[
        ["전체 예매", `${Number(summary.total_reservations ?? 0)}건 · ${Number(summary.total_quantity ?? 0)}매`, "all"],
        ["유효 예매", `${Number(summary.valid_reservations ?? 0)}건 · ${Number(summary.valid_quantity ?? 0)}매`, "valid"],
        ["입금 대기", `${Number(summary.pending_reservations ?? 0)}건 · ${Number(summary.pending_quantity ?? 0)}매`, "pending"],
        ["예매 확정", `${Number(summary.confirmed_reservations ?? 0)}건 · ${Number(summary.confirmed_quantity ?? 0)}매`, "confirmed"],
        ["취소", `${Number(summary.cancelled_reservations ?? 0)}건 · ${Number(summary.cancelled_quantity ?? 0)}매`, "cancelled"],
        ["유효 확정 금액", `${Number(summary.confirmed_revenue ?? 0).toLocaleString("ko-KR")}원`, null],
      ].map(([label,value,filter]) => <Link className={`border bg-[#fbf7f0] p-4 ${label === "취소" ? "border-[#d81414] text-[#d81414]" : "border-[#b8ae9e]"} ${filter === status ? "ring-2 ring-[#191716]" : ""}`} href={(filter ? dashboardHref(query, { status: String(filter) }) : "#reservation-list") as Route} key={String(label)}><p className="text-xs opacity-70">{label}</p><p className="mt-2 text-lg font-bold">{String(value)}</p></Link>)}
    </div>
    <section className="mt-8"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="ha-title text-xl">회차별 현황</h2><p className="text-sm text-[#5f5a54]">예매 오픈: {event.reservation_open ? "활성" : "비활성"}</p></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{sessionStatusValues.map((item)=><div className="border-b border-[#b8ae9e] p-4" key={String(item.session_number)}><div className="flex items-center justify-between gap-3"><p className="font-bold">{String(item.label)} · {sessionStatusLabel(String(item.status))}</p><p className="text-sm text-[#5f5a54]">{item.capacity === null ? "정원 미설정" : `${Math.max(0, Number(item.capacity) - Number(item.booked))}석 잔여`}</p></div><p className="mt-2 text-sm text-[#5f5a54]">공연 {formatDashboardDate(item.starts_at)} · 점유 {Number(item.booked)}석 / 정원 {item.capacity === null ? "미설정" : `${Number(item.capacity)}석`}</p>{item.capacity !== null ? <><div className="mt-3 h-2 bg-[#e4ddd2]"><div className={`h-2 ${Number(item.booked) > Number(item.capacity) ? "bg-[#d81414]" : "bg-[#191716]"}`} style={{ width: `${Math.min(100, Number(item.capacity) ? Number(item.booked) / Number(item.capacity) * 100 : 0)}%` }} /></div>{Number(item.booked) > Number(item.capacity) ? <p className="mt-2 text-xs font-semibold text-[#d81414]">정원보다 {Number(item.booked) - Number(item.capacity)}석 초과한 예외 상태입니다.</p> : null}</> : null}</div>)}</div></section>
    <section className="mt-8 flex flex-wrap gap-3"><Link className="ha-button-primary px-4 py-2" href={"/admin/reservations" as Route}>예매 관리</Link><Link className="ha-button-secondary px-4 py-2" href={"/admin/payments" as Route}>입금 관리</Link><Link className="ha-button-secondary px-4 py-2" href={"/admin/settings" as Route}>공연 설정</Link></section>
    <section className="mt-10" id="reservation-list"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="ha-title text-xl">예매 현황</h2><p className="mt-1 text-sm text-[#5f5a54]">검색 결과 {totalResults}건 · {page}/{totalPages}페이지</p></div><Link className="ha-button-primary px-4 py-2 text-sm" href={"/admin/reservations" as Route}>예매 관리</Link></div>
      <form className="mt-4 grid gap-3 border-y border-[#b8ae9e] py-4 sm:grid-cols-2 lg:grid-cols-5" method="get"><input className="ha-input lg:col-span-2" defaultValue={search} name="q" placeholder="예매자명 또는 입금자명 검색" /><select className="ha-input" defaultValue={status} name="status"><option value="valid">유효 예매</option><option value="all">전체 예매</option><option value="pending">입금 대기</option><option value="confirmed">예매 확정</option><option value="cancelled">취소</option></select><select className="ha-input" defaultValue={sessionNumber ? String(sessionNumber) : "all"} name="session"><option value="all">전체 회차</option>{sessionRows.map((item)=><option key={String(item.session_number)} value={String(item.session_number)}>{String(item.label)}</option>)}</select><select className="ha-input" defaultValue={sort} name="sort"><option value="newest">최신 예매순</option><option value="oldest">오래된 예매순</option><option value="name">예매자 이름순</option><option value="depositor">입금자 이름순</option><option value="quantity-desc">매수 많은 순</option><option value="quantity-asc">매수 적은 순</option></select><div className="flex gap-2 sm:col-span-2 lg:col-span-5"><button className="ha-button-primary px-4 py-2 text-sm" type="submit">조회</button><Link className="ha-button-secondary px-4 py-2 text-sm" href="/admin#reservation-list">필터 초기화</Link></div></form>
      <div className="mt-3 overflow-x-auto border-t border-[#b8ae9e]"><table className="min-w-[760px] w-full text-left text-sm"><thead><tr className="border-b border-[#b8ae9e]"><th className="p-3">예매자</th><th className="p-3">입금자명</th><th className="p-3">회차</th><th className="p-3">매수</th><th className="p-3">금액</th><th className="p-3">신청 일시</th><th className="p-3">상태</th></tr></thead><tbody>{reservations.map((item)=><tr className={`border-b border-[#b8ae9e] ${String(item.status) === "CANCELLED" ? "text-[#8f877d]" : ""}`} key={String(item.id)}><td className="p-3">{String(item.reserver_name)}</td><td className="p-3">{String(item.depositor_name)}</td><td className="p-3">{String(item.session_label)}</td><td className="p-3">{Number(item.quantity)}매</td><td className="p-3">{Number(item.total_price).toLocaleString("ko-KR")}원</td><td className="whitespace-nowrap p-3">{formatDashboardDate(item.created_at)}</td><td className={`p-3 font-semibold ${String(item.status) === "CANCELLED" ? "text-[#d81414]" : ""}`}>{statusLabel(String(item.status))}</td></tr>)}</tbody></table>{!reservations.length ? <p className="p-5 text-sm text-[#5f5a54]">조건에 맞는 예매 내역이 없습니다.</p> : null}</div>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm"><span>{totalResults ? `${offset + 1}-${Math.min(offset + pageSize, totalResults)}건 표시` : "0건"}</span><div className="flex gap-2">{page > 1 ? <Link className="ha-button-secondary px-3 py-2" href={dashboardHref(query, { page: String(page - 1) }) as Route}>이전</Link> : <span className="border border-[#b8ae9e] px-3 py-2 text-[#aaa298]">이전</span>}{page < totalPages ? <Link className="ha-button-secondary px-3 py-2" href={dashboardHref(query, { page: String(page + 1) }) as Route}>다음</Link> : <span className="border border-[#b8ae9e] px-3 py-2 text-[#aaa298]">다음</span>}</div></div>
    </section>
  </main>;
}
