# 03 行动｜一只蜂鸟的穿行 —— 展厅嵌入包

把整个展厅作为一个模块，放进另一个网站。包含 27 件作品、全部文案、样式与交互代码。

---

## 一、最快用法：直接嵌线上链接

**推荐**。不用部署任何文件，把下面这段贴进你的网页即可：

```html
<iframe
  src="https://yiyi-art-gallery.app.workbuddy.host/?sharecode=AI34JCGL3B"
  style="width:100%; height:78vh; min-height:520px; border:0; display:block;"
  title="03 行动｜一只蜂鸟的穿行 · 线上画廊"
  loading="lazy"
  allow="fullscreen">
</iframe>
```

这种方式下**留言墙是云端的**，所有访客互相可见。

---

## 二、自托管用法：把本包放到你自己的服务器

如果你想把文件放在自己的域名下（不依赖外部站点），把整个文件夹上传到任意静态目录，然后：

```html
<iframe
  src="/你的路径/index.html"
  style="width:100%; height:78vh; min-height:520px; border:0; display:block;"
  title="03 行动｜一只蜂鸟的穿行 · 线上画廊"
  loading="lazy"
  allow="fullscreen">
</iframe>
```

### ⚠️ 自托管后留言墙会变成「本机模式」

这不是 bug，是云服务的域名限制：

> WorkBuddy 云数据库只允许 `yiyi-art-gallery.app.workbuddy.host` 这个域名访问。
> 实测其他域名一律返回 `403 the request origin is not allowed for this client`。

所以自托管后，留言墙会自动降级：

| | 线上链接嵌入 | 自托管 |
|---|---|---|
| 画廊拖拽、详情、缩略图 | ✅ | ✅ |
| 留言墙读云端留言 | ✅ | ❌ 降级 |
| 留言保存位置 | 云端，所有人可见 | 访客自己浏览器，只有他自己能看到 |
| 界面提示 | 无 | 自动显示「留言只保存在你的这台设备上」 |

降级时**不会静默丢数据**：留言仍在，只是存在访客本机，界面上有明确说明。

**想要自托管 + 云端留言墙**，需要在 WorkBuddy 云控制台把你的域名加入该应用的允许来源。配置好后本包会自动恢复云端模式（24 小时内重试一次）。

---

## 三、为什么用 iframe（而不是直接插进页面）

展厅是按「占满一屏的独立应用」设计的：

- 详情面板、缩略图栏、留言墙都是 `position: fixed` + `100vh`
- 拖拽边界按 `window.innerWidth` 计算
- 滚轮事件在画布上做了 `preventDefault`

如果直接把 HTML 片段插进你的页面，这些 `fixed` 元素会**脱离你的容器、盖住整个宿主页面**，拖拽范围也会算成整个窗口。iframe 天然提供独立视口，上述逻辑全部正确工作，且双方样式脚本互不影响。

---

## 四、嵌入后已处理好的问题

### 1. 滚轮不会卡住宿主页面

原画廊在画布上滚动时一律拦截，用来平移画布。嵌入后这会让访客在画廊区域滚不动宿主页面（滚动陷阱）。

本包改为：**画布在该方向还能移动时平移画布；已经到边界时放行，让宿主页面正常滚动。**

实测结果：

| 情况 | 画布 | 宿主页面 |
|---|---|---|
| 画布到底，继续向下滚 | 不动 | ✅ 正常滚动 |
| 画布在中间，向下滚 | 平移 | 不滚动 |

### 2. 留言墙打开时不会连带滚动宿主页面

留言墙内部独立滚动，背景锁定。

### 3. 响应式

iframe 宽度变窄到 600px 以下会自动切到手机端布局（作品宽 42vw、紧密错位画墙）。你不需要为移动端单独做适配。

---

## 五、可选：监听画廊事件

画廊会向宿主页面发消息，可用于埋点或自定义交互：

```html
<script>
  window.addEventListener('message', function (e) {
    if (!e.data || e.data.source !== 'yiyi-gallery') return

    switch (e.data.type) {
      case 'ready':     // 画廊加载完成，e.data.detail.works = 27
      case 'detail':    // 打开/关闭作品详情，e.data.detail.title = 作品名
      case 'guestbook': // 打开/关闭留言墙，e.data.detail.mode = 'cloud' | 'local'
        console.log(e.data.type, e.data.detail)
    }
  })
</script>
```

