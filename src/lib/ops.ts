// MIX — coordinated operations: engine + store + IndexedDB + toasts.
import { toast } from 'sonner';
import { engine } from './drawing/engine';
import { useMixStore, persistAux } from './store';
import { ERASER_IDS, findPreset } from './drawing/brushes';
import type { BrushPreset, Tool } from './drawing/types';
import type { MixState } from './store';
import {
  canvasToBlob,
  deleteProject as dbDelete,
  deleteTimelapse as dbDeleteTimelapse,
  listProjects as dbList,
  loadProject as dbLoad,
  loadTimelapse as dbLoadTimelapse,
  renameProject as dbRename,
  saveProject as dbSave,
  saveTimelapse as dbSaveTimelapse,
  type ProjectMeta,
} from './idb';
import {
  clearFrames,
  persistTimelapse,
  renderTimelapseVideo,
  resetForNewDoc,
  setFrames,
  timelapseSupported,
} from './drawing/timelapse';

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let savingLock = false;

export function setTool(tool: Tool) {
  const st = useMixStore.getState();
  if (st.tool === tool) {
    // toggle relevant panel
    if (tool === 'brush' || tool === 'eraser' || tool === 'smudge') {
      useMixStore.setState({ panelBrushes: !st.panelBrushes });
    }
    return;
  }
  const patch: Partial<MixState> = { tool };
  if (tool === 'eraser' && !ERASER_IDS.has(st.brushId)) {
    patch.brushId = 'eraser-soft';
    patch.brushOverride = null;
  }
  if (tool === 'brush' && ERASER_IDS.has(st.brushId)) {
    patch.brushId = 'studio-pen';
    patch.brushOverride = null;
  }
  useMixStore.setState(patch);
  syncSlidersToBrush();
}

/**
 * Toggle a floating panel. Right-side panels (layers, color) are mutually
 * exclusive so they never overlap, even on small screens.
 */
export function togglePanel(name: 'layers' | 'color' | 'brushes') {
  const st = useMixStore.getState();
  const key = name === 'layers' ? 'panelLayers' : name === 'color' ? 'panelColor' : 'panelBrushes';
  const willOpen = !st[key];
  const patch: Record<string, boolean> = { [key]: willOpen };
  if (willOpen) {
    if (name === 'layers') patch.panelColor = false;
    if (name === 'color') patch.panelLayers = false;
  }
  useMixStore.setState(patch);
}

export function selectBrush(id: string) {
  const st = useMixStore.getState();
  const preset = findPreset(id, st.customBrushes);
  if (!preset) return;
  const isEraser = ERASER_IDS.has(id);
  const patch: Partial<MixState> = {
    brushId: id,
    brushOverride: null,
    tool: isEraser ? 'eraser' : st.tool === 'eraser' ? 'brush' : st.tool === 'smudge' ? 'brush' : st.tool,
  };
  useMixStore.setState(patch);
  syncSlidersToBrush();
}

function syncSlidersToBrush() {
  const st = useMixStore.getState();
  const preset = findPreset(st.brushId, st.customBrushes);
  if (!preset) return;
  useMixStore.setState({
    size: preset.params.size,
    opacity: preset.params.opacity,
    flow: preset.params.flow,
    smoothing: preset.params.streamline,
  });
}

export function setBrushOverride(override: Partial<BrushPreset['params']> | null) {
  useMixStore.setState({ brushOverride: override });
}

export function saveBrushCopy(name: string) {
  const st = useMixStore.getState();
  const preset = findPreset(st.brushId, st.customBrushes);
  if (!preset) return;
  const merged = { ...preset.params, ...(st.brushOverride ?? {}) };
  const copy: BrushPreset = {
    id: `custom-${Date.now().toString(36)}`,
    name,
    category: 'Мои кисти',
    params: merged,
    custom: true,
  };
  useMixStore.setState({ customBrushes: [...st.customBrushes, copy] });
  persistAux(useMixStore.getState());
  toast.success(`Кисть «${name}» сохранена`);
}

