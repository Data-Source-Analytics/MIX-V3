// MIX — brush presets library + stroke preview renderer
import type { BrushParams, BrushPreset, RGB } from './types';
import { hsvToRgb } from './color';
import { buildTipSprites, drawStamp } from './stamp';

function base(over: Partial<BrushParams>): BrushParams {
  return {
    size: 24,
    opacity: 1,
    flow: 1,
    hardness: 0.85,
    spacing: 0.12,
    jitter: 0,
    scatter: 0,
    streamline: 0.45,
    pressureSize: 0.85,
    pressureOpacity: 0.3,
    velocityWidth: 0,
    style: 'round',
    grainDensity: 0.5,
    grainSize: 0.04,
    multiply: false,
    grow: 0,
    tiltShape: false,
    angle: 45,
    aspect: 0.35,
    ...over,
  };
}

export const BRUSH_PRESETS: BrushPreset[] = [
  // — Эскиз —
  { id: 'pencil-hb', name: 'Карандаш HB', category: 'Эскиз', params: base({ size: 12, opacity: 0.9, flow: 0.55, style: 'grain', grainDensity: 0.5, grainSize: 0.05, hardness: 0.5, spacing: 0.1, pressureOpacity: 0.75, streamline: 0.35 }) },
  { id: 'pencil-6b', name: 'Карандаш 6B', category: 'Эскиз', params: base({ size: 26, opacity: 0.95, flow: 0.4, style: 'grain', grainDensity: 0.75, grainSize: 0.07, spacing: 0.14, pressureSize: 0.9, pressureOpacity: 0.8 }) },
  { id: 'pencil-mech', name: 'Мех. карандаш', category: 'Эскиз', params: base({ size: 6, opacity: 1, flow: 0.7, style: 'grain', grainDensity: 0.35, grainSize: 0.035, spacing: 0.08, pressureOpacity: 0.6, streamline: 0.6 }) },
  { id: 'colored-pencil', name: 'Цветной карандаш', category: 'Эскиз', params: base({ size: 18, opacity: 0.85, flow: 0.4, style: 'grain', grainDensity: 0.6, grainSize: 0.055, multiply: true, spacing: 0.12, pressureOpacity: 0.7 }) },
  { id: 'charcoal', name: 'Уголь', category: 'Эскиз', params: base({ size: 44, opacity: 0.9, flow: 0.35, style: 'grain', grainDensity: 1.1, grainSize: 0.09, spacing: 0.16, pressureSize: 0.95, pressureOpacity: 0.6, jitter: 1.5 }) },
  { id: 'chalk', name: 'Мел', category: 'Эскиз', params: base({ size: 36, opacity: 0.9, flow: 0.45, style: 'grain', grainDensity: 0.9, grainSize: 0.11, spacing: 0.18, pressureOpacity: 0.5 }) },
  { id: 'crayon', name: 'Воск. мелок', category: 'Эскиз', params: base({ size: 30, opacity: 0.8, flow: 0.5, style: 'grain', grainDensity: 0.8, grainSize: 0.08, spacing: 0.15, multiply: true }) },

  // — Чернила —
  { id: 'studio-pen', name: 'Студийное перо', category: 'Чернила', params: base({ size: 16, hardness: 0.98, spacing: 0.05, streamline: 0.7, pressureSize: 1, pressureOpacity: 0, flow: 1 }) },
  { id: 'tech-pen', name: 'Техническое перо', category: 'Чернила', params: base({ size: 14, hardness: 0.95, spacing: 0.06, streamline: 0.75, pressureSize: 0.2, velocityWidth: 0.85, pressureOpacity: 0, flow: 1 }) },
  { id: 'ink-bleed', name: 'Текучие чернила', category: 'Чернила', params: base({ size: 22, hardness: 0.8, spacing: 0.09, multiply: true, jitter: 1.2, flow: 0.75, pressureSize: 0.9 }) },
  { id: 'fine-liner', name: 'Лайнер', category: 'Чернила', params: base({ size: 5, hardness: 1, spacing: 0.05, streamline: 0.8, pressureSize: 0, pressureOpacity: 0, flow: 1 }) },
  { id: 'calligraphy', name: 'Каллиграфия', category: 'Чернила', params: base({ size: 28, style: 'chisel', tiltShape: true, aspect: 0.3, hardness: 0.95, spacing: 0.05, streamline: 0.65, pressureOpacity: 0, flow: 1 }) },

  // — Маркеры —
  { id: 'marker', name: 'Маркер', category: 'Маркеры', params: base({ size: 28, hardness: 0.9, multiply: true, flow: 0.85, spacing: 0.08, pressureSize: 0.3, pressureOpacity: 0, streamline: 0.55 }) },
  { id: 'chisel-marker', name: 'Плоский маркер', category: 'Маркеры', params: base({ size: 42, style: 'chisel', tiltShape: true, aspect: 0.28, multiply: true, flow: 0.9, spacing: 0.07, pressureOpacity: 0, pressureSize: 0.1 }) },
  { id: 'highlighter', name: 'Текстовыделитель', category: 'Маркеры', params: base({ size: 56, style: 'chisel', aspect: 0.22, angle: 90, opacity: 0.4, flow: 1, multiply: true, hardness: 0.95, spacing: 0.12, pressureSize: 0, pressureOpacity: 0 }) },

  // — Живопись —
  { id: 'round-brush', name: 'Круглая кисть', category: 'Живопись', params: base({ size: 34, hardness: 0.7, flow: 0.8, spacing: 0.1, pressureSize: 1, pressureOpacity: 0.55, streamline: 0.5 }) },
  { id: 'flat-brush', name: 'Плоская кисть', category: 'Живопись', params: base({ size: 46, style: 'chisel', tiltShape: true, aspect: 0.4, hardness: 0.75, flow: 0.85, spacing: 0.09, pressureOpacity: 0.5 }) },
  { id: 'oil-brush', name: 'Масляная кисть', category: 'Живопись', params: base({ size: 40, hardness: 0.6, flow: 0.95, spacing: 0.07, pressureSize: 0.9, pressureOpacity: 0.35, jitter: 0.8 }) },
  { id: 'dry-brush', name: 'Сухая кисть', category: 'Живопись', params: base({ size: 50, opacity: 0.85, flow: 0.4, style: 'grain', grainDensity: 0.7, grainSize: 0.06, spacing: 0.1, pressureOpacity: 0.65, jitter: 2 }) },
  { id: 'fan-brush', name: 'Веерная кисть', category: 'Живопись', params: base({ size: 60, opacity: 0.8, flow: 0.35, style: 'grain', grainDensity: 0.45, grainSize: 0.045, spacing: 0.2, jitter: 3.5, scatter: 0.5, pressureOpacity: 0.6 }) },

  // — Аэрограф —
  { id: 'airbrush-soft', name: 'Мягкий аэрограф', category: 'Аэрограф', params: base({ size: 60, hardness: 0.05, opacity: 0.8, flow: 0.12, spacing: 0.06, pressureSize: 0.4, pressureOpacity: 0.9, streamline: 0.55 }) },
  { id: 'airbrush-hard', name: 'Жёсткий аэрограф', category: 'Аэрограф', params: base({ size: 36, hardness: 0.45, opacity: 0.9, flow: 0.3, spacing: 0.07, pressureOpacity: 0.7 }) },
  { id: 'spray-paint', name: 'Баллончик', category: 'Аэрограф', params: base({ size: 70, opacity: 0.85, flow: 1, style: 'spray', grainDensity: 0.9, grainSize: 0.025, scatter: 0.8, spacing: 0.18, pressureOpacity: 0.4 }) },

  // — Акварель —
  { id: 'watercolor-wet', name: 'Мокрая акварель', category: 'Акварель', params: base({ size: 48, hardness: 0.15, opacity: 0.85, flow: 0.09, multiply: true, grow: 0.5, spacing: 0.08, pressureSize: 0.7, pressureOpacity: 0.85, streamline: 0.6 }) },
  { id: 'watercolor-wash', name: 'Заливка акварелью', category: 'Акварель', params: base({ size: 90, hardness: 0.1, opacity: 0.8, flow: 0.07, multiply: true, grow: 0.35, spacing: 0.12, pressureSize: 0.5, pressureOpacity: 0.8 }) },
  { id: 'watercolor-bloom', name: 'Растекание', category: 'Акварель', params: base({ size: 60, hardness: 0.25, opacity: 0.75, flow: 0.14, multiply: true, grow: 0.8, scatter: 0.35, spacing: 0.14, pressureOpacity: 0.7 }) },

  // — Ластики —
  { id: 'eraser-hard', name: 'Жёсткий ластик', category: 'Ластики', params: base({ size: 40, hardness: 0.98, flow: 1, spacing: 0.06, pressureSize: 0.5, pressureOpacity: 0, streamline: 0.4 }) },
  { id: 'eraser-soft', name: 'Мягкий ластик', category: 'Ластики', params: base({ size: 70, hardness: 0.1, opacity: 0.75, flow: 0.25, spacing: 0.08, pressureOpacity: 0.6 }) },
  { id: 'eraser-grain', name: 'Карандашный ластик', category: 'Ластики', params: base({ size: 30, style: 'grain', grainDensity: 0.6, grainSize: 0.06, flow: 0.5, opacity: 0.9, spacing: 0.1 }) },
];

