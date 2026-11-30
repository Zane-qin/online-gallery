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
        <Link href="/">展厅</Link>
        <Link href="/themes/circumstances">作品</Link>
        <Link href="/#about">关于展览</Link>
      </nav>
      <Link className="header-info" href="/#visit">观展信息 ↗</Link>
    </header>
  );
}
