import Image from "next/image";
import Link from "next/link";
import { ArtworkList } from "@/components/ArtworkList";
import { PageBackLink } from "@/components/PageBackLink";
import { artworks, themes } from "@/content/exhibition";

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
        {themes.map((theme) => {
          const items = artworks.filter((work) => work.theme === theme.slug);
          const cover = items[0];
          return <Link className="theme-index-row" key={theme.slug} href={`/themes/${theme.slug}`}>
            <span className="theme-index-image"><Image src={cover?.image || "/artworks/empty.jpg"} alt={cover ? `${theme.title}主题代表画作：${cover.title}` : `${theme.title}主题图片`} width={cover?.width || 1200} height={cover?.height || 800} sizes="(max-width: 640px) 100vw, 40vw" /></span>
            <span className="theme-index-title"><strong>{theme.title}</strong><small>{theme.subtitle}</small></span>
            <span className="theme-index-meta"><span>{items.length} 件作品</span><i>→</i></span>
          </Link>;
        })}
      </nav>
      <ArtworkList items={artworks} heading="展览作品索引" />
    </div>
  );
}
