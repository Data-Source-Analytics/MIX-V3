// MIX — application store (Zustand). Pure state + simple setters.
// Coordinated operations that touch the canvas engine live in lib/ops.ts.
import { create } from 'zustand';
import type {
  BrushParams,
  BrushPreset,
  HSVa,
  LayerMeta,
  SymmetryMode,
  Tool,
} from './drawing/types';

export interface MixSettings {
  drawWithFinger: boolean;
  pressureGamma: number; // 0.6 soft · 1 linear · 1.7 hard
  leftHanded: boolean;
  showCursor: boolean;
}

export interface MixState {
  // document
  projectId: string | null;
  docName: string;
  docWidth: number;
  docHeight: number;
  docBackground: string | null;
  layers: LayerMeta[];
  activeLayerId: string;
  dirty: boolean;
  saving: boolean;
  lastSavedAt: number | null;

  // tool state
  tool: Tool;
  brushId: string;
  customBrushes: BrushPreset[];
  brushOverride: Partial<BrushParams> | null;
  size: number;
  opacity: number;
  flow: number;
  smoothing: number;
  smudgeStrength: number;
  fillTolerance: number;
  fillContiguous: boolean;
  fillSampleAll: boolean;
  shapeKind: 'line' | 'rect' | 'ellipse';
  shapeFill: boolean;
  shapeConstrain: boolean;

  // color
  color: HSVa;
  swatches: string[];
  activePalette: string;
  activePaletteColors: string[] | null; // палитра из библиотеки (ключи JP_COLORS)

  // view mirror (display only)
  zoom: number;
  rotation: number;

  // history flags
  canUndo: boolean;
  canRedo: boolean;
  layersVersion: number; // bump to refresh thumbnails

  // panels & dialogs
  panelLayers: boolean;
  panelColor: boolean;
  panelBrushes: boolean;
  quickMenuOpen: boolean;
  dialogWelcome: boolean;
  dialogGallery: boolean;
  dialogExport: boolean;
  dialogSettings: boolean;
  dialogNew: boolean;
  dialogTimelapse: boolean;
  dialogPalettes: boolean;
  textToolPos: { x: number; y: number } | null;

  // timelapse recording
  recording: boolean;
  timelapseFrames: number;

  // settings
  settings: MixSettings;

  // guides
  symmetry: SymmetryMode;
  gridEnabled: boolean;
  gridSize: number;

  // simple setters
  set: <K extends keyof MixState>(key: K, value: MixState[K]) => void;
  patch: (partial: Partial<MixState>) => void;
}

const savedCustomBrushes = (() => {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem('mix.customBrushes') || '[]') as BrushPreset[];
  } catch {
    return [];
  }
})();

const savedSwatches = (() => {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem('mix.swatches') || '[]') as string[];
  } catch {
    return [];
  }
})();

export const useMixStore = create<MixState>((set) => ({
  projectId: null,
  docName: 'Без названия',
  docWidth: 2048,
  docHeight: 1536,
  docBackground: '#FFFFFF',
  layers: [],
  activeLayerId: '',
  dirty: false,
  saving: false,
  lastSavedAt: null,

  tool: 'brush',
  brushId: 'studio-pen',
  customBrushes: savedCustomBrushes,
  brushOverride: null,
  size: 16,
  opacity: 1,
  flow: 1,
  smoothing: 0.5,
  smudgeStrength: 0.65,
  fillTolerance: 32,
  fillContiguous: true,
  fillSampleAll: false,
  shapeKind: 'line',
  shapeFill: false,
  shapeConstrain: false,

  color: { h: 18, s: 0.85, v: 0.95, a: 1 },
  swatches: savedSwatches,
  activePalette: 'basic',
  activePaletteColors: null,

  zoom: 1,
  rotation: 0,

  canUndo: false,
  canRedo: false,
  layersVersion: 0,

  panelLayers: false,
  panelColor: false,
  panelBrushes: false,
  quickMenuOpen: false,
  dialogWelcome: false,
  dialogGallery: false,
  dialogExport: false,
  dialogSettings: false,
  dialogNew: false,
  dialogTimelapse: false,
  dialogPalettes: false,
  textToolPos: null,

  recording: false,
  timelapseFrames: 0,

  settings: {
    drawWithFinger: true,
    pressureGamma: 1,
    leftHanded: false,
    showCursor: true,
  },

  symmetry: 'off',
  gridEnabled: false,
  gridSize: 128,

  set: (key, value) => set({ [key]: value } as Partial<MixState>),
  patch: (partial) => set(partial),
}));

/** Persist small pieces to localStorage */
export function persistAux(state: MixState) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('mix.customBrushes', JSON.stringify(state.customBrushes));
    localStorage.setItem('mix.swatches', JSON.stringify(state.swatches.slice(0, 24)));
    localStorage.setItem('mix.settings', JSON.stringify(state.settings));
  } catch {
    // storage full or unavailable — ignore
  }
}

export function loadPersistedSettings(): Partial<MixSettings> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem('mix.settings') || '{}');
  } catch {
    return {};
  }
}
