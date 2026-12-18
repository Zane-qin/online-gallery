"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { PageBackLink } from "./PageBackLink";

export type DeckSupportItem = {
  name: string;
  role: string;
  logo: string | null;
  wordmark: string;
  isGallery?: boolean;
};

type Chapter = {
  num: string;
  label: string;
  titleLead: string;
  titleEm: string;
  quoteLines: string[];
  quoteStrong: string;
  slug: string;
  name: string;
  subtitle: string;
};

const chapters: Chapter[] = [
  {
    num: "01",
    label: "CHAPTER ONE · 处境",
    titleLead: "一只蜂鸟的",
    titleEm: "悬停",
    quoteLines: ["在喧嚣中辨认自己的位置，", "允许自己停下来，"],
    quoteStrong: "看见处境，也看见自己。",
    slug: "circumstances",
    name: "处境",
    subtitle: "一只蜂鸟的悬停",
  },
  {
    num: "02",
    label: "CHAPTER TWO · 连接",
    titleLead: "一只蜂鸟的",
    titleEm: "探寻",
    quoteLines: ["连接不是把方向交到别人手里，", "而是在看清自己之后，"],
    quoteStrong: "辨认身边的人与事。",
    slug: "connections",
    name: "连接",
    subtitle: "一只蜂鸟的探寻",
  },
  {
    num: "03",
    label: "CHAPTER THREE · 行动",
    titleLead: "一只蜂鸟的",
    titleEm: "穿行",
    quoteLines: ["不必等到完全准备好才出发，", "微小的行动本身，"],
    quoteStrong: "就是方向。",
    slug: "actions",
    name: "行动",
    subtitle: "一只蜂鸟的穿行",
  },
  {
    num: "04",
    label: "CHAPTER FOUR · 资源",
    titleLead: "一只蜂鸟的",
    titleEm: "落脚",
    quoteLines: ["在需要的时候，仍然可以选择依靠，", "让支持成为"],
    quoteStrong: "继续向前的支点。",
    slug: "resources",
    name: "资源",
    subtitle: "一只蜂鸟的落脚",
  },
];

const pageLabels = ["封面", "导言", "处境", "连接", "行动", "资源", "尾声"];
const pageCount = pageLabels.length;

type DecorKind = "petal" | "leaf" | "star" | "ring";
type DecorItem = { kind: DecorKind; width: number; height: number; left: number; top: number; duration: number; delay: number };

// 固定种子生成装饰布局，保证服务端与客户端渲染一致
function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDecor(seed: number): DecorItem[] {
  const random = createRandom(seed);
  const range = (min: number, max: number) => min + random() * (max - min);
  // 避开中央文字区（34%~66%）
  const safeLeft = () => {
    const left = range(2, 98);
    if (left > 34 && left < 66) return random() < 0.5 ? range(2, 32) : range(68, 98);
    return left;
  };
  const items: DecorItem[] = [];
  for (let i = 0; i < 9; i += 1) {
    const size = range(14, 26);
    items.push({ kind: "petal", width: size, height: size * 1.4, left: safeLeft(), top: range(-12, 88), duration: range(13, 23), delay: range(0, 20) });
  }
  for (let i = 0; i < 5; i += 1) {
    const size = range(20, 34);
    items.push({ kind: "leaf", width: size, height: size * 0.56, left: safeLeft(), top: range(3, 92), duration: range(5, 10), delay: range(0, 9) });
  }
  for (let i = 0; i < 7; i += 1) {
    const size = range(7, 14);
    items.push({ kind: "star", width: size, height: size, left: safeLeft(), top: range(4, 94), duration: range(2.5, 5.5), delay: range(0, 6) });
  }
  for (let i = 0; i < 3; i += 1) {
    const size = range(16, 30);
    items.push({ kind: "ring", width: size, height: size, left: safeLeft(), top: range(6, 90), duration: range(7, 13), delay: range(0, 12) });
  }
  return items;
}

