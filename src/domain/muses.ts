export type MuseId =
  | "suhe"
  | "tinglan"
  | "yunxiu"
  | "bailu"
  | "zhiwei"
  | "ayue"
  | "jiangzhao"
  | "weiyang";

export interface Muse {
  id: MuseId;
  order: number;
  name: string;
  latin: string;
  role: string;
  tagline: string;
  bio: string;
  /** Ink colour for signatures, tags and small accents. */
  accent: string;
  /** A lighter companion colour for glows and tracks. */
  glow: string;
  whispers: readonly [string, string, string];
  signature: string;
}

export const MUSES: readonly Muse[] = [
  {
    id: "suhe",
    order: 1,
    name: "苏禾",
    latin: "Su He",
    role: "植物画师",
    tagline: "把整座春天，夹进一页画里。",
    bio: "她画花，也画花落在纸上的声音。温室里每一枝山茶，都有她记下的时辰。",
    accent: "#e39a84",
    glow: "#f0c4a8",
    whispers: [
      "山茶开的时候，画室里的灯总是亮到很晚。",
      "我留了一枝未上色的花，等你来替它命名。",
      "若你来了，就在这一页右下角，找我的名字。",
    ],
    signature: "苏禾",
  },
  {
    id: "tinglan",
    order: 2,
    name: "沈听澜",
    latin: "Shen Tinglan",
    role: "爵士小提琴手",
    tagline: "她的琴声，是午夜最慢的一场雨。",
    bio: "驻唱于月桂舞厅，偏爱即兴里那半拍迟疑。散场之后，她才把真正想说的拉给自己听。",
    accent: "#d2a45e",
    glow: "#e7c88e",
    whispers: [
      "舞池熄灯之后，琴弦还记得最后一支慢板。",
      "我把没有寄出的那一段旋律，藏在第二层颜色里。",
      "听见了吗？这一页的落款，是用弓尖写的。",
    ],
    signature: "沈听澜",
  },
  {
    id: "yunxiu",
    order: 3,
    name: "云岫",
    latin: "Yun Xiu",
    role: "陶艺家",
    tagline: "一捧青瓷，盛着山间的雾。",
    bio: "在窑火与晨雾之间，烧出最安静的青色。她相信，器物的留白也是要说的话。",
    accent: "#9bbdb0",
    glow: "#c5d9cf",
    whispers: [
      "开窑那天，山里的雾刚好漫过门槛。",
      "青釉要等三次火，才肯把心事说尽。",
      "这页留白很多，像一尊没落款的瓷。",
    ],
    signature: "云岫",
  },
  {
    id: "bailu",
    order: 4,
    name: "白露",
    latin: "Bai Lu",
    role: "调香师",
    tagline: "她收集夜露，也收集将谢未谢的白花。",
    bio: "用月色调香，把说不出口的话封进玻璃瓶。第七次试香时，她才肯为自己的作品命名。",
    accent: "#b7b3df",
    glow: "#d7d2f1",
    whispers: [
      "白百合只在夜里香，像有些话只适合悄悄说。",
      "我试了七种比例，才调出这一页的月色。",
      "闻到了吗？那一点微苦，是我的名字。",
    ],
    signature: "白露",
  },
  {
    id: "zhiwei",
    order: 5,
    name: "知微",
    latin: "Zhi Wei",
    role: "古籍修复师",
    tagline: "在旧纸的褶皱里，替时间补一枚金。",
    bio: "与虫蛀、水渍和断简为伴，耐心是她的另一种温柔。她总说，裂痕不该被藏起来。",
    accent: "#d09456",
    glow: "#e7b780",
    whispers: [
      "这册旧书少了三页，我猜，是被谁悄悄藏起。",
      "金线要把裂痕描亮，而不是假装它不存在。",
      "你看，书脊上的小字，是我留给你的暗号。",
    ],
    signature: "知微",
  },
  {
    id: "ayue",
    order: 6,
    name: "阿月",
    latin: "A Yue",
    role: "观星人",
    tagline: "她把银河折成信纸，寄给失眠的人。",
    bio: "守着一架老望远镜，替整条街记住今晚的月亮。天文台的钟，总为流星慢两分钟。",
    accent: "#9eb9e2",
    glow: "#c7d6ee",
    whispers: [
      "天文台的钟慢两分钟，刚好够接住一颗流星。",
      "星图用银线缝过，缺的那一角，在第二层薄纱下。",
      "今晚的月亮没有署名，于是我替你写下它。",
    ],
    signature: "阿月",
  },
  {
    id: "jiangzhao",
    order: 7,
    name: "江照",
    latin: "Jiang Zhao",
    role: "灯彩匠人",
    tagline: "她扎一盏灯，留给晚归的人。",
    bio: "竹骨、绢面、一盏烛火，就能把长夜剪成暖色。她做的灯，从不写价钱，只等有缘人。",
    accent: "#e78062",
    glow: "#f0ae93",
    whispers: [
      "做一盏灯要削三十六根竹篾，想一个人不用。",
      "灯纸上最淡的那道金线，是留给你的路。",
      "提灯的人都在找路，而我在这里等你落款。",
    ],
    signature: "江照",
  },
  {
    id: "weiyang",
    order: 8,
    name: "未央",
    latin: "Wei Yang",
    role: "制琴师",
    tagline: "她修旧琴，也修那些没弹完的夜曲。",
    bio: "松香、桐木、铜弦，她听得见木头里睡着的声音。每一把旧琴，都记得一位故人。",
    accent: "#d3a08c",
    glow: "#e9c3b4",
    whispers: [
      "老琴箱里藏着一张乐谱，开头只有四个音。",
      "铜弦换到第三根，音色才开始像一场重逢。",
      "琴声停了，纸上还有余温。你找到我的名字了吗？",
    ],
    signature: "未央",
  },
] as const;

export const FREE_MUSE_IDS: readonly MuseId[] = ["suhe", "tinglan"];
export const MUSE_PAGE_COUNT = 3;
export const UNLOCK_COST = 1;
export const STARTING_KEYS = 2;

export function museById(id: string): Muse | undefined {
  return MUSES.find((muse) => muse.id === id);
}

export function isFreeMuse(id: MuseId): boolean {
  return FREE_MUSE_IDS.includes(id);
}

export function pageLabel(order: number): string {
  return String(order).padStart(2, "0");
}

/** Three removable veils followed by the final artwork that sits beneath them. */
export function artLayers(id: MuseId): readonly [string, string, string, string] {
  const base = `${import.meta.env.BASE_URL}art/${id}`;
  return [
    `${base}-sketch.webp`,
    `${base}-wash.webp`,
    `${base}-gilt.webp`,
    `${base}-final.webp`,
  ];
}
