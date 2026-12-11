"use client";

import { useState } from "react";
import { RESERVATION_STATUS_LABEL } from "@/lib/preview/mock-performance";
import type {
  PreviewReservationRecord,
  ReservationStatus,
  SinglePerformanceData,
} from "../types";

function PreviewQrWireframe({
  ticketNumber,
  seatLabel,
}: {
  ticketNumber: number;
  seatLabel: string | null;
}) {
  return (
    <div
      className="mx-auto mt-4 flex max-w-xs flex-col items-center border border-dashed p-5 text-center"
      style={{
        borderRadius: "var(--spb-radius-card)",
        borderColor: "var(--spb-border)",
        backgroundColor: "var(--spb-bg-page)",
      }}
    >
      <svg
        aria-label={`미리보기 티켓 ${ticketNumber} QR 자리표시자`}
        className="h-36 w-36"
        viewBox="0 0 120 120"
      >
        <rect
          fill="none"
          height="112"
          stroke="currentColor"
          strokeDasharray="4 4"
          strokeWidth="2"
          width="112"
          x="4"
          y="4"
        />
        <rect fill="currentColor" height="24" width="24" x="14" y="14" />
        <rect fill="currentColor" height="24" width="24" x="82" y="14" />
        <rect fill="currentColor" height="24" width="24" x="14" y="82" />
        <text
          fill="currentColor"
          fontSize="10"
          fontWeight="600"
          textAnchor="middle"
          x="60"
          y="63"
        >
          미리보기 전용
        </text>
      </svg>
      <p className="mt-2.5 text-sm font-semibold">
        티켓 {ticketNumber}
        {seatLabel ? ` · ${seatLabel}` : ""}
      </p>
      <p
        className="mt-1 text-xs font-normal"
        style={{ color: "var(--spb-text-secondary)" }}
      >
        실제 입장용 QR이 아닌 화면 구조 확인용 예시입니다.
      </p>
    </div>
  );
}

