import Image from "next/image";
import Link from "next/link";
import { PageBackLink } from "@/components/PageBackLink";
import { artworks, themes } from "@/content/exhibition";
import { THEME_SITES } from "@/content/themeSites";

export const metadata = { title: "作品 · mini鹅线上画廊" };

export default function WorksPage() {
  return (
    <div className="works-page">
      <PageBackLink />
      <section className="home-intro">
        <span className="eyebrow">A HUMMINGBIRD’S JOURNEY</span>
        <h1>作品总览</h1>
        <p>青少年行动与连接艺术展</p>
      </section>
      <nav className="theme-index" aria-label="展览章节">
        {themes.map((theme, index) => {
          const items = artworks.filter((work) => work.theme === theme.slug);
          const cover = items[0];
          const site = THEME_SITES[theme.slug];
          const image = site?.image || cover?.image || "/artworks/empty.jpg";
          const width = site?.width || cover?.width || 1200;
          const height = site?.height || cover?.height || 800;
          const alt = site ? `${theme.title}主题代表画作：${site.title}` : cover ? `${theme.title}主题代表画作：${cover.title}` : `${theme.title}主题图片`;
          const inner = <>
            <span className="theme-index-image"><Image src={image} alt={alt} width={width} height={height} priority={index === 0} sizes="(max-width: 640px) 100vw, 40vw" /></span>
            <span className="theme-index-title"><strong>{theme.title}</strong><small>{theme.subtitle}</small></span>
            <span className="theme-index-meta"><span>{items.length} 件作品</span><i>→</i></span>
          </>;
          // 独立主题网站是静态页面，用普通链接整页跳转；站内主题页用 Next 路由
          return site
            ? <a className="theme-index-row" key={theme.slug} href={site.href}>{inner}</a>
            : <Link className="theme-index-row" key={theme.slug} href={`/themes/${theme.slug}`}>{inner}</Link>;
        })}
      </nav>
    </div>
  );
}
