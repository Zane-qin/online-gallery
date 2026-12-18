"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isStaticThemeSite, themeHref } from "@/content/themeSites";

export function ArtworkReturnLink({ themeSlug, themeTitle, workId }: { themeSlug: string; themeTitle: string; workId: string }) {
  const [fromGallery, setFromGallery] = useState(false);
  const router = useRouter();
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(sessionStorage.getItem("mini-goose:gallery-return") || "null");
        setFromGallery(saved?.theme === themeSlug && (sessionStorage.getItem("mini-goose:gallery-origin") === "1" || sessionStorage.getItem("mini-goose:gallery-open") === workId));
      } catch { setFromGallery(false); }
    });
    return () => cancelAnimationFrame(frame);
  }, [themeSlug, workId]);

  function goBack(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (fromGallery) { sessionStorage.setItem("mini-goose:restore-gallery", "1"); router.push("/?restore=gallery"); return; }
    if (window.history.length > 1) window.history.back();
    else if (isStaticThemeSite(themeSlug)) window.location.href = themeHref(themeSlug);
    else router.push(`/themes/${themeSlug}`);
  }

  return <a className="detail-back" href={fromGallery ? "/?restore=gallery" : themeHref(themeSlug)} onClick={goBack}>← 返回{fromGallery ? "展厅原位置" : themeTitle ? `${themeTitle}主题` : ""}</a>;
}
