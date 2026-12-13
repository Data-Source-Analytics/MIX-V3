// MIX — core drawing types

export type Tool =
  | 'brush'
  | 'eraser'
  | 'smudge'
  | 'fill'
  | 'eyedropper'
  | 'shape'
  | 'text'
  | 'transform';

export type BrushStyle = 'round' | 'grain' | 'spray' | 'chisel';

export interface BrushParams {
  /** base diameter in doc pixels */
  size: number;
  /** max stroke alpha 0..1 (applied on commit) */
  opacity: number;
  /** per-stamp alpha 0..1 */
  flow: number;
  /** 0..1 edge softness for round/chisel stamps */
  hardness: number;
  /** spacing as fraction of size */
  spacing: number;
  /** random offset in px */
  jitter: number;
  /** 0..1 scatter as fraction of size */
  scatter: number;
  /** 0..0.95 input smoothing (streamline) */
  streamline: number;
  /** 0..1 how much pressure affects size */
  pressureSize: number;
  /** 0..1 how much pressure affects opacity */
  pressureOpacity: number;
  /** 0..1 velocity-based thinning (technical pens) */
  velocityWidth: number;
  style: BrushStyle;
  /** grain dots per stamp scale */
  grainDensity: number;
  /** grain dot radius as fraction of size */
  grainSize: number;
  /** multiply blending inside the stroke (watercolor) */
  multiply: boolean;
  /** stroke grows over distance (watercolor bloom) 0..1 */
  grow: number;
  /** chisel ellipse follows stylus tilt */
  tiltShape: boolean;
  /** fixed chisel angle in degrees when no tilt */
  angle: number;
  /** chisel ellipse width/height ratio */
  aspect: number;
}

export interface BrushPreset {
  id: string;
  name: string;
  category: string;
  params: BrushParams;
  custom?: boolean;
}

export type BlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity';

export const BLEND_MODES: { value: BlendMode; label: string }[] = [
  { value: 'source-over', label: 'Обычный' },
  { value: 'multiply', label: 'Умножение' },
  { value: 'screen', label: 'Экран' },
  { value: 'overlay', label: 'Перекрытие' },
  { value: 'darken', label: 'Замена тёмным' },
  { value: 'lighten', label: 'Замена светлым' },
  { value: 'color-dodge', label: 'Осветление основы' },
  { value: 'color-burn', label: 'Затемнение основы' },
  { value: 'hard-light', label: 'Жёсткий свет' },
  { value: 'soft-light', label: 'Мягкий свет' },
  { value: 'difference', label: 'Разница' },
  { value: 'exclusion', label: 'Исключение' },
  { value: 'hue', label: 'Цветовой тон' },
  { value: 'saturation', label: 'Насыщенность' },
  { value: 'color', label: 'Цветность' },
  { value: 'luminosity', label: 'Яркость' },
];

export interface LayerMeta {
  id: string;
  name: string;
  visible: boolean;
  opacity: number; // 0..1
  blend: BlendMode;
  locked: boolean;
  alphaLock: boolean;
}

export interface HSVa {
  h: number; // 0..360
  s: number; // 0..1
  v: number; // 0..1
  a: number; // 0..1
}

export type SymmetryMode = 'off' | 'v' | 'h' | 'both';

export interface CanvasPreset {
  id: string;
  name: string;
  width: number;
  height: number;
  hint: string;
}

export const CANVAS_PRESETS: CanvasPreset[] = [
  { id: 'ipad', name: 'iPad экран', width: 2048, height: 1536, hint: '3:2 · 2048 × 1536' },
  { id: 'square', name: 'Квадрат', width: 2048, height: 2048, hint: '1:1 · 2048 × 2048' },
  { id: 'portrait', name: 'Портрет', width: 1536, height: 2048, hint: '2:3 · 1536 × 2048' },
  { id: 'hd', name: 'Full HD', width: 1920, height: 1080, hint: '16:9 · 1920 × 1080' },
  { id: 'a4l', name: 'A4 альбомная', width: 3508, height: 2480, hint: '300 dpi · 3508 × 2480' },
  { id: 'a4p', name: 'A4 книжная', width: 2480, height: 3508, hint: '300 dpi · 2480 × 3508' },
];

export interface RGB {
  r: number;
  g: number;
  b: number;
}
