import Link from "next/link";
import { redirect } from "next/navigation";
import { PublicHeader } from "@/components/public-header";

import { signInOrganizer } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/components/auth-form";
import { getOrganizerSession } from "@/lib/auth/session";
import type { Route } from "next";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string; signup?: string }>;
}) {
  if (await getOrganizerSession()) redirect("/admin" as Route);
  const query = await searchParams;
  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <PublicHeader />
      <main className="mx-auto max-w-md px-6 py-12 sm:py-20">
        <p className="ha-kicker text-center">Organizer access</p>
        <h1 className="ha-title mt-2 text-center text-3xl">기획자 로그인</h1>
        <p className="mt-3 text-center text-sm text-[var(--muted)]">
          공연과 예매 운영 센터로 돌아오세요.
        </p>
        {query.signup === "disabled" ? (
          <p className="mt-4 border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
            공개 관리자 회원가입은 비활성화되어 있습니다. 서버 터미널에서 초기 관리자 CLI를 실행해주세요.
          </p>
        ) : null}
        <AuthForm action={signInOrganizer} mode="login" />
        {query.reset === "1" ? (
          <p className="mt-4 text-center text-sm font-semibold text-emerald-700">
            비밀번호를 변경했습니다. 새 비밀번호로 로그인해주세요.
          </p>
        ) : null}
        <p className="mt-4 text-center text-sm">
          <Link className="font-bold text-[var(--accent)]" href="/forgot-password">
            비밀번호를 잊으셨나요?
          </Link>
        </p>
        <p className="mt-5 text-center text-sm text-[var(--muted)]">
          계정이 없나요?{" "}
          <Link className="font-bold text-[var(--accent)]" href="/signup">
            회원가입
          </Link>
        </p>
      </main>
    </div>
  );
}
