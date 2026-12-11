import Link from "next/link";
import type { Route } from "next";
import type { ReactNode } from "react";
import { resolvePerformanceTokens, themeTokensToStyle } from "../theme";
import type { PerformanceThemeTokens } from "../types";

export function LivePerformanceShell({
  title,
  themeOverrides,
  children,
}: {
  title: string;
  themeOverrides?: Partial<PerformanceThemeTokens>;
  children: ReactNode;
}) {
  const style = themeTokensToStyle(resolvePerformanceTokens("editorial-wooah", themeOverrides));
  return (
    <div className="spb-root min-h-screen overflow-x-clip" style={{ ...style, backgroundColor: "var(--spb-bg-page)", color: "var(--spb-text-primary)" }}>
      <header className="border-b" style={{ backgroundColor: "var(--spb-bg-surface)", borderColor: "var(--spb-border)" }}>
        <div className="mx-auto flex min-h-16 max-w-[1040px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
          <Link className="truncate text-base font-bold tracking-tight" href="/">극단 우아</Link>
          <nav aria-label="주요 메뉴" className="flex items-center gap-4 text-sm">
            <Link className="hidden sm:inline hover:underline" href={"/reserve" as Route}>예매</Link>
            <Link className="font-semibold hover:underline" href={"/lookup" as Route}>예매 조회</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1040px] px-5 py-7 sm:px-6 sm:py-10 lg:px-8 lg:py-12">{children}</main>
      <footer className="mt-12 border-t py-8 text-xs" style={{ borderColor: "var(--spb-border)", color: "var(--spb-text-secondary)" }}>
        <div className="mx-auto flex max-w-[1040px] flex-wrap items-center justify-between gap-2 px-5 sm:px-6 lg:px-8">
          <span>프로젝트 극단 우아 · {title}</span><Link href={"/admin/login" as Route}>관리자</Link>
        </div>
      </footer>
    </div>
  );
}
