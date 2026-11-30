import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SharedArtworkTransition } from "@/components/SharedArtworkTransition";
import { ArtworkReturnLink } from "@/components/ArtworkReturnLink";
import { artworks, getArtwork, getTheme, getThemeArtworks } from "@/content/exhibition";

export function generateStaticParams() { return artworks.map((work) => ({ slug: work.id })); }

export default async function ArtworkPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const work = getArtwork(slug);
  if (!work) notFound();
  const theme = getTheme(work.theme)!;
  const items = getThemeArtworks(work.theme);
  const index = items.findIndex((item) => item.id === work.id);
  const previous = items[(index - 1 + items.length) % items.length];
  const next = items[(index + 1) % items.length];
  return (
    <article className="artwork-detail">
      <SharedArtworkTransition targetSrc={work.image} />
      <div className="detail-layout">
        <div className="detail-visual-column">
          <div className="detail-image"><Image src={work.image} alt={`${work.title}，${work.artist}`} width={work.width} height={work.height} priority sizes="(max-width: 800px) calc(100vw - 40px), 42vw" /></div>
          <div className="detail-media-tools"><span>{String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span><a href={work.image} target="_blank" rel="noreferrer" className="detail-view-button">查看完整作品 <span>↗</span></a><span className="detail-media-mark">mini鹅</span></div>
        </div>
        <div className="detail-story">
          <ArtworkReturnLink themeSlug={theme.slug} themeTitle={theme.title} workId={work.id} />
          <span className="eyebrow">{theme.number} — {theme.subtitle}</span>
          <h1>{work.title}</h1>
          <p className="detail-artist">{work.artist}</p>
          <p className="detail-blurb">{theme.description}</p>
          <div className="detail-rule" />
          <section className="detail-reading"><h2>关于这个章节</h2><p>{theme.note}</p><p>{theme.description}</p></section>
          <section className="detail-reading"><h2>展览说明</h2><p>本页图像与署名按《一只蜂鸟的穿行》展览公众号整理。未提供独立作品说明的现场组画，以所属章节的策展文字呈现。</p></section>
          <div className="detail-related"><h2>继续观看</h2><div><Link href={`/works/${previous.id}`}><Image src={previous.image} alt={previous.title} width={previous.width} height={previous.height} /><span>← {previous.title}</span></Link><Link href={`/works/${next.id}`}><Image src={next.image} alt={next.title} width={next.width} height={next.height} /><span>{next.title} →</span></Link></div></div>
        </div>
      </div>
      <nav className="detail-pagination" aria-label="同主题作品">
        <Link href={`/works/${previous.id}`}><span>← 上一件</span><strong>{previous.title}</strong></Link>
        <Link href={`/works/${next.id}`}><span>下一件 →</span><strong>{next.title}</strong></Link>
      </nav>
    </article>
  );
}
