"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { normalizePhone } from "@/features/reservations/phone";
import type {
  PricingPolicy,
  ReservationType,
  SinglePerformanceData,
} from "../types";
import { usePreviewContext } from "./PreviewContext";
import { SessionSelector } from "./SessionSelector";

export function BookingFormView({
  performance,
  initialSessionId,
}: {
  performance: SinglePerformanceData;
  initialSessionId?: string;
}) {
  const router = useRouter();
  const { pricingPolicy, setPricingPolicy, setBookingDraft } =
    usePreviewContext();

  const defaultSession =
    performance.sessions.find(
      (s) =>
        s.id === initialSessionId &&
        s.status === "OPEN" &&
        s.remainingCount !== 0,
    ) ??
    performance.sessions.find(
      (s) => s.status === "OPEN" && s.remainingCount !== 0,
    ) ??
    performance.sessions[0];

  const [reservationType, setReservationType] = useState<ReservationType>(
    performance.reservationType,
  );
  const [sessionId, setSessionId] = useState(defaultSession?.id ?? "");
  const [ticketTypeId, setTicketTypeId] = useState(
    performance.ticketTypes[0]?.id ?? "",
  );
  const [quantity, setQuantity] = useState(1);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [reserverName, setReserverName] = useState("");
  const [reserverPhone, setReserverPhone] = useState("");
  const [depositorName, setDepositorName] = useState("");
  const [sameAsReserver, setSameAsReserver] = useState(true);
  const [lookupPassword, setLookupPassword] = useState("");
  const [requestNote, setRequestNote] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [showPrivacyDetail, setShowPrivacyDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSession =
    performance.sessions.find((s) => s.id === sessionId) ?? defaultSession;
  const selectedTicketType = performance.ticketTypes.find(
    (t) => t.id === ticketTypeId,
  );
  const isPaid = pricingPolicy === "PAID";
  const unitPrice = isPaid
    ? (selectedTicketType?.price ?? performance.baseTicketPrice ?? 0)
    : 0;
  const effectiveQuantity =
    reservationType === "SEAT_SELECTION" ? selectedSeatIds.length : quantity;
  const totalPrice = useMemo(
    () => unitPrice * effectiveQuantity,
    [unitPrice, effectiveQuantity],
  );

  const maxSelectableQuantity = Math.max(
    1,
    Math.min(
      performance.maxTicketsPerPerson ?? 10,
      selectedSession?.remainingCount ?? performance.maxTicketsPerPerson ?? 10,
    ),
  );

  const maxColumn = Math.max(
    4,
    ...performance.seats.map((seat) => seat.layoutColumn),
  );

  function handleSessionChange(nextId: string) {
    setSessionId(nextId);
    setSelectedSeatIds([]);
    setQuantity(1);
    setError(null);
  }

  function handleQuantityStep(delta: number) {
    setQuantity((prev) =>
      Math.max(1, Math.min(maxSelectableQuantity, prev + delta)),
    );
    setError(null);
  }

  function handlePreviewSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (
      !selectedSession ||
      selectedSession.status !== "OPEN" ||
      selectedSession.remainingCount === 0
    ) {
      setError("예매 가능한 회차를 선택해주세요.");
      return;
    }
    if (reservationType === "SEAT_SELECTION" && selectedSeatIds.length === 0) {
      setError("좌석을 1석 이상 선택해주세요.");
      return;
    }
    if (effectiveQuantity < 1 || effectiveQuantity > maxSelectableQuantity) {
      setError(
        `선택한 회차는 최대 ${maxSelectableQuantity}매까지 예매할 수 있습니다.`,
      );
      return;
    }
    if (!reserverName.trim()) {
      setError("예매자 이름을 입력해주세요.");
      return;
    }
    const cleanPhone = normalizePhone(reserverPhone);
    if (cleanPhone.length < 8 || cleanPhone.length > 15) {
      setError("연락처는 숫자 8~15자리로 입력해주세요.");
      return;
    }
    const resolvedDepositor = isPaid
      ? sameAsReserver
        ? reserverName.trim()
        : depositorName.trim()
      : reserverName.trim();
    if (isPaid && !resolvedDepositor) {
      setError("입금자명을 입력해주세요.");
      return;
    }
    if (!/^\d{4,6}$/.test(lookupPassword)) {
      setError("예매 조회 비밀번호는 숫자 4~6자리로 입력해주세요.");
      return;
    }
    if (!privacyConsent) {
      setError("개인정보 수집 및 이용에 동의해주세요.");
      return;
    }

    const seatLabels = performance.seats
      .filter((seat) => selectedSeatIds.includes(seat.id))
      .map((seat) => seat.label);

    setBookingDraft({
      sessionId: selectedSession.id,
      sessionLabel: selectedSession.label,
      reservationType,
      pricingPolicy,
      ticketTypeId: isPaid ? (selectedTicketType?.id ?? "") : "",
      ticketTypeName:
        pricingPolicy === "FREE"
          ? "무료 예매"
          : pricingPolicy === "TBD"
            ? "가격 정책 미정"
            : (selectedTicketType?.name ?? "기본 티켓"),
      unitPrice,
      quantity: effectiveQuantity,
      seatLabels,
      totalPrice,
      reserverName: reserverName.trim(),
      reserverPhone: cleanPhone,
      depositorName: resolvedDepositor,
      lookupPassword,
      privacyConsent,
      requestNote: requestNote.trim(),
      submittedAt: new Date().toISOString(),
    });

    router.push("/preview/complete");
  }

  return (
    <form
      className="space-y-7"
      id="booking-form-section"
      noValidate
      onSubmit={handlePreviewSubmit}
    >
      <header className="border-b pb-6" style={{ borderColor: "var(--spb-border)" }}>
        <p className="text-xs font-bold tracking-[0.2em] text-[var(--spb-accent)]">
          WOOAH ART LAB #1
        </p>
        <h1 className="mt-3 text-2xl font-black tracking-[-0.04em] sm:text-3xl">
          《{performance.title}》 예매 신청
        </h1>
        <p className="mt-2 text-sm leading-6" style={{ color: "var(--spb-text-secondary)" }}>
          관람할 회차와 인원을 선택한 뒤 예매자 정보를 입력해주세요.
        </p>
      </header>
      {/* Preview-only option bar to inspect PAID/FREE/TBD & FIRST_COME/SEAT_SELECTION */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border px-3.5 py-2.5 text-xs"
        style={{
          borderRadius: "var(--spb-radius-control)",
          borderColor: "var(--spb-border)",
          backgroundColor: "var(--spb-bg-subtle)",
          color: "var(--spb-text-secondary)",
        }}
      >
        <span>미리보기 정책 전환 (확정 전 검토용)</span>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["PAID", "유료(계좌입금)"],
              ["FREE", "무료 공연"],
              ["TBD", "정책 미정"],
            ] as ReadonlyArray<[PricingPolicy, string]>
          ).map(([value, label]) => (
            <button
              className="border px-2 py-1 text-xs"
              key={value}
              onClick={() => setPricingPolicy(value)}
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor:
                  pricingPolicy === value
                    ? "var(--spb-accent)"
                    : "var(--spb-border)",
                backgroundColor:
                  pricingPolicy === value
                    ? "var(--spb-accent)"
                    : "var(--spb-bg-surface)",
                color:
                  pricingPolicy === value
                    ? "var(--spb-accent-text)"
                    : "var(--spb-text-primary)",
                fontWeight: pricingPolicy === value ? 600 : 400,
              }}
              type="button"
            >
              {label}
            </button>
          ))}
          <button
            className="border px-2 py-1 text-xs"
            onClick={() => {
              setReservationType((prev) =>
                prev === "FIRST_COME" ? "SEAT_SELECTION" : "FIRST_COME",
              );
              setSelectedSeatIds([]);
              setError(null);
            }}
            style={{
              borderRadius: "var(--spb-radius-control)",
              borderColor: "var(--spb-border)",
              backgroundColor: "var(--spb-bg-surface)",
              color: "var(--spb-text-primary)",
            }}
            type="button"
          >
            {reservationType === "FIRST_COME" ? "방식: 선착순" : "방식: 좌석지정"}
          </button>
        </div>
      </div>

      {/* 1. 관람 날짜 및 회차 선택 */}
      <fieldset className="space-y-3">
        <legend className="text-base font-semibold">
          1. 관람 날짜 및 회차 선택
        </legend>
        <SessionSelector
          onSelect={handleSessionChange}
          selectedSessionId={sessionId}
          sessions={performance.sessions}
        />
      </fieldset>

      {/* 2. 관람 인원 선택 (Stepper / Seat Selection + Conditional Ticket Type) */}
      <div
        className="space-y-4 border-t pt-6"
        style={{ borderColor: "var(--spb-border)" }}
      >
        <h3 className="text-base font-semibold">2. 관람 인원 선택</h3>

        {reservationType === "FIRST_COME" ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-normal">예매 매수</p>
              <p
                className="text-xs font-normal"
                style={{ color: "var(--spb-text-secondary)" }}
              >
                {performance.maxTicketsPerPerson
                  ? `1인 최대 ${performance.maxTicketsPerPerson}매`
                  : "회차별 예매 가능 인원은 추후 안내됩니다."}
              </p>
            </div>
            <div
              className="inline-flex items-center border"
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor: "var(--spb-border)",
                backgroundColor: "var(--spb-bg-surface)",
              }}
            >
              <button
                aria-label="관람 인원 줄이기"
                className="flex h-11 w-11 items-center justify-center border-r text-lg font-semibold disabled:opacity-40"
                disabled={quantity <= 1}
                onClick={() => handleQuantityStep(-1)}
                style={{ borderColor: "var(--spb-border)" }}
                type="button"
              >
                −
              </button>
              <span
                aria-live="polite"
                className="min-w-[4.5rem] text-center text-sm font-semibold"
              >
                {quantity}명
              </span>
              <button
                aria-label="관람 인원 늘리기"
                className="flex h-11 w-11 items-center justify-center border-l text-lg font-semibold disabled:opacity-40"
                disabled={quantity >= maxSelectableQuantity}
                onClick={() => handleQuantityStep(1)}
                style={{ borderColor: "var(--spb-border)" }}
                type="button"
              >
                +
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span style={{ color: "var(--spb-text-secondary)" }}>
                좌석을 선택해주세요 (최대 {maxSelectableQuantity}석)
              </span>
              <span className="font-semibold">
                선택: {selectedSeatIds.length}석
              </span>
            </div>
            <div
              className="overflow-x-auto border p-3.5"
              style={{
                borderRadius: "var(--spb-radius-card)",
                borderColor: "var(--spb-border)",
                backgroundColor: "var(--spb-bg-page)",
              }}
            >
              <div
                className="mb-4 border-b pb-1.5 text-center text-xs font-semibold tracking-widest"
                style={{
                  borderColor: "var(--spb-border)",
                  color: "var(--spb-text-secondary)",
                }}
              >
                무대
              </div>
              <div
                className="grid gap-1.5"
                style={{
                  gridTemplateColumns: `repeat(${maxColumn}, minmax(2.5rem, 1fr))`,
                }}
              >
                {performance.seats.map((seat) => {
                  const occupied =
                    selectedSession?.occupiedSeatIds.includes(seat.id) ?? false;
                  const selected = selectedSeatIds.includes(seat.id);
                  return (
                    <button
                      aria-pressed={selected}
                      className="min-h-[40px] border px-1.5 text-xs font-semibold disabled:cursor-not-allowed"
                      disabled={occupied || !seat.isActive}
                      key={seat.id}
                      onClick={() => {
                        setSelectedSeatIds((current) => {
                          if (selected) {
                            return current.filter((id) => id !== seat.id);
                          }
                          if (current.length >= maxSelectableQuantity) {
                            return current;
                          }
                          return [...current, seat.id];
                        });
                      }}
                      style={{
                        gridRow: seat.layoutRow,
                        gridColumn: seat.layoutColumn,
                        borderRadius: "var(--spb-radius-control)",
                        borderColor: selected
                          ? "var(--spb-accent)"
                          : "var(--spb-border)",
                        backgroundColor: occupied
                          ? "var(--spb-bg-subtle)"
                          : selected
                            ? "var(--spb-accent)"
                            : "var(--spb-bg-surface)",
                        color: occupied
                          ? "var(--spb-text-secondary)"
                          : selected
                            ? "var(--spb-accent-text)"
                            : "var(--spb-text-primary)",
                      }}
                      type="button"
                    >
                      {occupied ? "매진" : seat.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {isPaid && performance.ticketTypes.length > 0 ? (
          <div>
            <p className="mb-2 text-sm font-normal">티켓 유형 (예시)</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {performance.ticketTypes.map((type) => {
                const selected = ticketTypeId === type.id;
                return (
                  <button
                    aria-pressed={selected}
                    className="flex min-h-[44px] items-center justify-between border px-3.5 py-2 text-sm"
                    key={type.id}
                    onClick={() => setTicketTypeId(type.id)}
                    style={{
                      borderRadius: "var(--spb-radius-control)",
                      borderColor: selected
                        ? "var(--spb-accent)"
                        : "var(--spb-border)",
                      backgroundColor: selected
                        ? "var(--spb-accent)"
                        : "var(--spb-bg-surface)",
                      color: selected
                        ? "var(--spb-accent-text)"
                        : "var(--spb-text-primary)",
                      fontWeight: selected ? 600 : 400,
                    }}
                    type="button"
                  >
                    <span>{type.name}</span>
                    <span>{type.price.toLocaleString("ko-KR")}원</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {/* 3. 예매자 이름 / 4. 연락처 (+ 유료 시 입금자명) / 5. 예매 조회 비밀번호 */}
      <div
        className="space-y-4 border-t pt-6"
        style={{ borderColor: "var(--spb-border)" }}
      >
        <h3 className="text-base font-semibold">예매자 정보</h3>

        <div>
          <label
            className="block text-sm font-semibold"
            htmlFor="spb-reserver-name"
          >
            3. 예매자 이름
          </label>
          <input
            autoComplete="name"
            className="mt-1.5 min-h-[44px] w-full border px-3.5 text-sm font-normal outline-none focus:border-[var(--spb-accent)]"
            id="spb-reserver-name"
            maxLength={80}
            onChange={(e) => setReserverName(e.target.value)}
            placeholder="입장 시 확인할 실명을 입력하세요"
            required
            style={{
              borderRadius: "var(--spb-radius-control)",
              borderColor: "var(--spb-border)",
              backgroundColor: "var(--spb-bg-surface)",
            }}
            type="text"
            value={reserverName}
          />
        </div>

        <div>
          <label
            className="block text-sm font-semibold"
            htmlFor="spb-reserver-phone"
          >
            4. 연락처
          </label>
          <input
            autoComplete="tel"
            className="mt-1.5 min-h-[44px] w-full border px-3.5 text-sm font-normal outline-none focus:border-[var(--spb-accent)]"
            id="spb-reserver-phone"
            inputMode="tel"
            onChange={(e) => setReserverPhone(e.target.value)}
            placeholder="010-0000-0000"
            required
            style={{
              borderRadius: "var(--spb-radius-control)",
              borderColor: "var(--spb-border)",
              backgroundColor: "var(--spb-bg-surface)",
            }}
            type="tel"
            value={reserverPhone}
          />
          <p
            className="mt-1 text-xs font-normal"
            style={{ color: "var(--spb-text-secondary)" }}
          >
            하이픈(-) 없이 숫자만 입력해도 예매 조회 시 동일하게 인식됩니다.
          </p>
        </div>

        {isPaid ? (
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                className="text-sm font-semibold"
                htmlFor="spb-depositor-name"
              >
                입금자명
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs">
                <input
                  checked={sameAsReserver}
                  onChange={(e) => setSameAsReserver(e.target.checked)}
                  type="checkbox"
                />
                <span style={{ color: "var(--spb-text-secondary)" }}>
                  예매자와 동일
                </span>
              </label>
            </div>
            <input
              className="mt-1.5 min-h-[44px] w-full border px-3.5 text-sm font-normal outline-none focus:border-[var(--spb-accent)] disabled:opacity-60"
              disabled={sameAsReserver}
              id="spb-depositor-name"
              maxLength={80}
              onChange={(e) => setDepositorName(e.target.value)}
              placeholder="실제 입금 시 표시되는 이름"
              required={!sameAsReserver}
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor: "var(--spb-border)",
                backgroundColor: sameAsReserver
                  ? "var(--spb-bg-subtle)"
                  : "var(--spb-bg-surface)",
              }}
              type="text"
              value={sameAsReserver ? reserverName : depositorName}
            />
          </div>
        ) : null}

        <div>
          <label
            className="block text-sm font-semibold"
            htmlFor="spb-lookup-password"
          >
            5. 예매 조회 비밀번호
          </label>
          <input
            className="mt-1.5 min-h-[44px] w-full border px-3.5 text-sm font-normal outline-none focus:border-[var(--spb-accent)]"
            id="spb-lookup-password"
            inputMode="numeric"
            maxLength={6}
            onChange={(e) => setLookupPassword(e.target.value)}
            pattern="[0-9]{4,6}"
            placeholder="숫자 4~6자리"
            required
            style={{
              borderRadius: "var(--spb-radius-control)",
              borderColor: "var(--spb-border)",
              backgroundColor: "var(--spb-bg-surface)",
            }}
            type="password"
            value={lookupPassword}
          />
          <p
            className="mt-1 text-xs font-normal"
            style={{ color: "var(--spb-text-secondary)" }}
          >
            별도 회원가입 없이 예매 조회 및 취소 시 사용하는 숫자 4~6자리입니다.
          </p>
        </div>

        <div>
          <label
            className="block text-sm font-normal"
            htmlFor="spb-request-note"
          >
            요청사항 (선택)
          </label>
          <textarea
            className="mt-1.5 min-h-[44px] w-full border px-3.5 py-2.5 text-sm font-normal outline-none focus:border-[var(--spb-accent)]"
            id="spb-request-note"
            maxLength={500}
            onChange={(e) => setRequestNote(e.target.value)}
            placeholder="휠체어석, 일행 안내 등 전달할 내용이 있으면 입력하세요"
            rows={2}
            style={{
              borderRadius: "var(--spb-radius-control)",
              borderColor: "var(--spb-border)",
              backgroundColor: "var(--spb-bg-surface)",
            }}
            value={requestNote}
          />
        </div>
      </div>

      {/* 6. 개인정보 수집 및 이용 동의 */}
      <div
        className="border-t pt-6"
        style={{ borderColor: "var(--spb-border)" }}
      >
        <h3 className="text-base font-semibold">
          6. 개인정보 수집 및 이용 동의
        </h3>
        <div
          className="mt-3 border p-3.5"
          style={{
            borderRadius: "var(--spb-radius-card)",
            borderColor: "var(--spb-border)",
            backgroundColor: "var(--spb-bg-page)",
          }}
        >
          <div className="flex min-h-[44px] items-center justify-between gap-3">
            <label className="flex flex-1 cursor-pointer items-center gap-2.5 text-sm font-normal">
              <input
                checked={privacyConsent}
                className="h-4 w-4 shrink-0"
                onChange={(e) => setPrivacyConsent(e.target.checked)}
                required
                type="checkbox"
              />
              <span>
                <span className="font-semibold">(필수)</span> 예매 확인 및 현장
                입장 관리를 위한 개인정보 수집·이용에 동의합니다.
              </span>
            </label>
            <button
              className="shrink-0 text-xs underline"
              onClick={() => setShowPrivacyDetail((v) => !v)}
              style={{ color: "var(--spb-text-secondary)" }}
              type="button"
            >
              {showPrivacyDetail ? "접기" : "내용 보기"}
            </button>
          </div>
          {showPrivacyDetail ? (
            <div
              className="mt-2.5 border-t pt-2.5 text-xs leading-5"
              style={{
                borderColor: "var(--spb-border)",
                color: "var(--spb-text-secondary)",
              }}
            >
              <p>· 수집 항목: 예매자 이름, 연락처{isPaid ? ", 입금자명" : ""}</p>
              <p>· 수집 목적: 공연 예매 내역 확인, 입금 대조 및 현장 입장 체크인</p>
              <p>· 보유 기간: 공연 종료 및 정산 완료 후 지체 없이 파기</p>
            </div>
          ) : null}
        </div>
      </div>

      {/* 7. 예매 정보 요약 및 신청 버튼 */}
      <div
        className="border-t pt-6"
        style={{ borderColor: "var(--spb-border)" }}
      >
        <h3 className="text-base font-semibold">7. 예매 정보 요약</h3>
        <div
          className="mt-3 space-y-2.5 border p-4 text-sm"
          style={{
            borderRadius: "var(--spb-radius-card)",
            borderColor: "var(--spb-border)",
            backgroundColor: "var(--spb-bg-page)",
          }}
        >
          <div className="flex justify-between gap-3">
            <span style={{ color: "var(--spb-text-secondary)" }}>선택 회차</span>
            <span className="text-right font-semibold">
              {selectedSession?.label ?? "미선택"}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span style={{ color: "var(--spb-text-secondary)" }}>관람 인원</span>
            <span className="font-semibold">
              {effectiveQuantity}명
              {reservationType === "SEAT_SELECTION" && selectedSeatIds.length
                ? ` (${performance.seats
                    .filter((s) => selectedSeatIds.includes(s.id))
                    .map((s) => s.label)
                    .join(", ")})`
                : ""}
            </span>
          </div>
          {isPaid ? (
            <>
              <div className="flex justify-between gap-3">
                <span style={{ color: "var(--spb-text-secondary)" }}>
                  티켓 유형
                </span>
                <span>{selectedTicketType?.name ?? "기본"}</span>
              </div>
              <div
                className="flex justify-between gap-3 border-t pt-2.5 text-base font-bold"
                style={{ borderColor: "var(--spb-border)" }}
              >
                <span>예상 결제 금액 (예시)</span>
                <span>{totalPrice.toLocaleString("ko-KR")}원</span>
              </div>
              <p
                className="pt-1 text-xs leading-5"
                style={{ color: "var(--spb-text-secondary)" }}
              >
                입금 및 관람료 안내는 추후 확정 후 표시됩니다.
              </p>
            </>
          ) : pricingPolicy === "FREE" ? (
            <div
              className="flex justify-between gap-3 border-t pt-2.5 text-base font-bold"
              style={{ borderColor: "var(--spb-border)" }}
            >
              <span>참가비</span>
              <span>무료 (예시)</span>
            </div>
          ) : (
            <p
              className="border-t pt-2.5 text-xs"
              style={{
                borderColor: "var(--spb-border)",
                color: "var(--spb-text-secondary)",
              }}
            >
              티켓 가격 및 결제 정책은 추후 확정 후 안내됩니다.
            </p>
          )}
        </div>

        {error ? (
          <p
            className="mt-4 border border-red-400 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            role="alert"
            style={{ borderRadius: "var(--spb-radius-control)" }}
          >
            {error}
          </p>
        ) : null}

        <button
          className="mt-4 flex h-[52px] w-full items-center justify-center px-5 text-base font-semibold disabled:opacity-50"
          disabled={effectiveQuantity < 1}
          style={{
            borderRadius: "var(--spb-radius-control)",
            backgroundColor: "var(--spb-accent)",
            color: "var(--spb-accent-text)",
          }}
          type="submit"
        >
          예매 신청하기 (미리보기 · 저장 안 됨)
        </button>
      </div>
    </form>
  );
}
