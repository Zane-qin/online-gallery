"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

export function ViewModeToggle() {
  const [mode, setMode] = useState<"gallery" | "list">("gallery");
  const pathname = usePathname();
  const isArtwork = pathname.startsWith("/works/");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const webgl = document.createElement("canvas").getContext("webgl");
      const next = reduced || !webgl ? "list" : "gallery";
      setMode(next);
      document.documentElement.dataset.view = next;
      window.dispatchEvent(new Event("view-mode-change"));
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  function change(next: "gallery" | "list") {
    setMode(next);
    document.documentElement.dataset.view = next;
    window.dispatchEvent(new Event("view-mode-change"));
  }

  return (
    <div className="view-toggle" aria-label="浏览模式">
      <button className={mode === "gallery" ? "active" : ""} onClick={() => change("gallery")}>画廊</button>
      <button className={mode === "list" ? "active" : ""} onClick={() => change("list")}>列表</button>
      {!isArtwork && <Link className="view-home" href={pathname === "/" ? "/#visit" : "/"}>{pathname === "/" ? "展览索引" : "返回展厅"}</Link>}
    </div>
  );
}
