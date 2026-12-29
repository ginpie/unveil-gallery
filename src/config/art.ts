import type { MuseId } from "../domain/muses";

/**
 * 人物图片地址配置
 * ------------------------------------------------------------------
 * 把下面每位角色的四个字段换成自己的线上图片地址即可，例如：
 *
 *   final: "https://cdn.example.com/unveil/suhe-final.webp",
 *
 * 字段顺序（也是游戏里从上层到终稿的顺序）：
 *   sketch  墨稿 · 最上层薄纱，游戏开始时看到的第一张
 *   wash    淡彩 · 中间薄纱，同时用作封面卡片和缩略图
 *   gilt    薄金 · 最靠近终稿的薄纱
 *   final   终稿 · 压在最底下；擦完三层后显示，也用于终稿按钮
 *
 * 留空会显示渐变占位图，画页里会提示先来填写地址。
 * 四张图请保持相同构图；建议尺寸 960×1500（或同比例）。
 * 也支持相对路径，例如 "./art/suhe-final.webp"（把图片放进 public/art/）。
 * 线上地址建议使用 HTTPS，避免在 https 页面里被浏览器拦截为混合内容。
 */

export type MuseArtUrls = {
  sketch: string;
  wash: string;
  gilt: string;
  final: string;
};

export const MUSE_ART_URLS: Record<MuseId, MuseArtUrls> = {
  suhe: {
    sketch: "", // 墨稿
    wash: "", // 淡彩
    gilt: "", // 薄金
    final: "", // 终稿
  },
  tinglan: {
    sketch: "", // 墨稿
    wash: "", // 淡彩
    gilt: "", // 薄金
    final: "", // 终稿
  },
  yunxiu: {
    sketch: "", // 墨稿
    wash: "", // 淡彩
    gilt: "", // 薄金
    final: "", // 终稿
  },
  bailu: {
    sketch: "", // 墨稿
    wash: "", // 淡彩
    gilt: "", // 薄金
    final: "", // 终稿
  },
  zhiwei: {
    sketch: "", // 墨稿
    wash: "", // 淡彩
    gilt: "", // 薄金
    final: "", // 终稿
  },
  ayue: {
    sketch: "", // 墨稿
    wash: "", // 淡彩
    gilt: "", // 薄金
    final: "", // 终稿
  },
  jiangzhao: {
    sketch: "", // 墨稿
    wash: "", // 淡彩
    gilt: "", // 薄金
    final: "", // 终稿
  },
  weiyang: {
    sketch: "", // 墨稿
    wash: "", // 淡彩
    gilt: "", // 薄金
    final: "", // 终稿
  },
};

/** 去掉手填地址时不小心带上的首尾空格。 */
export function resolveArtLayers(urls: MuseArtUrls): readonly [string, string, string, string] {
  return [urls.sketch.trim(), urls.wash.trim(), urls.gilt.trim(), urls.final.trim()];
}

export function artLayers(id: MuseId): readonly [string, string, string, string] {
  return resolveArtLayers(MUSE_ART_URLS[id]);
}

export function isRemoteArtUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}
