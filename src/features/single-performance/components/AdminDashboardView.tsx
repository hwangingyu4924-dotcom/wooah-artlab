"use client";

import { useMemo, useState } from "react";
import { RESERVATION_STATUS_LABEL } from "@/lib/preview/mock-performance";
import type {
  PreviewReservationRecord,
  ReservationStatus,
  SinglePerformanceData,
} from "../types";

type AdminTab = "sessions" | "reservations" | "checkin" | "login";

export function AdminDashboardView({
  performance,
  initialRecords,
}: {
  performance: SinglePerformanceData;
  initialRecords: PreviewReservationRecord[];
}) {
  const [tab, setTab] = useState<AdminTab>("sessions");
  const [records, setRecords] =
    useState<PreviewReservationRecord[]>(initialRecords);
  const [sessionFilter, setSessionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loginEmail, setLoginEmail] = useState("admin@example.invalid");
  const [loginMessage, setLoginMessage] = useState<string | null>(null);
  const [checkInSessionId, setCheckInSessionId] = useState(
    performance.sessions[0]?.id ?? "",
  );

  const sessionStats = useMemo(() => {
    return performance.sessions.map((session) => {
      const sessionRecords = records.filter((r) => r.sessionId === session.id);
      const sumTickets = (status: ReservationStatus) =>
        sessionRecords
          .filter((r) => r.status === status)
          .reduce((acc, r) => acc + r.quantity, 0);
      const pendingQty = sumTickets("PENDING_PAYMENT");
      const confirmedQty = sumTickets("CONFIRMED");
      const checkedInQty = sumTickets("CHECKED_IN");
      const activeQty = pendingQty + confirmedQty + checkedInQty;
      const remainingQty =
        session.remainingCount ??
        Math.max(0, (session.totalCapacity ?? 0) - activeQty);
      return {
        session,
        pendingQty,
        confirmedQty,
        checkedInQty,
        activeQty,
        remainingQty,
      };
    });
  }, [performance.sessions, records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((record) => {
      if (sessionFilter !== "ALL" && record.sessionId !== sessionFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && record.status !== statusFilter) {
        return false;
      }
      if (
        q &&
        !record.reserverName.toLowerCase().includes(q) &&
        !record.depositorName.toLowerCase().includes(q) &&
        !record.reserverPhone.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [records, searchQuery, sessionFilter, statusFilter]);

  function updateRecordStatus(id: string, nextStatus: ReservationStatus) {
    setRecords((current) =>
      current.map((item) => {
        if (item.id !== id) return item;
        const now = new Date().toISOString();
        if (nextStatus === "CONFIRMED") {
          return {
            ...item,
            status: "CONFIRMED",
            reservationCode: item.reservationCode ?? "PREVIEW-APPROVED",
            checkedInAt: null,
            tickets:
              item.tickets.length > 0
                ? item.tickets.map((t) => ({ ...t, checkedInAt: null }))
                : Array.from({ length: item.quantity }, (_, i) => ({
                    number: i + 1,
                    seatLabel: item.seatLabels[i] ?? null,
                    checkedInAt: null,
                  })),
          };
        }
        if (nextStatus === "CHECKED_IN") {
          return {
            ...item,
            status: "CHECKED_IN",
            checkedInAt: now,
            tickets: item.tickets.map((t) => ({ ...t, checkedInAt: now })),
          };
        }
        return {
          ...item,
          status: nextStatus,
          reservationCode:
            nextStatus === "PENDING_PAYMENT" || nextStatus === "CANCELLED"
              ? null
              : item.reservationCode,
          checkedInAt: null,
          tickets:
            nextStatus === "CANCELLED" || nextStatus === "PENDING_PAYMENT"
              ? []
              : item.tickets,
        };
      }),
    );
  }

  return (
    <div className="space-y-6">
      <section
        className="flex flex-wrap items-center justify-between gap-4 border p-4 sm:p-5"
        style={{
          borderRadius: "var(--spb-radius-card)",
          borderColor: "var(--spb-border)",
          backgroundColor: "var(--spb-bg-surface)",
        }}
      >
        <div>
          <h1 className="text-xl font-bold">
            단일 공연 운영 관리 (미리보기 예시 데이터)
          </h1>
          <p
            className="mt-1 text-xs font-normal"
            style={{ color: "var(--spb-text-secondary)" }}
          >
            {performance.title} · 상태 변경 및 체크인은 브라우저 메모리에서만
            시뮬레이션됩니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["sessions", "회차별 예매 인원"],
              ["reservations", "예매자 목록 · 상태 관리"],
              ["checkin", "입장 관리"],
              ["login", "관리자 로그인"],
            ] as const
          ).map(([key, label]) => {
            const active = tab === key;
            return (
              <button
                className="min-h-[40px] border px-3 py-1.5 text-xs font-semibold"
                key={key}
                onClick={() => setTab(key)}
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
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {tab === "login" ? (
        <section
          className="mx-auto max-w-md border p-5 sm:p-7"
          style={{
            borderRadius: "var(--spb-radius-card)",
            borderColor: "var(--spb-border)",
            backgroundColor: "var(--spb-bg-surface)",
          }}
        >
          <h2 className="text-lg font-semibold">관리자 로그인</h2>
          <p
            className="mt-1 text-xs font-normal"
            style={{ color: "var(--spb-text-secondary)" }}
          >
            단일 공연 운영자 전용 로그인 화면입니다.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setLoginMessage(
                `미리보기 안내: ${loginEmail} 로그인 폼 입력을 확인했습니다. 실제 인증은 수행되지 않았습니다.`,
              );
            }}
          >
            <div>
              <label
                className="block text-sm font-semibold"
                htmlFor="admin-email"
              >
                이메일
              </label>
              <input
                className="mt-1.5 min-h-[44px] w-full border px-3.5 text-sm font-normal outline-none focus:border-[var(--spb-accent)]"
                id="admin-email"
                onChange={(e) => setLoginEmail(e.target.value)}
                required
                style={{
                  borderRadius: "var(--spb-radius-control)",
                  borderColor: "var(--spb-border)",
                }}
                type="email"
                value={loginEmail}
              />
            </div>
            <div>
              <label
                className="block text-sm font-semibold"
                htmlFor="admin-password"
              >
                비밀번호
              </label>
              <input
                className="mt-1.5 min-h-[44px] w-full border px-3.5 text-sm font-normal outline-none focus:border-[var(--spb-accent)]"
                defaultValue="preview-password"
                id="admin-password"
                required
                style={{
                  borderRadius: "var(--spb-radius-control)",
                  borderColor: "var(--spb-border)",
                }}
                type="password"
              />
            </div>
            <button
              className="flex h-12 w-full items-center justify-center text-sm font-semibold"
              style={{
                borderRadius: "var(--spb-radius-control)",
                backgroundColor: "var(--spb-accent)",
                color: "var(--spb-accent-text)",
              }}
              type="submit"
            >
              로그인 (미리보기)
            </button>
          </form>
          {loginMessage ? (
            <p
              className="mt-4 border p-3 text-xs leading-5"
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor: "var(--spb-border)",
                backgroundColor: "var(--spb-bg-page)",
              }}
            >
              {loginMessage}
            </p>
          ) : null}
        </section>
      ) : null}

      {tab === "sessions" ? (
        <section
          className="border p-4 sm:p-6"
          style={{
            borderRadius: "var(--spb-radius-card)",
            borderColor: "var(--spb-border)",
            backgroundColor: "var(--spb-bg-surface)",
          }}
        >
          <h2 className="text-lg font-semibold">회차별 예매 인원 현황</h2>
          <p
            className="mt-1 text-xs font-normal"
            style={{ color: "var(--spb-text-secondary)" }}
          >
            각 회차별 정원, 입금 대기, 예매 확정, 입장 완료, 잔여 석을 한눈에
            확인합니다.
          </p>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {sessionStats.map((item) => (
              <article
                className="border p-4"
                key={item.session.id}
                style={{
                  borderRadius: "var(--spb-radius-card)",
                  borderColor: "var(--spb-border)",
                  backgroundColor: "var(--spb-bg-page)",
                }}
              >
                <p className="text-sm font-semibold">{item.session.label}</p>
                <p
                  className="mt-1 text-xs font-normal"
                  style={{ color: "var(--spb-text-secondary)" }}
                >
                  {item.session.totalCapacity !== undefined
                    ? `총 정원 ${item.session.totalCapacity}명 · `
                    : "정원 미정 · "}잔여{" "}
                  {item.remainingQty}명 (예시)
                </p>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div
                    className="border p-2.5"
                    style={{
                      borderRadius: "var(--spb-radius-control)",
                      borderColor: "var(--spb-border)",
                      backgroundColor: "var(--spb-bg-surface)",
                    }}
                  >
                    <dt style={{ color: "var(--spb-text-secondary)" }}>
                      입금 대기
                    </dt>
                    <dd className="mt-1 text-base font-bold">
                      {item.pendingQty}
                    </dd>
                  </div>
                  <div
                    className="border p-2.5"
                    style={{
                      borderRadius: "var(--spb-radius-control)",
                      borderColor: "var(--spb-border)",
                      backgroundColor: "var(--spb-bg-surface)",
                    }}
                  >
                    <dt style={{ color: "var(--spb-text-secondary)" }}>
                      예매 확정
                    </dt>
                    <dd className="mt-1 text-base font-bold">
                      {item.confirmedQty}
                    </dd>
                  </div>
                  <div
                    className="border p-2.5"
                    style={{
                      borderRadius: "var(--spb-radius-control)",
                      borderColor: "var(--spb-border)",
                      backgroundColor: "var(--spb-bg-surface)",
                    }}
                  >
                    <dt style={{ color: "var(--spb-text-secondary)" }}>
                      입장 완료
                    </dt>
                    <dd className="mt-1 text-base font-bold">
                      {item.checkedInQty}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {tab === "reservations" ? (
        <section
          className="space-y-4 border p-4 sm:p-6"
          style={{
            borderRadius: "var(--spb-radius-card)",
            borderColor: "var(--spb-border)",
            backgroundColor: "var(--spb-bg-surface)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">
                예매자 목록 및 상태 관리
              </h2>
              <p
                className="mt-0.5 text-xs font-normal"
                style={{ color: "var(--spb-text-secondary)" }}
              >
                검색, 회차 필터, 상태 필터 및 입금 승인·취소 시뮬레이션을
                제공합니다.
              </p>
            </div>
            <button
              className="min-h-[36px] border px-3 py-1.5 text-xs font-semibold"
              onClick={() => setRecords(initialRecords)}
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor: "var(--spb-border)",
              }}
              type="button"
            >
              예시 목록 초기화
            </button>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <input
              aria-label="예매자 검색"
              className="min-h-[44px] border px-3 text-sm"
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="이름, 입금자명 또는 연락처"
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor: "var(--spb-border)",
                backgroundColor: "var(--spb-bg-surface)",
              }}
              value={searchQuery}
            />
            <select
              aria-label="회차 필터"
              className="min-h-[44px] border px-3 text-sm"
              onChange={(e) => setSessionFilter(e.target.value)}
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor: "var(--spb-border)",
                backgroundColor: "var(--spb-bg-surface)",
              }}
              value={sessionFilter}
            >
              <option value="ALL">전체 회차</option>
              {performance.sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <select
              aria-label="상태 필터"
              className="min-h-[44px] border px-3 text-sm"
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor: "var(--spb-border)",
                backgroundColor: "var(--spb-bg-surface)",
              }}
              value={statusFilter}
            >
              <option value="ALL">전체 상태</option>
              {(
                [
                  "PENDING_PAYMENT",
                  "CONFIRMED",
                  "CHECKED_IN",
                  "CANCELLED",
                ] as const
              ).map((s) => (
                <option key={s} value={s}>
                  {RESERVATION_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs sm:text-sm">
              <thead>
                <tr
                  className="border-b"
                  style={{
                    borderColor: "var(--spb-border)",
                    backgroundColor: "var(--spb-bg-page)",
                  }}
                >
                  <th className="p-3 font-semibold">회차</th>
                  <th className="p-3 font-semibold">예매자 / 입금자</th>
                  <th className="p-3 font-semibold">인원 / 좌석 / 금액</th>
                  <th className="p-3 font-semibold">상태</th>
                  <th className="p-3 font-semibold">처리</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((row) => (
                  <tr
                    className="border-b align-top"
                    key={row.id}
                    style={{ borderColor: "var(--spb-border)" }}
                  >
                    <td className="whitespace-nowrap p-3">
                      {row.sessionLabel.split("·")[0]}
                    </td>
                    <td className="p-3">
                      <p className="font-semibold">
                        {row.reserverName} ({row.reserverPhone})
                      </p>
                      <p style={{ color: "var(--spb-text-secondary)" }}>
                        입금: {row.depositorName}
                      </p>
                    </td>
                    <td className="p-3">
                      <p>
                        {row.quantity}명 · {row.ticketTypeName}
                      </p>
                      <p style={{ color: "var(--spb-text-secondary)" }}>
                        {row.seatLabels.length
                          ? `좌석 ${row.seatLabels.join(", ")} · `
                          : ""}
                        {row.totalPrice.toLocaleString("ko-KR")}원
                      </p>
                    </td>
                    <td className="p-3 font-semibold">
                      {RESERVATION_STATUS_LABEL[row.status]}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1.5">
                        {row.status === "PENDING_PAYMENT" ? (
                          <button
                            className="min-h-[34px] px-3 py-1 text-xs font-semibold"
                            onClick={() =>
                              updateRecordStatus(row.id, "CONFIRMED")
                            }
                            style={{
                              borderRadius: "var(--spb-radius-control)",
                              backgroundColor: "var(--spb-accent)",
                              color: "var(--spb-accent-text)",
                            }}
                            type="button"
                          >
                            입금 승인
                          </button>
                        ) : null}
                        {row.status === "CONFIRMED" ? (
                          <button
                            className="min-h-[34px] border px-3 py-1 text-xs font-normal"
                            onClick={() =>
                              updateRecordStatus(row.id, "PENDING_PAYMENT")
                            }
                            style={{
                              borderRadius: "var(--spb-radius-control)",
                              borderColor: "var(--spb-border)",
                            }}
                            type="button"
                          >
                            승인 취소
                          </button>
                        ) : null}
                        {row.status !== "CANCELLED" &&
                        row.status !== "CHECKED_IN" ? (
                          <button
                            className="min-h-[34px] border border-red-300 px-3 py-1 text-xs text-red-800"
                            onClick={() =>
                              updateRecordStatus(row.id, "CANCELLED")
                            }
                            style={{ borderRadius: "var(--spb-radius-control)" }}
                            type="button"
                          >
                            취소
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === "checkin" ? (
        <section
          className="grid gap-6 border p-4 sm:grid-cols-2 sm:p-6"
          style={{
            borderRadius: "var(--spb-radius-card)",
            borderColor: "var(--spb-border)",
            backgroundColor: "var(--spb-bg-surface)",
          }}
        >
          <div>
            <h2 className="text-lg font-semibold">입장 관리 (QR 체크인)</h2>
            <label className="mt-3 block text-xs font-semibold">
              대상 회차
              <select
                className="mt-1.5 min-h-[44px] w-full border px-3 text-sm font-normal"
                onChange={(e) => setCheckInSessionId(e.target.value)}
                style={{
                  borderRadius: "var(--spb-radius-control)",
                  borderColor: "var(--spb-border)",
                  backgroundColor: "var(--spb-bg-surface)",
                }}
                value={checkInSessionId}
              >
                {performance.sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <div
              className="mt-4 flex aspect-square max-h-64 w-full flex-col items-center justify-center border border-dashed p-4 text-center text-xs"
              style={{
                borderRadius: "var(--spb-radius-card)",
                borderColor: "var(--spb-border)",
                backgroundColor: "var(--spb-bg-page)",
                color: "var(--spb-text-secondary)",
              }}
            >
              <p className="font-semibold">QR 카메라 스캐너 영역</p>
              <p className="mt-1">
                실제 운영 시 후면 카메라로 관객 티켓의 QR 코드를 스캔합니다.
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-base font-semibold">
              선택 회차 입장 대상 목록
            </h3>
            <div className="mt-3 space-y-2">
              {records
                .filter(
                  (r) =>
                    r.sessionId === checkInSessionId &&
                    (r.status === "CONFIRMED" || r.status === "CHECKED_IN"),
                )
                .map((r) => (
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 border p-3.5 text-xs"
                    key={r.id}
                    style={{
                      borderRadius: "var(--spb-radius-control)",
                      borderColor: "var(--spb-border)",
                      backgroundColor: "var(--spb-bg-page)",
                    }}
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        {r.reserverName} · {r.quantity}명
                        {r.seatLabels.length
                          ? ` (${r.seatLabels.join(", ")})`
                          : ""}
                      </p>
                      <p style={{ color: "var(--spb-text-secondary)" }}>
                        상태: {RESERVATION_STATUS_LABEL[r.status]}
                      </p>
                    </div>
                    {r.status === "CONFIRMED" ? (
                      <button
                        className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold"
                        onClick={() => updateRecordStatus(r.id, "CHECKED_IN")}
                        style={{
                          borderRadius: "var(--spb-radius-control)",
                          backgroundColor: "var(--spb-accent)",
                          color: "var(--spb-accent-text)",
                        }}
                        type="button"
                      >
                        입장 처리
                      </button>
                    ) : (
                      <button
                        className="min-h-[38px] border px-3.5 py-1.5 text-xs font-normal"
                        onClick={() => updateRecordStatus(r.id, "CONFIRMED")}
                        style={{
                          borderRadius: "var(--spb-radius-control)",
                          borderColor: "var(--spb-border)",
                          backgroundColor: "var(--spb-bg-surface)",
                        }}
                        type="button"
                      >
                        입장 취소
                      </button>
                    )}
                  </div>
                ))}
              {records.filter(
                (r) =>
                  r.sessionId === checkInSessionId &&
                  (r.status === "CONFIRMED" || r.status === "CHECKED_IN"),
              ).length === 0 ? (
                <p
                  className="border border-dashed p-4 text-xs"
                  style={{
                    borderRadius: "var(--spb-radius-control)",
                    borderColor: "var(--spb-border)",
                    color: "var(--spb-text-secondary)",
                  }}
                >
                  선택한 회차에 입장 대기/완료 상태의 예시 예매가 없습니다.
                </p>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
