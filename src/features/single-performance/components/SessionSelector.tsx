"use client";

import type { PerformanceSession } from "../types";

export function SessionSelector({
  sessions,
  selectedSessionId,
  onSelect,
}: {
  sessions: PerformanceSession[];
  selectedSessionId: string;
  onSelect: (sessionId: string) => void;
}) {
  return (
    <div
      aria-label="관람 날짜 및 회차 선택"
      className="grid gap-2.5"
      role="radiogroup"
    >
      {sessions.map((session) => {
        const soldOut =
          session.status !== "OPEN" || session.remainingCount === 0;
        const selected = selectedSessionId === session.id;

        return (
          <button
            aria-checked={selected}
            className="flex min-h-[52px] w-full items-center justify-between gap-3 border px-4 py-3 text-left transition-colors disabled:cursor-not-allowed"
            disabled={soldOut}
            key={session.id}
            onClick={() => onSelect(session.id)}
            role="radio"
            style={{
              borderRadius: "var(--spb-radius-control)",
              borderColor: soldOut
                ? "var(--spb-border)"
                : selected
                  ? "var(--spb-accent)"
                  : "var(--spb-border)",
              backgroundColor: soldOut
                ? "var(--spb-bg-subtle)"
                : selected
                  ? "var(--spb-accent)"
                  : "var(--spb-bg-surface)",
              color: soldOut
                ? "var(--spb-text-secondary)"
                : selected
                  ? "var(--spb-accent-text)"
                  : "var(--spb-text-primary)",
            }}
            type="button"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold">
                {session.sessionNumber}회차 · {session.dateLabel}{" "}
                {session.timeLabel}
              </p>
              <p
                className="mt-0.5 text-xs font-normal"
                style={{
                  color: soldOut
                    ? "var(--spb-text-secondary)"
                    : selected
                      ? "var(--spb-accent-text)"
                      : "var(--spb-text-secondary)",
                  opacity: selected && !soldOut ? 0.85 : 1,
                }}
              >
                {session.remainingCount === undefined
                  ? "정원 및 예매 정책 확정 전"
                  : `잔여 ${session.remainingCount}명`}
              </p>
            </div>
            <span
              className="shrink-0 border px-2.5 py-1 text-xs font-semibold"
              style={{
                borderRadius: "var(--spb-radius-control)",
                borderColor: soldOut
                  ? "var(--spb-border)"
                  : selected
                    ? "rgba(255,255,255,0.45)"
                    : "var(--spb-border)",
                backgroundColor: soldOut
                  ? "var(--spb-bg-page)"
                  : selected
                    ? "transparent"
                    : "var(--spb-bg-page)",
              }}
            >
              {soldOut
                ? "마감"
                : session.remainingCount === undefined
                  ? "예매 가능"
                  : `잔여 ${session.remainingCount}석`}
            </span>
          </button>
        );
      })}
    </div>
  );
}
