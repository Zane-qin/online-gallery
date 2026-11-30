"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Artwork, Theme } from "@/content/exhibition";

export function CollectionList({ theme, items }: { theme: Theme; items: Artwork[] }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(`mini-goose:list-return:${theme.slug}`) || "null");
        if (saved && Number.isFinite(saved.scroll)) {
          const container = root.current?.closest(".collection-list-view");
          if (container) container.scrollTop = saved.scroll;
        }
      } catch { /* malformed state falls back to the top */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [theme.slug]);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const rows = Array.from(element.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      rows.forEach((row) => { row.dataset.shown = ""; });
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.filter((entry) => entry.isIntersecting).forEach((entry, index) => {
        const row = entry.target as HTMLElement;
        row.style.setProperty("--reveal-delay", `${55 * Math.min(index, 8)}ms`);
        row.dataset.shown = "";
        observer.unobserve(row);
      });
    }, { root: element, rootMargin: "0px 0px -6% 0px", threshold: .12 });
    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [items]);

  return <div className="collection-list-page" ref={root}>
    <div className="collection-list-inner">
      <div className="collection-list-head" data-reveal>
        <Link href="/">← 全部主题</Link>
        <h1>{theme.title}<span>{theme.subtitle}</span></h1>
        <p>{theme.description}</p>
      </div>
      <section className="collection-list-section" aria-label={`${theme.title}作品`}>
        <div className="collection-list-section-head" data-reveal><h2>作品</h2><span>{String(items.length).padStart(2, "0")} 件展示</span></div>
        <ul className="collection-list-rows">
          {items.map((item, index) => <li key={item.id} data-reveal>
            <Link className="collection-list-row" href={`/works/${item.id}`} onClick={() => {
              const container = document.querySelector(".collection-list-view");
              sessionStorage.setItem(`mini-goose:list-return:${theme.slug}`, JSON.stringify({ scroll: container?.scrollTop || 0 }));
              sessionStorage.removeItem("mini-goose:return");
            }}>
              <span className="collection-list-thumb"><Image src={item.image} alt={`${item.title}，${item.artist}`} width={item.width} height={item.height} sizes="(max-width: 640px) 184px, 368px" /></span>
              <span className="collection-list-text"><strong>{item.title}</strong><small>{item.artist}</small></span>
              <span className="collection-list-meta">{String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
              <span className="collection-list-go" aria-hidden="true">→</span>
            </Link>
          </li>)}
        </ul>
      </section>
    </div>
  </div>;
}
