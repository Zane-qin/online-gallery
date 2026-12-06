"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export function PageBackLink() {
  const router = useRouter();
  return <Link className="page-back" href="/" onClick={(event) => { event.preventDefault(); if (window.history.length > 1) window.history.back(); else router.push("/"); }}>← 返回</Link>;
}
