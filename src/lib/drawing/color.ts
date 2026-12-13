// MIX — color conversion utilities
import type { HSVa, RGB } from './types';

export function hsvToRgb(h: number, s: number, v: number): RGB {
  const hh = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

export function rgbToHsv(r: number, g: number, b: number): HSVa {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rr) h = 60 * (((gg - bb) / d) % 6);
    else if (max === gg) h = 60 * ((bb - rr) / d + 2);
    else h = 60 * ((rr - gg) / d + 4);
  }
  if (h < 0) h += 360;
  return { h, s: max === 0 ? 0 : d / max, v: max, a: 1 };
}

export function hsvToCss(h: number, s: number, v: number, a = 1): string {
  const { r, g, b } = hsvToRgb(h, s, v);
  return `rgba(${r},${g},${b},${a})`;
}

export function hsvToHex(c: HSVa): string {
  const { r, g, b } = hsvToRgb(c.h, c.s, c.v);
  const to = (n: number) => n.toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

export function hexToHsv(hex: string): HSVa | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const c = rgbToHsv((n >> 16) & 255, (n >> 8) & 255, n & 255);
  return { ...c, a: 1 };
}

/** Perceived luminance 0..1 */
export function luminance(r: number, g: number, b: number): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** Harmony hues (offsets in degrees) for the current color */
export function harmonyHues(h: number, kind: 'complement' | 'analogous' | 'triad' | 'split'): number[] {
  switch (kind) {
    case 'complement':
      return [h, h + 180];
    case 'analogous':
      return [h - 30, h, h + 30];
    case 'triad':
      return [h, h + 120, h + 240];
    case 'split':
      return [h, h + 150, h + 210];
  }
}

export const DEFAULT_PALETTES: { id: string; name: string; colors: string[] }[] = [
  {
    id: 'basic',
    name: 'Базовая',
    colors: [
      '#000000', '#404040', '#808080', '#BFBFBF', '#FFFFFF',
      '#E5484D', '#F76B15', '#FFC53D', '#46A758', '#00B5AD',
      '#0090FF', '#3E63DD', '#8E4EC6', '#D6409F', '#F76B15',
    ],
  },
  {
    id: 'pastel',
    name: 'Пастель',
    colors: [
      '#F8E1D4', '#F9D5D3', '#F4DCB8', '#E8E8D8', '#D8E2DC',
      '#D7E3D7', '#CCDDE2', '#C4D7E8', '#D4C5E2', '#E8C8E2',
      '#F2D0C4', '#EAD8C0', '#DCE4D0', '#F5E6E8', '#E4ECF2',
    ],
  },
  {
    id: 'skin',
    name: 'Кожа',
    colors: [
      '#FFE0BD', '#FFD1A6', '#E8B48C', '#D09668', '#B87B52',
      '#9C6238', '#7D4A2B', '#5C3620', '#F5CBA7', '#E0AC82',
      '#C68863', '#A96E4E', '#8D5524', '#6B4226', '#4A2C17',
    ],
  },
  {
    id: 'nature',
    name: 'Природа',
    colors: [
      '#1A2E1A', '#2D4A2B', '#4C7A3F', '#7FB069', '#B4D19E',
      '#F4E4C1', '#D9B77A', '#A67C3D', '#6E4F2A', '#3E2F1C',
      '#0B3D2E', '#177E63', '#3FA37C', '#7EC8A9', '#C7EADC',
    ],
  },
  {
    id: 'retro',
    name: 'Ретро',
    colors: [
      '#264653', '#2A9D8F', '#E9C46A', '#F4A261', '#E76F51',
      '#606C38', '#283618', '#FEFAE0', '#BC6C25', '#DDA15E',
      '#9B2226', '#BB3E03', '#CA6702', '#E1840A', '#F2A541',
    ],
  },
  {
    id: 'night',
    name: 'Ночь',
    colors: [
      '#0D1B2A', '#1B263B', '#415A77', '#778DA9', '#E0E1DD',
      '#240046', '#3C096C', '#5A189A', '#9D4EDD', '#C77DFF',
      '#10002B', '#240046', '#560BAD', '#7209B7', '#F72585',
    ],
  },
];
