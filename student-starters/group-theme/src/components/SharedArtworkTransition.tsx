"use client";

import { useEffect, useRef, useState } from "react";

type Transition = { src: string; x: number; y: number; width: number; height: number };

export function SharedArtworkTransition({ targetSrc }: { targetSrc: string }) {
  const [transition, setTransition] = useState<Transition | null>(null);
  const [settled, setSettled] = useState(false);
  const frame = useRef<number>(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const raw = sessionStorage.getItem("mini-goose:transition");
    sessionStorage.removeItem("mini-goose:transition");
    if (!raw) return;
    try {
      const data = JSON.parse(raw) as Transition;
      if (data.src !== targetSrc || data.width < 2 || data.height < 2) return;
      frame.current = requestAnimationFrame(() => {
        setTransition(data);
        frame.current = requestAnimationFrame(() => setSettled(true));
      });
      const timer = window.setTimeout(() => setTransition(null), 850);
      return () => { window.clearTimeout(timer); cancelAnimationFrame(frame.current); };
    } catch { /* invalid navigation state falls back to the normal detail render */ }
  }, [targetSrc]);

  if (!transition) return null;
  const target = document.querySelector(".detail-image img")?.getBoundingClientRect();
  const style = settled && target ? {
    left: target.x,
    top: target.y,
    width: target.width,
    height: target.height,
    opacity: 0,
  } : {
    left: transition.x,
    top: transition.y,
    width: transition.width,
    height: transition.height,
    opacity: 1,
  };
  // This temporary, positioned mirror intentionally uses the original resource.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="shared-artwork-transition" src={transition.src} alt="" aria-hidden="true" style={style} />;
}
