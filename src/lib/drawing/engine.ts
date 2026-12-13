// MIX — the drawing engine: layers, strokes, gestures, history, export.
// Client-only: instantiated lazily, attaches to a canvas element.
import { useMixStore } from '@/lib/store';
import { buildTipSprites, drawStamp, tiltToAngle, type TipSprites } from './stamp';
import { findPreset } from './brushes';
import { floodFill, maskToImageData } from './floodfill';
import { hsvToRgb, rgbToHsv } from './color';
import type { BrushParams, HSVa, LayerMeta, RGB, SymmetryMode } from './types';

/* ------------------------------- helpers -------------------------------- */

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  return ctx;
}

function cloneCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = makeCanvas(src.width, src.height);
  ctx2d(c).drawImage(src, 0, 0);
  return c;
}

function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export interface EngineLayer {
  id: string;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  meta: LayerMeta;
}

interface PointerInfo {
  id: number;
  type: string;
  x: number;
  y: number;
  sx: number; // screen coords relative to canvas
  sy: number;
  startX: number;
  startY: number;
  pressure: number;
  tiltX: number;
  tiltY: number;
  maxMove: number;
  downAt: number;
}

interface StrokeState {
  tool: 'brush' | 'eraser' | 'smudge';
  pointerId: number;
  pointerType: string;
  layerId: string;
  params: BrushParams;
  sprites: TipSprites;
  rgb: RGB;
  last: { x: number; y: number };
  smoothed: { x: number; y: number };
  lastStamp: { x: number; y: number };
  length: number;
  dirty: { x0: number; y0: number; x1: number; y1: number };
  snapshot: HTMLCanvasElement;
  started: boolean;
  smudgeSample: HTMLCanvasElement | null;
  lastTime: number;
}

interface ShapeState {
  pointerId: number;
  layerId: string;
  start: { x: number; y: number };
  cur: { x: number; y: number };
  snapshot: HTMLCanvasElement;
  color: string;
  size: number;
  opacity: number;
}

interface TransformState {
  pointerId: number;
  layerId: string;
  snapshot: HTMLCanvasElement;
  start: { x: number; y: number };
  dx: number;
  dy: number;
  moved: boolean;
}

interface GestureState {
  ids: number[];
  startView: View;
  startPts: { x: number; y: number }[];
  startCount: number;
  startTime: number;
  moved: boolean;
  startDist: number;
  startAngle: number;
  startMid: { x: number; y: number };
}

interface View {
  scale: number;
  rot: number;
  tx: number;
  ty: number;
}

type HistoryEntry =
  | {
      type: 'pixels';
      layerId: string;
      x: number;
      y: number;
      before: ImageData;
      after: ImageData;
    }
  | {
      type: 'layers';
      before: LayerSnapshot[];
      after: LayerSnapshot[];
      activeBefore: string;
      activeAfter: string;
    };

interface LayerSnapshot {
  meta: LayerMeta;
  canvas: HTMLCanvasElement;
}

const HISTORY_LIMIT = 40;
const MIN_SCALE = 0.04;
const MAX_SCALE = 32;

/* -------------------------------- engine -------------------------------- */

export class MixEngine {
  canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private dpr = 1;
  private cssW = 0;
  private cssH = 0;

  docW = 2048;
  docH = 1536;
  layers: EngineLayer[] = [];

  view: View = { scale: 1, rot: 0, tx: 0, ty: 0 };

  private strokeC: HTMLCanvasElement | null = null;
  private strokeCtx: CanvasRenderingContext2D | null = null;
  private previewC: HTMLCanvasElement | null = null;
  private previewCtx: CanvasRenderingContext2D | null = null;
  private bottomC: HTMLCanvasElement | null = null;
  private bottomCtx: CanvasRenderingContext2D | null = null;
  private checkerPattern: CanvasPattern | null = null;

  private pointers = new Map<number, PointerInfo>();
  private stroke: StrokeState | null = null;
  private shape: ShapeState | null = null;
  private transform: TransformState | null = null;
  private gesture: GestureState | null = null;
  private pendingEye: { timer: number; x: number; y: number; sx: number; sy: number } | null = null;
  private eyeDropperActive = false;
  private lastTwoFingerTap = 0;
  private lastPenAt = 0;
  private lastPick: { x: number; y: number } | null = null;

  private history: { undo: HistoryEntry[]; redo: HistoryEntry[] } = { undo: [], redo: [] };

  private rafId = 0;
  private lastViewStore = 0;
  private ro: ResizeObserver | null = null;
  private pendingFit = false;

  // UI callbacks (set by CanvasStage)
  onCursor: (pos: { x: number; y: number } | null, size: number) => void = () => {};
  onEyedropper: (active: boolean, pos: { x: number; y: number } | null, color: string | null) => void = () => {};
  onNotice: (msg: string) => void = () => {};
  onTextRequest: (pos: { x: number; y: number }) => void = () => {};
  // fired after every committed pixel/layer change (timelapse recorder)
  onHistoryEvent: () => void = () => {};

  /* ------------------------------ attach -------------------------------- */

