"use client";

import { useEffect, useRef } from "react";

export function ArtworkCursorHint() {
  const hint = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = hint.current; if (!node) return;
    // 展厅把鼠标所指作品的标题写在画布的 data-hint 上，这里只做读取与定位，不触发 React 重渲染
    const move = (event: PointerEvent) => {
      const canvas = event.target instanceof HTMLCanvasElement ? event.target : null;
      const title = event.pointerType === "mouse" && canvas?.style.cursor === "pointer" ? canvas.dataset.hint : undefined;
      if (title) node.textContent = title;
      node.dataset.visible = title ? "true" : "false";
      node.style.transform = `translate3d(${event.clientX + 14}px, ${event.clientY + 14}px, 0)`;
    };
    const hide = () => { node.dataset.visible = "false"; };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", hide, { passive: true });
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", hide);
      window.removeEventListener("blur", hide);
    };
  }, []);

  return <span ref={hint} className="artwork-cursor-hint" data-visible="false" aria-hidden="true" />;
}
