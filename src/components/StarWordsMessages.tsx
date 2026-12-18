"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 留言页面：整页嵌入「星语留言」静态页（流星雨留言墙 + 写留言）。
 * 保留站内全局头部（SiteHeader），嵌入区域从头部下沿开始铺满剩余视口。
 *
 * iframe 默认拿不到键盘焦点，方向键/空格翻页会失效，
 * 因此挂载后主动聚焦，保证 PC 上键盘直接可用。
 */
export function StarWordsMessages() {
  const [top, setTop] = useState(67);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const measure = () => {
      const header = document.querySelector<HTMLElement>(".site-header");
      setTop(header ? Math.round(header.getBoundingClientRect().height) : 67);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    // 等 iframe 内容就绪后再聚焦，键盘翻页立即可用
    const frame = frameRef.current;
    if (!frame) return;
    const focusFrame = () => {
      try {
        frame.focus();
        frame.contentWindow?.focus();
      } catch {
        /* 跨域时忽略 */
      }
    };
    frame.addEventListener("load", focusFrame);
    focusFrame();
    return () => frame.removeEventListener("load", focusFrame);
  }, []);

  return (
    <div
      className="star-words-messages"
      style={{ position: "fixed", left: 0, right: 0, bottom: 0, top: `${top}px`, background: "#ffffff" }}
    >
      <iframe
        ref={frameRef}
        src="/star-words/index.html"
        title="留言 · 星语留言"
        tabIndex={0}
        style={{ width: "100%", height: "100%", border: 0, display: "block", background: "#ffffff", outline: "none" }}
      />
    </div>
  );
}
