import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "농장 달력 | Stardew Valley Companion",
  description: "스타듀밸리 계절별 일정과 축제를 한눈에 확인하세요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="ko"><body>{children}</body></html>;
}
