/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import type { Route } from "next";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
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

// 실제 이미지가 제공되면 파일 경로만 연결한다. 이미지가 없을 때는 영역 자체를 렌더링하지 않는다.
const directorProfileImage: string | null = "/images/director-seong-hwasook.jpg";
const workGraphicImage: string | null = null;

function isPublicCopy(value: string) {
  return value.trim().length > 0 && !/작성\s*예정|미작성/.test(value);
}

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
  const description = performance.description && isPublicCopy(performance.description) ? performance.description : null;
  const synopsis = performance.synopsis?.filter(isPublicCopy) ?? [];
  const projectNote = performance.projectNote?.filter(isPublicCopy) ?? [];
  const hasWorkCopy = Boolean(description || synopsis.length);

  useEffect(() => {
    const node = heroBookingRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setShowMobileBooking(!entry.isIntersecting), { threshold: 0.1 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const reserveHref = `${bookingBasePath}/reserve` as Route;
  const lookupHref = `${bookingBasePath}/lookup` as Route;

  return (
    <div className="pb-4">
      <section aria-labelledby="performance-title" className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <div className="overflow-hidden border" style={{ borderColor: "var(--spb-border)", backgroundColor: "var(--spb-bg-surface)" }}>
            {!posterFailed ? <img alt={performance.posterAlt} className="block h-auto w-full object-contain" onError={() => setPosterFailed(true)} src={performance.posterImageUrl} /> : <div className="poster-fallback min-h-[min(118vw,760px)] p-7 text-white sm:p-10"><span className="block text-xs font-bold tracking-[0.24em]">PROJECT THEATER WOOAH</span><p className="mt-32 text-[clamp(2.8rem,8vw,6rem)] font-black leading-[0.9] tracking-[-0.04em]">WOOAH<br/>ART LAB</p><p className="mt-7 border-t border-white/40 pt-3 text-sm font-semibold">#1 · 쉬운 실험극</p></div>}
          </div>
        </div>
        <div className="flex flex-col justify-center lg:col-span-6 lg:py-6">
          <p className="ha-kicker">WOOAH ART LAB #1</p>
          <p className="mt-3 text-sm text-[var(--muted)]">{performance.organizationName}</p>
          <h1 className="mt-5 text-[clamp(2.5rem,8vw,4rem)] font-bold leading-[1.12] tracking-[-0.04em]" id="performance-title">《{performance.title}》</h1>
          <p className="mt-5 text-xl font-semibold leading-[1.5]">1평의 세계</p>
          <p className="mt-2 text-lg font-medium leading-[1.5]">하나의 규칙, 다양한 이야기.</p>
          <div className="mt-7 border-y py-5" style={{ borderColor: "var(--spb-border)" }}>
            <p className="text-xs font-bold tracking-[0.14em] text-[var(--spb-accent)]">공연 일시</p>
            <p className="mt-2 text-lg font-bold">{firstDate}</p>
            <p className="mt-1 text-base">{sessionsText}</p>
            {performance.venue ? <p className="mt-3 text-sm text-[var(--muted)]">{performance.venue} · {performance.baseTicketPrice?.toLocaleString("ko-KR")}원</p> : null}
          </div>
          <Link ref={heroBookingRef} className="ha-button-primary mt-7 min-h-[50px] w-full px-6 text-base sm:w-auto sm:min-w-[220px]" href={reserveHref}>{bookingOpen ? "공연 예매하기" : "예매 안내 보기"}<span aria-hidden="true">→</span></Link>
        </div>
      </section>

      {hasWorkCopy ? <section className="wooah-editorial-section wooah-work-section" id="work" aria-labelledby="work-title">
        <div className="wooah-work-layout">
          <SectionLabel english="ABOUT THE WORK" title="작품 소개" />
          <div className="wooah-work-copy"><OptionalImage src={workGraphicImage} alt="작품 그래픽" className="wooah-work-graphic mb-7" /><p className="wooah-lead">쉬운 실험극 · 단 하루의 창작 실험</p>{description ? <p className="wooah-body-copy mt-5">{description}</p> : null}{synopsis.length ? <div className="wooah-body-copy mt-5 space-y-5">{synopsis.map((paragraph, index) => <p key={`${paragraph}-${index}`}>{paragraph}</p>)}</div> : null}</div>
        </div>
      </section> : null}

      {projectNote.length ? <section className="wooah-editorial-section wooah-note-section" id="note" aria-labelledby="note-title"><div className="wooah-note-inner"><SectionLabel english="DIRECTOR'S NOTE" title="연출의 말" /><div className="mt-6 max-w-[680px] space-y-4 text-base leading-[1.8]">{projectNote.map((paragraph, index) => <p key={`${paragraph}-${index}`}>{paragraph}</p>)}</div></div></section> : null}

      <section className="wooah-editorial-section wooah-director-section" id="director" aria-labelledby="director-title">
        <p className="ha-kicker mb-6">DIRECTOR</p><div className={`wooah-director-layout${directorProfileImage ? " has-image" : ""}`}>
          {directorProfileImage ? <OptionalImage src={directorProfileImage} alt="연출가 성화숙 프로필 사진" className="wooah-director-photo" /> : null}
          <div className="wooah-director-info"><div className="wooah-director-name-block"><h2 className="wooah-director-name" id="director-title">성화숙</h2><div className="mt-6"><div className="wooah-award"><span>2017</span><p>제12회 여성연출가전<br/>연출상 수상</p></div></div></div>
          <div className="wooah-director-works"><p className="text-xs font-bold tracking-[0.12em] text-[var(--muted)]">대표작</p><ul className="mt-3 divide-y border-y" style={{ borderColor: "var(--line)" }}><li className="py-3 text-lg font-semibold">〈테이레시아스의 눈〉</li><li className="py-3 text-lg font-semibold">〈소년, 문턱에 서서〉</li><li className="py-3 text-lg font-semibold">〈구지가 - 구슬기행뎐〉</li></ul></div></div>
          <details className="group wooah-director-history"><summary className="wooah-history-summary"><span>작·연출 전체 이력 보기</span><span className="text-xl transition-transform group-open:rotate-45">＋</span></summary><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><tbody>{directorHistory.map(([year, event, work]) => <tr className="border-t" key={`${year}-${event}-${work}`} style={{ borderColor: "var(--line)" }}><th className="w-20 py-3 align-top font-bold">{year}</th><td className="py-3 text-[var(--muted)]">{event}<br/><span className="font-semibold text-[var(--ink)]">{work}</span></td></tr>)}</tbody></table></div></details>
        </div>
      </section>

      <section className="wooah-brand-section" id="wooah" aria-labelledby="wooah-title"><div className="wooah-brand-heading"><p className="ha-kicker">ABOUT WOOAH</p><h2 id="wooah-title">프로젝트<br className="sm:hidden" /> 극단 우아</h2></div><div className="wooah-brand-content"><div className="wooah-brand-words"><div><strong>우아.</strong><span>공연의 품위를 지키다.</span></div><div><strong>우아!</strong><span>보는 이에게 탄성을 이끌어내다.</span></div></div><div className="wooah-brand-copy"><p>극예술 창작과 실험에 도전하고 싶은 이들이 관객과 소통하기 위해 만든 집단입니다.</p><p>공연의 품위를 지키자는 의미에서 ‘우아’, 보는 이에게 탄성을 내지르게 하자는 의미에서 ‘우아’라는 극단명을 정했습니다.</p><p>젊은 창작집단인 만큼 열정과 패기를 내세워 시대를 반영하고 앞서가기 위해 한 걸음 한 걸음 정진하는 극단입니다.</p></div></div></section>

      {performance.credits?.length ? <section className="wooah-editorial-section wooah-compact-section" id="credits" aria-labelledby="credits-title"><SectionLabel english="CREDITS" title="창작진" /><ul className="mt-5 grid max-w-[680px] gap-x-8 gap-y-2 sm:grid-cols-2">{performance.credits.map((credit) => <li key={credit}>{credit}</li>)}</ul></section> : null}

      <section className="wooah-editorial-section wooah-compact-section" id="information" aria-labelledby="information-title"><SectionLabel english="BOOKING GUIDE" title="공연·예매 안내" /><div className="wooah-info-grid mt-6"><div className="wooah-info-column"><InfoRow label="공연 일시" value={<><span>{firstDate}</span><span>{sessionsText}</span></>} />{performance.runtimeMinutes ? <InfoRow label="러닝타임" value={`${performance.runtimeMinutes}분`} /> : null}{performance.baseTicketPrice !== undefined ? <InfoRow className="wooah-info-price" label="관람료" value={`${performance.baseTicketPrice.toLocaleString("ko-KR")}원`} /> : null}</div><div className="wooah-info-column">{performance.venue ? <InfoRow label="공연 장소 및 주소" value={performance.venue} /> : null}<InfoRow label="예매 안내" value="예매 후 입금 확인을 거쳐 확정됩니다." />{performance.inquiryContact ? <InfoRow label="공연 문의" value={performance.inquiryContact} /> : null}</div></div></section>

      <section className="wooah-cta" aria-labelledby="booking-cta-title"><div><p className="ha-kicker text-white/70">WOOAH ART LAB #1</p><h2 id="booking-cta-title">이 실험에 함께해 주세요.</h2><p>{firstDate} · {sessionsText}</p></div><div className="flex flex-wrap gap-3"><Link className="wooah-cta-primary" href={reserveHref}>{bookingOpen ? "공연 예매하기" : "예매 안내 보기"}<span aria-hidden="true">→</span></Link><Link className="wooah-cta-secondary" href={lookupHref}>예매 조회</Link></div></section>

      <footer className="flex flex-col gap-4 border-t py-8 text-sm text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: "var(--line)" }}><span className="font-bold text-[var(--ink)]">프로젝트 극단 우아</span><div className="flex flex-wrap gap-5"><Link href={lookupHref}>예매 조회</Link>{performance.inquiryContact ? <span>{performance.inquiryContact}</span> : null}</div></footer>
      {showMobileBooking ? <div className="wooah-mobile-booking"><div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold">{firstDate} · {performance.baseTicketPrice?.toLocaleString("ko-KR")}원</span><Link className="ha-button-primary px-5 text-sm" href={reserveHref}>{bookingOpen ? "예매하기" : "안내 보기"}</Link></div></div> : null}<div className="wooah-mobile-booking-spacer" />
    </div>
  );
}

function SectionLabel({ english, title }: { english: string; title: string }) {
  const titleId = ({ "작품 소개": "work-title", "연출의 말": "note-title", 연출가: "director-title", 창작진: "credits-title", "공연·예매 안내": "information-title" } as Record<string, string>)[title] ?? "section-title";
  return <div><p className="ha-kicker">{english}</p><h2 className="mt-3 text-[28px] font-bold leading-[1.3] sm:text-4xl" id={titleId}>{title}</h2></div>;
}

function OptionalImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  return src ? <img src={src} alt={alt} className={className} /> : null;
}

function InfoRow({ className = "", label, value }: { className?: string; label: string; value: ReactNode }) {
  return <div className={`wooah-info-row ${className}`}><span className="wooah-info-label">{label}</span><span className="wooah-info-value">{value}</span></div>;
}
