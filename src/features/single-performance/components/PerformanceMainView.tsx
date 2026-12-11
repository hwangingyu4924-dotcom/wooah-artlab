/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import type { Route } from "next";
import { useState, type ReactNode } from "react";
import type { SinglePerformanceData } from "../types";

export function PerformanceMainView({
  performance,
  bookingBasePath = "/preview",
}: {
  performance: SinglePerformanceData;
  initialSessionId?: string;
  bookingBasePath?: "/preview" | "";
}) {
  const [posterFailed, setPosterFailed] = useState(false);
  const hasCredits = Boolean(performance.credits?.length);
  const bookingOpen = performance.reservationOpen !== false;

  return (
    <div className="pb-4">
      <section
        aria-labelledby="performance-title"
        className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:items-start lg:gap-16"
      >
        <div className="lg:sticky lg:top-8">
          <div
            className="relative overflow-hidden border"
            style={{
              borderColor: "var(--spb-border)",
              backgroundColor: "var(--spb-bg-surface)",
            }}
          >
            {!posterFailed ? (
              <img
                alt={performance.posterAlt}
                className="block h-auto w-full object-contain"
                onError={() => setPosterFailed(true)}
                src={performance.posterImageUrl}
              />
            ) : (
              <div className="wooah-poster-fallback min-h-[min(118vw,760px)] p-7 sm:p-10">
                <span className="block text-xs font-bold tracking-[0.24em]">
                  PROJECT THEATER WOOAH
                </span>
                <div className="mt-auto flex h-full flex-col justify-end">
                  <p className="text-[clamp(2.8rem,8vw,6rem)] font-black leading-[0.9] tracking-[-0.04em]">
                    WOOAH
                    <br />
                    ART LAB
                  </p>
                  <p className="mt-7 border-t border-black/30 pt-3 text-sm font-semibold">
                    #1 · 쉬운 실험극
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pt-1 lg:pt-8">
          <p className="text-xs font-bold tracking-[0.2em] text-[var(--spb-accent)]">
            WOOAH ART LAB #1
          </p>
          <p
            className="mt-2 text-sm"
            style={{ color: "var(--spb-text-secondary)" }}
          >
            {performance.organizationName}
          </p>
          <h1
            className="mt-6 whitespace-nowrap text-[clamp(2.55rem,12.75vw,5.1rem)] font-black leading-[0.96] tracking-[0.01em] text-[#111111]"
            id="performance-title"
          >
            {performance.title}
          </h1>
          <p className="mt-3 text-xl font-semibold leading-8 sm:text-2xl sm:leading-9">
            1평의 세계
          </p>
          <p className="mt-2 text-base font-semibold leading-7 sm:text-lg">
            쉬운 실험극 · 단 하루의 창작 실험
          </p>
          <p
            className="mt-5 max-w-lg text-base leading-7"
            style={{ color: "var(--spb-text-secondary)" }}
          >
            하나의 규칙, 다양한 이야기.
          </p>

          <div
            className="mt-8 border-y py-5"
            style={{ borderColor: "var(--spb-border)" }}
          >
            <p className="text-xs font-semibold tracking-[0.16em] text-[var(--spb-accent)]">
              PERFORMANCE DATE
            </p>
            <p className="mt-2 text-lg font-bold">2026년 12월 20일 일요일</p>
            <div className="mt-3 flex flex-wrap gap-x-7 gap-y-2 text-sm font-semibold">
              {performance.sessions.map((session) => (
                <span key={session.id}>
                  {session.timeLabel}
                  <span
                    className="ml-2 text-xs font-normal"
                    style={{ color: "var(--spb-text-secondary)" }}
                  >
                    {session.sessionNumber}회차
                  </span>
                </span>
              ))}
            </div>
          </div>

          <Link
            className="mt-7 flex min-h-14 items-center justify-center bg-[var(--spb-accent)] px-6 text-base font-bold !text-white transition-opacity hover:opacity-85"
            href={`${bookingBasePath}/reserve` as Route}
          >
            {bookingOpen ? "공연 예매하기" : "예매 준비 중"} <span className="ml-3" aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <div className="mt-14 sm:mt-16">
        <EditorialSection number="01" english="SYNOPSIS" korean="작품 소개">
          <h3 className="text-[28px] font-bold leading-[1.3] sm:text-[32px]">1평의 세계</h3>
          <p className="mt-2 text-xl font-semibold leading-[1.45] sm:text-2xl">하나의 규칙, 다양한 이야기.</p>
          <Paragraphs paragraphs={performance.synopsis} emptyLabel="시놉시스 원고 입력 예정" />
          <div className="mt-7 flex flex-wrap gap-x-4 gap-y-2 border-t pt-5 text-sm font-semibold sm:text-base" style={{ borderColor: "var(--spb-border)" }}>
            {["몸", "시선", "거리", "소리", "리듬"].map((keyword) => <span key={keyword}>{keyword}</span>)}
          </div>
        </EditorialSection>

        <EditorialSection number="02" english="PROJECT NOTE" korean="기획 의도">
          <h3 className="text-xl font-semibold leading-[1.45] sm:text-2xl">쉬운 실험극, 단 하루의 창작 실험.</h3>
          <Paragraphs paragraphs={performance.projectNote} emptyLabel="기획 의도 원고 입력 예정" />
        </EditorialSection>

        {hasCredits ? (
          <EditorialSection number="03" english="CREDITS" korean="제작진">
            <ul className="space-y-2 text-base leading-[1.8]" style={{ color: "var(--spb-text-secondary)" }}>
              {performance.credits?.map((credit) => <li key={credit}>{credit}</li>)}
            </ul>
          </EditorialSection>
        ) : null}

        <EditorialSection number={hasCredits ? "04" : "03"} english="INFORMATION" korean="공연 안내">
          <div className="space-y-5">
            <InfoRow label="공연 날짜" value="2026년 12월 20일 일요일" />
            <InfoRow label="공연 시간" value={performance.sessions.map((session) => session.timeLabel).join("  ·  ")} />
            {performance.venue ? <InfoRow label="장소" value={performance.venue} /> : null}
            {performance.runtimeMinutes ? <InfoRow label="러닝타임" value={`${performance.runtimeMinutes}분`} /> : null}
          </div>
          {performance.noticeItems.length ? (
            <div className="mt-6 border-t pt-5" style={{ borderColor: "var(--spb-border)" }}>
              <p className="text-base font-semibold">관람 안내</p>
              <ul className="mt-3 space-y-1.5 text-base leading-[1.8]" style={{ color: "var(--spb-text-secondary)" }}>
                {performance.noticeItems.map((item) => <li key={item}>— {item}</li>)}
              </ul>
            </div>
          ) : null}
        </EditorialSection>

        <section className="bg-[var(--spb-accent)] px-6 py-10 text-white sm:px-12 sm:py-12">
          <p className="text-xs font-bold tracking-[0.2em]">
            {hasCredits ? "05" : "04"} · BOOKING
          </p>
          <div className="mt-7 flex flex-col justify-between gap-7 sm:flex-row sm:items-end">
            <div>
              <h2 className="max-w-xl text-3xl font-black leading-[1.05] tracking-[-0.035em] sm:text-5xl sm:leading-[1.05]">
                {bookingOpen ? "이 실험에 함께해 주세요." : "예매를 준비하고 있습니다."}
              </h2>
              <p className="mt-4 text-sm font-semibold leading-6">
                2026년 12월 20일 일요일 · 15:00 / 18:30
              </p>
            </div>
            <Link className="flex min-h-14 items-center justify-center border border-white/60 px-7 text-sm font-bold !text-white transition-colors hover:bg-white hover:!text-[var(--spb-accent)]" href={`${bookingBasePath}/reserve` as Route}>
              {bookingOpen ? "공연 예매하기" : "예매 안내 보기"} <span className="ml-3" aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </div>

      <footer className="mt-16 flex flex-col gap-4 border-t pt-6 text-sm sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: "var(--spb-border)", color: "var(--spb-text-secondary)" }}>
        <span className="font-bold text-[var(--spb-text-primary)]">프로젝트 극단 우아</span>
        <div className="flex flex-wrap gap-5">
          <Link className="hover:text-[var(--spb-text-primary)]" href={`${bookingBasePath}/lookup` as Route}>예매 조회</Link>
          {performance.inquiryContact ? <span>{performance.inquiryContact}</span> : <span>공연 문의는 추후 안내됩니다.</span>}
        </div>
      </footer>
    </div>
  );
}

function EditorialSection({
  number,
  english,
  korean,
  children,
}: {
  number: string;
  english: string;
  korean: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t py-12 sm:py-16" style={{ borderColor: "var(--spb-border)" }}>
      <div className="max-w-[1000px]">
        <p className="text-xs font-bold tracking-[0.14em] text-[var(--spb-accent)]">{number} / {english}</p>
        <h2 className="mt-3 text-[28px] font-bold leading-[1.3]">{korean}</h2>
        <div className="mt-6 max-w-[1000px] text-base leading-[1.8]">{children}</div>
      </div>
    </section>
  );
}

function Paragraphs({ paragraphs, emptyLabel }: { paragraphs?: string[]; emptyLabel: string }) {
  return paragraphs?.length ? (
    <div className="mt-5 space-y-5 text-base leading-[1.8]" style={{ color: "var(--spb-text-secondary)" }}>
      {paragraphs.map((paragraph, index) => <p key={`${paragraph}-${index}`}>{paragraph}</p>)}
    </div>
  ) : (
    <p className="mt-5 text-base leading-[1.8]" style={{ color: "var(--spb-text-secondary)" }}>{emptyLabel}</p>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[5rem_1fr] gap-4 border-b pb-4 text-sm" style={{ borderColor: "var(--spb-border)" }}>
      <span style={{ color: "var(--spb-text-secondary)" }}>{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
