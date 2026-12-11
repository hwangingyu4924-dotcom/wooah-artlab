/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import type { Route } from "next";
import { useEffect, useRef, useState } from "react";
import type { SinglePerformanceData } from "../types";

const directorHistory = [
  ["2018", "서울 미래 연극제 참가작", "〈테이레시아스의 눈〉"],
  ["2018", "서울 프린지페스티벌", "〈구지가 - 구슬기행뎐〉"],
  ["2017", "제12회 여성연출가전 참가작", "〈테이레시아스의 눈〉"],
  ["2017", "대학로 미스터리 스릴러전", "〈아름답고 스산한 그의 집필일기〉"],
  ["2017", "광주", "〈공포연극 6호실〉"],
  ["2016", "제11회 여성연출가전", "〈소년, 문턱에 서서〉"],
  ["2016", "낭독극 · 각색 / 연출", "〈비밀의 화원〉"],
  ["2016", "프로젝트 : 은유하다", "〈구지가 - 구슬환생전〉"],
  ["2016", "서울 프린지 페스티벌", "〈정의의 사람들〉"],
  ["2015", "PADAF 참가작", "〈home,sweet home〉"],
  ["2015", "4가지 프로젝트 : 은유하다", "〈등대를 기다리며〉"],
  ["2014", "광주 공연", "〈숲 도깨비전.〉"],
] as const;

