import Link from "next/link";
import type { Route } from "next";
import { PerformanceShell } from "@/features/single-performance/components/PerformanceShell";
import { PERFORMANCE_THEME_PRESETS } from "@/features/single-performance/theme";
import { PREVIEW_PERFORMANCE } from "@/lib/preview/mock-performance";

const SCREENS: ReadonlyArray<{
  href: Route;
  group: "관객용" | "관리자용";
  title: string;
  description: string;
}> = [
  {
    href: "/preview/main",
    group: "관객용",
    title: "단일 공연 메인 페이지",
    description:
      "포스터/키비주얼 슬롯, 공연 기본 정보, 회차 선택 및 회차별 잔여 정원, 예매 CTA",
  },
  {
    href: "/preview/reserve",
    group: "관객용",
    title: "공연 예매 폼",
    description:
      "회차 선택, 선착순/좌석 지정 모드 전환, 티켓 타입, 신청자 정보, 입금 계좌 안내 (미저장 시뮬레이션)",
  },
  {
    href: "/preview/complete",
    group: "관객용",
    title: "예매 완료 페이지 구조",
    description:
      "신청 직후 입금 대기 안내 및 계좌 요약 구조 (미리보기에서는 실제 미완료로 명시)",
  },
  {
    href: "/preview/lookup",
    group: "관객용",
    title: "예매 조회 및 취소",
    description:
      "이름+연락처+조회 패스워드 폼, 상태별(입금대기/확정QR/입장완료/취소) 전환 및 취소 시뮬레이션",
  },
  {
    href: "/preview/admin",
    group: "관리자용",
    title: "관리자 운영 통합 미리보기",
    description:
      "로그인 구조, 회차별 예매 인원 현황, 예매자 목록 및 상태 관리, 입장(QR) 관리",
  },
];

export default function PreviewHubPage() {
  return (
    <PerformanceShell
      currentHref="/preview"
      title={PREVIEW_PERFORMANCE.title}
    >
      <div className="space-y-6">
        <section
          className="border p-5 sm:p-7"
          style={{
            borderRadius: "var(--spb-radius-card)",
            borderColor: "var(--spb-border)",
            backgroundColor: "var(--spb-bg-surface)",
          }}
        >
          <p
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--spb-text-muted)" }}
          >
            Single Performance Booking · DB-Free UI Preview
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            단일 공연 예매 서비스 UI 구조 미리보기
          </h1>
          <p
            className="mt-2 text-sm leading-6"
            style={{ color: "var(--spb-text-muted)" }}
          >
            이 환경은 Neon DB 연결 없이 관객용·관리자용 화면 구조, 예매 폼 입력
            흐름, 회차별 정원 표시, 공연별 테마 토큰 교체 구조를 검토하기 위한
            독립 와이어프레임입니다. 기존 운영 DB 및 기존 서버 로직은 변경되지
            않았습니다.
          </p>
          <p
            className="mt-3 border p-3 text-xs leading-5"
            style={{
              borderRadius: "var(--spb-radius-button)",
              borderColor: "var(--spb-border)",
              backgroundColor: "var(--spb-bg-subtle)",
            }}
          >
            제외된 기존 화면: 다중 공연 피드(`/feed`), 장르/인기 공연 탐색,
            일반 방문자용 기획자 회원가입(`/signup`)은 신규 관객 UI에서
            제외됩니다.
          </p>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          {SCREENS.map((screen) => (
            <Link
              className="block border p-5 transition hover:opacity-90"
              href={screen.href}
              key={screen.href}
              style={{
                borderRadius: "var(--spb-radius-card)",
                borderColor: "var(--spb-border)",
                backgroundColor: "var(--spb-bg-surface)",
              }}
            >
              <span
                className="inline-block border px-2 py-0.5 text-[11px] font-bold"
                style={{
                  borderRadius: "var(--spb-radius-button)",
                  borderColor: "var(--spb-border)",
                  backgroundColor: "var(--spb-bg-subtle)",
                }}
              >
                {screen.group}
              </span>
              <h2 className="mt-2 text-base font-bold">{screen.title} →</h2>
              <p
                className="mt-1.5 text-xs leading-5"
                style={{ color: "var(--spb-text-muted)" }}
              >
                {screen.description}
              </p>
            </Link>
          ))}
        </section>

        <section
          className="border p-5"
          style={{
            borderRadius: "var(--spb-radius-card)",
            borderColor: "var(--spb-border)",
            backgroundColor: "var(--spb-bg-surface)",
          }}
        >
          <h2 className="text-base font-bold">
            공연별 디자인 변경 구조 (CSS 변수 토큰)
          </h2>
          <p
            className="mt-1 text-xs leading-5"
            style={{ color: "var(--spb-text-muted)" }}
          >
            상단 배너의 &ldquo;테마 토큰&rdquo; 셀렉터로 아래 프리셋을 즉시 전환해
            공연별 스타일 교체 가능 구조를 확인할 수 있습니다. (최종 디자인 시안
            확정 후 실제 시안 토큰으로 교체)
          </p>
          <ul className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
            {PERFORMANCE_THEME_PRESETS.map((preset) => (
              <li
                className="border p-3"
                key={preset.id}
                style={{
                  borderRadius: "var(--spb-radius-button)",
                  borderColor: "var(--spb-border)",
                  backgroundColor: "var(--spb-bg-page)",
                }}
              >
                <p className="font-bold">{preset.name}</p>
                <p className="mt-1" style={{ color: "var(--spb-text-muted)" }}>
                  {preset.description}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PerformanceShell>
  );
}

