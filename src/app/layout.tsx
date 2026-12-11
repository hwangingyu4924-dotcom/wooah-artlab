import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "극단 우아 | WOOAH ART LAB #1",
  description: "WOOAH ART LAB #1 《ㅂㅅ》 공연 정보와 예매",
  openGraph: {
    title: "《ㅂㅅ》 — WOOAH ART LAB #1",
    description: "극단 우아의 WOOAH ART LAB #1 공연 정보와 예매",
    locale: "ko_KR",
    type: "website",
    images: [{ url: "/poster.png", alt: "WOOAH ART LAB #1 공연 포스터" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html data-scroll-behavior="smooth" lang="ko">
      <body>{children}</body>
    </html>
  );
}