export const ERASER_IDS = new Set(['eraser-hard', 'eraser-soft', 'eraser-grain']);

export function findPreset(id: string, custom: BrushPreset[] = []): BrushPreset | undefined {
  return [...custom, ...BRUSH_PRESETS].find((b) => b.id === id);
}

/**
 * Render a sample S-curve stroke with simulated pressure — used in the brush library list.
 */
export function renderBrushPreview(
  canvas: HTMLCanvasElement,
  params: BrushParams,
  hsv: { h: number; s: number; v: number; a?: number },
  scale = 1
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);

  const rgb: RGB = hsvToRgb(hsv.h, hsv.s, hsv.v);
  const p: BrushParams = {
    ...params,
    size: Math.max(3, Math.min(params.size * scale, h * 0.72)),
    jitter: params.jitter * scale,
  };
  const sprites = buildTipSprites(p, rgb);

  const steps = 64;
  let px = 0;
  let py = 0;
  const path: { x: number; y: number; t: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = 6 + t * (w - 12);
    const y = h / 2 + Math.sin(t * Math.PI * 2.1) * (h * 0.22);
    path.push({ x, y, t });
  }

  ctx.globalCompositeOperation = p.multiply ? 'multiply' : 'source-over';
  for (let i = 1; i < path.length; i++) {
    const prev = path[i - 1];
    const cur = path[i];
    const seg = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    const pr = Math.sin(Math.PI * cur.t) * 0.85 + 0.15;
    const size = p.size * (1 - p.pressureSize * (1 - pr));
    const spacing = Math.max(0.6, size * p.spacing);
    let covered = 0;
    let sx = px || prev.x;
    let sy = py || prev.y;
    while (covered < seg) {
      covered += spacing;
      const f = Math.min(1, covered / seg);
      const x = prev.x + (cur.x - prev.x) * f + (Math.random() - 0.5) * p.jitter;
      const y = prev.y + (cur.y - prev.y) * f + (Math.random() - 0.5) * p.jitter;
      const alpha = p.flow * (1 - p.pressureOpacity * (1 - pr));
      drawStamp(ctx, sprites, x, y, size, alpha, p, null);
      sx = x;
      sy = y;
    }
    px = sx;
    py = sy;
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}
