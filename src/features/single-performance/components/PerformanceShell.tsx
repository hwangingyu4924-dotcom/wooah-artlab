"use client";

import Link from "next/link";
import type { Route } from "next";
import type { ReactNode } from "react";
import {
  PERFORMANCE_THEME_PRESETS,
  resolvePerformanceTokens,
  themeTokensToStyle,
} from "../theme";
import type { PerformanceThemeTokens } from "../types";
import { usePreviewContext } from "./PreviewContext";

const PREVIEW_LINKS: ReadonlyArray<{ href: Route; label: string }> = [
  { href: "/preview/main", label: "공연 메인·예매" },
  { href: "/preview/complete", label: "예매 완료" },
  { href: "/preview/lookup", label: "예매 조회·취소" },
  { href: "/preview/admin", label: "관리자" },
  { href: "/preview", label: "미리보기 안내" },
];

export function PerformanceShell({
  brandName,
  title,
  currentHref,
  themeOverrides,
  isAdmin = false,
  children,
}: {
  brandName?: string;
  title?: string;
  currentHref: Route;
  themeOverrides?: Partial<PerformanceThemeTokens>;
  isAdmin?: boolean;
  children: ReactNode;
}) {
  const { themeId, setThemeId } = usePreviewContext();
  const resolvedBrandName = brandName ?? title ?? "SINGLE PERFORMANCE BOOKING";
  // Only apply performance themeOverrides when using default preset so theme switcher works interactively
  const tokens = resolvePerformanceTokens(
    themeId,
    themeId === "editorial-wooah" ? themeOverrides : undefined,
  );
  const style = themeTokensToStyle(tokens);

  return (
    <div
      className="spb-root min-h-screen overflow-x-clip"
      style={{
        ...style,
        backgroundColor: "var(--spb-bg-page)",
        color: "var(--spb-text-primary)",
      }}
    >
      {/* Preview mode notice bar (unobtrusive, clear Korean notice) */}
      <div
        className="border-b px-5 py-2 text-xs"
        role="status"
        style={{
          backgroundColor: "var(--spb-bg-subtle)",
          borderColor: "var(--spb-border)",
          color: "var(--spb-text-primary)",
        }}
      >
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2">
          <p className="font-normal">
            <span className="font-semibold">미리보기 모드</span> · 예시
            데이터이며 실제 예매 저장 및 결제가 이루어지지 않습니다.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <nav
              aria-label="미리보기 화면 이동"
              className="flex flex-wrap items-center gap-2"
            >
              {PREVIEW_LINKS.map((item) => {
                const active = currentHref === item.href;
                return (
                  <Link
                    className="px-2 py-1 text-xs"
                    href={item.href}
                    key={item.href}
                    style={{
                      borderRadius: "var(--spb-radius-control)",
                      fontWeight: active ? 600 : 400,
                      backgroundColor: active
                        ? "var(--spb-bg-surface)"
                        : "transparent",
                      border: active
                        ? "1px solid var(--spb-border)"
                        : "1px solid transparent",
                      color: active
                        ? "var(--spb-text-primary)"
                        : "var(--spb-text-secondary)",
                    }}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <label className="flex items-center gap-1.5">
              <span style={{ color: "var(--spb-text-secondary)" }}>테마</span>
              <select
                aria-label="공연 테마 선택"
                className="border px-2 py-1 text-xs"
                onChange={(event) => setThemeId(event.target.value)}
                style={{
                  borderRadius: "var(--spb-radius-control)",
                  borderColor: "var(--spb-border)",
                  backgroundColor: "var(--spb-bg-surface)",
                  color: "var(--spb-text-primary)",
                }}
                value={themeId}
              >
                {PERFORMANCE_THEME_PRESETS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Minimal official site header: brand name + reservation lookup link */}
      <header
        className="border-b"
        style={{
          backgroundColor: "var(--spb-bg-surface)",
          borderColor: "var(--spb-border)",
        }}
      >
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-5 lg:px-8">
          <Link
            className="truncate text-base font-bold tracking-tight"
            href={isAdmin ? "/preview/admin" : "/preview/main"}
          >
            {isAdmin ? `${resolvedBrandName} · 운영 관리` : "극단 우아"}
          </Link>
          <div className="flex items-center gap-4 text-sm">
            {isAdmin ? (
              <Link
                className="font-normal hover:underline"
                href="/preview/main"
                style={{ color: "var(--spb-text-secondary)" }}
              >
                관객 화면 보기
              </Link>
            ) : (
              <Link
                className="font-semibold hover:underline"
                href="/preview/lookup"
                style={{ color: "var(--spb-text-primary)" }}
              >
                예매 조회
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 py-7 sm:py-10 lg:px-8 lg:py-12">
        {children}
      </main>

      <footer
        className="mt-12 border-t py-6 text-xs"
        style={{
          borderColor: "var(--spb-border)",
          color: "var(--spb-text-secondary)",
        }}
      >
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-5 lg:px-8">
          <span>{resolvedBrandName}</span>
          <span>
            본 페이지는 단일 공연 예매 UI 미리보기입니다 (실제 예매 미지원)
          </span>
        </div>
      </footer>
    </div>
  );
}
