"use client";

import { useEffect, useRef, useState } from "react";

export function ArtworkCursorHint() {
  const hint = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") { setVisible(false); return; }
      const canvas = event.target instanceof HTMLCanvasElement ? event.target : null;
      const overArtwork = canvas?.style.cursor === "pointer" || document.body.style.cursor === "pointer";
      setVisible(overArtwork);
      if (hint.current) hint.current.style.transform = `translate3d(${event.clientX + 14}px, ${event.clientY + 14}px, 0)`;
    };
    const hide = () => setVisible(false);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", hide, { passive: true });
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", hide);
      window.removeEventListener("blur", hide);
    };
  }, []);

  return <span ref={hint} className="artwork-cursor-hint" data-visible={visible} aria-hidden="true">点击打开</span>;
}
