"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

export function ViewModeToggle() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const webgl = document.createElement("canvas").getContext("webgl");
      const needsList = pathname === "/" || pathname.startsWith("/themes/");
      document.documentElement.dataset.view = reduced || !webgl ? "list" : "gallery";
      if (needsList && (reduced || !webgl)) router.replace("/works");
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, router]);

  return null;
}
