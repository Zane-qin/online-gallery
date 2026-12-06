# 第 1–4 组 · 独立主题网站

打开直接进入「处境」吊帘主题页，不经过完整网站首页。各组复制此目录，替换本组内容。

## 运行

需要 Node.js 22 或更新版本。

```bash
npm install
npm run dev
```

打开 `http://localhost:3000`。

## 本组修改位置

- `src/content/exhibition.ts`：主题与作品资料。
- `public/artworks/`：本组作品图片。
- `app/page.tsx`：本组默认主题。
- `app/works/[slug]/page.tsx`：作品说明。
- `src/components/RopeCollection.tsx`：吊帘交互。

保留本组主题浏览、作品详情、同主题上下幅、点赞与评论。作品详情返回只回本组主题。全站导航和跨站返回由第 5 组在合并时添加。

目前保留原有内容供对照，正式使用前替换为本组确认的图片与资料。
