import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { ViewModeToggle } from "@/components/ViewModeToggle";
import { ArtworkCursorHint } from "@/components/ArtworkCursorHint";

export const metadata: Metadata = {
  title: "一只蜂鸟的穿行 · mini鹅线上画廊",
  description: "青少年行动与连接艺术展——在处境、连接、行动与资源之间，缓缓前行。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" data-view="gallery" data-scroll-behavior="smooth">
      <head>
        <script async src="https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-analytics@latest/lib/analytics.global.js" />
      </head>
      <body>
        <a className="skip-link" href="#main">跳至主要内容</a>
        <SiteHeader />
        <ViewModeToggle />
        <ArtworkCursorHint />
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
