"use client";

import { useEffect, useState } from "react";

/**
 * 关于展览页面：整页嵌入《一只蜂鸟的穿行》静态导览页。
 * 保留站内全局头部（SiteHeader），嵌入区域从头部下沿开始铺满剩余视口。
 */
export function AboutExhibition() {
  const [top, setTop] = useState(67);

  useEffect(() => {
    const measure = () => {
      const header = document.querySelector<HTMLElement>(".site-header");
      setTop(header ? Math.round(header.getBoundingClientRect().height) : 67);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div
      className="about-exhibition"
      style={{ position: "fixed", left: 0, right: 0, bottom: 0, top: `${top}px`, background: "#ffffff" }}
    >
      <iframe
        src="/hummingbird-journey/index.html"
        title="关于展览 · 一只蜂鸟的穿行"
        style={{ width: "100%", height: "100%", border: 0, display: "block", background: "#ffffff" }}
      />
    </div>
  );
}
