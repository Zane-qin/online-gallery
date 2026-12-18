/**
 * 四个主题各自的专属网站（静态页面，放在 public/<目录>/index.html）。
 * 站内凡是「进入某个主题」的入口都从这里取地址；没有专属网站的主题回退到站内主题页 /themes/<slug>。
 * 后续要新增或更换主题网站，只需要改这一个文件。
 */
export type ThemeSite = { href: string; image: string; width: number; height: number; title: string };

export const THEME_SITES: Record<string, ThemeSite> = {
  circumstances: { href: "/circumstances/index.html", image: "/circumstances/images/view/photo01.jpg", width: 1800, height: 1267, title: "闹钟响起的一天" },
  connections: { href: "/connections/index.html", image: "/connections/details/artwork-01.webp", width: 1800, height: 1202, title: "四季之链" },
  actions: { href: "/actions/index.html", image: "/actions/public/works/work-01.webp", width: 1050, height: 1400, title: "一一的艺术创作 · 1" },
  resources: { href: "/resources/index.html", image: "/resources/img/1.jpg", width: 635, height: 737, title: "头脑花束" },
};

/** 主题入口地址：有专属网站就进网站，否则进站内主题页 */
export const themeHref = (slug: string) => THEME_SITES[slug]?.href ?? `/themes/${slug}`;

/** 是否为静态页面（需要整页跳转，不能用 Next 路由） */
export const isStaticThemeSite = (slug: string) => !!THEME_SITES[slug];
