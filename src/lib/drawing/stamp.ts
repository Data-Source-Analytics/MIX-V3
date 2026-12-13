// MIX — brush stamp/sprite system shared by the engine and brush previews
import type { BrushParams, RGB } from './types';

const SPRITE = 96;

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export interface TipSprites {
  round: HTMLCanvasElement;
  chisel: HTMLCanvasElement;
  grain: HTMLCanvasElement[];
  size: number;
  color: string;
}

/**
 * Pre-render brush tip sprites in the current color. Pre-rendering keeps
 * per-stamp cost to a single drawImage call.
 */
export function buildTipSprites(p: BrushParams, rgb: RGB): TipSprites {
  const color = `rgb(${rgb.r},${rgb.g},${rgb.b})`;

  // Round soft/hard tip
  const round = makeCanvas(SPRITE, SPRITE);
  const rctx = round.getContext('2d')!;
  const half = SPRITE / 2;
  const hard = Math.min(0.995, Math.max(0, p.hardness));
  const grad = rctx.createRadialGradient(half, half, half * hard * 0.94, half, half, half);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  rctx.fillStyle = grad;
  rctx.fillRect(0, 0, SPRITE, SPRITE);

  // Chisel (angled ellipse) tip
  const chisel = makeCanvas(SPRITE, SPRITE);
  const cctx = chisel.getContext('2d')!;
  cctx.save();
  cctx.translate(half, half);
  cctx.rotate((p.angle * Math.PI) / 180);
  const rx = half;
  const ry = half * Math.max(0.08, p.aspect);
  const cgrad = cctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  const chr = Math.min(0.99, Math.max(0.1, p.hardness));
  cgrad.addColorStop(0, color);
  cgrad.addColorStop(chr, color);
  cgrad.addColorStop(1, 'rgba(0,0,0,0)');
  cctx.fillStyle = cgrad;
  cctx.beginPath();
  cctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  cctx.fill();
  cctx.restore();

  // Grain variants (pencil / charcoal / chalk)
  const variants: HTMLCanvasElement[] = [];
  const count = 8;
  for (let i = 0; i < count; i++) {
    const g = makeCanvas(SPRITE, SPRITE);
    const gctx = g.getContext('2d')!;
    const dots = Math.max(4, Math.round(p.grainDensity * 42));
    gctx.fillStyle = color;
    for (let d = 0; d < dots; d++) {
      const a = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * half * 0.92;
      const dr = Math.max(0.6, p.grainSize * SPRITE * (0.35 + Math.random() * 0.85));
      gctx.globalAlpha = 0.35 + Math.random() * 0.65;
      gctx.beginPath();
      gctx.arc(half + Math.cos(a) * rad, half + Math.sin(a) * rad, dr, 0, Math.PI * 2);
      gctx.fill();
    }
    variants.push(g);
  }

  return { round, chisel, grain: variants, size: SPRITE, color };
}

/**
 * Draw a single stamp of the brush at (x, y).
 * All coordinates are in the target canvas space (doc px).
 */
export function drawStamp(
  ctx: CanvasRenderingContext2D,
  sprites: TipSprites,
  x: number,
  y: number,
  size: number,
  alpha: number,
  p: BrushParams,
  tiltAngle: number | null
) {
  if (size <= 0.05 || alpha <= 0.002) return;
  ctx.globalAlpha = Math.min(1, alpha);

  if (p.style === 'round') {
    ctx.drawImage(sprites.round, x - size / 2, y - size / 2, size, size);
    return;
  }

  if (p.style === 'chisel') {
    const useTilt = p.tiltShape && tiltAngle !== null;
    if (useTilt) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tiltAngle as number);
      ctx.drawImage(sprites.round, -size / 2, (-size * p.aspect) / 2, size, size * p.aspect);
      ctx.restore();
    } else {
      ctx.drawImage(sprites.chisel, x - size / 2, y - size / 2, size, size);
    }
    return;
  }

  if (p.style === 'grain') {
    const sprite = sprites.grain[(Math.random() * sprites.grain.length) | 0];
    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
    return;
  }

  // spray: scattered dots
  const dots = Math.max(3, Math.round(p.grainDensity * 26));
  ctx.fillStyle = sprites.color;
  const half = size / 2;
  const spread = half * (1 + p.scatter * 2);
  for (let i = 0; i < dots; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = half + Math.random() * spread * 0.6;
    const dr = Math.max(0.5, p.grainSize * size * (0.25 + Math.random() * 0.6));
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * rad * 0.7, y + Math.sin(a) * rad * 0.7, dr, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function tiltToAngle(tiltX: number, tiltY: number): number | null {
  if (tiltX === 0 && tiltY === 0) return null;
  const mag = Math.sqrt(tiltX * tiltX + tiltY * tiltY);
  if (mag < 2) return null;
  return Math.atan2(tiltY, tiltX);
}

export function tiltScale(tiltX: number, tiltY: number): number {
  const mag = Math.min(90, Math.sqrt(tiltX * tiltX + tiltY * tiltY));
  // 0 deg tilt -> 1 (full width), 60+ deg -> flatten toward aspect
  return Math.max(0, 1 - mag / 75);
}
