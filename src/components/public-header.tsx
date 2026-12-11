import Link from "next/link";

import { signOutOrganizer } from "@/features/auth/actions";
import { getOrganizerSession } from "@/lib/auth/session";

export async function PublicHeader() {
  const signedIn = Boolean(await getOrganizerSession());

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--paper-raised)]">
      <div className="public-shell flex min-h-16 items-center justify-between gap-5">
        <Link
          className="font-bold tracking-tight text-[var(--ink)]"
          href="/feed"
        >
          극단 우아
        </Link>
        <nav
          className="flex items-center gap-2 text-sm max-sm:hidden sm:gap-5"
          aria-label="주요 메뉴"
        >
          {signedIn ? (
            <>
              <form action={signOutOrganizer}>
                <button
                  className="text-[var(--muted)] hover:text-[var(--accent)]"
                  type="submit"
                >
                  로그아웃
                </button>
              </form>
              <Link className="ha-button-primary px-3.5 py-2" href="/admin">
                관리자
              </Link>
            </>
          ) : (
            <>
              <Link
                className="text-[var(--muted)] hover:text-[var(--accent)]"
                href="/login"
              >
                기획자 로그인
              </Link>
              <Link
                className="ha-button-primary px-3.5 py-2"
                href="/lookup"
              >
                예매 조회
              </Link>
            </>
          )}
        </nav>
        <details className="relative sm:hidden">
          <summary className="ha-button-primary cursor-pointer list-none px-3.5 py-2 text-sm">
            메뉴
          </summary>
          <nav
            className="ha-card absolute right-0 top-12 flex min-w-36 flex-col gap-1 p-2 text-sm"
            aria-label="모바일 주요 메뉴"
          >
            {signedIn ? (
              <>
                <form action={signOutOrganizer}>
                  <button
                    className="w-full px-3 py-2 text-left text-[var(--muted)] hover:text-[var(--accent)]"
                    type="submit"
                  >
                    로그아웃
                  </button>
                </form>
                <Link
                  className="ha-button-primary px-3 py-2 text-center"
                  href="/admin"
                >
                  공연 관리
                </Link>
              </>
            ) : (
              <>
                <Link
                  className="px-3 py-2 text-[var(--muted)] hover:text-[var(--accent)]"
                  href="/login"
                >
                  기획자 로그인
                </Link>
                <Link
                  className="ha-button-primary px-3 py-2 text-center"
                  href="/lookup"
                >
                  예매 조회
                </Link>
              </>
            )}
          </nav>
        </details>
      </div>
    </header>
  );
}
