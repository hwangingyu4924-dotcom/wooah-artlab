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
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-5 lg:px-8">
          <Link className="truncate text-base font-bold tracking-tight" href="/">극단 우아</Link>
          <Link className="text-sm font-semibold hover:underline" href={"/lookup" as Route}>예매 조회</Link>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-5 py-7 sm:py-10 lg:px-8 lg:py-12">{children}</main>
      <footer className="mt-12 border-t py-6 text-xs" style={{ borderColor: "var(--spb-border)", color: "var(--spb-text-secondary)" }}>
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-5 lg:px-8">
          <span>{title}</span><Link href={"/admin/login" as Route}>관리자</Link>
        </div>
      </footer>
    </div>
  );
}
