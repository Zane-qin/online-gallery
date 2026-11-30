"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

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
    if (fromGallery) {
      router.push("/");
      return;
    }
    if (window.history.length > 1) window.history.back();
    else router.push(`/themes/${themeSlug}`);
  }

  return <a className="detail-back" href={fromGallery ? "/" : `/themes/${themeSlug}`} onClick={goBack}>← {fromGallery ? "返回展厅原位置" : `返回${themeTitle}主题`}</a>;
}
