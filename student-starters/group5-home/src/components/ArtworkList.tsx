import Image from "next/image";
import Link from "next/link";
import type { Artwork } from "@/content/exhibition";
import { getTheme } from "@/content/exhibition";

export function ArtworkList({ items, heading = "全部作品" }: { items: Artwork[]; heading?: string }) {
  return (
    <section className="artwork-index" aria-label={heading}>
      <div className="index-heading"><span>{heading}</span><span>{String(items.length).padStart(2, "0")} 件展示</span></div>
      <div className="artwork-grid">
        {items.map((work, i) => (
          <Link href={`/works/${work.id}`} className="artwork-card" key={work.id} id={`artwork-${work.id}`}>
            <div className="artwork-image-wrap">
              <Image src={work.image} alt={`${work.title}，${work.artist}`} width={work.width} height={work.height} loading={i < 2 ? "eager" : "lazy"} sizes="(max-width: 700px) 88vw, 40vw" />
              <span className="artwork-open">查看作品 ↗</span>
            </div>
            <div className="artwork-meta">
              <span className="artwork-number">{String(i + 1).padStart(2, "0")}</span>
              <div><h2>{work.title}</h2><p>{work.artist}</p></div>
              <span className="artwork-theme">{getTheme(work.theme)?.title}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
