import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SharedArtworkTransition } from "@/components/SharedArtworkTransition";
import { ArtworkReturnLink } from "@/components/ArtworkReturnLink";
import { ArtworkResponse } from "@/components/ArtworkResponse";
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
      <div className="detail-back-row"><ArtworkReturnLink themeSlug={theme.slug} themeTitle={theme.title} workId={work.id} /></div>
      <div className="detail-layout">
        <div className="detail-visual-column">
          <div className="detail-image"><Image src={work.image} alt={`${work.title}，${work.artist}`} width={work.width} height={work.height} priority sizes="(max-width: 800px) calc(100vw - 40px), 52vw" /></div>
          <div className="detail-media-tools"><span>{String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span><a href={work.image} target="_blank" rel="noreferrer" className="detail-view-button">查看完整作品 <span>↗</span></a></div>
        </div>
        <div className="detail-story">
          <div className="detail-heading">
            <span className="eyebrow">{theme.number} — {theme.subtitle}</span>
            <h1>{work.title}</h1>
            <p className="detail-artist"><span>创作者</span>{work.artist}</p>
            <p className="detail-kind">{work.kind} · {theme.title}主题展厅</p>
          </div>
          <section className="detail-reading detail-artist-note">
            <h2>作品说明</h2>
            <p>本幅作品的独立创作说明暂未提供，待作者或项目团队补充确认。</p>
          </section>
          <section className="detail-reading">
            <h2>关于「{theme.title}」</h2>
            <p>{theme.note}</p>
            <p>{theme.description}</p>
          </section>
          <ArtworkResponse workId={work.id} />
        </div>
      </div>
      <nav className="detail-pagination" aria-label="同主题作品">
        <Link href={`/works/${previous.id}`}><span>← 上一件</span><strong>{previous.title}</strong></Link>
        <Link href={`/works/${next.id}`}><span>下一件 →</span><strong>{next.title}</strong></Link>
      </nav>
    </article>
  );
}
