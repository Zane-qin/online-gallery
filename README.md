# mini鹅线上画廊

《一只蜂鸟的穿行》青少年行动与连接艺术展。整合版包含三维首页、四个主题、68 件作品索引与详情、关于展览、留言及学生主题页面资源。

## 本地运行

需要 Node.js 22 或更新版本。

```bash
npm ci
npm run dev
```

打开 `http://localhost:3000`。

生产运行：

```bash
npm run build
npm start
```

## 学生分组使用

- **完整网站**：仓库根目录，保留整合后的首页、四个主题和作品资料。
- **第 1–4 组**：使用 [`student-starters/group-theme/`](student-starters/group-theme/)，每组复制该目录，独立制作本组主题网站。
- **第 5 组**：使用 [`student-starters/group5-home/`](student-starters/group5-home/)，负责首页、四个导航与整站合并。

进入对应目录后执行 `npm install`、`npm run dev`，打开 `http://localhost:3000`。请先阅读各目录内的 README，不要修改其他组已确认的内容。

## 内容与素材

代码公开不代表其中的图片、文字、署名或第三方素材可以任意再分发。公开部署、转载或用于其他项目前，请确认相应素材授权，并妥善处理个人信息。
