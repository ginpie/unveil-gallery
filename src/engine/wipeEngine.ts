import type { WipeMode } from "../domain/progress";
import { CoverageMask } from "./mask";

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 1500;

const CLEAR_AT = 0.8;
const FADE_MS = 360;
const MAX_PARTICLES = 110;
const PAPER = "#f4e8d4";
const PAPER_DARK = "#dcc5a7";
const GILT = "#d2a45e";

export interface WipeCallbacks {
  onStart?: () => void;
  /** totalCleared includes layers that were already clear when this engine mounted. */
  onLayerCleared?: (totalCleared: number) => void;
  onDone?: () => void;
  onScratch?: (intensity: number) => void;
}

export interface WipeEngineOptions {
  canvas: HTMLCanvasElement;
  /** Remaining overlays first, the final artwork last. */
  images: HTMLImageElement[];
  /** Number of layers that had already been cleared before this session. */
  alreadyCleared: number;
  mode: WipeMode;
  accent: string;
  reducedMotion?: boolean;
  callbacks?: WipeCallbacks;
}

interface LayerState {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  mask: CoverageMask;
  cleared: boolean;
  removed: boolean;
  clearedAt: number;
  coverage: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  life: number;
  maxLife: number;
  width: number;
  height: number;
  color: string;
  kind: "flake" | "petal" | "spark";
}

