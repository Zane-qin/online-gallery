"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function CollectionBackLink() {
  const router = useRouter();
  const [href, setHref] = useState("/works");
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const referrer = document.referrer;
      if (referrer && new URL(referrer).origin === window.location.origin) {
        const path = new URL(referrer).pathname;
        setHref(path === "/" || path === "/works" || path === "/about" ? path : "/works");
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  function back(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (window.history.length > 1) window.history.back();
    else router.push(href);
  }
  return <a className="collection-back" href={href} onClick={back}>← 返回</a>;
}