---

## 六、文件说明

```
index.html            展厅本体（27 件作品 + 详情 + 留言墙）
embed-demo.html       嵌入示例：把它当作「另一个网站」看效果
css/
  base.css            基础样式、字体声明
  style.css           画廊、详情、缩略图、留言墙样式
js/
  app.js              拖拽、详情、缩略图切换（嵌入模式下支持滚轮边界放行）
  guestbook.js        留言墙（云端优先，失败自动降级本机）
  embed.js            嵌入适配：标记嵌入模式 + 向宿主发消息
  gsap.js / Draggable.js / Flip.js / SplitText.js
  imagesloaded.pkgd.min.js / utils.js
  workbuddy-cloud-sdk.global.js   云服务 SDK 本地兜底
public/
  works/work-01..27.webp          27 件作品图（最长边 1400px，共约 8.7MB）
  TWK-Lausanne.woff2              模板遗留字体，全站用宋体，实际未使用，可删
  cross.svg
data/
  works.json          27 件作品结构化数据
  works.csv           同上，表格版（Excel 可直接打开）
LICENSE               MIT（交互效果基于 Codrops 开源模板）
```

### data/works.json 字段

```json
{
  "chapter": {
    "title": "03 行动｜一只蜂鸟的穿行",
    "subtitle": "一步发生｜行动不一定从「准备好了」开始",
    "hint": "拖拽浏览，点击查看作品，共 27 件"
  },
  "count": 27,
  "works": [
    {
      "id": 1,
      "title": "一一的艺术创作 · 1",
      "author": "一一",
      "medium": "绘画作品",
      "size": "1350 × 1800",
      "description": "所有行动都始于一次向内的凝视……",
      "image": "./public/works/work-01.webp"
    }
  ]
}
```

如果宿主网站想自己渲染作品列表（例如做作品索引页），直接读这个 JSON 即可，不必解析 HTML。

---

## 七、修改内容

### 改文案

- **章节标题 / 底部提示**：`index.html` 里的 `.chapter-title`、`.chapter-sub`、`.page-hint`
- **作品名**：`index.html` 里 `.details__title` 下对应的 `<p data-title="序号">`
- **展签文案**：`index.html` 里 `<p data-desc="序号">`

改完同步更新 `data/works.json`，保持一致。

### 换图

替换 `public/works/work-XX.webp`，保持文件名和宽高比即可。

### 增删作品

1. 在 `.grid` 对应 `.column` 里增删 `.product` 结构
2. 同步增删 `.details__title` 与 `.details__body` 里的对应条目
3. 更新底部提示里的作品总数

---

## 八、本地预览

ES module 不能用 `file://` 直接打开，需要起一个本地服务：

```bash
cd gallery-embed
python -m http.server 8000
# 然后访问 http://127.0.0.1:8000/embed-demo.html
```

---

## 九、已实测验证

以下均在真实浏览器（Chrome headless）中实测，非推断：

| 项目 | 结果 |
|---|---|
| iframe 嵌入线上链接 | ✅ 27 件作品、标题、提示正常 |
| 嵌入后拖拽画布 | ✅ |
| 嵌入后打开详情 / 缩略图切换 | ✅ 27 个缩略图，弹窗不关闭 |
| 嵌入后留言墙读云端 | ✅ |
| 自托管留言墙降级本机 | ✅ 有明确提示，留言持久化，刷新后仍在 |
| 画布到边界时宿主页面可滚动 | ✅ |
| 画布中间时滚轮平移画布 | ✅ |
| 独立访问不受嵌入逻辑影响 | ✅ |
| 手机视口（390×844）嵌入 | ✅ 无横向溢出，作品宽 164px |
| 线上已发布站点未被改动 | ✅ |

---

## 十、注意事项

- **必须用 http(s) 访问**。`file://` 直接双击打开会因 ES module 跨域限制而空白。
- **iframe 高度建议 78vh 或固定 600px 以上**。低于 480px 时标题区会挤占画布。
- **作品图已压到最长边 1400px 的 webp**，27 张共约 9MB。首屏按需加载，后续滚动时加载。