  attach(canvas: HTMLCanvasElement) {
    this.detach();
    this.canvas = canvas;
    this.ctx = ctx2d(canvas);

    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerUp);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.onContextMenu);
    // Belt & braces for iOS standalone quirks
    canvas.addEventListener('touchstart', this.blockTouch, { passive: false });
    canvas.addEventListener('touchmove', this.blockTouch, { passive: false });

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas.parentElement ?? canvas);
    this.resize();
  }

  detach() {
    if (!this.canvas) return;
    const c = this.canvas;
    c.removeEventListener('pointerdown', this.onPointerDown);
    c.removeEventListener('pointermove', this.onPointerMove);
    c.removeEventListener('pointerup', this.onPointerUp);
    c.removeEventListener('pointercancel', this.onPointerUp);
    c.removeEventListener('pointerleave', this.onPointerLeave);
    c.removeEventListener('wheel', this.onWheel);
    c.removeEventListener('contextmenu', this.onContextMenu);
    c.removeEventListener('touchstart', this.blockTouch);
    c.removeEventListener('touchmove', this.blockTouch);
    this.ro?.disconnect();
    this.ro = null;
    this.canvas = null;
    this.ctx = null;
  }

  private blockTouch = (e: TouchEvent) => {
    e.preventDefault();
  };

  private onContextMenu = (e: Event) => e.preventDefault();

  resize() {
    if (!this.canvas || !this.ctx) return;
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    const prevW = this.cssW;
    const prevH = this.cssH;
    this.cssW = Math.max(1, rect.width);
    this.cssH = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    this.canvas.style.width = `${this.cssW}px`;
    this.canvas.style.height = `${this.cssH}px`;
    // re-fit after a drastic viewport change (e.g. iPad rotation),
    // but keep the user's zoom on minor resizes
    const drastic =
      (prevW > 0 &&
        prevH > 0 &&
        (Math.abs(this.cssW - prevW) / prevW > 0.3 || Math.abs(this.cssH - prevH) / prevH > 0.3)) ||
      this.pendingFit;
    if (drastic && !this.stroke && !this.gesture) {
      this.pendingFit = false;
      this.fitToScreen();
    } else {
      this.requestRender();
    }
  }

  /* ------------------------------- doc ---------------------------------- */

  initDoc(w: number, h: number, background: string | null, firstLayerName = 'Слой 1') {
    this.docW = w;
    this.docH = h;
    const meta: LayerMeta = {
      id: uid(),
      name: firstLayerName,
      visible: true,
      opacity: 1,
      blend: 'source-over',
      locked: false,
      alphaLock: false,
    };
    const canvas = makeCanvas(w, h);
    this.layers = [{ id: meta.id, canvas, ctx: ctx2d(canvas), meta }];
    this.strokeC = makeCanvas(w, h);
    this.strokeCtx = ctx2d(this.strokeC);
    this.previewC = makeCanvas(w, h);
    this.previewCtx = ctx2d(this.previewC);
    this.bottomC = makeCanvas(w, h);
    this.bottomCtx = ctx2d(this.bottomC);
    this.history = { undo: [], redo: [] };
    this.stroke = null;
    this.shape = null;
    this.transform = null;
    this.buildChecker(background);
    const st = useMixStore.getState();
    useMixStore.setState({
      layers: [meta],
      activeLayerId: meta.id,
      docWidth: w,
      docHeight: h,
      docBackground: background,
      canUndo: false,
      canRedo: false,
      layersVersion: st.layersVersion + 1,
    });
    this.fitToScreen();
    this.requestRender();
  }

  /** Load layers from stored blobs */
  async loadLayers(metas: LayerMeta[], blobs: { id: string; blob: Blob }[], activeLayerId: string) {
    const layers: EngineLayer[] = [];
    for (const m of metas) {
      const canvas = makeCanvas(this.docW, this.docH);
      const ctx = ctx2d(canvas);
      const item = blobs.find((b) => b.id === m.id);
      if (item) {
        let drawn = false;
        if (typeof createImageBitmap === 'function') {
          try {
            const bmp = await createImageBitmap(item.blob);
            ctx.drawImage(bmp, 0, 0);
            bmp.close();
            drawn = true;
          } catch {
            // fall through to the Image fallback
          }
        }
        if (!drawn) {
          try {
            const url = URL.createObjectURL(item.blob);
            const img = new Image();
            await new Promise<void>((res, rej) => {
              img.onload = () => res();
              img.onerror = () => rej(new Error('image decode failed'));
              img.src = url;
            });
            ctx.drawImage(img, 0, 0);
            URL.revokeObjectURL(url);
          } catch (err) {
            console.error('[mix] layer decode failed:', m.name, err);
          }
        }
      }
      layers.push({ id: m.id, canvas, ctx, meta: m });
    }
    if (!layers.length) {
      this.initDoc(this.docW, this.docH, useMixStore.getState().docBackground);
      return;
    }
    this.layers = layers;
    this.strokeC = makeCanvas(this.docW, this.docH);
    this.strokeCtx = ctx2d(this.strokeC);
    this.previewC = makeCanvas(this.docW, this.docH);
    this.previewCtx = ctx2d(this.previewC);
    this.bottomC = makeCanvas(this.docW, this.docH);
    this.bottomCtx = ctx2d(this.bottomC);
    this.history = { undo: [], redo: [] };
    this.buildChecker(useMixStore.getState().docBackground);
    useMixStore.setState({
      layers: metas,
      activeLayerId: metas.some((m) => m.id === activeLayerId) ? activeLayerId : metas[metas.length - 1].id,
      canUndo: false,
      canRedo: false,
    });
    this.rebuildBottomCache();
    this.fitToScreen();
    this.requestRender();
  }

  private buildChecker(background: string | null) {
    if (background !== null) {
      this.checkerPattern = null;
      return;
    }
    const p = makeCanvas(28, 28);
    const pc = ctx2d(p);
    pc.fillStyle = '#1b1b20';
    pc.fillRect(0, 0, 28, 28);
    pc.fillStyle = '#232329';
    pc.fillRect(0, 0, 14, 14);
    pc.fillRect(14, 14, 14, 14);
    this.checkerPattern = this.ctx ? this.ctx.createPattern(p, 'repeat') : null;
  }

  get activeLayer(): EngineLayer | null {
    const id = useMixStore.getState().activeLayerId;
    return this.layers.find((l) => l.id === id) ?? null;
  }

  layerById(id: string): EngineLayer | null {
    return this.layers.find((l) => l.id === id) ?? null;
  }

  syncStoreLayers() {
    useMixStore.setState({ layers: this.layers.map((l) => ({ ...l.meta })) });
  }

  markDirty() {
    const st = useMixStore.getState();
    useMixStore.setState({ dirty: true, layersVersion: st.layersVersion + 1 });
  }

  /* ------------------------------- view --------------------------------- */

  private applyView(ctx: CanvasRenderingContext2D) {
    const { scale, rot, tx, ty } = this.view;
    ctx.translate(tx, ty);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.translate(-this.docW / 2, -this.docH / 2);
  }

  screenToDoc(sx: number, sy: number): { x: number; y: number } {
    const { scale, rot, tx, ty } = this.view;
    const dx = sx - tx;
    const dy = sy - ty;
    const cos = Math.cos(-rot);
    const sin = Math.sin(-rot);
    const rx = dx * cos - dy * sin;
    const ry = dx * sin + dy * cos;
    return { x: rx / scale + this.docW / 2, y: ry / scale + this.docH / 2 };
  }

  docToScreen(x: number, y: number): { x: number; y: number } {
    const { scale, rot, tx, ty } = this.view;
    const dx = (x - this.docW / 2) * scale;
    const dy = (y - this.docH / 2) * scale;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    return { x: dx * cos - dy * sin + tx, y: dx * sin + dy * cos + ty };
  }

  private screenToDocWithView(v: View, sx: number, sy: number): { x: number; y: number } {
    const dx = sx - v.tx;
    const dy = sy - v.ty;
    const cos = Math.cos(-v.rot);
    const sin = Math.sin(-v.rot);
    return {
      x: (dx * cos - dy * sin) / v.scale + this.docW / 2,
      y: (dx * sin + dy * cos) / v.scale + this.docH / 2,
    };
  }

  fitToScreen() {
    if (!this.canvas) return;
    if (this.cssW < 2 || this.cssH < 2) {
      // canvas not measured yet (e.g. restore raced ahead of mount) — fit on resize
      this.pendingFit = true;
      return;
    }
    const pad = 48;
    const s = Math.min(
      (this.cssW - pad * 2) / this.docW,
      (this.cssH - pad * 2) / this.docH
    );
    this.view = {
      scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, s)),
      rot: 0,
      tx: this.cssW / 2,
      ty: this.cssH / 2,
    };
    this.requestRender();
  }

  setZoom100() {
    const center = this.screenToDoc(this.cssW / 2, this.cssH / 2);
    this.view.scale = 1;
    const p = this.docToScreen(center.x, center.y);
    this.view.tx += this.cssW / 2 - p.x;
    this.view.ty += this.cssH / 2 - p.y;
    this.requestRender();
  }

  private clampPan() {
    const halfW = (this.docW * this.view.scale) / 2;
    const halfH = (this.docH * this.view.scale) / 2;
    const m = Math.max(halfW, halfH, 300);
    this.view.tx = Math.max(-(this.cssW + m), Math.min(this.cssW + m, this.view.tx));
    this.view.ty = Math.max(-(this.cssH + m), Math.min(this.cssH + m, this.view.ty));
  }

  /* ------------------------------ render -------------------------------- */

  requestRender() {
    if (this.rafId) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      this.render();
    });
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssW, this.cssH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.save();
    this.applyView(ctx);

    // paper shadow + background
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = Math.max(8, 26 / this.view.scale);
    ctx.shadowOffsetY = 4 / this.view.scale;
    if (this.checkerPattern) {
      ctx.fillStyle = this.checkerPattern;
      ctx.fillRect(0, 0, this.docW, this.docH);
    } else {
      const bg = useMixStore.getState().docBackground;
      ctx.fillStyle = bg ?? '#ffffff';
      ctx.fillRect(0, 0, this.docW, this.docH);
    }
    ctx.restore();

    // layers below active (pre-composited)
    const active = this.activeLayer;
    const activeIdx = active ? this.layers.findIndex((l) => l.id === active.id) : -1;
    if (this.bottomCtx && this.bottomC) {
      ctx.drawImage(this.bottomC, 0, 0);
    }

    // active layer + live stroke
    if (active) {
      const s = this.stroke;
      const needsPreview =
        s && s.tool !== 'smudge' && (s.tool === 'eraser' || active.meta.alphaLock);
      if (needsPreview && this.previewCtx && this.previewC && this.strokeC) {
        const pctx = this.previewCtx;
        pctx.setTransform(1, 0, 0, 1, 0, 0);
        pctx.globalCompositeOperation = 'source-over';
        pctx.globalAlpha = 1;
        pctx.clearRect(0, 0, this.docW, this.docH);
        pctx.drawImage(active.canvas, 0, 0);
        pctx.globalCompositeOperation = s!.tool === 'eraser' ? 'destination-out' : 'source-atop';
        pctx.globalAlpha = s!.params.opacity;
        pctx.drawImage(this.strokeC, 0, 0);
        pctx.globalCompositeOperation = 'source-over';
        pctx.globalAlpha = 1;

        ctx.globalAlpha = active.meta.opacity;
        ctx.globalCompositeOperation = active.meta.blend;
        ctx.drawImage(this.previewC, 0, 0);
      } else {
        ctx.globalAlpha = active.meta.opacity;
        ctx.globalCompositeOperation = active.meta.blend;
        ctx.drawImage(active.canvas, 0, 0);
        if (s && s.tool === 'brush' && this.strokeC) {
          ctx.globalAlpha = s.params.opacity;
          ctx.globalCompositeOperation = 'source-over';
          ctx.drawImage(this.strokeC, 0, 0);
        }
        if (this.shape && this.strokeC) {
          ctx.globalAlpha = this.shape.opacity;
          ctx.globalCompositeOperation = active.meta.alphaLock ? 'source-atop' : 'source-over';
          ctx.drawImage(this.strokeC, 0, 0);
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    // layers above active, individually (blend correctness)
    for (let i = activeIdx + 1; i < this.layers.length; i++) {
      const l = this.layers[i];
      if (!l.meta.visible) continue;
      ctx.globalAlpha = l.meta.opacity;
      ctx.globalCompositeOperation = l.meta.blend;
      ctx.drawImage(l.canvas, 0, 0);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // guides
    const st = useMixStore.getState();
    if (st.gridEnabled) this.drawGrid(ctx);
    if (st.symmetry !== 'off') this.drawSymmetryGuides(ctx, st.symmetry);

    // paper outline
    ctx.lineWidth = 1 / this.view.scale;
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.strokeRect(0, 0, this.docW, this.docH);

    ctx.restore();

    // throttled store view sync
    const now = performance.now();
    if (now - this.lastViewStore > 120) {
      this.lastViewStore = now;
      useMixStore.setState({
        zoom: this.view.scale,
        rotation: (this.view.rot * 180) / Math.PI,
      });
    }
  }

  private drawGrid(ctx: CanvasRenderingContext2D) {
    const size = useMixStore.getState().gridSize;
    const lw = 1 / this.view.scale;
    ctx.save();
    ctx.lineWidth = lw;
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    for (let x = size; x < this.docW; x += size) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.docH);
    }
    for (let y = size; y < this.docH; y += size) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.docW, y);
    }
    ctx.stroke();
    // thirds
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    for (const fx of [1 / 3, 2 / 3]) {
      ctx.moveTo(this.docW * fx, 0);
      ctx.lineTo(this.docW * fx, this.docH);
      ctx.moveTo(0, this.docH * fx);
      ctx.lineTo(this.docW, this.docH * fx);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawSymmetryGuides(ctx: CanvasRenderingContext2D, mode: SymmetryMode) {
    const lw = 1 / this.view.scale;
    ctx.save();
    ctx.lineWidth = lw;
    ctx.strokeStyle = 'rgba(251,191,36,0.65)';
    ctx.setLineDash([10 / this.view.scale, 8 / this.view.scale]);
    ctx.beginPath();
    if (mode === 'v' || mode === 'both') {
      ctx.moveTo(this.docW / 2, 0);
      ctx.lineTo(this.docW / 2, this.docH);
    }
    if (mode === 'h' || mode === 'both') {
      ctx.moveTo(0, this.docH / 2);
      ctx.lineTo(this.docW, this.docH / 2);
    }
    ctx.stroke();
    ctx.restore();
  }

  rebuildBottomCache() {
    if (!this.bottomCtx || !this.bottomC) return;
    const active = this.activeLayer;
    const idx = active ? this.layers.findIndex((l) => l.id === active.id) : this.layers.length;
    const bctx = this.bottomCtx;
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, this.docW, this.docH);
    bctx.globalCompositeOperation = 'source-over';
    bctx.globalAlpha = 1;
    for (let i = 0; i < idx; i++) {
      const l = this.layers[i];
      if (!l.meta.visible) continue;
      bctx.globalAlpha = l.meta.opacity;
      bctx.globalCompositeOperation = l.meta.blend;
      bctx.drawImage(l.canvas, 0, 0);
    }
    bctx.globalAlpha = 1;
    bctx.globalCompositeOperation = 'source-over';
  }

  private layerIndexChanged() {
    this.rebuildBottomCache();
    this.requestRender();
  }

  /* ------------------------------ input --------------------------------- */

  private onPointerDown = (e: PointerEvent) => {
    if (!this.canvas) return;
    e.preventDefault();
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // capture is best-effort
    }
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const info: PointerInfo = {
      id: e.pointerId,
      type: e.pointerType,
      x: sx,
      y: sy,
      sx,
      sy,
      startX: sx,
      startY: sy,
      pressure: e.pressure,
      tiltX: e.tiltX ?? 0,
      tiltY: e.tiltY ?? 0,
      maxMove: 0,
      downAt: performance.now(),
    };
    this.pointers.set(e.pointerId, info);

    const st = useMixStore.getState();
    const isTouch = e.pointerType === 'touch';
    const isPen = e.pointerType === 'pen';
    if (isPen) this.lastPenAt = performance.now();

    if (isTouch) {
      const penStrokeActive = this.stroke && this.stroke.pointerType === 'pen';
      const touchCount = [...this.pointers.values()].filter((p) => p.type === 'touch').length;
      if (touchCount >= 2 || penStrokeActive || !st.settings.drawWithFinger) {
        // gesture mode
        if (this.stroke && this.stroke.pointerType === 'touch') this.endStroke();
        if (this.pendingEye) this.cancelPendingEye();
        if (!this.gesture) this.startGesture();
        else this.gesture.ids.push(e.pointerId);
        return;
      }
      // single finger draws
      this.beginToolAction(info, e);
      return;
    }

    if (e.pointerType === 'pen' || e.pointerType === 'mouse') {
      if (e.pointerType === 'mouse' && e.button !== 0) {
        if (!this.gesture) this.startGesture();
        else this.gesture.ids.push(e.pointerId);
        return;
      }
      this.beginToolAction(info, e);
    }
  };

  private beginToolAction(info: PointerInfo, e: PointerEvent) {
    const st = useMixStore.getState();
    const tool = st.tool;
    const doc = this.screenToDoc(info.sx, info.sy);

    if (tool === 'text') {
      const clamped = {
        x: Math.max(0, Math.min(this.docW, doc.x)),
        y: Math.max(0, Math.min(this.docH, doc.y)),
      };
      this.onTextRequest(clamped);
      return;
    }

    if (tool === 'fill') {
      this.fillAt(doc.x, doc.y);
      return;
    }

    if (tool === 'eyedropper') {
      this.startPick(info);
      return;
    }

    const layer = this.activeLayer;
    if (!layer) return;
    if (layer.meta.locked) {
      this.onNotice('Слой заблокирован');
      return;
    }
    if (!layer.meta.visible) {
      this.onNotice('Слой скрыт — включите его видимость');
      return;
    }

    if (tool === 'shape') {
      this.beginShape(doc.x, doc.y, info.id);
      return;
    }
    if (tool === 'transform') {
      this.beginTransform(doc.x, doc.y, info.id);
      return;
    }

    // brush / eraser / smudge
    if (info.type === 'pen') {
      // long-press eyedropper (Procreate style)
      this.pendingEye = {
        timer: window.setTimeout(() => {
          this.pendingEye = null;
          this.eyeDropperActive = true;
          this.stroke = null;
          this.startPick(info, true);
        }, 380),
        x: doc.x,
        y: doc.y,
        sx: info.sx,
        sy: info.sy,
      };
      return;
    }
    this.beginStroke(info, doc.x, doc.y, e.pressure, e.tiltX ?? 0, e.tiltY ?? 0);
  }

  private cancelPendingEye() {
    if (this.pendingEye) {
      clearTimeout(this.pendingEye.timer);
      this.pendingEye = null;
    }
  }

  private onPointerMove = (e: PointerEvent) => {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const info = this.pointers.get(e.pointerId);
    if (!info) {
      // hover
      if (e.pointerType !== 'touch') {
        const st = useMixStore.getState();
        const size = this.resolveParams().size * this.view.scale;
        this.onCursor(st.settings.showCursor ? { x: sx, y: sy } : null, size);
      }
      return;
    }
    e.preventDefault();
    const events =
      typeof (e as PointerEvent & { getCoalescedEvents?: () => PointerEvent[] }).getCoalescedEvents ===
      'function'
        ? (e as PointerEvent & { getCoalescedEvents: () => PointerEvent[] }).getCoalescedEvents()
        : [e];

    info.sx = sx;
    info.sy = sy;
    info.pressure = e.pressure;
    info.tiltX = e.tiltX ?? 0;
    info.tiltY = e.tiltY ?? 0;
    info.maxMove = Math.max(info.maxMove, Math.hypot(sx - info.startX, sy - info.startY));

    if (this.gesture && this.gesture.ids.includes(e.pointerId)) {
      for (const ev of events) this.updateGesture();
      return;
    }

    if (this.eyeDropperActive) {
      const doc = this.screenToDoc(sx, sy);
      this.lastPick = doc;
      this.sampleAndNotify(doc, { x: sx, y: sy });
      return;
    }

    if (this.pendingEye) {
      const moved = Math.hypot(sx - this.pendingEye.sx, sy - this.pendingEye.sy);
      if (moved > 7) {
        const px = this.pendingEye.x;
        const py = this.pendingEye.y;
        this.cancelPendingEye();
        this.beginStroke(info, px, py, e.pressure, e.tiltX ?? 0, e.tiltY ?? 0);
      }
    }

    if (this.stroke && this.stroke.pointerId === e.pointerId) {
      const now = performance.now();
      for (const ev of events) {
        const doc = this.screenToDoc(
          ev.clientX - rect.left,
          ev.clientY - rect.top
        );
        this.extendStroke(doc.x, doc.y, ev.pressure, ev.tiltX ?? 0, ev.tiltY ?? 0, now);
      }
      if (e.pointerType !== 'touch') {
        const size = this.stroke.params.size * this.view.scale;
        this.onCursor({ x: sx, y: sy }, size);
      }
      return;
    }

    if (this.shape && this.shape.pointerId === e.pointerId) {
      const doc = this.screenToDoc(sx, sy);
      this.shape.cur = doc;
      this.redrawShape();
      return;
    }

    if (this.transform && this.transform.pointerId === e.pointerId) {
      const doc = this.screenToDoc(sx, sy);
      this.transform.dx = doc.x - this.transform.start.x;
      this.transform.dy = doc.y - this.transform.start.y;
      this.transform.moved = true;
      const l = this.layerById(this.transform.layerId);
      if (l) {
        l.ctx.setTransform(1, 0, 0, 1, 0, 0);
        l.ctx.clearRect(0, 0, this.docW, this.docH);
        l.ctx.drawImage(this.transform.snapshot, this.transform.dx, this.transform.dy);
      }
      this.requestRender();
      return;
    }

    if (e.pointerType !== 'touch') {
      const st = useMixStore.getState();
      const size = this.resolveParams().size * this.view.scale;
      this.onCursor(st.settings.showCursor ? { x: sx, y: sy } : null, size);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    const info = this.pointers.get(e.pointerId);
    if (!info) return;
    this.pointers.delete(e.pointerId);

    if (this.gesture && this.gesture.ids.includes(e.pointerId)) {
      this.gesture.ids = this.gesture.ids.filter((id) => id !== e.pointerId);
      const remaining = [...this.pointers.values()].filter((p) => this.gesture?.ids.includes(p.id));
      if (remaining.length === 0) {
        this.endGesture();
      } else {
        this.updateGesture();
      }
      return;
    }

    if (this.eyeDropperActive) {
      this.confirmPick();
      return;
    }

    if (this.pendingEye) {
      // quick tap: draw a dot
      const px = this.pendingEye.x;
      const py = this.pendingEye.y;
      this.cancelPendingEye();
      const layer = this.activeLayer;
      if (layer && !layer.meta.locked && layer.meta.visible) {
        this.beginStroke(info, px, py, e.pressure || 0.5, e.tiltX ?? 0, e.tiltY ?? 0);
        this.endStroke();
      }
      return;
    }

    if (this.stroke && this.stroke.pointerId === e.pointerId) {
      this.endStroke();
      return;
    }

    if (this.shape && this.shape.pointerId === e.pointerId) {
      this.endShape();
      return;
    }

    if (this.transform && this.transform.pointerId === e.pointerId) {
      this.endTransform();
      return;
    }

    if (e.pointerType !== 'touch') this.onCursor(null, 0);
  };

  private onPointerLeave = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) {
      this.onCursor(null, 0);
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (!this.canvas) return;
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > Math.abs(e.deltaX) * 2) {
      const factor = Math.exp(-e.deltaY * 0.0016);
      this.zoomAt(sx, sy, this.view.scale * factor);
    } else {
      this.view.tx -= e.deltaX;
      this.view.ty -= e.deltaY;
      this.clampPan();
      this.requestRender();
    }
  };

  zoomAt(sx: number, sy: number, scale: number) {
    const doc = this.screenToDoc(sx, sy);
    this.view.scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
    const p = this.docToScreen(doc.x, doc.y);
    this.view.tx += sx - p.x;
    this.view.ty += sy - p.y;
    this.clampPan();
    this.requestRender();
  }

  /* ----------------------------- gestures ------------------------------- */

  private startGesture() {
    const pts = [...this.pointers.values()].map((p) => ({ x: p.sx, y: p.sy }));
    let dist = 0;
    let angle = 0;
    let mid = { x: this.cssW / 2, y: this.cssH / 2 };
    if (pts.length >= 2) {
      dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
    }
    this.gesture = {
      ids: [...this.pointers.keys()],
      startView: { ...this.view },
      startPts: pts,
      startCount: pts.length,
      startTime: performance.now(),
      moved: false,
      startDist: dist,
      startAngle: angle,
      startMid: mid,
    };
  }

  private updateGesture() {
    const g = this.gesture;
    if (!g) return;
    const pts = g.ids
      .map((id) => this.pointers.get(id))
      .filter((p): p is PointerInfo => !!p)
      .map((p) => ({ x: p.sx, y: p.sy }));
    if (!pts.length) return;

    for (const p of pts) {
      const moved = Math.hypot(p.x - g.startPts[0].x, p.y - g.startPts[0].y);
      if (moved > 12) g.moved = true;
    }

    let scale = g.startView.scale;
    let rot = g.startView.rot;
    let anchor = g.startPts[0];
    if (pts.length >= 2 && g.startDist > 0) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, (g.startView.scale * dist) / g.startDist));
      rot = g.startView.rot + (angle - g.startAngle);
      anchor = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const anchorStart = g.startMid;
      const D = this.screenToDocWithView(g.startView, anchorStart.x, anchorStart.y);
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const dx = (D.x - this.docW / 2) * scale;
      const dy = (D.y - this.docH / 2) * scale;
      this.view.scale = scale;
      this.view.rot = rot;
      this.view.tx = anchor.x - (dx * cos - dy * sin);
      this.view.ty = anchor.y - (dx * sin + dy * cos);
    } else {
      // single touch pan: keep the doc point under the finger
      const D = this.screenToDocWithView(g.startView, g.startPts[0].x, g.startPts[0].y);
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const dx = (D.x - this.docW / 2) * scale;
      const dy = (D.y - this.docH / 2) * scale;
      this.view.scale = scale;
      this.view.rot = rot;
      this.view.tx = anchor.x - (dx * cos - dy * sin);
      this.view.ty = anchor.y - (dx * sin + dy * cos);
    }
    this.clampPan();
    this.requestRender();
  }

  private endGesture() {
    const g = this.gesture;
    this.gesture = null;
    if (!g) return;
    const dur = performance.now() - g.startTime;
    if (!g.moved && dur < 350 && g.startCount >= 2) {
      const now = performance.now();
      if (now - this.lastTwoFingerTap < 420) {
        this.lastTwoFingerTap = 0;
        this.fitToScreen();
      } else {
        this.lastTwoFingerTap = now;
        if (g.startCount === 2) this.undo();
        else this.redo();
      }
      return;
    }
    // rotation snap
    const deg = (this.view.rot * 180) / Math.PI;
    const snaps = [-180, -90, 0, 90, 180];
    for (const s of snaps) {
      if (Math.abs(deg - s) < 5) {
        this.view.rot = (s * Math.PI) / 180;
        break;
      }
    }
    this.requestRender();
  }

  /* ------------------------------ strokes ------------------------------- */

  resolveParams(): BrushParams {
    const st = useMixStore.getState();
    const preset = findPreset(st.brushId, st.customBrushes) ?? findPreset('studio-pen')!;
    const p: BrushParams = { ...preset.params, ...(st.brushOverride ?? {}) };
    p.size = st.size;
    p.opacity = st.opacity;
    p.flow = st.flow;
    p.streamline = st.smoothing;
    if (st.tool === 'smudge') {
      p.style = 'round';
      p.hardness = 0.55;
      p.multiply = false;
      p.grow = 0;
    }
    return p;
  }

  private beginStroke(
    info: PointerInfo,
    docX: number,
    docY: number,
    pressure: number,
    tiltX: number,
    tiltY: number
  ) {
    const st = useMixStore.getState();
    const layer = this.activeLayer;
    if (!layer || layer.meta.locked || !layer.meta.visible) return;
    if (st.tool !== 'brush' && st.tool !== 'eraser' && st.tool !== 'smudge') return;

    const params = this.resolveParams();
    const rgb = hsvToRgb(st.color.h, st.color.s, st.color.v);
    const sprites = buildTipSprites(params, rgb);
    const maxR = (params.size * (1 + params.grow)) / 2 + params.scatter * params.size + params.jitter + 4;

    this.stroke = {
      tool: st.tool,
      pointerId: info.id,
      pointerType: info.type,
      layerId: layer.id,
      params,
      sprites,
      rgb,
      last: { x: docX, y: docY },
      smoothed: { x: docX, y: docY },
      lastStamp: { x: docX, y: docY },
      length: 0,
      dirty: {
        x0: docX - maxR,
        y0: docY - maxR,
        x1: docX + maxR,
        y1: docY + maxR,
      },
      snapshot: cloneCanvas(layer.canvas),
      started: true,
      smudgeSample:
        st.tool === 'smudge' ? makeCanvas(Math.ceil(maxR * 2.4), Math.ceil(maxR * 2.4)) : null,
      lastTime: performance.now(),
    };

    if (this.strokeCtx) {
      this.strokeCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.strokeCtx.clearRect(0, 0, this.docW, this.docH);
      this.strokeCtx.globalCompositeOperation = params.multiply ? 'multiply' : 'source-over';
    }

    // first stamp
    this.stampAt(docX, docY, pressure, tiltX, tiltY, 0.5);
    this.requestRender();
  }

  private extendStroke(
    docX: number,
    docY: number,
    pressure: number,
    tiltX: number,
    tiltY: number,
    now: number
  ) {
    const s = this.stroke;
    if (!s) return;
    const sm = Math.min(0.95, s.params.streamline);
    const k = 1 - sm * 0.85;
    s.smoothed.x += (docX - s.smoothed.x) * k;
    s.smoothed.y += (docY - s.smoothed.y) * k;
    const x = s.smoothed.x;
    const y = s.smoothed.y;

    const dist = Math.hypot(x - s.last.x, y - s.last.y);
    if (dist < 0.02) return;
    const dt = Math.max(1, now - s.lastTime);
    s.lastTime = now;
    const speed = dist / dt; // doc px per ms
    s.length += dist;

    const gamma = useMixStore.getState().settings.pressureGamma;
    const pr = Math.pow(Math.max(0.02, pressure || 0.5), gamma);
    let sizeF = 1 - s.params.pressureSize * (1 - pr);
    if (s.params.velocityWidth > 0) {
      const v = Math.max(0, 1 - speed * 42 * s.params.velocityWidth);
      sizeF *= 0.25 + 0.75 * v;
    }
    const size = Math.max(0.8, s.params.size * sizeF * (1 + s.params.grow * Math.min(1, s.length / 420)));
    const alphaF = 1 - s.params.pressureOpacity * (1 - pr);

    const spacing = Math.max(0.55, size * s.params.spacing);
    // walk from the last stamped point, preserving leftover distance across events
    let fx = s.lastStamp.x;
    let fy = s.lastStamp.y;
    let dx = x - fx;
    let dy = y - fy;
    let remaining = Math.hypot(dx, dy);
    while (remaining >= spacing) {
      const f = spacing / remaining;
      fx += dx * f;
      fy += dy * f;
      this.stampAt(fx, fy, pressure, tiltX, tiltY, alphaF, size);
      dx = x - fx;
      dy = y - fy;
      remaining = Math.hypot(dx, dy);
    }
    s.lastStamp = { x: fx, y: fy };
    s.last = { x, y };
    const r = size / 2 + s.params.scatter * size + s.params.jitter + 2;
    s.dirty.x0 = Math.min(s.dirty.x0, x - r);
    s.dirty.y0 = Math.min(s.dirty.y0, y - r);
    s.dirty.x1 = Math.max(s.dirty.x1, x + r);
    s.dirty.y1 = Math.max(s.dirty.y1, y + r);
    this.requestRender();
  }

  private stampAt(
    x: number,
    y: number,
    pressure: number,
    tiltX: number,
    tiltY: number,
    alphaF: number,
    forcedSize?: number
  ) {
    const s = this.stroke;
    if (!s) return;
    const p = s.params;
    const gamma = useMixStore.getState().settings.pressureGamma;
    const pr = Math.pow(Math.max(0.02, pressure || 0.5), gamma);
    const size = forcedSize ?? Math.max(0.8, p.size * (1 - p.pressureSize * (1 - pr)) * (1 + p.grow * Math.min(1, s.length / 420)));
    const alpha = Math.min(1, p.flow * alphaF);
    const tiltAngle = tiltToAngle(tiltX, tiltY);

    let jx = x + (Math.random() - 0.5) * p.jitter * 2;
    let jy = y + (Math.random() - 0.5) * p.jitter * 2;
    if (p.scatter > 0) {
      const a = Math.random() * Math.PI * 2;
      const rad = Math.random() * p.scatter * size;
      jx += Math.cos(a) * rad;
      jy += Math.sin(a) * rad;
    }

    const targets = this.symmetryTargets(jx, jy);
    if (s.tool === 'smudge') {
      const layer = this.layerById(s.layerId);
      if (!layer || !s.smudgeSample) return;
      const r = Math.max(2, size / 2) * 1.15;
      const sctx = s.smudgeSample.getContext('2d')!;
      const sw = s.smudgeSample.width;
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.clearRect(0, 0, sw, sw);
      const sx0 = Math.round(s.lastStamp.x - sw / 2);
      const sy0 = Math.round(s.lastStamp.y - sw / 2);
      sctx.drawImage(layer.canvas, sx0, sy0, sw, sw, 0, 0, sw, sw);
      const strength = useMixStore.getState().smudgeStrength;
      for (const t of targets) {
        layer.ctx.save();
        layer.ctx.beginPath();
        layer.ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
        layer.ctx.clip();
        layer.ctx.globalAlpha = Math.min(1, strength * 0.9);
        layer.ctx.drawImage(s.smudgeSample, t.x - sw / 2, t.y - sw / 2);
        layer.ctx.restore();
      }
      s.lastStamp = { x: jx, y: jy };
      return;
    }

    const ctx = this.strokeCtx;
    if (!ctx) return;
    ctx.globalCompositeOperation = p.multiply ? 'multiply' : 'source-over';
    for (const t of targets) {
      drawStamp(ctx, s.sprites, t.x, t.y, size, alpha, p, tiltAngle);
    }
    ctx.globalAlpha = 1;
  }

  private symmetryTargets(x: number, y: number): { x: number; y: number }[] {
    const mode = useMixStore.getState().symmetry;
    if (mode === 'off') return [{ x, y }];
    const out = [{ x, y }];
    if (mode === 'v' || mode === 'both') out.push({ x: this.docW - x, y });
    if (mode === 'h' || mode === 'both') out.push({ x, y: this.docH - y });
    if (mode === 'both') out.push({ x: this.docW - x, y: this.docH - y });
    return out;
  }

  endStroke() {
    const s = this.stroke;
    if (!s) return;
    this.stroke = null;
    const layer = this.layerById(s.layerId);
    if (layer && this.strokeC && this.strokeCtx) {
      if (s.tool === 'brush') {
        layer.ctx.save();
        layer.ctx.globalAlpha = s.params.opacity;
        layer.ctx.globalCompositeOperation = layer.meta.alphaLock ? 'source-atop' : 'source-over';
        layer.ctx.drawImage(this.strokeC, 0, 0);
        layer.ctx.restore();
      } else if (s.tool === 'eraser') {
        layer.ctx.save();
        layer.ctx.globalAlpha = s.params.opacity;
        layer.ctx.globalCompositeOperation = 'destination-out';
        layer.ctx.drawImage(this.strokeC, 0, 0);
        layer.ctx.restore();
      }
      // smudge drew directly onto the layer
      this.pushPixelsHistory(layer, s.dirty, s.snapshot);
    }
    if (this.strokeCtx) {
      this.strokeCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.strokeCtx.globalCompositeOperation = 'source-over';
      this.strokeCtx.clearRect(0, 0, this.docW, this.docH);
    }
    this.rebuildBottomCache();
    this.requestRender();
    this.markDirty();
  }

  /* ------------------------------- shapes ------------------------------- */

  private beginShape(docX: number, docY: number, pointerId: number) {
    const st = useMixStore.getState();
    const layer = this.activeLayer;
    if (!layer) return;
    this.shape = {
      pointerId,
      layerId: layer.id,
      start: { x: docX, y: docY },
      cur: { x: docX, y: docY },
      snapshot: cloneCanvas(layer.canvas),
      color: this.colorCss(st.color),
      size: Math.max(1, st.size),
      opacity: st.opacity,
    };
  }

  private colorCss(c: HSVa): string {
    const { r, g, b } = hsvToRgb(c.h, c.s, c.v);
    return `rgb(${r},${g},${b})`;
  }

  private redrawShape() {
    const sh = this.shape;
    if (!sh || !this.strokeCtx) return;
    const ctx = this.strokeCtx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, this.docW, this.docH);
    const st = useMixStore.getState();
    const kind = st.shapeKind;
    const fill = st.shapeFill;
    const constrain = st.shapeConstrain;

    let { x: x0, y: y0 } = sh.start;
    let { x: x1, y: y1 } = sh.cur;
    if (constrain) {
      if (kind === 'line') {
        const dx = x1 - x0;
        const dy = y1 - y0;
        const ang = Math.atan2(dy, dx);
        const step = Math.PI / 4;
        const snapped = Math.round(ang / step) * step;
        const len = Math.hypot(dx, dy);
        x1 = x0 + Math.cos(snapped) * len;
        y1 = y0 + Math.sin(snapped) * len;
      } else {
        const side = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        x1 = x0 + Math.sign(x1 - x0 || 1) * side;
        y1 = y0 + Math.sign(y1 - y0 || 1) * side;
      }
    }

    const targets = this.symmetryTargets((x0 + x1) / 2, (y0 + y1) / 2);
    // For symmetry we mirror the shape rectangle itself
    const draw = (ax0: number, ay0: number, ax1: number, ay1: number) => {
      ctx.lineWidth = sh.size;
      ctx.strokeStyle = sh.color;
      ctx.fillStyle = sh.color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (kind === 'line') {
        ctx.moveTo(ax0, ay0);
        ctx.lineTo(ax1, ay1);
        ctx.stroke();
      } else if (kind === 'rect') {
        ctx.rect(Math.min(ax0, ax1), Math.min(ay0, ay1), Math.abs(ax1 - ax0), Math.abs(ay0 - ay1));
        if (fill) ctx.fill();
        else ctx.stroke();
      } else {
        ctx.ellipse(
          (ax0 + ax1) / 2,
          (ay0 + ay1) / 2,
          Math.abs(ax1 - ax0) / 2,
          Math.abs(ay1 - ay0) / 2,
          0,
          0,
          Math.PI * 2
        );
        if (fill) ctx.fill();
        else ctx.stroke();
      }
    };

    const mode = useMixStore.getState().symmetry;
    const rects: [number, number, number, number][] = [[x0, y0, x1, y1]];
    if (mode === 'v' || mode === 'both') rects.push([this.docW - x0, y0, this.docW - x1, y1]);
    if (mode === 'h' || mode === 'both') rects.push([x0, this.docH - y0, x1, this.docH - y1]);
    if (mode === 'both') rects.push([this.docW - x0, this.docH - y0, this.docW - x1, this.docH - y1]);
    for (const r of rects) draw(r[0], r[1], r[2], r[3]);
    void targets;
    this.requestRender();
  }

  private endShape() {
    const sh = this.shape;
    this.shape = null;
    if (!sh) return;
    const layer = this.layerById(sh.layerId);
    if (layer && this.strokeC && this.strokeCtx) {
      layer.ctx.save();
      layer.ctx.globalAlpha = sh.opacity;
      layer.ctx.globalCompositeOperation = layer.meta.alphaLock ? 'source-atop' : 'source-over';
      layer.ctx.drawImage(this.strokeC, 0, 0);
      layer.ctx.restore();
      const pad = sh.size + 4;
      const x0 = Math.min(sh.start.x, sh.cur.x) - pad;
      const y0 = Math.min(sh.start.y, sh.cur.y) - pad;
      const x1 = Math.max(sh.start.x, sh.cur.x) + pad;
      const y1 = Math.max(sh.start.y, sh.cur.y) + pad;
      this.pushPixelsHistory(layer, { x0, y0, x1, y1 }, sh.snapshot);
    }
    this.strokeCtx?.setTransform(1, 0, 0, 1, 0, 0);
    this.strokeCtx?.clearRect(0, 0, this.docW, this.docH);
    this.rebuildBottomCache();
    this.requestRender();
    this.markDirty();
  }

  /* ------------------------------ transform ----------------------------- */

  private beginTransform(docX: number, docY: number, pointerId: number) {
    const layer = this.activeLayer;
    if (!layer) return;
    this.transform = {
      pointerId,
      layerId: layer.id,
      snapshot: cloneCanvas(layer.canvas),
      start: { x: docX, y: docY },
      dx: 0,
      dy: 0,
      moved: false,
    };
  }

  private endTransform() {
    const t = this.transform;
    this.transform = null;
    if (!t) return;
    const layer = this.layerById(t.layerId);
    if (layer && t.moved) {
      this.pushPixelsHistory(layer, { x0: 0, y0: 0, x1: this.docW, y1: this.docH }, t.snapshot);
      this.markDirty();
    } else if (layer && !t.moved) {
      // restore original
      layer.ctx.setTransform(1, 0, 0, 1, 0, 0);
      layer.ctx.clearRect(0, 0, this.docW, this.docH);
      layer.ctx.drawImage(t.snapshot, 0, 0);
    }
    this.rebuildBottomCache();
    this.requestRender();
  }

  /* -------------------------------- fill -------------------------------- */

  fillAt(docX: number, docY: number) {
    const st = useMixStore.getState();
    const layer = this.activeLayer;
    if (!layer) return;
    if (layer.meta.locked) {
      this.onNotice('Слой заблокирован');
      return;
    }
    const x = Math.floor(docX);
    const y = Math.floor(docY);
    if (x < 0 || y < 0 || x >= this.docW || y >= this.docH) return;

    let source: HTMLCanvasElement = layer.canvas;
    if (st.fillSampleAll) {
      source = this.buildComposite(1, false);
    }
    const img = ctx2d(source).getImageData(0, 0, this.docW, this.docH);
    const { r, g, b } = hsvToRgb(st.color.h, st.color.s, st.color.v);
    const a = Math.round(st.color.a * 255);
    const result = floodFill(img, x, y, [r, g, b, a], st.fillTolerance, st.fillContiguous);
    if (!result.bounds) return;

    const fillData = maskToImageData(result.mask, this.docW, this.docH, [r, g, b, a]);
    const temp = makeCanvas(this.docW, this.docH);
    ctx2d(temp).putImageData(fillData, 0, 0);
    const snapshot = cloneCanvas(layer.canvas);
    layer.ctx.save();
    layer.ctx.globalAlpha = st.opacity;
    layer.ctx.globalCompositeOperation = layer.meta.alphaLock ? 'source-atop' : 'source-over';
    layer.ctx.drawImage(temp, 0, 0);
    layer.ctx.restore();
    const bd = result.bounds;
    this.pushPixelsHistory(layer, { x0: bd.x, y0: bd.y, x1: bd.x + bd.w, y1: bd.y + bd.h }, snapshot);
    this.rebuildBottomCache();
    this.requestRender();
    this.markDirty();
  }

  /* ----------------------------- eyedropper ----------------------------- */

  private pickComposite: HTMLCanvasElement | null = null;

  private startPick(info: PointerInfo, fromLongPress = false) {
    this.eyeDropperActive = true;
    void fromLongPress;
    this.pickComposite = this.buildComposite(1, false);
    const doc = this.screenToDoc(info.sx, info.sy);
    this.lastPick = doc;
    this.sampleAndNotify(doc, { x: info.sx, y: info.sy });
  }

  private samplePixel(doc: { x: number; y: number }): Uint8ClampedArray {
    const x = Math.max(0, Math.min(this.docW - 1, Math.floor(doc.x)));
    const y = Math.max(0, Math.min(this.docH - 1, Math.floor(doc.y)));
    const comp = this.pickComposite ?? (this.pickComposite = this.buildComposite(1, false));
    return ctx2d(comp).getImageData(x, y, 1, 1).data;
  }

  private sampleAndNotify(doc: { x: number; y: number }, screen: { x: number; y: number }) {
    const d = this.samplePixel(doc);
    const color = `rgb(${d[0]},${d[1]},${d[2]})`;
    this.onEyedropper(true, screen, color);
  }

  private confirmPick() {
    this.eyeDropperActive = false;
    this.onEyedropper(false, null, null);
    if (this.lastPick) {
      const d = this.samplePixel(this.lastPick);
      const hex = colorToHex(d[0], d[1], d[2]);
      const hsv = rgbToHsv(d[0], d[1], d[2]);
      const st = useMixStore.getState();
      useMixStore.setState({
        color: { ...hsv, a: st.color.a },
        swatches: [hex, ...st.swatches.filter((s) => s !== hex)].slice(0, 24),
      });
    }
    this.pickComposite = null;
  }

  /* -------------------------------- text -------------------------------- */

  placeText(opts: {
    x: number;
    y: number;
    text: string;
    font: string;
    sizePx: number;
    color: string;
    bold: boolean;
    italic: boolean;
  }) {
    const layer = this.activeLayer;
    if (!layer || layer.meta.locked || !layer.meta.visible) {
      this.onNotice('Слой недоступен для текста');
      return;
    }
    const lines = opts.text.split('\n');
    const lineHeight = opts.sizePx * 1.25;
    const measure = makeCanvas(8, 8);
    const mctx = ctx2d(measure);
    const fontStr = `${opts.italic ? 'italic ' : ''}${opts.bold ? '700' : '400'} ${opts.sizePx}px ${opts.font}`;
    mctx.font = fontStr;
    const widths = lines.map((l) => mctx.measureText(l || ' ').width);
    const w = Math.ceil(Math.max(...widths, 10)) + opts.sizePx * 0.6;
    const h = Math.ceil(lineHeight * lines.length + opts.sizePx * 0.6);
    const temp = makeCanvas(w, h);
    const tctx = ctx2d(temp);
    tctx.font = fontStr;
    tctx.fillStyle = opts.color;
    tctx.textBaseline = 'middle';
    tctx.textAlign = 'center';
    lines.forEach((line, i) => {
      tctx.fillText(line, w / 2, lineHeight * (i + 0.55));
    });
    const snapshot = cloneCanvas(layer.canvas);
    layer.ctx.save();
    layer.ctx.globalAlpha = useMixStore.getState().opacity;
    layer.ctx.globalCompositeOperation = layer.meta.alphaLock ? 'source-atop' : 'source-over';
    layer.ctx.drawImage(temp, Math.round(opts.x - w / 2), Math.round(opts.y - h / 2));
    layer.ctx.restore();
    this.pushPixelsHistory(layer, { x0: opts.x - w / 2 - 2, y0: opts.y - h / 2 - 2, x1: opts.x + w / 2 + 2, y1: opts.y + h / 2 + 2 }, snapshot);
    this.rebuildBottomCache();
    this.requestRender();
    this.markDirty();
  }

  /* ------------------------------ history ------------------------------- */

  private pushPixelsHistory(
    layer: EngineLayer,
    dirty: { x0: number; y0: number; x1: number; y1: number },
    beforeClone: HTMLCanvasElement
  ) {
    const x = Math.max(0, Math.floor(dirty.x0) - 2);
    const y = Math.max(0, Math.floor(dirty.y0) - 2);
    const x1 = Math.min(this.docW, Math.ceil(dirty.x1) + 2);
    const y1 = Math.min(this.docH, Math.ceil(dirty.y1) + 2);
    const w = x1 - x;
    const h = y1 - y;
    if (w <= 0 || h <= 0) return;
    const before = ctx2d(beforeClone).getImageData(x, y, w, h);
    const after = layer.ctx.getImageData(x, y, w, h);
    this.history.undo.push({ type: 'pixels', layerId: layer.id, x, y, before, after });
    if (this.history.undo.length > HISTORY_LIMIT) this.history.undo.shift();
    this.history.redo = [];
    this.updateHistoryFlags();
    this.onHistoryEvent();
  }

  private captureLayerSnapshot(): LayerSnapshot[] {
    return this.layers.map((l) => ({ meta: { ...l.meta }, canvas: cloneCanvas(l.canvas) }));
  }

  private pendingStructuralBefore: LayerSnapshot[] | null = null;
  private pendingStructuralActive: string | null = null;

  beginStructuralEdit() {
    this.pendingStructuralBefore = this.captureLayerSnapshot();
    this.pendingStructuralActive = useMixStore.getState().activeLayerId;
  }

  endStructuralEdit() {
    if (!this.pendingStructuralBefore) return;
    const after = this.captureLayerSnapshot();
    this.history.undo.push({
      type: 'layers',
      before: this.pendingStructuralBefore,
      after,
      activeBefore: this.pendingStructuralActive ?? '',
      activeAfter: useMixStore.getState().activeLayerId,
    });
    if (this.history.undo.length > HISTORY_LIMIT) this.history.undo.shift();
    this.history.redo = [];
    this.pendingStructuralBefore = null;
    this.pendingStructuralActive = null;
    this.updateHistoryFlags();
    this.markDirty();
    this.onHistoryEvent();
  }

  private updateHistoryFlags() {
    useMixStore.setState({ canUndo: this.history.undo.length > 0, canRedo: this.history.redo.length > 0 });
  }

  private setLayersFromSnapshot(snap: LayerSnapshot[], activeId: string) {
    this.layers = snap.map((s) => {
      const canvas = cloneCanvas(s.canvas);
      return { id: s.meta.id, meta: { ...s.meta }, canvas, ctx: ctx2d(canvas) };
    });
    useMixStore.setState({
      layers: this.layers.map((l) => ({ ...l.meta })),
      activeLayerId: this.layers.some((l) => l.id === activeId)
        ? activeId
        : this.layers[this.layers.length - 1]?.id ?? '',
    });
    this.rebuildBottomCache();
    this.requestRender();
  }

  undo() {
    const e = this.history.undo.pop();
    if (!e) return;
    this.history.redo.push(e);
    if (e.type === 'pixels') {
      const l = this.layerById(e.layerId);
      if (l) l.ctx.putImageData(e.before, e.x, e.y);
    } else {
      this.setLayersFromSnapshot(e.before, e.activeBefore);
    }
    this.rebuildBottomCache();
    this.requestRender();
    this.updateHistoryFlags();
    this.markDirty();
  }

  redo() {
    const e = this.history.redo.pop();
    if (!e) return;
    this.history.undo.push(e);
    if (e.type === 'pixels') {
      const l = this.layerById(e.layerId);
      if (l) l.ctx.putImageData(e.after, e.x, e.y);
    } else {
      this.setLayersFromSnapshot(e.after, e.activeAfter);
    }
    this.rebuildBottomCache();
    this.requestRender();
    this.updateHistoryFlags();
    this.markDirty();
  }

  /* --------------------------- layer operations -------------------------- */

  createLayer(meta?: Partial<LayerMeta>): EngineLayer {
    const canvas = makeCanvas(this.docW, this.docH);
    const m: LayerMeta = {
      id: uid(),
      name: meta?.name ?? `Слой ${this.layers.length + 1}`,
      visible: meta?.visible ?? true,
      opacity: meta?.opacity ?? 1,
      blend: meta?.blend ?? 'source-over',
      locked: meta?.locked ?? false,
      alphaLock: meta?.alphaLock ?? false,
    };
    return { id: m.id, canvas, ctx: ctx2d(canvas), meta: m };
  }

  addLayerAboveActive(): EngineLayer | null {
    const active = this.activeLayer;
    const layer = this.createLayer();
    const idx = active ? this.layers.findIndex((l) => l.id === active.id) : this.layers.length - 1;
    this.layers.splice(idx + 1, 0, layer);
    this.syncStoreLayers();
    useMixStore.setState({ activeLayerId: layer.id });
    this.layerIndexChanged();
    this.markDirty();
    return layer;
  }

  removeLayer(id: string): boolean {
    if (this.layers.length <= 1) {
      this.onNotice('Нельзя удалить единственный слой');
      return false;
    }
    const idx = this.layers.findIndex((l) => l.id === id);
    if (idx < 0) return false;
    this.layers.splice(idx, 1);
    const st = useMixStore.getState();
    if (st.activeLayerId === id) {
      const next = this.layers[Math.min(idx, this.layers.length - 1)];
      useMixStore.setState({ activeLayerId: next.id });
    }
    this.syncStoreLayers();
    this.layerIndexChanged();
    this.markDirty();
    return true;
  }

  duplicateLayer(id: string): EngineLayer | null {
    const src = this.layerById(id);
    if (!src) return null;
    const copy = this.createLayer({ ...src.meta, name: `${src.meta.name} копия` });
    copy.ctx.drawImage(src.canvas, 0, 0);
    const idx = this.layers.findIndex((l) => l.id === id);
    this.layers.splice(idx + 1, 0, copy);
    this.syncStoreLayers();
    useMixStore.setState({ activeLayerId: copy.id });
    this.layerIndexChanged();
    this.markDirty();
    return copy;
  }

  mergeDown(id: string): boolean {
    const idx = this.layers.findIndex((l) => l.id === id);
    if (idx <= 0) {
      this.onNotice('Нет слоя ниже для объединения');
      return false;
    }
    const upper = this.layers[idx];
    const lower = this.layers[idx - 1];
    lower.ctx.save();
    lower.ctx.globalAlpha = upper.meta.opacity;
    lower.ctx.globalCompositeOperation = upper.meta.blend;
    lower.ctx.drawImage(upper.canvas, 0, 0);
    lower.ctx.restore();
    this.layers.splice(idx, 1);
    this.syncStoreLayers();
    useMixStore.setState({ activeLayerId: lower.id });
    this.layerIndexChanged();
    this.markDirty();
    return true;
  }

  moveLayer(id: string, dir: -1 | 1): boolean {
    const idx = this.layers.findIndex((l) => l.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= this.layers.length) return false;
    const [l] = this.layers.splice(idx, 1);
    this.layers.splice(target, 0, l);
    this.syncStoreLayers();
    this.layerIndexChanged();
    this.markDirty();
    return true;
  }

  setLayerMeta(id: string, patch: Partial<LayerMeta>) {
    const l = this.layerById(id);
    if (!l) return;
    l.meta = { ...l.meta, ...patch };
    this.syncStoreLayers();
    this.layerIndexChanged();
    this.markDirty();
  }

  clearLayer(id: string) {
    const l = this.layerById(id);
    if (!l) return;
    const snapshot = cloneCanvas(l.canvas);
    l.ctx.setTransform(1, 0, 0, 1, 0, 0);
    l.ctx.clearRect(0, 0, this.docW, this.docH);
    this.pushPixelsHistory(l, { x0: 0, y0: 0, x1: this.docW, y1: this.docH }, snapshot);
    this.rebuildBottomCache();
    this.requestRender();
    this.markDirty();
  }

  flipLayer(id: string, horizontal: boolean) {
    const l = this.layerById(id);
    if (!l) return;
    const snapshot = cloneCanvas(l.canvas);
    const temp = cloneCanvas(l.canvas);
    l.ctx.save();
    l.ctx.setTransform(1, 0, 0, 1, 0, 0);
    l.ctx.clearRect(0, 0, this.docW, this.docH);
    l.ctx.translate(horizontal ? this.docW : 0, horizontal ? 0 : this.docH);
    l.ctx.scale(horizontal ? -1 : 1, horizontal ? 1 : -1);
    l.ctx.drawImage(temp, 0, 0);
    l.ctx.restore();
    this.pushPixelsHistory(l, { x0: 0, y0: 0, x1: this.docW, y1: this.docH }, snapshot);
    this.rebuildBottomCache();
    this.requestRender();
    this.markDirty();
  }

  importImageAsLayer(img: HTMLImageElement | ImageBitmap, name = 'Изображение') {
    const layer = this.createLayer({ name });
    const iw = 'naturalWidth' in img ? img.naturalWidth : img.width;
    const ih = 'naturalHeight' in img ? img.naturalHeight : img.height;
    const scale = Math.min(this.docW / iw, this.docH / ih, 1);
    const w = iw * scale;
    const h = ih * scale;
    layer.ctx.drawImage(img, (this.docW - w) / 2, (this.docH - h) / 2, w, h);
    const active = this.activeLayer;
    const idx = active ? this.layers.findIndex((l) => l.id === active.id) : this.layers.length - 1;
    this.layers.splice(idx + 1, 0, layer);
    this.syncStoreLayers();
    useMixStore.setState({ activeLayerId: layer.id });
    this.layerIndexChanged();
    this.markDirty();
  }

  /* ------------------------------ composite ----------------------------- */

  buildComposite(scale = 1, transparent = false, maxSize?: number): HTMLCanvasElement {
    let w = this.docW * scale;
    let h = this.docH * scale;
    if (maxSize) {
      const m = Math.max(w, h);
      if (m > maxSize) {
        const k = maxSize / m;
        w *= k;
        h *= k;
      }
    }
    const out = makeCanvas(w, h);
    const ctx = ctx2d(out);
    const bg = useMixStore.getState().docBackground;
    if (!transparent && bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.imageSmoothingQuality = 'high';
    for (const l of this.layers) {
      if (!l.meta.visible) continue;
      ctx.globalAlpha = l.meta.opacity;
      ctx.globalCompositeOperation = l.meta.blend;
      ctx.drawImage(l.canvas, 0, 0, w, h);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    return out;
  }

  async exportBlob(opts: {
    format: 'png' | 'jpeg';
    quality: number;
    scale: number;
    transparent: boolean;
  }): Promise<Blob> {
    const comp = this.buildComposite(opts.scale, opts.transparent && opts.format === 'png');
    return new Promise((resolve, reject) => {
      comp.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('export failed'))),
        opts.format === 'png' ? 'image/png' : 'image/jpeg',
        opts.format === 'jpeg' ? opts.quality : undefined
      );
    });
  }

  drawLayerThumb(canvas: HTMLCanvasElement, layerId: string) {
    const l = this.layerById(layerId);
    const ctx = canvas.getContext('2d');
    if (!ctx || !l) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    // checker
    ctx.fillStyle = '#26262c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2e2e35';
    const s = 5;
    for (let y = 0; y < h; y += s) {
      for (let x = 0; x < w; x += s) {
        if (((x / s) | 0) % 2 === ((y / s) | 0) % 2) ctx.fillRect(x, y, s, s);
      }
    }
    const scale = Math.min(w / this.docW, h / this.docH);
    const dw = this.docW * scale;
    const dh = this.docH * scale;
    ctx.drawImage(l.canvas, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
}

function colorToHex(r: number, g: number, b: number): string {
  const to = (n: number) => n.toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

export const engine = new MixEngine();

// debug handle (dev only)
if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  (window as unknown as { __mixEngine?: MixEngine }).__mixEngine = engine;
}
