import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 产品经理工作台",
  description: "面向 AI 产品经理的智能工作平台 — 覆盖灵感发现到 PRD 生成完整链路",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased h-screen overflow-hidden">{children}</body>
    </html>
  );
}
