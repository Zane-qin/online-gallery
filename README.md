# mini鹅线上画廊

一个以三维空间展示画作的线上画廊。围绕「处境、连接、行动、资源」四个主题组织作品，支持作品详情、悬挂式浏览与普通列表浏览。

## 在线预览

[打开 mini鹅线上画廊](https://mini-goose-gallery.app.workbuddy.host/?sharecode=KHHSR2AMEB)

## 功能

- 三维展厅：在弧形展墙间浏览四个主题。
- 主题集合：画作以风铃式悬挂呈现，保留原始画面比例。
- 作品详情：查看作品名称、署名、图片与相关说明。
- 桌面与移动端：支持鼠标、滚轮、键盘和触摸滑动。
- 原位置返回：从作品详情返回时，恢复之前的浏览位置。
- 列表模式：三维场景不可用时，仍可通过列表浏览作品。
- 减少动态效果：尊重系统的减少动态效果设置。

## 本地运行

**请直接运行本仓库，不要只参考截图另建一个 HTML 页面。** 首页是真实的三维展厅，必须使用下面的 Next.js 启动方式；直接双击 HTML 或使用其他静态端口，不是本项目的页面。

需要 Node.js 22 或更新版本。

```bash
npm ci
npm run dev
```

打开 **`http://localhost:3000`**，首页应直接进入【处境】三维展厅。作品页为 `http://localhost:3000/works`。

仓库已包含 `public/artworks/` 下 **33 张独立 JPG 作品图**，无需从公众号重新分割。`src/content/exhibition.ts` 中的每件作品分别引用对应图片，主页通过 `GalleryExperience.tsx` 加载到三维展墙，主题页通过 `RopeCollection.tsx` 以悬挂方式展示。

如果页面效果与线上版本不同，请先检查：是否运行了本仓库、是否执行了 `npm ci`、浏览器是否访问 `localhost:3000`，并保存终端报错和页面截图后再排查。

生产构建：

```bash
npm run build
npm start
```

## 项目结构

```text
app/                      页面与全局样式
public/artworks/          作品图片
src/components/           三维展厅、悬挂集合与公共组件
src/content/exhibition.ts 主题与作品资料
tests/                    桌面端与移动端交互测试
```

四个主题使用 `circumstances`、`connections`、`actions`、`resources` 作为标识。替换作品时，将图片放入 `public/artworks/`，并在 `src/content/exhibition.ts` 中更新对应资料。

项目不需要数据库、环境密钥或付费 API。

## 技术栈

Next.js · React · TypeScript · Three.js · React Three Fiber · Playwright

## 检查

先在另一个终端运行 `npm run dev`，再执行：

```bash
npm run lint
npm run typecheck
npx playwright install chromium
npx playwright test
```

测试覆盖页面访问、桌面与触屏操作、视图切换及原位置返回。测试截图保存在本机 `docs/`，该目录不会提交到 GitHub。

## 内容与素材

当前示例包含《一只蜂鸟的穿行》展览相关图片、署名与策展文字。代码公开不代表其中的图片、文字或署名可以任意再分发；公开部署、转载或用于其他项目前，请确认相应素材的使用授权，并妥善处理个人信息。

## 学生分组使用

- **完整网站**：仓库根目录，保留完整首页、四个主题和原始作品资料。
- **第 1–4 组**：使用 [`student-starters/group-theme/`](student-starters/group-theme/)，每组复制该目录，独立制作本组主题网站。
- **第 5 组**：使用 [`student-starters/group5-home/`](student-starters/group5-home/)，负责首页、四个导航与整站合并。

各目录都可以独立运行：进入对应目录后，执行 `npm install`，再执行 `npm run dev`，打开 `http://localhost:3000`。请先阅读目录内的 README，不要修改其他组的内容。
