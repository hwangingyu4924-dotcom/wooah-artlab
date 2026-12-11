"use client";

import Link from "next/link";
import type { SinglePerformanceData } from "../types";
import { usePreviewContext } from "./PreviewContext";

export function BookingCompleteView({
  performance,
}: {
  performance: SinglePerformanceData;
}) {
  const { bookingDraft, setBookingDraft } = usePreviewContext();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Unmistakable notice: preview data is NOT saved and NOT a real completed booking */}
      <section
        className="border p-5"
        role="alert"
        style={{
          borderRadius: "var(--spb-radius-card)",
          borderColor: "var(--spb-accent)",
          backgroundColor: "var(--spb-bg-subtle)",
        }}
      >
        <p className="text-xs font-semibold">미리보기 안내 · 실제 저장 안 됨</p>
        <h1 className="mt-1.5 text-xl font-bold">
          예매 완료 페이지 미리보기 (실제 예매 미완료)
        </h1>
        <p
          className="mt-2 text-sm font-normal leading-6"
          style={{ color: "var(--spb-text-secondary)" }}
        >
          이 화면은 예매 신청 직후의 안내 화면 구조를 확인하기 위한
          미리보기입니다. 입력하신 내용은 데이터베이스에 저장되지 않았으며,
          실제 예매가 접수되거나 완료된 것이 아닙니다.
        </p>
      </section>

      <section
        className="space-y-6 border p-5 sm:p-8"
        style={{
          borderRadius: "var(--spb-radius-card)",
          borderColor: "var(--spb-border)",
          backgroundColor: "var(--spb-bg-surface)",
        }}
      >
        <div>
          <h2 className="text-lg font-semibold">신청 내역 안내 구조</h2>
          <p
            className="mt-1 text-sm font-normal"
            style={{ color: "var(--spb-text-secondary)" }}
          >
            《{performance.title}》 · 실제 운영 시 입금 확인 대기 상태로 접수되며,
            관리자 승인 후 예매 조회 화면에서 QR 티켓이 발급됩니다.
          </p>
        </div>

        {bookingDraft ? (
          <dl
            className="divide-y border-y text-sm"
            style={{ borderColor: "var(--spb-border)" }}
          >
            <div className="flex justify-between gap-4 py-3">
              <dt style={{ color: "var(--spb-text-secondary)" }}>관람 회차</dt>
              <dd className="text-right font-semibold">
                {bookingDraft.sessionLabel}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt style={{ color: "var(--spb-text-secondary)" }}>인원 / 유형</dt>
              <dd className="text-right font-normal">
                {bookingDraft.quantity}명 · {bookingDraft.ticketTypeName}
                {bookingDraft.seatLabels.length
                  ? ` (${bookingDraft.seatLabels.join(", ")})`
                  : ""}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt style={{ color: "var(--spb-text-secondary)" }}>예매자</dt>
              <dd className="text-right font-normal">
                {bookingDraft.reserverName} ({bookingDraft.reserverPhone})
              </dd>
            </div>
            {bookingDraft.pricingPolicy === "PAID" ? (
              <>
                <div className="flex justify-between gap-4 py-3">
                  <dt style={{ color: "var(--spb-text-secondary)" }}>
                    입금자명
                  </dt>
                  <dd className="text-right font-normal">
                    {bookingDraft.depositorName}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3 font-bold">
                  <dt>예상 입금액 (예시)</dt>
                  <dd>{bookingDraft.totalPrice.toLocaleString("ko-KR")}원</dd>
                </div>
              </>
            ) : null}
            {bookingDraft.requestNote ? (
              <div className="py-3">
                <dt
                  className="text-xs"
                  style={{ color: "var(--spb-text-secondary)" }}
                >
                  요청사항
                </dt>
                <dd className="mt-1 text-sm font-normal">
                  {bookingDraft.requestNote}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <div
            className="border border-dashed p-5 text-sm font-normal"
            style={{
              borderRadius: "var(--spb-radius-control)",
              borderColor: "var(--spb-border)",
              color: "var(--spb-text-secondary)",
            }}
          >
            아직 예매 폼에서 미리보기 신청을 진행하지 않았습니다.{" "}
            <Link className="font-semibold underline" href="/preview/main">
              공연 메인 페이지
            </Link>
            의 예매 폼에서 임시 입력 후 이동하면 입력 내역 요약이 표시됩니다.
          </div>
        )}

        {performance.bankName && (!bookingDraft || bookingDraft.pricingPolicy === "PAID") && (
          <div
            className="border p-4 text-sm"
            style={{
              borderRadius: "var(--spb-radius-control)",
              borderColor: "var(--spb-border)",
              backgroundColor: "var(--spb-bg-page)",
            }}
          >
            <p className="font-semibold">입금 계좌 안내 (예시)</p>
            <p
              className="mt-1 font-normal"
              style={{ color: "var(--spb-text-secondary)" }}
            >
              {performance.bankName} · {performance.accountNumber} ·{" "}
              {performance.accountHolder}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            className="flex h-12 flex-1 items-center justify-center px-5 text-sm font-semibold"
            href="/preview/lookup"
            style={{
              borderRadius: "var(--spb-radius-control)",
              backgroundColor: "var(--spb-accent)",
              color: "var(--spb-accent-text)",
            }}
          >
            예매 조회 및 취소로 이동
          </Link>
          <Link
            className="flex h-12 flex-1 items-center justify-center border px-5 text-sm font-normal"
            href="/preview/main"
            style={{
              borderRadius: "var(--spb-radius-control)",
              borderColor: "var(--spb-border)",
              backgroundColor: "var(--spb-bg-surface)",
            }}
          >
            공연 메인으로 돌아가기
          </Link>
        </div>

        {bookingDraft ? (
          <div className="text-right">
            <button
              className="text-xs underline"
              onClick={() => setBookingDraft(null)}
              style={{ color: "var(--spb-text-secondary)" }}
              type="button"
            >
              임시 입력 내역 초기화
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
