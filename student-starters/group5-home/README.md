# 第 5 组 · 首页与整站连接

此目录从现有 mini鹅线上画廊拆分，保留原首页三维展厅、作品、关于展览、留言与导航。

四个主题地址保留，主题内部为空白展示区域；作品图片已替换为空白图片，后续替换为确认素材。

## 运行

需要 Node.js 22 或更新版本。

```bash
npm install
npm run dev
```

打开 `http://localhost:3000`。

## 修改内容

- `src/content/exhibition.ts`：主题与作品资料。
- `public/artworks/`：作品图片，保持对应文件名或同步修改资料。
- `public/exhibition-space.jpg`：展览现场图。
- `app/themes/[slug]/page.tsx`：四个主题的预留展示位置。

主题组完成后，将对应主题页面与内容接入此目录。不要覆盖其他组已确认的内容。
