"use client";

import { useRouter } from "next/navigation";

export function ArtworkReturnLink({ themeSlug, themeTitle }: { themeSlug: string; themeTitle: string; workId: string }) {
  const router = useRouter();
  function goBack(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (window.history.length > 1) window.history.back();
    else router.push(themeSlug === "circumstances" ? "/" : `/themes/${themeSlug}`);
  }
  const href = themeSlug === "circumstances" ? "/" : `/themes/${themeSlug}`;
  return <a className="detail-back" href={href} onClick={goBack}>← 返回{themeTitle}主题</a>;
}
