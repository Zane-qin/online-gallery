import Image from "next/image";
import Link from "next/link";
import { Hummingbird } from "@/components/Hummingbird";
import { PageBackLink } from "@/components/PageBackLink";

export const metadata = { title: "关于展览 · mini鹅线上画廊" };

export default function AboutPage() {
  return (
    <div className="about-page">
      <PageBackLink />
      <header className="about-hero">
        <span className="eyebrow">A HUMMINGBIRD’S JOURNEY</span>
        <h1>一只蜂鸟的穿行</h1>
        <p className="about-hero-subtitle">青少年行动与连接艺术展</p>
        <p className="about-hero-lead">从青少年亲历者的艺术作品与叙事出发，循着「看见处境 — 发现连接 — 尝试行动 — 辨识资源」的路径，直面真实的孤独、迟疑与低动力，也看见走向自我、他人与世界连接的多样可能。</p>
      </header>

      <section className="about-story" aria-labelledby="about-origin-title">
        <div className="about-section-heading">
          <span className="eyebrow">01 · WHY THIS EXHIBITION</span>
          <span className="about-section-label">展览缘起</span>
          <h2 id="about-origin-title">想靠近世界，<br />也可能害怕不被理解。</h2>
        </div>
        <div className="about-story-copy">
          <article className="about-text-block"><h3>从青少年的真实经验出发</h3><p>置身快速变化的时代，青少年常徘徊于“他人是否可靠”和“自己是否值得被回应”之间：一边渴望靠近世界，一边担心不被理解；想要停下来，又害怕落后。</p></article>
          <article className="about-text-block"><h3>退后，也可能是在保护自己</h3><p>当这些经验不断累积，我们可能减少求助，难以靠近身边的关系与支持。低动力、迟疑与回避，有时并非“不够努力”，而是在尚未感到安全时保护自己的方式。</p></article>
        </div>
      </section>

      <section className="about-story about-concept" aria-labelledby="about-concept-title">
        <div className="about-section-heading">
          <span className="eyebrow">02 · THE HUMMINGBIRD</span>
          <span className="about-section-label">主题与理念</span>
          <h2 id="about-concept-title">看似停在原处，<br />也在用力生活。</h2>
        </div>
        <div className="about-story-copy">
          <article className="about-text-block"><h3>为什么是蜂鸟</h3><p>蜂鸟不断振动翅膀，看上去却像久久停留在原处。人的“停滞”也可能如此：看似没有前进的悬停，或许正消耗着许多力量。穿行，则指向在处境、关系、行动与回应之间不断调整的勇气。</p></article>
          <article className="about-text-block"><h3>不必独自承担一切</h3><p>蜂鸟的飞行需要环境的滋养，人也不必独自完成所有情绪调节与行动准备。一次回应、一处可以落脚的空间，都可能让下一步成为可能。</p></article>
          <article className="about-text-block"><h3>保有选择，也慢慢生长</h3><p>自主，是在接受支持时仍保有选择；连接，是在辨认自身位置与现实资源的过程中，建立自己的生命坐标。生命力，或许就在回应与参与中慢慢生长。</p></article>
        </div>
      </section>

      <section className="about-themes" aria-label="四个展览主题">
        <div className="about-section-heading about-themes-heading"><span className="eyebrow">03 · FOUR CHAPTERS</span><span className="about-section-label">展览章节</span><h2>循着蜂鸟的飞行，<br />看见四种经验。</h2></div>
        <div className="about-theme-grid">
          <article><span>01 · 看见处境</span><h3>处境</h3><h4>一只蜂鸟的悬停</h4><p>看见疲惫、孤独、休学、迟疑与内耗背后的真实经验，也听见“不知道该往哪里去”的声音。</p></article>
          <article><span>02 · 发现连接</span><h3>连接</h3><h4>一只蜂鸟的探寻</h4><p>在音乐、偶像、AI 对话、自然、朋友与日常相伴中，寻找回应；也探讨依赖、消耗与边界。</p></article>
          <article><span>03 · 尝试行动</span><h3>行动</h3><h4>一只蜂鸟的穿行</h4><p>从发一条消息、表达需要到尝试求助、照料植物，让微小行动成为重新进入日常生活的开始。</p></article>
          <article><span>04 · 辨识资源</span><h3>资源</h3><h4>一只蜂鸟的落脚</h4><p>发现同辈、家庭、学校、社区与专业服务带来的支持，也思考哪些条件仍需要共同改善。</p></article>
        </div>
      </section>

      <section className="about-program" aria-labelledby="about-program-title">
        <div className="about-program-intro">
          <div className="about-section-heading"><span className="eyebrow">04 · CREATION & COMMUNITY</span><span className="about-section-label">创作与共建</span><h2 id="about-program-title">从创作一幅画，<br />到共同完成一座画廊。</h2></div>
          <div className="about-program-image"><Image src="/exhibition-space.jpg" alt="一只蜂鸟的穿行线下展览现场" width={1080} height={608} sizes="(max-width: 800px) 100vw, 48vw" /></div>
        </div>
        <div className="about-program-copy">
          <article className="about-text-block"><h3>从实训营走向创作</h3><p>春蕾科技女孩在参加腾讯 AI 实训营后，以绘画、文字和数字策展为载体，把自己的观察与表达转化为线上展览成果。学生们围绕不同主题分工创作，并尝试使用 AI 工具参与画廊设计与制作。</p></article>
          <article className="about-text-block"><h3>让作品与过程都被看见</h3><p>mini鹅线上画廊将线下艺术作品带到数字空间，让作品、署名与故事被更多人看见。这里不仅展示结果，也保留一次共同学习、共同创作的过程。</p></article>
          <p className="about-note">实训营参与人数、课程安排及学生具体成果介绍，待项目方补充确认后更新。</p>
        </div>
      </section>

      <section className="about-partners" aria-labelledby="about-partners-title">
        <div className="about-section-heading"><span className="eyebrow">05 · WITH THANKS</span><span className="about-section-label">项目支持与合作</span><h2 id="about-partners-title">共同让创作发生</h2></div>
        <div className="partner-list">
          <div className="partner-item partner-logo"><Image src="/partners/600-gallery.jpg" alt="600号画廊标志" width={1080} height={810} /><strong>600号画廊</strong><span>上海市精神卫生中心</span></div>
          <div className="partner-item"><span className="partner-wordmark">腾讯 SSV</span><strong>腾讯 SSV</strong><span>展览支持</span></div>
          <div className="partner-item"><span className="partner-wordmark">腾讯公益慈善基金会</span><strong>腾讯公益慈善基金会</strong><span>展览支持</span></div>
          <div className="partner-item"><span className="partner-wordmark">正向方程</span><strong>“正向方程”青少年心理健康项目</strong><span>项目支持</span></div>
          <div className="partner-item"><span className="partner-wordmark">WorkBuddy</span><strong>WorkBuddy</strong><span>数字创作工具支持</span></div>
          <div className="partner-item"><span className="partner-wordmark">分号公园</span><strong>分号公园</strong><span>项目支持</span></div>
        </div>
        <p className="about-note">合作方名称依据展览公众号整理；机构标志仅使用已取得的画廊素材，其余待提供正式 Logo 后补充。</p>
      </section>

      <section className="about-visit">
        <div className="about-section-heading"><span className="eyebrow">06 · VISIT THE EXHIBITION</span><span className="about-section-label">观展信息</span><h2>在线上，也在现场，<br />与每一幅作品相遇。</h2></div>
        <div><p>线下展览：2026.10.01 — 12.25<br />宛平南路600号6号楼一楼<br />8:00–16:30 · 免费观展</p><Link href="/themes/circumstances">从第一章节开始观展 →</Link></div>
      </section>

      <footer className="about-source"><Hummingbird /><p>展览内容依据《一只蜂鸟的穿行》展览公众号与项目 proposal 整理。</p><a href="https://mp.weixin.qq.com/s/wkG5O-CQONzO-ozgWnX6Cg" target="_blank" rel="noreferrer">阅读原文 ↗</a></footer>
    </div>
  );
}
