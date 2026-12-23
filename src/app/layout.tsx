import type { Metadata, Viewport } from "next";
import "./globals.css";
import SessionWrapper from "@/components/SessionWrapper";

export const metadata: Metadata = {
  title: "ASTRA — 별들 사이의 커뮤니티",
  description:
    "개발 협업, 외주와 홍보, 친목, AI와 펫 육성이 함께하는 ASTRA. Discord 없이도 나만의 우주를 시작하세요.",
  openGraph: {
    title: "ASTRA",
    description: "The dark was never empty.",
    type: "website",
  },
  other: { "color-scheme": "dark" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050508",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Roboto:ital,wght@0,100..900;1,100..900&family=Noto+Sans+KR:wght@300;400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body">
        <SessionWrapper>{children}</SessionWrapper>
      </body>
    </html>
  );
}