export function PerformanceMainView({
  performance,
  bookingBasePath = "/preview",
}: {
  performance: SinglePerformanceData;
  initialSessionId?: string;
  bookingBasePath?: "/preview" | "";
}) {
  const [posterFailed, setPosterFailed] = useState(false);
  const [showMobileBooking, setShowMobileBooking] = useState(false);
  const heroBookingRef = useRef<HTMLAnchorElement>(null);
  const bookingOpen = performance.reservationOpen !== false;
  const sessionsText = performance.sessions.map((session) => session.timeLabel).join(" · ");
  const firstDate = performance.sessions[0]?.dateLabel ?? "공연 일정은 예매 화면에서 확인해주세요";

  useEffect(() => {
    const node = heroBookingRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setShowMobileBooking(!entry.isIntersecting), { threshold: 0.1 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="pb-4">
      <section aria-labelledby="performance-title" className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <div className="overflow-hidden border" style={{ borderColor: "var(--spb-border)", backgroundColor: "var(--spb-bg-surface)" }}>
            {!posterFailed ? <img alt={performance.posterAlt} className="block h-auto w-full object-contain" onError={() => setPosterFailed(true)} src={performance.posterImageUrl} /> : <div className="poster-fallback min-h-[min(118vw,760px)] p-7 text-white sm:p-10"><span className="block text-xs font-bold tracking-[0.24em]">PROJECT THEATER WOOAH</span><p className="mt-32 text-[clamp(2.8rem,8vw,6rem)] font-black leading-[0.9] tracking-[-0.04em]">WOOAH<br/>ART LAB</p><p className="mt-7 border-t border-white/40 pt-3 text-sm font-semibold">#1 · 쉬운 실험극</p></div>}
          </div>
        </div>
        <div className="flex flex-col justify-center lg:col-span-6 lg:py-8">
          <p className="ha-kicker">WOOAH ART LAB #1</p>
          <p className="mt-3 text-sm text-[var(--muted)]">{performance.organizationName}</p>
          <h1 className="mt-5 text-[clamp(2.5rem,8vw,4rem)] font-bold leading-[1.12] tracking-[-0.04em]" id="performance-title">《{performance.title}》</h1>
          <p className="mt-5 text-xl font-semibold leading-[1.5]">1평의 세계</p>
          <p className="mt-2 text-lg font-medium leading-[1.5]">하나의 규칙, 다양한 이야기.</p>
          <div className="mt-8 border-y py-5" style={{ borderColor: "var(--spb-border)" }}>
            <p className="text-xs font-bold tracking-[0.14em] text-[var(--spb-accent)]">공연 일시</p>
            <p className="mt-2 text-lg font-bold">{firstDate}</p>
            <p className="mt-1 text-base">{sessionsText}</p>
            {performance.venue ? <p className="mt-3 text-sm text-[var(--muted)]">{performance.venue} · {performance.baseTicketPrice?.toLocaleString("ko-KR")}원</p> : null}
          </div>
          <Link ref={heroBookingRef} className="ha-button-primary mt-7 w-full px-6 text-base" href={`${bookingBasePath}/reserve` as Route}>{bookingOpen ? "공연 예매하기" : "예매 안내 보기"}<span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <section className="wooah-editorial-section wooah-reveal mt-8" id="work" aria-labelledby="work-title">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12"><div className="lg:col-span-4"><SectionLabel number="01" english="ABOUT THE WORK" title="작품 소개" /></div><div className="lg:col-span-8"><h3 className="text-2xl font-semibold leading-[1.4] sm:text-3xl">쉬운 실험극 · 단 하루의 창작 실험</h3>{performance.description ? <p className="wooah-body-copy mt-6">{performance.description}</p> : null}{performance.synopsis?.length ? <div className="wooah-body-copy mt-6 space-y-5">{performance.synopsis.map((paragraph, index) => <p key={`${paragraph}-${index}`}>{paragraph}</p>)}</div> : null}</div></div>
      </section>

      {performance.projectNote?.length ? <section className="wooah-editorial-section" id="note" aria-labelledby="note-title"><div className="grid gap-8 lg:grid-cols-12 lg:gap-12"><div className="lg:col-span-4"><SectionLabel number="02" english="DIRECTOR'S NOTE" title="연출의 말" /></div><div className="lg:col-span-8 bg-[var(--ink)] p-6 text-[var(--paper-raised)] sm:p-10"><div className="max-w-[640px] space-y-5 text-base leading-[1.8]">{performance.projectNote.map((paragraph, index) => <p key={`${paragraph}-${index}`}>{paragraph}</p>)}</div></div></div></section> : null}

      <section className="wooah-editorial-section" id="director" aria-labelledby="director-title"><div className="grid gap-8 lg:grid-cols-12 lg:gap-12"><div className="lg:col-span-4"><SectionLabel number="02" english="DIRECTOR" title="연출가" /></div><div className="lg:col-span-8"><h3 className="text-3xl font-bold">성화숙</h3><p className="mt-4 inline-block border-l-4 border-[var(--accent)] pl-4 text-lg font-semibold leading-[1.5]">2017 제12회 여성연출가전 연출상 수상</p><div className="mt-8"><p className="text-sm font-bold text-[var(--muted)]">대표작</p><p className="mt-3 text-lg leading-[1.8]">〈테이레시아스의 눈〉 · 〈소년, 문턱에 서서〉 · 〈구지가 - 구슬기행뎐〉</p></div><details className="mt-8 border-t pt-5" style={{ borderColor: "var(--spb-border)" }}><summary className="cursor-pointer list-none text-sm font-bold">작·연출 이력 보기 <span className="ml-2 text-[var(--accent)]">+</span></summary><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><tbody>{directorHistory.map(([year, event, work]) => <tr className="border-t" key={`${year}-${event}-${work}`} style={{ borderColor: "var(--spb-border)" }}><th className="w-20 py-3 align-top font-bold">{year}</th><td className="py-3 text-[var(--muted)]">{event}<br/><span className="font-semibold text-[var(--ink)]">{work}</span></td></tr>)}</tbody></table></div></details></div></div></section>

      <section className="wooah-editorial-section" id="wooah" aria-labelledby="wooah-title"><div className="grid gap-8 lg:grid-cols-12 lg:gap-12"><div className="lg:col-span-4"><SectionLabel number="03" english="ABOUT WOOAH" title="프로젝트 극단 우아" /></div><div className="lg:col-span-8"><p className="wooah-body-copy text-xl font-semibold leading-[1.6]">극예술 창작과 실험에 도전하고 싶은 이들이 관객과 소통하기 위해 만든 집단입니다.</p><div className="mt-8 grid max-w-[640px] grid-cols-1 border-y sm:grid-cols-2" style={{ borderColor: "var(--line)" }}><div className="border-b py-5 sm:border-b-0 sm:border-r sm:pr-6" style={{ borderColor: "var(--line)" }}><p className="text-3xl font-bold">우아.</p><p className="mt-2 text-sm text-[var(--muted)]">공연의 품위를 지키다.</p></div><div className="py-5 sm:pl-6"><p className="text-3xl font-bold text-[var(--accent)]">우아!</p><p className="mt-2 text-sm text-[var(--muted)]">보는 이에게 탄성을 이끌어내다.</p></div></div><div className="wooah-body-copy mt-7 space-y-5"><p>공연의 품위를 지키자는 의미에서 ‘우아’, 보는 이에게 탄성을 내지르게 하자는 의미에서 ‘우아’라는 극단명을 정했습니다.</p><p>젊은 창작집단인 만큼 열정과 패기를 내세워 시대를 반영하고 앞서가기 위해 한 걸음 한 걸음 정진하는 극단입니다.</p></div></div></div></section>

      {performance.credits?.length ? <section className="wooah-editorial-section" id="credits" aria-labelledby="credits-title"><div className="grid gap-8 lg:grid-cols-12 lg:gap-12"><div className="lg:col-span-4"><SectionLabel number="04" english="CREDITS" title="창작진" /></div><ul className="wooah-body-copy space-y-2 lg:col-span-8">{performance.credits.map((credit) => <li key={credit}>{credit}</li>)}</ul></div></section> : null}

      <section className="wooah-editorial-section" id="information" aria-labelledby="information-title"><div className="grid gap-8 lg:grid-cols-12 lg:gap-12"><div className="lg:col-span-4"><SectionLabel number="05" english="BOOKING GUIDE" title="공연·예매 안내" /></div><div className="lg:col-span-8"><div className="max-w-[640px] divide-y border-y" style={{ borderColor: "var(--line)" }}><InfoRow label="공연 일시" value={`${firstDate} · ${sessionsText}`} />{performance.venue ? <InfoRow label="장소" value={performance.venue} /> : null}{performance.runtimeMinutes ? <InfoRow label="러닝타임" value={`${performance.runtimeMinutes}분`} /> : null}{performance.baseTicketPrice !== undefined ? <InfoRow label="관람료" value={`${performance.baseTicketPrice.toLocaleString("ko-KR")}원`} /> : null}<InfoRow label="예매" value="예매 후 입금 확인을 거쳐 확정됩니다." />{performance.inquiryContact ? <InfoRow label="문의" value={performance.inquiryContact} /> : null}</div><Link className="ha-button-primary mt-8 px-7" href={`${bookingBasePath}/reserve` as Route}>{bookingOpen ? "공연 예매하기" : "예매 안내 보기"}<span aria-hidden="true">→</span></Link></div></div></section>

      <footer className="flex flex-col gap-4 border-t py-8 text-sm text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: "var(--line)" }}><span className="font-bold text-[var(--ink)]">프로젝트 극단 우아</span><div className="flex flex-wrap gap-5"><Link href={`${bookingBasePath}/lookup` as Route}>예매 조회</Link>{performance.inquiryContact ? <span>{performance.inquiryContact}</span> : null}</div></footer>
      {showMobileBooking ? <div className="wooah-mobile-booking"><div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold">{firstDate} · {performance.baseTicketPrice?.toLocaleString("ko-KR")}원</span><Link className="ha-button-primary px-5 text-sm" href={`${bookingBasePath}/reserve` as Route}>{bookingOpen ? "예매하기" : "안내 보기"}</Link></div></div> : null}<div className="wooah-mobile-booking-spacer" />
    </div>
  );
}

function SectionLabel({ number, english, title }: { number: string; english: string; title: string }) {
  return <div><p className="ha-kicker">{number} / {english}</p><h2 className="mt-3 text-[28px] font-bold leading-[1.3] sm:text-4xl">{title}</h2></div>;
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return <div className="grid grid-cols-[5rem_1fr] gap-4 py-4 text-sm sm:grid-cols-[7rem_1fr]"><span className="text-[var(--muted)]">{label}</span><span className="font-semibold leading-[1.6]">{value}</span></div>;
}
