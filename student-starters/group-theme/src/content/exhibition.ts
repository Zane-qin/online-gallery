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

const works: Array<[string, string, string, string, number, number, number, string]> = [
  ["09", "低电量 · 水滴 · LiFePO4", "幽灵树 GhosTrees", "circumstances", 1080, 720, 0, "组画"],
  ["10", "针线与身体的感受", "参展创作者", "circumstances", 952, 713, 1, "组画"],
  ["11", "无声的框格", "参展创作者", "circumstances", 948, 709, 2, "组画"],
  ["12", "被看见的情绪", "参展创作者", "circumstances", 950, 713, 3, "组画"],
  ["13", "内心的片段", "参展创作者", "circumstances", 750, 563, 4, "组画"],
  ["14", "喧嚣中我在寻找自我", "刘佳菡", "circumstances", 962, 723, 5, "组画"],
  ["15", "强烈的竞争让我很疲惫", "刘宸恺", "circumstances", 533, 344, 6, "组画"],
  ["16", "Harbour", "Jiayi Wang", "circumstances", 663, 447, 7, "绘画"],
  ["17", "凝视", "参展创作者", "circumstances", 505, 495, 8, "绘画"],
  ["00", "一只蜂鸟的穿行", "展览主视觉", "connections", 1080, 1440, 0, "主视觉"],
  ["22", "连接·现场", "展览现场", "connections", 1080, 677, 1, "组画"],
  ["23", "时间会冲淡一些事情；但不一定治愈所有", "欣阳", "connections", 948, 597, 2, "组画"],
  ["24", "我的生命需要辽阔、温暖和爱", "潇文", "connections", 826, 592, 3, "组画"],
  ["25", "连接的现场", "参展创作者", "connections", 1080, 720, 4, "组画"],
  ["26", "我有如水的智慧，方能在坚硬的世界里继续向前", "顾照", "connections", 1080, 706, 5, "组画"],
  ["27", "小云兮的平凡一天", "花铭", "connections", 1080, 724, 6, "组画"],
  ["28", "化学元素联想 · 我的真面目", "白鹤", "connections", 813, 611, 7, "组画"],
  ["29", "回应与连接", "参展创作者", "connections", 974, 730, 8, "组画"],
  ["30", "谁曾回应过我", "互动连接地图", "connections", 1080, 703, 9, "现场"],
  ["31", "关于连接的一句话", "展览现场", "connections", 1080, 705, 10, "现场"],
  ["34", "行动·现场", "展览现场", "actions", 1080, 718, 0, "组画"],
  ["35", "心里的光", "参展创作者", "actions", 1080, 719, 1, "组画"],
  ["36", "拥抱大自然的力量", "子君", "actions", 1080, 723, 2, "组画"],
  ["37", "心里有希望有信心才会有光", "苗钦然", "actions", 1080, 706, 3, "组画"],
  ["38", "微小的行动", "参展创作者", "actions", 1080, 728, 4, "组画"],
  ["39", "所有生命都需要月亮与自然、世界的温暖与爱", "甜蜜", "actions", 968, 1353, 5, "绘画"],
  ["40", "月亮被关进笼子里了", "雷济宇", "actions", 1080, 673, 6, "组画"],
  ["41", "我还有一个世界比分数有趣", "刘梓端", "actions", 1080, 689, 7, "组画"],
  ["44", "资源·现场", "展览现场", "resources", 1080, 714, 0, "组画"],
  ["45", "支持·组画", "参展创作者", "resources", 1080, 708, 1, "组画"],
  ["46", "头脑花束", "UtsuMaker", "resources", 907, 689, 2, "组画"],
  ["47", "暂停，是为了更好地播放", "邹汶芸", "resources", 1080, 724, 3, "组画"],
  ["48", "也是过上被自闭症儿子伺候的日子了", "我的自闭症儿子漫画日记", "resources", 1006, 780, 4, "漫画"],
  ["49", "我的柔软", "小庆之", "resources", 1080, 706, 5, "组画"],
  ["50", "留下的位置", "展览现场", "resources", 978, 734, 6, "现场"],
];

export const artworks: Artwork[] = works.map(([image, title, artist, theme, width, height, order, kind]) => ({
  id: `${theme}-${String(order + 1).padStart(2, "0")}`,
  title,
  artist,
  theme,
  image: `/artworks/${image}.jpg`,
  width,
  height,
  kind,
}));

export const getTheme = (slug: string) => themes.find((theme) => theme.slug === slug);
export const getArtwork = (id: string) => artworks.find((artwork) => artwork.id === id);
export const getThemeArtworks = (slug: string) => artworks.filter((artwork) => artwork.theme === slug);