export function deleteCustomBrush(id: string) {
  const st = useMixStore.getState();
  const custom = st.customBrushes.filter((b) => b.id !== id);
  const patch: Partial<MixState> = { customBrushes: custom };
  if (st.brushId === id) {
    patch.brushId = 'studio-pen';
    patch.brushOverride = null;
  }
  useMixStore.setState(patch);
  persistAux(useMixStore.getState());
}

/* ------------------------------ documents ------------------------------- */

export function newProject(width: number, height: number, background: string | null, name?: string) {
  const id = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  engine.initDoc(width, height, background);
  resetForNewDoc();
  useMixStore.setState({
    projectId: id,
    docName: name?.trim() || 'Без названия',
    dirty: false,
    lastSavedAt: Date.now(),
  });
  if (typeof window !== 'undefined') localStorage.setItem('mix.lastProject', id);
}

export async function saveProject(silent = true) {
  const st = useMixStore.getState();
  if (!st.projectId || !st.dirty || savingLock) return;
  savingLock = true;
  useMixStore.setState({ saving: true });
  try {
    const stored = await Promise.all(
      engine.layers.map(async (l) => ({ ...l.meta, blob: await canvasToBlob(l.canvas) }))
    );
    const thumbCanvas = engine.buildComposite(1, false, 320);
    const thumb = thumbCanvas.toDataURL('image/jpeg', 0.72);
    await dbSave({
      id: st.projectId,
      name: st.docName,
      width: engine.docW,
      height: engine.docH,
      background: st.docBackground,
      activeLayerId: st.activeLayerId,
      layers: engine.layers.map((l) => ({ ...l.meta })),
      updatedAt: Date.now(),
      thumb,
      stored,
    });
    // throttled, fire-and-forget: timelapse frames live in their own store
    void persistTimelapse(st.projectId);
    useMixStore.setState({ dirty: false, saving: false, lastSavedAt: Date.now() });
    if (!silent) toast.success('Проект сохранён');
  } catch (err) {
    console.error(err);
    useMixStore.setState({ saving: false });
    if (!silent) toast.error('Не удалось сохранить проект');
  } finally {
    savingLock = false;
  }
}

export function scheduleSave() {
  // schedule only if not already scheduled: repeated interval ticks must
  // not keep resetting the debounce, or the save would never fire
  if (saveTimer !== null) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveProject();
  }, 1600);
}

export async function listProjects(): Promise<ProjectMeta[]> {
  return dbList();
}

export async function openProject(id: string) {
  const rec = await dbLoad(id);
  if (!rec) {
    toast.error('Проект не найден');
    return;
  }
  useMixStore.setState({
    projectId: rec.id,
    docName: rec.name,
    docWidth: rec.width,
    docHeight: rec.height,
    docBackground: rec.background,
    dirty: false,
    lastSavedAt: rec.updatedAt,
    dialogGallery: false,
  });
  engine.docW = rec.width;
  engine.docH = rec.height;
  await engine.loadLayers(
    rec.layers,
    rec.stored.map((s) => ({ id: s.id, blob: s.blob })),
    rec.activeLayerId
  );
  // restore recorded timelapse frames for this project, if any
  const tl = await dbLoadTimelapse(id).catch(() => []);
  setFrames(tl);
  localStorage.setItem('mix.lastProject', id);
  toast.success(`Открыт «${rec.name}»`);
}

export async function removeProject(id: string) {
  await dbDelete(id);
  toast.success('Проект удалён');
}

export async function renameProjectItem(id: string, name: string) {
  await dbRename(id, name);
}

export async function duplicateProject(id: string) {
  const rec = await dbLoad(id);
  if (!rec) return;
  const newId = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  await dbSave({ ...rec, id: newId, name: `${rec.name} копия`, updatedAt: Date.now() });
  const tl = await dbLoadTimelapse(id).catch(() => []);
  if (tl.length) await dbSaveTimelapse(newId, tl);
  toast.success('Копия создана');
}

