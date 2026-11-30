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

需要 Node.js 22 或更新版本。

```bash
npm ci
npm run dev
```

打开 `http://localhost:3000`。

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