function BirdMark() {
  return (
    <svg viewBox="0 0 140 96" aria-hidden="true">
      <path d="M46 50C54 39 72 37 86 43c11 5 16 14 12 21-5 8-25 9-37 1-8-5-14-11-15-15z" />
      <path d="M46 52 8 46l38 9z" />
      <path d="M70 43C64 18 82 6 104 9c-12 10-21 21-25 36z" />
      <path d="M95 58c16 3 27 14 32 27-14-8-25-13-36-17z" />
      <circle cx="79" cy="47" r="1.6" fill="#fff" />
    </svg>
  );
}

function DecorGraphic({ kind }: { kind: DecorKind }) {
  if (kind === "petal") {
    return (
      <svg viewBox="0 0 40 56" aria-hidden="true">
        <path d="M20 2C34 11 38 31 20 54 2 31 6 11 20 2Z" fill="rgba(20,20,20,0.05)" stroke="#141414" strokeWidth="1.1" />
        <path d="M20 9v40" stroke="rgba(20,20,20,0.42)" strokeWidth="0.7" />
        <path d="M20 20c5 3 7 7 7 12M20 20c-5 3-7 7-7 12" fill="none" stroke="rgba(20,20,20,0.3)" strokeWidth="0.6" />
      </svg>
    );
  }
  if (kind === "leaf") {
    return (
      <svg viewBox="0 0 46 26" aria-hidden="true">
        <path d="M2 24C14 2 34 2 44 8 34 26 14 28 2 24Z" fill="rgba(20,20,20,0.035)" stroke="#141414" strokeWidth="1.05" />
        <path d="M4 23C18 16 30 12 43 8" stroke="rgba(20,20,20,0.5)" strokeWidth="0.7" />
      </svg>
    );
  }
  if (kind === "star") {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 0.8 11.7 8.3 19.2 10 11.7 11.7 10 19.2 8.3 11.7 0.8 10 8.3 8.3Z" fill="#141414" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill="none" stroke="#141414" strokeWidth="1" />
      <circle cx="12" cy="12" r="3" fill="none" stroke="rgba(20,20,20,0.5)" strokeWidth="0.8" />
    </svg>
  );
}

function Corners() {
  return (
    <>
      <span className="about-deck-corner tl" />
      <span className="about-deck-corner tr" />
      <span className="about-deck-corner bl" />
      <span className="about-deck-corner br" />
    </>
  );
}