export async function tryRestoreLast() {
  if (typeof window === 'undefined') return false;
  const last = localStorage.getItem('mix.lastProject');
  if (!last) return false;
  const rec = await dbLoad(last).catch(() => null);
  if (!rec) return false;
  await openProject(last);
  return true;
}

/* -------------------------------- layers -------------------------------- */

export function addLayer() {
  engine.beginStructuralEdit();
  engine.addLayerAboveActive();
  engine.endStructuralEdit();
}

export function removeLayer(id: string) {
  engine.beginStructuralEdit();
  const ok = engine.removeLayer(id);
  engine.endStructuralEdit();
  if (ok) toast.success('Слой удалён');
}

export function duplicateLayer(id: string) {
  engine.beginStructuralEdit();
  engine.duplicateLayer(id);
  engine.endStructuralEdit();
}

export function mergeDown(id: string) {
  engine.beginStructuralEdit();
  const ok = engine.mergeDown(id);
  engine.endStructuralEdit();
  if (!ok) toast.error('Нет слоя ниже для объединения');
}

export function moveLayer(id: string, dir: -1 | 1) {
  engine.beginStructuralEdit();
  engine.moveLayer(id, dir);
  engine.endStructuralEdit();
}

export function clearLayer(id: string) {
  engine.clearLayer(id);
}

export function importImage(file: File) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    engine.beginStructuralEdit();
    engine.importImageAsLayer(img, file.name.replace(/\.[^.]+$/, ''));
    engine.endStructuralEdit();
    URL.revokeObjectURL(url);
    toast.success('Изображение добавлено как слой');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast.error('Не удалось открыть изображение');
  };
  img.src = url;
}

/* -------------------------------- export -------------------------------- */

export async function exportImage(opts: {
  filename: string;
  format: 'png' | 'jpeg';
  quality: number;
  scale: number;
  transparent: boolean;
}) {
  try {
    const blob = await engine.exportBlob(opts);
    const name = `${opts.filename || 'mix-artwork'}.${opts.format === 'png' ? 'png' : 'jpg'}`;
    const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([blob], name, { type: blob.type })] });
    if (canShare) {
      const file = new File([blob], name, { type: blob.type });
      await navigator.share({ files: [file], title: name });
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast.success('Экспортировано');
  } catch (err) {
    if ((err as Error).name === 'AbortError') return;
    console.error(err);
    toast.error('Ошибка экспорта');
  }
}

export async function copyToClipboard() {
  try {
    const blob = await engine.exportBlob({ format: 'png', quality: 1, scale: 1, transparent: true });
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    toast.success('Скопировано в буфер обмена');
  } catch {
    toast.error('Буфер обмена недоступен');
  }
}

/* ------------------------------- timelapse -------------------------------- */

/** Flush recorded frames to IndexedDB right away (stop recording, tab hide). */
export function flushTimelapse() {
  const st = useMixStore.getState();
  if (st.projectId) void persistTimelapse(st.projectId, true);
}

export function clearTimelapse() {
  clearFrames();
  const st = useMixStore.getState();
  if (st.projectId) void dbDeleteTimelapse(st.projectId);
  useMixStore.setState({ dialogTimelapse: false });
  toast.success('Кадры таймлапса удалены');
}

export async function exportTimelapse(opts: {
  filename: string;
  fps: number;
  onProgress?: (p: number) => void;
}) {
  if (!timelapseSupported()) {
    toast.error('Браузер не поддерживает запись видео');
    return;
  }
  try {
    const { blob, ext } = await renderTimelapseVideo(opts.fps, opts.onProgress);
    const name = `${opts.filename || 'mix-timelapse'}.${ext}`;
    const file = new File([blob], name, { type: blob.type });
    const canShare =
      typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
    if (canShare) {
      await navigator.share({ files: [file], title: name });
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast.success('Видео сохранено');
  } catch (err) {
    if ((err as Error).name === 'AbortError') return;
    console.error(err);
    toast.error('Ошибка записи видео');
  }
}
