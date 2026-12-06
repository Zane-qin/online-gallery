import Link from "next/link";
import { Hummingbird } from "./Hummingbird";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label="mini鹅画廊首页">
        <Hummingbird />
        <span>mini鹅线上画廊</span>
      </Link>
      <nav className="header-nav" aria-label="主导航">
        <Link href="/">首页展厅</Link>
        <Link href="/works">作品</Link>
        <Link href="/about">关于展览</Link>
        <Link href="/messages">留言</Link>
      </nav>
      <div className="mobile-header-links"><Link className="mobile-work-link" href="/works">作品</Link><Link href="/about">关于</Link><Link href="/messages">留言</Link></div>
    </header>
  );
}