export function AboutDeck({ support }: { support: DeckSupportItem[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLElement | null)[]>([]);
  const innerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);
  // 记录“正在前往”的目标页，连续快速滚动时以目标页为基准，避免跳页
  const targetRef = useRef(0);
  const animatingUntilRef = useRef(0);
  const decorByPage = useMemo(() => pageLabels.map((_, index) => buildDecor(1000 + index * 97)), []);

  const go = useCallback((index: number) => {
    const container = scrollRef.current;
    if (!container) return;
    const target = Math.max(0, Math.min(pageCount - 1, index));
    targetRef.current = target;
    animatingUntilRef.current = Date.now() + 650;
    container.scrollTo({ top: target * container.clientHeight, behavior: "smooth" });
  }, []);

  // 按滚动位置判定当前页，不依赖页面是否完全进入视口
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = container.clientHeight || 1;
      const index = Math.max(0, Math.min(pageCount - 1, Math.round(container.scrollTop / height)));
      setActive(index);
      // 动画结束后以实际位置为准（兼容拖动滚动条、触摸滑动）
      if (Date.now() >= animatingUntilRef.current) targetRef.current = index;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    container.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      container.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // 内容超出页面高度时整页等比缩小并重新居中，保证每页都不出现内部滚动、也不被裁切
  const fitPages = useCallback(() => {
    innerRefs.current.forEach((inner) => {
      if (!inner) return;
      const page = inner.parentElement;
      if (!page) return;
      inner.style.transform = "";
      const styles = window.getComputedStyle(inner);
      const padY = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
      const available = page.clientHeight - padY;
      const needed = inner.offsetHeight - padY;
      if (needed > available + 1 && needed > 0) {
        const scale = Math.max(0.5, available / needed);
        inner.style.transform = `scale(${scale})`;
        const pageRect = page.getBoundingClientRect();
        const scaledRect = inner.getBoundingClientRect();
        const delta = pageRect.top + pageRect.height / 2 - (scaledRect.top + scaledRect.height / 2);
        inner.style.transform = Math.abs(delta) > 1 ? `translateY(${delta}px) scale(${scale})` : `scale(${scale})`;
      }
    });
  }, []);

  useEffect(() => {
    fitPages();
    const container = scrollRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => fitPages());
    observer.observe(container);
    if (document.fonts?.ready) void document.fonts.ready.then(fitPages);
    return () => observer.disconnect();
  }, [fitPages]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (["ArrowDown", "PageDown", " "].includes(event.key)) {
        event.preventDefault();
        go(targetRef.current + 1);
      } else if (["ArrowUp", "PageUp"].includes(event.key)) {
        event.preventDefault();
        go(targetRef.current - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        go(0);
      } else if (event.key === "End") {
        event.preventDefault();
        go(pageCount - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [go]);

  // 滚轮改为按页翻动：CSS 强制吸附会把小幅滚动弹回原页，导致“滑不动”
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    let accumulated = 0;
    let resetTimer = 0;
    let lockedUntil = 0;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return; // 保留缩放手势
      event.preventDefault();
      const now = Date.now();
      // 动画进行中一律忽略，并且不累积，避免一次手势翻两页
      if (now < lockedUntil || now < animatingUntilRef.current) {
        accumulated = 0;
        window.clearTimeout(resetTimer);
        return;
      }
      const delta = event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY;
      accumulated += delta;
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        accumulated = 0;
      }, 160);
      if (Math.abs(accumulated) < 20) return;
      const direction = accumulated > 0 ? 1 : -1;
      accumulated = 0;
      lockedUntil = now + 480;
      go(targetRef.current + direction);
    };
    container.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      container.removeEventListener("wheel", onWheel);
      window.clearTimeout(resetTimer);
    };
  }, [go]);

  const setPageRef = (index: number) => (node: HTMLElement | null) => {
    pageRefs.current[index] = node;
  };

  const setInnerRef = (index: number) => (node: HTMLDivElement | null) => {
    innerRefs.current[index] = node;
  };

  const renderShell = (index: number, extraClass: string, children: React.ReactNode) => (
    <section
      key={index}
      ref={setPageRef(index)}
      className={`about-deck-page ${extraClass} ${active === index ? "is-active" : ""}`}
      aria-label={pageLabels[index]}
    >
      <div className="about-deck-bird">
        <BirdMark />
      </div>
      <Corners />
      <div className="about-deck-decor" aria-hidden="true">
        {decorByPage[index].map((item, itemIndex) => (
          <span
            key={itemIndex}
            className={`about-deck-decor-item is-${item.kind}`}
            style={{
              width: `${item.width}px`,
              height: `${item.height}px`,
              left: `${item.left}%`,
              top: `${item.top}%`,
              animationDuration: `${item.duration}s`,
              animationDelay: `-${item.delay}s`,
            }}
          >
            <DecorGraphic kind={item.kind} />
          </span>
        ))}
      </div>
      <div className="about-deck-inner" ref={setInnerRef(index)}>
        {children}
      </div>
    </section>
  );

  return (
    <div className="about-deck">
      <PageBackLink />
      <div className="about-deck-count" aria-live="polite">
        <b>{String(active + 1).padStart(2, "0")}</b> / {String(pageCount).padStart(2, "0")}
      </div>
      <nav className="about-deck-dots" aria-label="页面导航">
        {pageLabels.map((label, index) => (
          <button
            key={label}
            type="button"
            data-label={label}
            aria-label={`前往第 ${index + 1} 页：${label}`}
            aria-current={active === index ? "true" : undefined}
            className={active === index ? "is-active" : undefined}
            onClick={() => go(index)}
          />
        ))}
      </nav>

      <div className="about-deck-scroll" ref={scrollRef} tabIndex={-1}>
        {renderShell(
          0,
          "is-cover",
          <>
            <div className="deck-eyebrow deck-anim d1">A HUMMINGBIRD’S JOURNEY</div>
            <h1 className="deck-anim d2">
              一只蜂鸟
              <br />
              的<em>穿行</em>
            </h1>
            <div className="about-deck-cover-sub deck-anim d3">青少年行动与连接艺术展</div>
            <p className="about-deck-cover-note deck-anim d4">
              借由蜂鸟的悬停、探寻与落脚，回应微小生命与广阔世界的关系。
              <br />
              <b>沿着四个章节，看见走向自我、他人与世界连接的多样路径。</b>
            </p>
          </>,
        )}

        {renderShell(
          1,
          "is-intro",
          <>
            <div className="deck-eyebrow deck-anim d1">EXHIBITION · 展览导言</div>
            <h2 className="deck-anim d2">
              沿着蜂鸟的视线，
              <br />
              <em>走向连接</em>
            </h2>
            <p className="about-deck-lead deck-anim d3">它太小了，小到装得下整片春天。我们跟随一只蜂鸟的穿行，把悬停、探寻与落脚，看作一次次走向自我、他人与世界的路径。</p>
            <div className="about-deck-chapters deck-anim d4">
              {chapters.map((chapter, index) => (
                <button key={chapter.slug} type="button" onClick={() => go(index + 2)}>
                  <span className="num">{chapter.num}</span>
                  <strong>{chapter.name}</strong>
                  <small>{chapter.subtitle}</small>
                </button>
              ))}
            </div>
          </>,
        )}

        {chapters.map((chapter, index) =>
          renderShell(
            index + 2,
            "is-chapter",
            <>
              <div className="about-deck-chapter-mark deck-anim d1">{chapter.num}</div>
              <div className="about-deck-chapter-label deck-anim d2">{chapter.label}</div>
              <h2 className="deck-anim d3">
                {chapter.titleLead}
                <em>{chapter.titleEm}</em>
              </h2>
              <p className="about-deck-quote deck-anim d4">
                {chapter.quoteLines.map((line) => (
                  <span key={line}>
                    {line}
                    <br />
                  </span>
                ))}
                <b>{chapter.quoteStrong}</b>
              </p>
              <div className="about-deck-divider" />
              <Link className="about-deck-chapter-link deck-anim d4" href={`/themes/${chapter.slug}`}>
                进入「{chapter.name}」展厅 →
              </Link>
            </>,
          ),
        )}

        {renderShell(
          6,
          "is-epilogue",
          <>
            <div className="deck-eyebrow deck-anim d1">A PLACE TO LAND</div>
            <h2 className="deck-anim d2">你不必独自承担一切</h2>
            <p className="about-deck-lead deck-anim d3">自主，并不意味着独自承担一切，而是在需要的时候，仍然可以选择去依靠，也仍然可以决定下一步怎么走。</p>

            <div className="about-deck-support deck-anim d4">
              <div className="about-deck-support-lead">项目支持</div>
              <table className="about-deck-support-table">
                <thead>
                  <tr>
                    <th scope="col">支持机构</th>
                    <th scope="col">支持类型</th>
                  </tr>
                </thead>
                <tbody>
                  {support.map((item) => (
                    <tr key={item.name}>
                      <td>
                        {item.logo ? (
                          <span className={`ic ${item.isGallery ? "is-gallery" : ""}`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={item.logo} alt={`${item.name}标志`} />
                          </span>
                        ) : (
                          <span className="ic is-wordmark" aria-hidden="true">
                            {item.wordmark}
                          </span>
                        )}
                        <span className="name">{item.name}</span>
                      </td>
                      <td className="role">{item.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="about-deck-end-mark deck-anim d4">— FIN —</div>
            <div className="deck-anim d4">
              <button type="button" className="about-deck-back-top" onClick={() => go(0)}>
                ↑ 从第一页重新观展
              </button>
            </div>
            <nav className="about-deck-site-links deck-anim d4" aria-label="站内入口">
              <Link href="/">返回首页展厅</Link>
              <Link href="/works">作品索引</Link>
              <Link href="/messages">留言</Link>
              <a href="https://mp.weixin.qq.com/s/wkG5O-CQONzO-ozgWnX6Cg" target="_blank" rel="noreferrer">
                展览公众号原文 ↗
              </a>
            </nav>
          </>,
        )}
      </div>
    </div>
  );
}
