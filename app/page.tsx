import { Suspense } from "react";
import { ArtworkList } from "@/components/ArtworkList";
import { artworks, themes } from "@/content/exhibition";
import { themeHref } from "@/content/themeSites";
import { Hummingbird } from "@/components/Hummingbird";
import { GalleryExperience } from "@/components/GalleryExperience";
import { IntroOverlay } from "@/components/IntroOverlay";

export default function Home() {
  return (
    <>
      <IntroOverlay />
      <Suspense fallback={<div className="scene-loading"><Hummingbird /><span>正在打开画廊</span></div>}><GalleryExperience /></Suspense>
      <div className="gallery-list-view">
        <section className="home-intro">
          <span className="eyebrow">A HUMMINGBIRD’S JOURNEY</span>
          <h1>一只蜂鸟的<br /><em>穿行</em></h1>
          <p>青少年行动与连接艺术展</p>
          <div className="intro-note">借由蜂鸟的悬停、探寻与落脚，回应微小生命与广阔世界的关系。<br />沿着四个章节，看见走向自我、他人与世界连接的多样路径。</div>
        </section>
        <nav className="theme-index" aria-label="展览章节">
          {themes.map((theme) => <a key={theme.slug} href={themeHref(theme.slug)}><span>{theme.number}</span><strong>{theme.title}</strong><small>{theme.subtitle}</small><i>↗</i></a>)}
        </nav>
        <ArtworkList items={artworks} heading="展览作品索引" />
      </div>
      <section className="exhibition-epilogue" id="about">
        <span className="eyebrow">A PLACE TO LAND</span>
        <h2>你不必独自承担一切</h2>
        <p>自主，并不意味着独自承担一切，而是在需要的时候，仍然可以选择去依靠，也仍然可以决定下一步怎么走。</p>
        <p>连接，也不等于把方向交到别人手里，而是在看清自己的位置、辨认身边的资源之后，然后一点一点，建立起属于自己的生命坐标。</p>
        <a href={themeHref("circumstances")}>从第一章节重新观展 →</a>
      </section>
      <footer className="site-footer" id="visit">
        <div><Hummingbird /><strong>一只蜂鸟的穿行</strong><p>青少年行动与连接艺术展</p></div>
        <div><span>线下展览</span><p>2026.10.01 — 12.25<br />宛平南路600号6号楼一楼<br />8:00–16:30 · 免费观展</p></div>
        <div><span>展览背景</span><p>600号画廊 · 上海市精神卫生中心<br />策展人：张沁文<br />总设计：茅溢洋</p><a href="https://mp.weixin.qq.com/s/wkG5O-CQONzO-ozgWnX6Cg" target="_blank" rel="noreferrer">内容来源：展览公众号 ↗</a></div>
      </footer>
    </>
  );
}