export function ReservationLookupView({
  performance,
  initialRecords,
}: {
  performance: SinglePerformanceData;
  initialRecords: PreviewReservationRecord[];
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);
  const [previewStatus, setPreviewStatus] =
    useState<ReservationStatus>("CONFIRMED");
  const [ticketIndex, setTicketIndex] = useState(0);
  const [cancelledLocally, setCancelledLocally] = useState(false);

  const sampleRecord =
    initialRecords.find((record) => record.status === previewStatus) ??
    initialRecords[0];

  const effectiveStatus: ReservationStatus = cancelledLocally
    ? "CANCELLED"
    : previewStatus;

  function handleLookupSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLookupError(null);
    setLookupMessage(null);

    if (!name.trim()) {
      setLookupError("예매자 이름을 입력해주세요.");
      return;
    }
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) {
      setLookupError("연락처는 숫자 8~15자리로 입력해주세요.");
      return;
    }
    if (!/^\d{4,6}$/.test(password)) {
      setLookupError("조회 비밀번호는 숫자 4~6자리로 입력해주세요.");
      return;
    }

    setCancelledLocally(false);
    setLookupMessage(
      `미리보기 안내: 입력하신 정보(${name.trim()} / ${digits})는 실제 DB 조회를 수행하지 않으며, 아래 예시 상태별 화면 구조를 확인할 수 있습니다.`,
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <section
        className="border p-5 sm:p-8"
        style={{
          borderRadius: "var(--spb-radius-card)",
          borderColor: "var(--spb-border)",
          backgroundColor: "var(--spb-bg-surface)",
        }}
      >
        <h1 className="text-2xl font-bold">예매 조회 및 취소</h1>
        <p
          className="mt-1.5 text-sm font-normal"
          style={{ color: "var(--spb-text-secondary)" }}
        >
          《{performance.title}》 · 예매 시 입력한 이름, 연락처, 조회 비밀번호로
          예매 내역을 확인합니다.
        </p>

        <form
          className="mt-6 space-y-4"
          noValidate
          onSubmit={handleLookupSubmit}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                className="block text-sm font-semibold"
                htmlFor="lookup-name"
              >
                예매자 이름
              </label>
              <input
                autoComplete="name"
                className="mt-1.5 min-h-[44px] w-full border px-3.5 text-sm font-normal outline-none focus:border-[var(--spb-accent)]"
                id="lookup-name"
                onChange={(e) => setName(e.target.value)}
                placeholder="김샘플"
                required
                style={{
                  borderRadius: "var(--spb-radius-control)",
                  borderColor: "var(--spb-border)",
                  backgroundColor: "var(--spb-bg-surface)",
                }}
                value={name}
              />
            </div>
            <div>
              <label
                className="block text-sm font-semibold"
                htmlFor="lookup-phone"
              >
                연락처
              </label>
              <input
                autoComplete="tel"
                className="mt-1.5 min-h-[44px] w-full border px-3.5 text-sm font-normal outline-none focus:border-[var(--spb-accent)]"
                id="lookup-phone"
                inputMode="tel"
                onChange={(e) => setPhone(e.target.value)}
                placeholder="010-0000-0000"
                required
                style={{
                  borderRadius: "var(--spb-radius-control)",
                  borderColor: "var(--spb-border)",
                  backgroundColor: "var(--spb-bg-surface)",
                }}
                type="tel"
                value={phone}
              />
            </div>
          </div>

          <div>
            <label
              className="block text-sm font-semibold"
              htmlFor="lookup-password"
            >
              예매 조회 비밀번호
            </label>
            <input
              className="mt-1.5 min-h-[44px] w-full border px-3.5 text-sm font-normal outline-none focus:border-[var(--spb-accent)]"
              id="lookup-password"
              inputMode="numeric"
              maxLength={6}
              onChange={(e) => setPassword(e.target.value)}
              pattern="[0-9]{4,6}"
              placeholder="숫자 4~6자리"
              required
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor: "var(--spb-border)",
                backgroundColor: "var(--spb-bg-surface)",
              }}
              type="password"
              value={password}
            />
          </div>

          {lookupError ? (
            <p
              className="border border-red-400 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
              role="alert"
              style={{ borderRadius: "var(--spb-radius-control)" }}
            >
              {lookupError}
            </p>
          ) : null}

          <button
            className="flex h-12 w-full items-center justify-center px-5 text-base font-semibold"
            style={{
              borderRadius: "var(--spb-radius-control)",
              backgroundColor: "var(--spb-accent)",
              color: "var(--spb-accent-text)",
            }}
            type="submit"
          >
            예매 내역 조회 (미리보기)
          </button>
        </form>

        {lookupMessage ? (
          <p
            className="mt-4 border p-3.5 text-xs leading-5"
            style={{
              borderRadius: "var(--spb-radius-control)",
              borderColor: "var(--spb-border)",
              backgroundColor: "var(--spb-bg-page)",
            }}
          >
            {lookupMessage}
          </p>
        ) : null}
      </section>

      <section
        className="space-y-5 border p-5 sm:p-8"
        style={{
          borderRadius: "var(--spb-radius-card)",
          borderColor: "var(--spb-border)",
          backgroundColor: "var(--spb-bg-surface)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">예매 상태별 화면 미리보기</h2>
            <p
              className="mt-0.5 text-xs font-normal"
              style={{ color: "var(--spb-text-secondary)" }}
            >
              승인 전/후 및 입장/취소 상태 화면을 전환해 확인할 수 있습니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                "PENDING_PAYMENT",
                "CONFIRMED",
                "CHECKED_IN",
                "CANCELLED",
              ] as const
            ).map((status) => {
              const active = effectiveStatus === status;
              return (
                <button
                  className="min-h-[36px] border px-3 py-1.5 text-xs font-semibold"
                  key={status}
                  onClick={() => {
                    setPreviewStatus(status);
                    setCancelledLocally(false);
                    setTicketIndex(0);
                  }}
                  style={{
                    borderRadius: "var(--spb-radius-control)",
                    borderColor: active
                      ? "var(--spb-accent)"
                      : "var(--spb-border)",
                    backgroundColor: active
                      ? "var(--spb-accent)"
                      : "var(--spb-bg-surface)",
                    color: active
                      ? "var(--spb-accent-text)"
                      : "var(--spb-text-primary)",
                  }}
                  type="button"
                >
                  {RESERVATION_STATUS_LABEL[status]}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="border p-4 sm:p-6"
          style={{
            borderRadius: "var(--spb-radius-card)",
            borderColor: "var(--spb-border)",
            backgroundColor: "var(--spb-bg-page)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="border px-2.5 py-1 text-xs font-semibold"
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor: "var(--spb-border)",
                backgroundColor: "var(--spb-bg-surface)",
              }}
            >
              {RESERVATION_STATUS_LABEL[effectiveStatus]} · 예시 데이터
            </span>
            <span
              className="text-xs font-normal"
              style={{ color: "var(--spb-text-secondary)" }}
            >
              {sampleRecord.sessionLabel}
            </span>
          </div>

          <dl
            className="mt-4 divide-y border-y text-sm"
            style={{ borderColor: "var(--spb-border)" }}
          >
            <div className="flex justify-between gap-3 py-2.5">
              <dt style={{ color: "var(--spb-text-secondary)" }}>예매자</dt>
              <dd className="font-semibold">
                {sampleRecord.reserverName} ({sampleRecord.reserverPhone})
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-2.5">
              <dt style={{ color: "var(--spb-text-secondary)" }}>매수 / 금액</dt>
              <dd className="font-normal">
                {sampleRecord.quantity}매 ·{" "}
                {sampleRecord.totalPrice.toLocaleString("ko-KR")}원 (예시)
              </dd>
            </div>
            {sampleRecord.seatLabels.length ? (
              <div className="flex justify-between gap-3 py-2.5">
                <dt style={{ color: "var(--spb-text-secondary)" }}>좌석</dt>
                <dd className="font-normal">
                  {sampleRecord.seatLabels.join(", ")}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-3 py-2.5">
              <dt style={{ color: "var(--spb-text-secondary)" }}>예매번호</dt>
              <dd className="font-semibold">
                {effectiveStatus === "CONFIRMED" ||
                effectiveStatus === "CHECKED_IN"
                  ? (sampleRecord.reservationCode ?? "PREVIEW-CODE")
                  : "입금 승인 후 발급"}
              </dd>
            </div>
          </dl>

          {effectiveStatus === "CONFIRMED" && sampleRecord.tickets.length ? (
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs">
                <button
                  className="min-h-[36px] border px-3 py-1 disabled:opacity-40"
                  disabled={ticketIndex === 0}
                  onClick={() => setTicketIndex((i) => Math.max(0, i - 1))}
                  style={{
                    borderRadius: "var(--spb-radius-control)",
                    borderColor: "var(--spb-border)",
                    backgroundColor: "var(--spb-bg-surface)",
                  }}
                  type="button"
                >
                  이전 티켓
                </button>
                <span className="font-semibold">
                  {ticketIndex + 1} / {sampleRecord.tickets.length}
                </span>
                <button
                  className="min-h-[36px] border px-3 py-1 disabled:opacity-40"
                  disabled={ticketIndex >= sampleRecord.tickets.length - 1}
                  onClick={() =>
                    setTicketIndex((i) =>
                      Math.min(sampleRecord.tickets.length - 1, i + 1),
                    )
                  }
                  style={{
                    borderRadius: "var(--spb-radius-control)",
                    borderColor: "var(--spb-border)",
                    backgroundColor: "var(--spb-bg-surface)",
                  }}
                  type="button"
                >
                  다음 티켓
                </button>
              </div>
              <PreviewQrWireframe
                seatLabel={sampleRecord.tickets[ticketIndex]?.seatLabel ?? null}
                ticketNumber={sampleRecord.tickets[ticketIndex]?.number ?? 1}
              />
            </div>
          ) : null}

          {effectiveStatus === "CHECKED_IN" ? (
            <p
              className="mt-4 border p-3 text-xs font-normal"
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor: "var(--spb-border)",
                backgroundColor: "var(--spb-bg-surface)",
              }}
            >
              입장 완료 시각:{" "}
              {sampleRecord.checkedInAt
                ? new Date(sampleRecord.checkedInAt).toLocaleString("ko-KR")
                : "예시 시각"}
            </p>
          ) : null}

          {effectiveStatus === "PENDING_PAYMENT" ||
          effectiveStatus === "CONFIRMED" ? (
            <div
              className="mt-5 border border-red-300 bg-red-50 p-4 text-xs leading-5 text-red-900"
              style={{ borderRadius: "var(--spb-radius-control)" }}
            >
              <p>
                취소 마감 이전에는 관객이 직접 예매를 취소할 수 있습니다.
                (미리보기에서는 화면 상태만 전환됩니다.)
              </p>
              <button
                className="mt-3 min-h-[44px] border border-red-400 bg-white px-4 py-2 text-sm font-semibold text-red-800"
                onClick={() => setCancelledLocally(true)}
                style={{ borderRadius: "var(--spb-radius-control)" }}
                type="button"
              >
                예매 취소 미리보기
              </button>
            </div>
          ) : null}

          {cancelledLocally ? (
            <p className="mt-3 text-xs font-semibold text-red-800">
              미리보기 안내: 화면상 취소 상태로 전환되었으며 실제 데이터는
              변경되지 않았습니다.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