function hash(n: number): number {
  const value = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

/** Draw an image to cover a destination box, preserving its proportions. */
function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
): void {
  const sourceW = image.naturalWidth || image.width || width;
  const sourceH = image.naturalHeight || image.height || height;
  const scale = Math.max(width / sourceW, height / sourceH);
  const drawW = sourceW * scale;
  const drawH = sourceH * scale;
  ctx.drawImage(image, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
}

/**
 * The heart of Unveil: a portrait is hidden under several opaque veils. A
 * single brush stroke clears one veil; at 80% coverage that veil lifts on its
 * own so nobody has to hunt for the last stubborn corner.
 */
export class WipeEngine {
  readonly canvas: HTMLCanvasElement;
  readonly images: HTMLImageElement[];
  readonly callbacks: WipeCallbacks;
  readonly baseCleared: number;
  mode: WipeMode;
  done = false;

  private readonly ctx: CanvasRenderingContext2D;
  private readonly bottomImage: HTMLImageElement;
  private readonly layers: LayerState[] = [];
  private readonly accent: string;
  private readonly reducedMotion: boolean;
  private particles: Particle[] = [];
  private pointerId: number | null = null;
  private locked = -1;
  private last: { x: number; y: number } | null = null;
  private seed = 7;
  private started = false;
  private raf = 0;
  private lastTick = 0;
  private destroyed = false;

  constructor(options: WipeEngineOptions) {
    this.canvas = options.canvas;
    this.images = options.images;
    this.baseCleared = options.alreadyCleared;
    this.mode = options.mode;
    this.accent = options.accent;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.callbacks = options.callbacks ?? {};
    this.canvas.width = CANVAS_WIDTH;
    this.canvas.height = CANVAS_HEIGHT;
    const ctx = this.canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D is unavailable in this browser");
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = "high";

    if (this.images.length === 0) throw new Error("No artwork supplied");
    this.bottomImage = this.images[this.images.length - 1]!;
    for (const image of this.images.slice(0, -1)) {
      const { canvas, ctx: layerCtx } = createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
      layerCtx.drawImage(image, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      this.layers.push({
        canvas,
        ctx: layerCtx,
        mask: new CoverageMask(),
        cleared: false,
        removed: false,
        clearedAt: 0,
        coverage: 0,
      });
    }

    this.canvas.style.touchAction = "none";
    this.canvas.addEventListener("pointerdown", this.onDown);
    this.canvas.addEventListener("pointermove", this.onMove);
    this.canvas.addEventListener("pointerup", this.onUp);
    this.canvas.addEventListener("pointercancel", this.onUp);
    this.canvas.addEventListener("lostpointercapture", this.onUp);
    this.draw();
  }

  setMode(mode: WipeMode): void {
    this.mode = mode;
  }

  destroy(): void {
    this.destroyed = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("pointermove", this.onMove);
    this.canvas.removeEventListener("pointerup", this.onUp);
    this.canvas.removeEventListener("pointercancel", this.onUp);
    this.canvas.removeEventListener("lostpointercapture", this.onUp);
    this.particles = [];
    this.layers.length = 0;
  }

  /** Finished state for assistive copy and tests. */
  status(): { cleared: number; total: number; done: boolean } {
    return {
      cleared: this.baseCleared + this.layers.filter((layer) => layer.cleared).length,
      total: this.baseCleared + this.layers.length,
      done: this.done,
    };
  }

  private point(event: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return null;
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  }

  private brushRadius(): number {
    const base = this.mode === "tear" ? CANVAS_WIDTH * 0.075 : CANVAS_WIDTH * 0.056;
    return base * (0.94 + hash(this.seed + 5) * 0.12);
  }

  private activeLayer(): number {
    return this.layers.findIndex((layer) => !layer.cleared);
  }

  private onDown = (event: PointerEvent): void => {
    if (this.destroyed || this.done || this.pointerId !== null) return;
    if (event.isPrimary === false) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const point = this.point(event);
    if (!point) return;
    const layerIndex = this.activeLayer();
    if (layerIndex < 0) return;
    // Players may only lift the topmost remaining veil, so progress can always
    // be represented as a simple count when a page is resumed later.
    if (this.layers[layerIndex]!.mask.open(point.x / CANVAS_WIDTH, point.y / CANVAS_HEIGHT)) return;

    event.preventDefault();
    this.pointerId = event.pointerId;
    this.locked = layerIndex;
    this.last = point;
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      /* Pointer capture is a nicety; dragging still works without it. */
    }
    if (!this.started) {
      this.started = true;
      this.callbacks.onStart?.();
    }
    this.stamp(point.x, point.y, 0, 1, true);
    this.checkLayer(layerIndex);
    this.draw();
    this.ensureLoop();
  };

  private onMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return;
    if (this.locked < 0 || this.locked >= this.layers.length) return;
    if (this.layers[this.locked]!.cleared) return;
    const point = this.point(event);
    if (!point) return;
    const last = this.last ?? point;
    const dx = point.x - last.x;
    const dy = point.y - last.y;
    const distance = Math.hypot(dx, dy);
    this.last = point;
    if (distance < 0.6) return;
    event.preventDefault();

    const radius = this.brushRadius();
    const spacing = radius * (this.mode === "tear" ? 0.31 : 0.36);
    const steps = Math.max(1, Math.ceil(distance / spacing));
    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps;
      this.stamp(last.x + dx * t, last.y + dy * t, dx, dy, false);
    }
    this.callbacks.onScratch?.(clamp(0.35 + distance / 140, 0.35, 1));
    this.checkLayer(this.locked);
    this.draw();
    this.ensureLoop();
  };

  private onUp = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return;
    this.pointerId = null;
    this.locked = -1;
    this.last = null;
    this.ensureLoop();
  };

  private stamp(x: number, y: number, dx: number, dy: number, first: boolean): void {
    const layer = this.layers[this.locked];
    if (!layer) return;
    this.seed += 1;
    const radius = this.brushRadius() * (first ? 1.08 : 1);
    const directionLength = Math.hypot(dx, dy) || 1;
    const ux = dx / directionLength;
    const uy = dy / directionLength;
    const points = this.ringPoints(x, y, radius, ux, uy, this.seed);

    const ctx = layer.ctx;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
    ctx.beginPath();
    this.traceRing(ctx, points);
    ctx.fill();
    // A short, wider swipe down the middle of the tear keeps fast strokes
    // continuous even when two stamps are spaced a little apart.
    ctx.lineCap = "round";
    ctx.lineWidth = radius * (this.mode === "tear" ? 0.28 : 0.2);
    ctx.beginPath();
    ctx.moveTo(x - ux * radius * 0.18, y - uy * radius * 0.18);
    ctx.lineTo(x + ux * radius * 0.34, y + uy * radius * 0.34);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.lineJoin = "round";
    ctx.strokeStyle = this.mode === "tear" ? "rgba(248,238,222,0.92)" : "rgba(248,238,222,0.6)";
    ctx.lineWidth = this.mode === "tear" ? 2.7 : 1.7;
    ctx.beginPath();
    this.traceRing(ctx, points);
    ctx.stroke();
    if (this.mode === "tear") {
      ctx.strokeStyle = "rgba(21,34,32,0.32)";
      ctx.lineWidth = 1.15;
      ctx.translate(0.7, 0.9);
      ctx.beginPath();
      this.traceRing(ctx, points);
      ctx.stroke();
    }
    ctx.restore();

    const maskRadius = radius * (this.mode === "tear" ? 0.64 : 0.9);
    layer.mask.markDisk(x, y, maskRadius, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (!this.reducedMotion) this.spawn(x, y, ux, uy, radius, first);
  }

  private ringPoints(
    x: number,
    y: number,
    radius: number,
    ux: number,
    uy: number,
    seed: number,
  ): Array<[number, number]> {
    const points: Array<[number, number]> = [];
    const count = this.mode === "tear" ? 18 : 22;
    const rotation = hash(seed * 1.37) * Math.PI * 2;
    const directionAngle = Math.atan2(uy, ux);
    for (let i = 0; i < count; i += 1) {
      const angle = rotation + (i / count) * Math.PI * 2;
      let wobble: number;
      if (this.mode === "tear") {
        wobble = 0.7 + hash(seed + i * 17.3) * 0.3;
        if (i % 5 === 0) wobble += 0.13 + hash(seed * 0.7 + i) * 0.24;
      } else {
        wobble = 0.9 + hash(seed + i * 21.1) * 0.15;
      }
      // Stretch the hole a little along the stroke so swipes look fluid.
      const stretch = 1 + 0.16 * Math.abs(Math.cos(angle - directionAngle));
      const r = radius * wobble * stretch;
      points.push([x + Math.cos(angle) * r, y + Math.sin(angle) * r]);
    }
    return points;
  }

  private traceRing(ctx: CanvasRenderingContext2D, points: Array<[number, number]>): void {
    points.forEach(([px, py], index) => {
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
  }

  private spawn(x: number, y: number, ux: number, uy: number, radius: number, first: boolean): void {
    if (this.particles.length >= MAX_PARTICLES) return;
    const baseCount = this.mode === "tear" ? (first ? 11 : 2) : first ? 6 : 1;
    const count = Math.min(baseCount, MAX_PARTICLES - this.particles.length);
    const palette = [PAPER, PAPER, PAPER_DARK, this.accent, GILT];
    for (let i = 0; i < count; i += 1) {
      const seed = this.seed * 3.17 + i * 9.73;
      const angle = Math.atan2(uy, ux) + (hash(seed) - 0.5) * 2.7;
      const radial = radius * (0.45 + hash(seed + 12.1) * 0.65);
      const speed = 110 + hash(seed + 4.4) * 280;
      const petal = hash(seed + 2.2) > 0.76;
      const spark = hash(seed + 6.6) > 0.88;
      const maxLife = 0.5 + hash(seed + 1.3) * 0.55;
      const size = spark ? 2.4 + hash(seed + 7.7) * 4 : 4 + hash(seed + 8.1) * 8;
      this.particles.push({
        x: x + Math.cos(angle) * radial * 0.45,
        y: y + Math.sin(angle) * radial * 0.45,
        vx: Math.cos(angle) * speed + ux * 60,
        vy: Math.sin(angle) * speed - 95 + uy * 40,
        rot: hash(seed + 3.3) * Math.PI,
        vr: (hash(seed + 5.5) - 0.5) * 13,
        life: 0,
        maxLife,
        width: spark ? size : size * (petal ? 0.65 : 1),
        height: spark ? size : petal ? size * 1.35 : size * 0.5,
        color: palette[Math.floor(hash(seed + 9.9) * palette.length)]!,
        kind: spark ? "spark" : petal ? "petal" : "flake",
      });
    }
  }

  private checkLayer(index: number): void {
    const layer = this.layers[index];
    if (!layer || layer.cleared) return;
    layer.coverage = layer.mask.coverage();
    if (layer.coverage < CLEAR_AT) return;
    layer.cleared = true;
    layer.clearedAt = performance.now();
    this.locked = -1;
    const total = this.baseCleared + this.layers.filter((item) => item.cleared).length;
    this.callbacks.onLayerCleared?.(total);
    if (this.layers.every((item) => item.cleared)) {
      this.done = true;
      this.pointerId = null;
      this.last = null;
      this.callbacks.onDone?.();
    }
    this.ensureLoop();
  }

  private ensureLoop(): void {
    if (this.destroyed || this.raf) return;
    this.lastTick = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number): void => {
    this.raf = 0;
    const dt = this.lastTick ? Math.min(0.04, (now - this.lastTick) / 1000) : 0.016;
    this.lastTick = now;
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const particle = this.particles[i]!;
      particle.life += dt;
      if (particle.life >= particle.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      particle.vy += 860 * dt;
      particle.vx *= 0.986;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.rot += particle.vr * dt;
    }
    this.draw(now);
    const hasFade = this.layers.some((layer) => layer.cleared && !layer.removed);
    if (this.particles.length > 0 || hasFade) {
      this.raf = requestAnimationFrame(this.frame);
    } else {
      this.lastTick = 0;
    }
  };

  private draw(now = performance.now()): void {
    const ctx = this.ctx;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(this.bottomImage, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    for (let i = this.layers.length - 1; i >= 0; i -= 1) {
      const layer = this.layers[i]!;
      if (layer.removed) continue;
      let alpha = 1;
      if (layer.cleared) {
        const progress = clamp((now - layer.clearedAt) / FADE_MS, 0, 1);
        if (progress >= 1) {
          layer.removed = true;
          continue;
        }
        alpha = 1 - progress * progress * (3 - 2 * progress);
      }
      ctx.globalAlpha = alpha;
      ctx.drawImage(layer.canvas, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
    ctx.globalAlpha = 1;
    for (const particle of this.particles) {
      const life = clamp(particle.life / particle.maxLife, 0, 1);
      const alpha = 1 - life * life;
      ctx.save();
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rot);
      ctx.globalAlpha = alpha * 0.94;
      ctx.fillStyle = particle.color;
      if (particle.kind === "petal") {
        ctx.beginPath();
        ctx.ellipse(0, 0, particle.width / 2, particle.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (particle.kind === "spark") {
        ctx.beginPath();
        const r = particle.width / 2;
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.32, -r * 0.32);
        ctx.lineTo(r, 0);
        ctx.lineTo(r * 0.32, r * 0.32);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.32, r * 0.32);
        ctx.lineTo(-r, 0);
        ctx.lineTo(-r * 0.32, -r * 0.32);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-particle.width / 2, -particle.height / 2, particle.width, particle.height);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

export { PAPER, PAPER_DARK, GILT, drawCover };
