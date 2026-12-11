import Link from "next/link";
import type { Route } from "next";

const links = [
  ["/admin", "대시보드"],
  ["/admin/reservations", "예매 관리"],
  ["/admin/payments", "입금 관리"],
  ["/admin/settings", "공연 설정"],
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
    <header className="border-b border-[var(--line)] bg-[var(--paper-raised)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link className="text-lg font-bold" href="/admin">극단 우아 <span className="ml-2 text-xs font-normal tracking-[0.16em] text-[var(--accent)]">WOOAH ART LAB #1</span></Link>
        <nav className="flex max-w-full gap-2 overflow-x-auto text-sm" aria-label="극단 우아 관리자 메뉴">
          {links.map(([href, label]) => <Link className="whitespace-nowrap border-b-2 border-transparent px-2 py-1 font-semibold hover:border-[var(--accent)]" href={href as Route} key={href}>{label}</Link>)}
        </nav>
      </div>
    </header>
    {children}
  </div>;
}
