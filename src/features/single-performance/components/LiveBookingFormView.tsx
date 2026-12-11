"use client";

import { useActionState, useState } from "react";
import type { SinglePerformanceData } from "../types";
import { createLiveReservation } from "../actions";
import type { LiveBookingState } from "../action-types";

const initialState: LiveBookingState = {};

export function LiveBookingFormView({
  performance,
}: {
  performance: SinglePerformanceData & { reservationOpen: boolean; settingsReady: boolean; depositDeadlineAt: string | null };
}) {
  const [state, action, pending] = useActionState(createLiveReservation, initialState);
  const [sessionId, setSessionId] = useState(performance.sessions[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [sameAsReserver, setSameAsReserver] = useState(true);
  const [requestId] = useState(() => globalThis.crypto.randomUUID());
  const selectedSession = performance.sessions.find((session) => session.id === sessionId);
  const maxQuantity = Math.max(1, Math.min(performance.maxTicketsPerPerson ?? 1, selectedSession?.remainingCount ?? 0));
  const totalPrice = (performance.baseTicketPrice ?? 0) * quantity;

  function changeSession(id: string) {
    setSessionId(id);
    setQuantity(1);
  }

  return (
    <form action={action} className="mx-auto max-w-2xl space-y-7" noValidate>
      <header className="border-b pb-6" style={{ borderColor: "var(--spb-border)" }}>
        <p className="text-xs font-bold tracking-[0.2em] text-[var(--spb-accent)]">WOOAH ART LAB #1</p>
        <h1 className="mt-3 text-2xl font-black sm:text-3xl">《{performance.title}》 예매</h1>
        <p className="mt-2 text-sm leading-6" style={{ color: "var(--spb-text-secondary)" }}>회차와 인원을 선택하고 예매 정보를 입력해주세요.</p>
      </header>
      {!performance.settingsReady ? (
        <div className="border p-5 text-sm leading-6" role="alert" style={{ borderColor: "var(--spb-accent)", backgroundColor: "var(--spb-bg-subtle)" }}>
          관람료, 계좌 정보, 회차별 정원 등 운영 정보가 아직 입력되지 않아 실제 예매를 오픈할 수 없습니다.
        </div>
      ) : !performance.reservationOpen ? (
        <div className="border p-5 text-sm leading-6" role="status" style={{ borderColor: "var(--spb-border)", backgroundColor: "var(--spb-bg-subtle)" }}>현재 예매가 열려 있지 않습니다.</div>
      ) : null}

      <fieldset className="space-y-3" disabled={!performance.reservationOpen}>
        <legend className="text-base font-bold">공연 회차</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {performance.sessions.map((session) => {
            const available = session.status === "OPEN" && (session.remainingCount ?? 0) > 0;
            return (
              <button className="border p-4 text-left disabled:cursor-not-allowed disabled:opacity-45" key={session.id} onClick={() => changeSession(session.id)} style={{ borderColor: session.id === sessionId ? "var(--spb-accent)" : "var(--spb-border)", backgroundColor: session.id === sessionId ? "var(--spb-bg-subtle)" : "transparent" }} type="button" disabled={!available}>
                <span className="block font-bold">{session.label}</span>
                <span className="mt-1 block text-sm" style={{ color: "var(--spb-text-secondary)" }}>{available ? `잔여 ${session.remainingCount}명` : session.status === "OPEN" ? "매진" : "예매 마감"}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="space-y-3 border-t pt-6" disabled={!performance.reservationOpen} style={{ borderColor: "var(--spb-border)" }}>
        <legend className="text-base font-bold">관람 인원</legend>
        <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: "var(--spb-border)" }}>
          <span className="text-sm">1인 최대 {performance.maxTicketsPerPerson}매</span>
          <div className="inline-flex items-center border" style={{ borderColor: "var(--spb-border)" }}>
            <button aria-label="인원 줄이기" className="h-11 w-11 border-r text-lg disabled:opacity-40" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))} type="button">−</button>
            <span className="min-w-16 text-center text-sm font-bold">{quantity}명</span>
            <button aria-label="인원 늘리기" className="h-11 w-11 border-l text-lg disabled:opacity-40" disabled={quantity >= maxQuantity} onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))} type="button">＋</button>
          </div>
        </div>
        <div className="flex justify-between text-base font-bold"><span>총 입금 금액</span><span>{totalPrice.toLocaleString("ko-KR")}원</span></div>
        <input name="sessionId" type="hidden" value={sessionId} /><input name="quantity" type="hidden" value={quantity} />
        <input name="requestId" type="hidden" value={requestId} />
      </fieldset>

      <fieldset className="space-y-4 border-t pt-6" disabled={!performance.reservationOpen} style={{ borderColor: "var(--spb-border)" }}>
        <legend className="text-base font-bold">예매자 정보</legend>
        <label className="block text-sm font-semibold">이름<input autoComplete="name" className="mt-2 min-h-12 w-full border bg-transparent px-3" name="name" required style={{ borderColor: "var(--spb-border)" }} /></label>
        <label className="block text-sm font-semibold">연락처<input autoComplete="tel" className="mt-2 min-h-12 w-full border bg-transparent px-3" inputMode="tel" name="phone" placeholder="010-1234-5678" required style={{ borderColor: "var(--spb-border)" }} /></label>
        <label className="flex items-center gap-2 text-sm"><input checked={sameAsReserver} onChange={(event) => setSameAsReserver(event.target.checked)} type="checkbox" /> 입금자명은 예매자 이름과 같습니다.</label>
        <label className="block text-sm font-semibold">입금자명<input autoComplete="off" className="mt-2 min-h-12 w-full border bg-transparent px-3 disabled:opacity-50" defaultValue="" disabled={sameAsReserver} name="depositorName" placeholder={sameAsReserver ? "예매자 이름으로 입금" : "실제 입금자명"} required style={{ borderColor: "var(--spb-border)" }} /></label>
        <label className="block text-sm font-semibold">예매 조회 비밀번호<input className="mt-2 min-h-12 w-full border bg-transparent px-3" inputMode="numeric" maxLength={6} minLength={4} name="lookupPassword" pattern="[0-9]{4,6}" placeholder="숫자 4~6자리" required type="password" style={{ borderColor: "var(--spb-border)" }} /></label>
        <label className="flex items-start gap-2 text-sm leading-6"><input className="mt-1" name="privacyConsent" required type="checkbox" /> 개인정보 수집 및 이용에 동의합니다.</label>
      </fieldset>
      <p className="text-sm leading-6" style={{ color: "var(--spb-text-secondary)" }}>입금 기한: {performance.depositDeadlineAt ? new Date(performance.depositDeadlineAt).toLocaleString("ko-KR") : "관리자 안내"}</p>
      {state.error ? <p className="border border-red-700 p-4 text-sm text-red-700" role="alert">{state.error}</p> : null}
      <button className="flex min-h-14 w-full items-center justify-center bg-[var(--spb-accent)] px-6 text-base font-bold !text-white disabled:cursor-not-allowed disabled:opacity-50" disabled={pending || !performance.reservationOpen} type="submit">{pending ? "접수 중..." : "예매 신청하기"}</button>
    </form>
  );
}
