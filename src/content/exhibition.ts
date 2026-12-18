export type Theme = {
  slug: string;
  number: string;
  title: string;
  subtitle: string;
  english: string;
  description: string;
  note: string;
};

export type Artwork = {
  id: string;
  title: string;
  artist: string;
  theme: string;
  image: string;
  /** 三维展厅使用的缩小版贴图，缺省时回退到 image */
  image3d?: string;
  width: number;
  height: number;
  kind: string;
};

export const themes: Theme[] = [
  {
    slug: "circumstances",
    number: "01",
    title: "处境",
    subtitle: "一只蜂鸟的悬停",
    english: "CIRCUMSTANCES — A HUMMINGBIRD HOVERING",
    description:
      "蜂鸟不断振动翅膀，看上去却是久久停留在原处。人的“停滞”也可能如此：表面上没有前进，内部却正在应对压力、监测危险、压住情绪，或努力维持最基本的日常。那些迟疑与回避，有时是尚未感到安全时保护自己的方式。",
    note: "青少年疲惫、孤独、休学、迟疑、内耗、身体感受、家庭期待等画作与叙事。",
  },
  {
    slug: "connections",
    number: "02",
    title: "连接",
    subtitle: "一只蜂鸟的探寻",
    english: "CONNECTIONS — A HUMMINGBIRD SEEKING",
    description:
      "在徜徉世界之前，或许得先找到一种靠近它的方式。我们未必总能说清目的地，但选择本身就是我们的一部分。方向，往往会在过程中慢慢显现。",
    note: "AI 对话、音乐、偶像、游戏、宠物、自然、朋友、网络社群、安全空间……它们既是寻找的方向，也是关系的载体。",
  },
  {
    slug: "actions",
    number: "03",
    title: "行动",
    subtitle: "一只蜂鸟的穿行",
    english: "ACTIONS — A HUMMINGBIRD JOURNEY",
    description:
      "蜂鸟的“穿行”，在这里成为一种不断尝试和调整的生命力。一次行动未必立即带来轻松，却可能让模糊的担忧变成可辨认的经验，让我们更清楚自己的需要、边界，以及下一次希望得到怎样的支持。",
    note: "尝试求助、表达需要、拒绝不合适的要求、参与同辈活动、重新进入日常生活的画作与叙事。",
  },
  {
    slug: "resources",
    number: "04",
    title: "资源",
    subtitle: "一只蜂鸟的落脚",
    english: "RESOURCES — A PLACE TO LAND",
    description:
      "一个人的生命力，也是在关系、回应、参与和资源中生成的。同辈、家庭、学校、社区、公共空间、专业服务——任何一处都可能成为暂时的落脚点。",
    note: "关于“让我有位置的关系与空间”的画作与叙事，以及人们与支持性环境相遇的经历。",
  },
];

import { galleryWorks } from "./gallery";

export const artworks: Artwork[] = galleryWorks;

export const getTheme = (slug: string) => themes.find((theme) => theme.slug === slug);
export const getArtwork = (id: string) => artworks.find((artwork) => artwork.id === id);
export const getThemeArtworks = (slug: string) => artworks.filter((artwork) => artwork.theme === slug);
