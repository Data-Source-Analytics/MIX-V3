'use client';

// MIX — dialogs: new canvas / welcome, gallery, export, settings, text tool
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, Plus, Share2, Trash2, Copy, Smartphone, CheckCircle2, Film } from 'lucide-react';
import { toast } from 'sonner';
import { engine } from '@/lib/drawing/engine';
import { useMixStore } from '@/lib/store';
import {
  clearTimelapse,
  copyToClipboard,
  exportImage,
  exportTimelapse,
  duplicateProject,
  importImage,
  listProjects,
  newProject,
  openProject,
  removeProject,
  renameProjectItem,
  scheduleSave,
} from '@/lib/ops';
import { timelapseSupported } from '@/lib/drawing/timelapse';
import { CANVAS_PRESETS } from '@/lib/drawing/types';
import { hsvToCss } from '@/lib/drawing/color';
import { BrandMark } from './BrandMark';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { ProjectMeta } from '@/lib/idb';

/* ------------------------------ new canvas ------------------------------- */

const BG_OPTIONS: { id: string; label: string; value: string | null }[] = [
  { id: 'white', label: 'Белый', value: '#FFFFFF' },
  { id: 'black', label: 'Чёрный', value: '#141419' },
  { id: 'cream', label: 'Крем', value: '#F5EFE2' },
  { id: 'transparent', label: 'Прозрачный', value: null },
];

export function NewCanvasDialog({ welcome }: { welcome?: boolean }) {
  const open = useMixStore((s) => s.dialogNew);
  const [preset, setPreset] = useState('ipad');
  const [bg, setBg] = useState<string | null>('#FFFFFF');
  const [name, setName] = useState('');
  const [custom, setCustom] = useState(false);
  const [customW, setCustomW] = useState(2048);
  const [customH, setCustomH] = useState(1536);

  const create = () => {
    const p = CANVAS_PRESETS.find((x) => x.id === preset);
    const w = custom ? Math.max(64, Math.min(4096, customW)) : p?.width ?? 2048;
    const h = custom ? Math.max(64, Math.min(4096, customH)) : p?.height ?? 1536;
    newProject(w, h, bg, name);
    useMixStore.setState({ dialogNew: false });
    toast.success('Новый холст создан');
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => useMixStore.setState({ dialogNew: v })}
    >
      <DialogContent className="max-w-lg border-white/10 bg-zinc-900/95 backdrop-blur-xl sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-zinc-100">
            {welcome ? (
              <>
                <BrandMark size={32} />
                Добро пожаловать в MIX
              </>
            ) : (
              'Новый холст'
            )}
          </DialogTitle>
        </DialogHeader>

        {welcome && (
          <p className="text-[13px] leading-relaxed text-zinc-400">
            Студия рисования для iPad и Apple Pencil: кисти с давлением и наклоном, слои,
            растушёвка, симметрия, экспорт. Добавьте страницу на домашний экран — и MIX
            работает как приложение, даже офлайн.
          </p>
        )}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CANVAS_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setPreset(p.id);
                setCustom(false);
              }}
              className={cn(
                'rounded-xl border p-3 text-left transition',
                preset === p.id && !custom
                  ? 'border-amber-400/50 bg-amber-400/10'
                  : 'border-white/10 bg-zinc-950/40 hover:border-white/25'
              )}
            >
              <div className="text-[13px] font-semibold text-zinc-100">{p.name}</div>
              <div className="text-[11px] text-zinc-500">{p.hint}</div>
            </button>
          ))}
          <button
            onClick={() => setCustom(true)}
            className={cn(
              'rounded-xl border p-3 text-left transition',
              custom ? 'border-amber-400/50 bg-amber-400/10' : 'border-white/10 bg-zinc-950/40 hover:border-white/25'
            )}
          >
            <div className="text-[13px] font-semibold text-zinc-100">Свой размер</div>
            <div className="text-[11px] text-zinc-500">до 4096 px</div>
          </button>
        </div>

        {custom && (
          <div className="flex items-center gap-3">
            <Input
              type="number"
              value={customW}
              onChange={(e) => setCustomW(Number(e.target.value))}
              className="h-9 w-24 border-white/10 bg-zinc-950/60 text-zinc-200"
              aria-label="Ширина"
            />
            <span className="text-zinc-500">×</span>
            <Input
              type="number"
              value={customH}
              onChange={(e) => setCustomH(Number(e.target.value))}
              className="h-9 w-24 border-white/10 bg-zinc-950/60 text-zinc-200"
              aria-label="Высота"
            />
            <span className="text-[11px] text-zinc-500">px</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-zinc-400">Фон:</span>
          {BG_OPTIONS.map((b) => (
            <button
              key={b.id}
              onClick={() => setBg(b.value)}
              className={cn(
                'h-8 rounded-lg border px-3 text-[12px] font-medium transition',
                bg === b.value
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-zinc-950/40 text-zinc-300 hover:border-white/25'
              )}
            >
              {b.label}
            </button>
          ))}
          <input
            type="color"
            value={bg ?? '#ffffff'}
            onChange={(e) => setBg(e.target.value.toUpperCase())}
            className="h-8 w-10 cursor-pointer rounded-lg border border-white/15 bg-transparent p-0.5"
            aria-label="Свой цвет фона"
          />
        </div>

        <div className="flex items-center gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Название проекта"
            className="h-10 flex-1 border-white/10 bg-zinc-950/60 text-zinc-200"
          />
          <Button
            onClick={create}
            className="h-10 bg-gradient-to-br from-orange-400 to-amber-500 px-5 font-semibold text-zinc-950 hover:from-orange-300 hover:to-amber-400"
          >
            <Plus className="mr-1 h-4 w-4" /> Создать
          </Button>
        </div>

        {welcome && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                useMixStore.setState({ dialogNew: false, dialogGallery: true });
              }}
              className="flex-1 border-white/15 bg-transparent text-zinc-200 hover:bg-white/8"
            >
              <ImageIcon className="mr-1.5 h-4 w-4" /> Открыть галерею
            </Button>
            <label className="flex-1">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    importImage(f);
                    useMixStore.setState({ dialogNew: false });
                  }
                }}
              />
              <span className="flex h-10 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-transparent text-[13px] font-medium text-zinc-200 transition hover:bg-white/8">
                Из изображения
              </span>
            </label>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------- gallery -------------------------------- */

export function GalleryDialog() {
  const open = useMixStore((s) => s.dialogGallery);
  const currentId = useMixStore((s) => s.projectId);
  const [items, setItems] = useState<ProjectMeta[]>([]);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const refresh = async () => {
    setItems(await listProjects());
  };

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      const items = await listProjects();
      if (!cancelled) setItems(items);
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  const formatDate = (ts: number) =>
    new Date(ts).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <Dialog open={open} onOpenChange={(v) => useMixStore.setState({ dialogGallery: v })}>
      <DialogContent className="max-h-[82vh] max-w-lg overflow-hidden border-white/10 bg-zinc-900/95 backdrop-blur-xl sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">Галерея</DialogTitle>
        </DialogHeader>
        <div className="mix-scroll -mx-1 max-h-[58vh] overflow-y-auto px-1">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <ImageIcon className="mx-auto mb-3 h-10 w-10 text-zinc-700" />
              <p className="text-[13px] text-zinc-500">Здесь появятся ваши работы</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {items.map((p) => (
                <div
                  key={p.id}
                  className={cn(
                    'group relative overflow-hidden rounded-xl border bg-zinc-950/50 transition',
                    p.id === currentId ? 'border-amber-400/50' : 'border-white/10 hover:border-white/30'
                  )}
                >
                  <button
                    onClick={() => openProject(p.id)}
                    className="block w-full"
                  >
                    <img
                      src={p.thumb}
                      alt={p.name}
                      className="aspect-[4/3] w-full bg-zinc-950 object-contain"
                    />
                    <div className="px-2 py-1.5 text-left">
                      {renaming === p.id ? (
                        <input
                          autoFocus
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          onBlur={async () => {
                            await renameProjectItem(p.id, renameValue || p.name);
                            setRenaming(null);
                            refresh();
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          className="w-full rounded bg-zinc-900 px-1 text-[12px] text-zinc-100 outline-none ring-1 ring-amber-400/50"
                        />
                      ) : (
                        <div className="truncate text-[12px] font-medium text-zinc-200">{p.name}</div>
                      )}
                      <div className="text-[10px] text-zinc-500">
                        {p.width} × {p.height} · {formatDate(p.updatedAt)}
                      </div>
                    </div>
                  </button>
                  <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition group-hover:opacity-100">
                    <button
                      onClick={() => {
                        setRenaming(p.id);
                        setRenameValue(p.name);
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900/90 text-zinc-300 backdrop-blur transition hover:text-white"
                      aria-label="Переименовать"
                    >
                      <Copy className="h-3.5 w-3.5 rotate(90deg)" style={{ transform: 'rotate(90deg)' }} />
                    </button>
                    <button
                      onClick={async () => {
                        await duplicateProject(p.id);
                        refresh();
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900/90 text-zinc-300 backdrop-blur transition hover:text-white"
                      aria-label="Дублировать"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={async () => {
                        if (p.id === currentId) {
                          toast.error('Нельзя удалить открытый проект');
                          return;
                        }
                        await removeProject(p.id);
                        refresh();
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900/90 text-rose-300 backdrop-blur transition hover:text-rose-200"
                      aria-label="Удалить"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <Button
          onClick={() => useMixStore.setState({ dialogGallery: false, dialogNew: true })}
          className="bg-gradient-to-br from-orange-400 to-amber-500 font-semibold text-zinc-950 hover:from-orange-300 hover:to-amber-400"
        >
          <Plus className="mr-1 h-4 w-4" /> Новая работа
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------------- export -------------------------------- */

export function ExportDialog() {
  const open = useMixStore((s) => s.dialogExport);
  // body mounts fresh on every open — local state (name, format…) resets naturally
  return (
    <Dialog open={open} onOpenChange={(v) => useMixStore.setState({ dialogExport: v })}>
      {open && <ExportDialogBody />}
    </Dialog>
  );
}

function ExportDialogBody() {
  const docName = useMixStore((s) => s.docName);
  const docBackground = useMixStore((s) => s.docBackground);
  const docWidth = useMixStore((s) => s.docWidth);
  const docHeight = useMixStore((s) => s.docHeight);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [scale, setScale] = useState(1);
  const [quality, setQuality] = useState(0.92);
  const [transparent, setTransparent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState(docName);

  const canShare = useMemo(() => typeof navigator !== 'undefined' && typeof navigator.share === 'function', []);

  const run = async () => {
    setBusy(true);
    try {
      await exportImage({ filename: name, format, quality, scale, transparent });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DialogContent className="max-w-md border-white/10 bg-zinc-900/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">Экспорт</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2">
            {(['png', 'jpeg'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFormat(f)}
                className={cn(
                  'h-10 flex-1 rounded-xl border text-[13px] font-semibold transition',
                  format === f
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                    : 'border-white/10 bg-zinc-950/40 text-zinc-300 hover:border-white/25'
                )}
              >
                {f === 'png' ? 'PNG' : 'JPG'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="w-20 text-[12px] text-zinc-400">Размер</span>
            <div className="flex flex-1 gap-1.5">
              {[0.5, 1, 2].map((s) => (
                <button
                  key={s}
                  onClick={() => setScale(s)}
                  className={cn(
                    'h-9 flex-1 rounded-lg border text-[12px] font-medium transition',
                    scale === s
                      ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                      : 'border-white/10 bg-zinc-950/40 text-zinc-300 hover:border-white/25'
                  )}
                >
                  {Math.round(docWidth * s)} × {Math.round(docHeight * s)}
                </button>
              ))}
            </div>
          </div>

          {format === 'jpeg' && (
            <div>
              <div className="flex items-center justify-between pb-1.5">
                <span className="text-[12px] text-zinc-400">Качество</span>
                <span className="font-mono text-[11px] text-zinc-500">{Math.round(quality * 100)}%</span>
              </div>
              <Slider
                value={[quality]}
                min={0.4}
                max={1}
                step={0.01}
                onValueChange={([q]) => setQuality(q)}
                className="[&_[data-slot=slider-range]]:bg-amber-400 [&_[data-slot=slider-thumb]]:border-amber-300 [&_[data-slot=slider-thumb]]:bg-amber-200"
              />
            </div>
          )}

          {format === 'png' && docBackground === null && (
            <label className="flex items-center justify-between rounded-xl border border-white/8 bg-zinc-950/40 p-3">
              <span className="text-[12px] text-zinc-300">Прозрачный фон</span>
              <Switch checked={transparent} onCheckedChange={setTransparent} />
            </label>
          )}

          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Имя файла"
            className="h-10 border-white/10 bg-zinc-950/60 text-zinc-200"
          />

          <div className="flex gap-2">
            <Button
              onClick={run}
              disabled={busy}
              className="h-11 flex-1 bg-gradient-to-br from-orange-400 to-amber-500 font-semibold text-zinc-950 hover:from-orange-300 hover:to-amber-400"
            >
              {busy ? (
                'Экспорт…'
              ) : canShare ? (
                <>
                  <Share2 className="mr-1.5 h-4 w-4" /> Поделиться
                </>
              ) : (
                'Скачать'
              )}
            </Button>
            <Button
              variant="outline"
              onClick={copyToClipboard}
              className="h-11 border-white/15 bg-transparent text-zinc-200 hover:bg-white/8"
            >
              Копировать
            </Button>
          </div>
        </div>
      </DialogContent>
  );
}

/* ------------------------------- timelapse -------------------------------- */

const TL_FPS = [12, 24, 30] as const;

export function TimelapseDialog() {
  const open = useMixStore((s) => s.dialogTimelapse);
  return (
    <Dialog open={open} onOpenChange={(v) => useMixStore.setState({ dialogTimelapse: v })}>
      {open && <TimelapseDialogBody />}
    </Dialog>
  );
}

function TimelapseDialogBody() {
  const docName = useMixStore((s) => s.docName);
  const recording = useMixStore((s) => s.recording);
  const frames = useMixStore((s) => s.timelapseFrames);
  const [fps, setFps] = useState<number>(24);
  const [progress, setProgress] = useState<number | null>(null);
  const supported = useMemo(() => timelapseSupported(), []);

  const duration = frames / fps;
  const durationLabel =
    duration >= 60
      ? `${Math.floor(duration / 60)} мин ${Math.round(duration % 60)} с`
      : `${duration.toFixed(1)} с`;

  const run = async () => {
    setProgress(0);
    try {
      await exportTimelapse({
        filename: `${docName || 'mix'}-таймлапс`,
        fps,
        onProgress: setProgress,
      });
    } finally {
      setProgress(null);
    }
  };

  return (
    <DialogContent className="max-w-md border-white/10 bg-zinc-900/95 backdrop-blur-xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-zinc-100">
          <Film className="h-5 w-5 text-amber-300" /> Таймлапс процесса
        </DialogTitle>
      </DialogHeader>

      <div className="space-y-4">
        {/* stats */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-white/8 bg-zinc-950/40 p-3 text-center">
            <div className="text-xl font-bold text-zinc-100">{frames}</div>
            <div className="text-[11px] text-zinc-500">кадров записано</div>
          </div>
          <div className="rounded-xl border border-white/8 bg-zinc-950/40 p-3 text-center">
            <div className="text-xl font-bold text-zinc-100">{durationLabel}</div>
            <div className="text-[11px] text-zinc-500">длительность видео</div>
          </div>
        </div>

        {recording && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-[12px] text-red-200">
            <span className="relative flex h-3 w-3 shrink-0 items-center justify-center">
              <span className="absolute h-3 w-3 animate-ping rounded-full bg-red-400/60" />
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            </span>
            Запись ещё идёт — продолжайте рисовать, новые штрихи добавятся в видео.
          </div>
        )}

        {/* fps */}
        <div>
          <div className="pb-1.5 text-[12px] text-zinc-400">Скорость воспроизведения</div>
          <div className="flex gap-1.5">
            {TL_FPS.map((f) => (
              <button
                key={f}
                onClick={() => setFps(f)}
                className={cn(
                  'h-9 flex-1 rounded-lg border text-[12px] font-medium transition',
                  fps === f
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                    : 'border-white/10 bg-zinc-950/40 text-zinc-300 hover:border-white/25'
                )}
              >
                {f} fps
              </button>
            ))}
          </div>
          <p className="pt-1.5 text-[11px] leading-snug text-zinc-500">
            Чем выше fps, тем быстрее прокрутится процесс. Долгие записи автоматически ускоряют начало.
          </p>
        </div>

        {/* progress */}
        {progress !== null && (
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-400 to-amber-400 transition-all"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <div className="pt-1.5 text-center text-[11px] text-zinc-500">
              Рендер видео… {Math.round(progress * 100)}%
            </div>
          </div>
        )}

        {!supported && (
          <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-[12px] text-red-200">
            Этот браузер не поддерживает запись видео (MediaRecorder). Обновите Safari или Chrome.
          </div>
        )}

        {frames < 2 && (
          <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2.5 text-[12px] text-amber-200">
            Пока записан всего {frames} кадр — нарисуйте ещё пару штрихов с включённой записью.
          </div>
        )}

        {/* actions */}
        <div className="flex gap-2">
          <Button
            onClick={run}
            disabled={frames < 2 || !supported || progress !== null}
            className="h-11 flex-1 bg-gradient-to-br from-orange-400 to-amber-500 font-semibold text-zinc-950 hover:from-orange-300 hover:to-amber-400"
          >
            {progress !== null ? 'Рендер…' : (
              <>
                <Share2 className="mr-1.5 h-4 w-4" /> Сохранить видео
              </>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={clearTimelapse}
            disabled={frames === 0 || progress !== null}
            className="h-11 border-red-500/30 bg-transparent text-red-300 hover:bg-red-500/10"
          >
            <Trash2 className="mr-1.5 h-4 w-4" /> Очистить
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

/* -------------------------------- settings ------------------------------- */

export function SettingsDialog() {
  const open = useMixStore((s) => s.dialogSettings);
  const settings = useMixStore((s) => s.settings);

  const update = (patch: Partial<typeof settings>) => {
    useMixStore.setState({ settings: { ...settings, ...patch } });
    import('@/lib/store').then(({ persistAux }) => persistAux(useMixStore.getState()));
  };

  const gammaLabel =
    settings.pressureGamma === 0.6 ? 'Мягкая' : settings.pressureGamma === 1 ? 'Линейная' : 'Жёсткая';

  return (
    <Dialog open={open} onOpenChange={(v) => useMixStore.setState({ dialogSettings: v })}>
      <DialogContent className="max-w-md border-white/10 bg-zinc-900/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">Настройки</DialogTitle>
        </DialogHeader>

        <div className="space-y-1">
          <label className="flex items-center justify-between rounded-xl px-1 py-2.5">
            <span className="text-[13px] text-zinc-200">Рисовать пальцем</span>
            <Switch
              checked={settings.drawWithFinger}
              onCheckedChange={(v) => update({ drawWithFinger: v })}
            />
          </label>
          <p className="px-1 pb-1 text-[11px] leading-snug text-zinc-500">
            Выключите, если рисуете Apple Pencil — касания пальцев будут управлять жестами.
          </p>

          <div className="flex items-center justify-between rounded-xl px-1 py-2.5">
            <span className="text-[13px] text-zinc-200">Кривая давления</span>
            <div className="flex gap-1">
              {[
                { v: 0.6, l: 'Мягкая' },
                { v: 1, l: 'Линейная' },
                { v: 1.7, l: 'Жёсткая' },
              ].map((g) => (
                <button
                  key={g.v}
                  onClick={() => update({ pressureGamma: g.v })}
                  className={cn(
                    'h-8 rounded-lg px-3 text-[12px] font-medium transition',
                    settings.pressureGamma === g.v
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'text-zinc-400 hover:bg-white/8 hover:text-zinc-200'
                  )}
                >
                  {g.l}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between rounded-xl px-1 py-2.5">
            <span className="text-[13px] text-zinc-200">Для левши (зеркалить панели)</span>
            <Switch checked={settings.leftHanded} onCheckedChange={(v) => update({ leftHanded: v })} />
          </label>

          <label className="flex items-center justify-between rounded-xl px-1 py-2.5">
            <span className="text-[13px] text-zinc-200">Курсор-кольцо кисти</span>
            <Switch checked={settings.showCursor} onCheckedChange={(v) => update({ showCursor: v })} />
          </label>
        </div>

        <div className="rounded-xl border border-white/8 bg-zinc-950/40 p-3">
          <div className="flex items-center gap-2 pb-2 text-[13px] font-semibold text-zinc-200">
            <Smartphone className="h-4 w-4 text-amber-300" /> Установка на iPad
          </div>
          <ol className="list-inside list-decimal space-y-1 text-[11.5px] leading-relaxed text-zinc-400">
            <li>Откройте MIX в Safari</li>
            <li>Нажмите «Поделиться» (квадрат со стрелкой)</li>
            <li>«На экран “Домой”» → «Добавить»</li>
          </ol>
          <p className="pt-2 text-[11px] text-zinc-500">
            После установки MIX работает офлайн и в полноэкранном режиме.
          </p>
        </div>

        <div className="rounded-xl border border-white/8 bg-zinc-950/40 p-3">
          <div className="pb-2 text-[13px] font-semibold text-zinc-200">Жесты</div>
          <ul className="space-y-1 text-[11.5px] leading-relaxed text-zinc-400">
            <li>Два пальца — перемещение и масштаб холста</li>
            <li>Поворот двумя пальцами — вращение холста</li>
            <li>Тап двумя пальцами — отмена, тремя — повтор</li>
            <li>Дабл-тап двумя пальцами — вписать холст</li>
            <li>Долгое нажатие пером — пипетка цвета</li>
          </ul>
        </div>

        <Button
          variant="outline"
          onClick={async () => {
            const { wipeAll } = await import('@/lib/idb');
            await wipeAll();
            localStorage.removeItem('mix.lastProject');
            toast.success('Локальные данные очищены');
          }}
          className="w-full border-rose-400/30 bg-transparent text-rose-300 hover:bg-rose-400/10"
        >
          <Trash2 className="mr-1.5 h-4 w-4" /> Очистить все данные и галерею
        </Button>
        <p className="sr-only">Текущая кривая: {gammaLabel}</p>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------- text tool ------------------------------ */

const FONTS = [
  { id: 'system-ui, -apple-system, sans-serif', label: 'Системный' },
  { id: 'Georgia, serif', label: 'Georgia' },
  { id: '"Times New Roman", serif', label: 'Times' },
  { id: '"Courier New", monospace', label: 'Courier' },
  { id: '"Arial Black", sans-serif', label: 'Arial Black' },
  { id: 'cursive', label: 'Курсивный' },
];

export function TextDialog() {
  const pos = useMixStore((s) => s.textToolPos);
  return (
    <Dialog
      open={pos !== null}
      onOpenChange={(v) => {
        if (!v) useMixStore.setState({ textToolPos: null });
      }}
    >
      <DialogContent className="max-w-md border-white/10 bg-zinc-900/95 backdrop-blur-xl">
        {pos && <TextDialogInner key={`${pos.x}-${pos.y}`} pos={pos} />}
      </DialogContent>
    </Dialog>
  );
}

function TextDialogInner({ pos }: { pos: { x: number; y: number } }) {
  const color = useMixStore((s) => s.color);
  const [text, setText] = useState('');
  const [font, setFont] = useState(FONTS[0].id);
  const [sizePx, setSizePx] = useState(72);
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);

  const apply = () => {
    if (!text.trim()) {
      useMixStore.setState({ textToolPos: null });
      return;
    }
    engine.placeText({
      x: pos.x,
      y: pos.y,
      text,
      font,
      sizePx,
      color: hsvToCss(color.h, color.s, color.v),
      bold,
      italic,
    });
    useMixStore.setState({ textToolPos: null });
    toast.success('Текст добавлен');
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-zinc-100">Текст</DialogTitle>
      </DialogHeader>
        <textarea
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Введите текст…"
          rows={3}
          className="w-full resize-none rounded-xl border border-white/10 bg-zinc-950/60 p-3 text-[14px] text-zinc-100 outline-none placeholder:text-zinc-600 focus:ring-1 focus:ring-amber-400/50"
          style={{ fontFamily: font, fontWeight: bold ? 700 : 400, fontStyle: italic ? 'italic' : 'normal' }}
        />
        <div className="flex flex-wrap items-center gap-2">
          {FONTS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFont(f.id)}
              style={{ fontFamily: f.id }}
              className={cn(
                'h-8 rounded-lg border px-2.5 text-[12px] transition',
                font === f.id
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-zinc-950/40 text-zinc-300 hover:border-white/25'
              )}
            >
              {f.label}
            </button>
          ))}
          <button
            onClick={() => setBold(!bold)}
            className={cn(
              'h-8 w-8 rounded-lg border text-[13px] font-bold transition',
              bold ? 'border-amber-400/50 bg-amber-400/15 text-amber-200' : 'border-white/10 bg-zinc-950/40 text-zinc-300'
            )}
            aria-label="Жирный"
          >
            Ж
          </button>
          <button
            onClick={() => setItalic(!italic)}
            className={cn(
              'h-8 w-8 rounded-lg border text-[13px] italic transition',
              italic ? 'border-amber-400/50 bg-amber-400/15 text-amber-200' : 'border-white/10 bg-zinc-950/40 text-zinc-300'
            )}
            aria-label="Курсив"
          >
            К
          </button>
        </div>
        <div>
          <div className="flex items-center justify-between pb-1.5">
            <span className="text-[12px] text-zinc-400">Размер</span>
            <span className="font-mono text-[11px] text-zinc-500">{sizePx} px</span>
          </div>
          <Slider
            value={[sizePx]}
            min={12}
            max={400}
            step={2}
            onValueChange={([v]) => setSizePx(v)}
            className="[&_[data-slot=slider-range]]:bg-amber-400 [&_[data-slot=slider-thumb]]:border-amber-300 [&_[data-slot=slider-thumb]]:bg-amber-200"
          />
        </div>
        <Button
          onClick={apply}
          className="bg-gradient-to-br from-orange-400 to-amber-500 font-semibold text-zinc-950 hover:from-orange-300 hover:to-amber-400"
        >
          <CheckCircle2 className="mr-1.5 h-4 w-4" /> Добавить на слой
        </Button>
    </>
  );
}

/* ---------------------------- tool options popover ----------------------- */

export function ToolOptions() {
  const tool = useMixStore((s) => s.tool);
  const shapeKind = useMixStore((s) => s.shapeKind);
  const shapeFill = useMixStore((s) => s.shapeFill);
  const shapeConstrain = useMixStore((s) => s.shapeConstrain);
  const fillTolerance = useMixStore((s) => s.fillTolerance);
  const fillContiguous = useMixStore((s) => s.fillContiguous);
  const fillSampleAll = useMixStore((s) => s.fillSampleAll);
  const smudgeStrength = useMixStore((s) => s.smudgeStrength);
  const leftHanded = useMixStore((s) => s.settings.leftHanded);

  if (tool !== 'shape' && tool !== 'fill' && tool !== 'smudge') return null;

  return (
    <div
      className={cn(
        'pointer-events-auto absolute top-2 z-20 rounded-2xl border border-white/10 bg-zinc-900/90 p-2.5 shadow-2xl backdrop-blur-xl',
        leftHanded ? 'left-14' : 'left-1/2 -translate-x-1/2'
      )}
    >
      {tool === 'shape' && (
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'line', label: 'Линия' },
              { id: 'rect', label: 'Прямоуг.' },
              { id: 'ellipse', label: 'Овал' },
            ] as const
          ).map((k) => (
            <button
              key={k.id}
              onClick={() => useMixStore.setState({ shapeKind: k.id })}
              className={cn(
                'h-8 rounded-lg px-3 text-[12px] font-medium transition',
                shapeKind === k.id ? 'bg-amber-400/20 text-amber-200' : 'text-zinc-400 hover:bg-white/8 hover:text-zinc-200'
              )}
            >
              {k.label}
            </button>
          ))}
          <div className="mx-1 h-5 w-px bg-white/10" />
          <button
            onClick={() => useMixStore.setState({ shapeFill: !shapeFill })}
            className={cn(
              'h-8 rounded-lg px-3 text-[12px] font-medium transition',
              shapeFill ? 'bg-amber-400/20 text-amber-200' : 'text-zinc-400 hover:bg-white/8 hover:text-zinc-200'
            )}
          >
            Заливка
          </button>
          <button
            onClick={() => useMixStore.setState({ shapeConstrain: !shapeConstrain })}
            className={cn(
              'h-8 rounded-lg px-3 text-[12px] font-medium transition',
              shapeConstrain ? 'bg-amber-400/20 text-amber-200' : 'text-zinc-400 hover:bg-white/8 hover:text-zinc-200'
            )}
          >
            Ровно
          </button>
        </div>
      )}
      {tool === 'fill' && (
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-400">Допуск</span>
            <Slider
              value={[fillTolerance]}
              min={0}
              max={120}
              step={2}
              onValueChange={([v]) => useMixStore.setState({ fillTolerance: v })}
              className="w-28 [&_[data-slot=slider-range]]:bg-amber-400 [&_[data-slot=slider-thumb]]:border-amber-300 [&_[data-slot=slider-thumb]]:bg-amber-200 [&_[data-slot=slider-thumb]]:size-3.5"
            />
            <span className="w-7 font-mono text-[11px] text-zinc-500">{fillTolerance}</span>
          </div>
          <button
            onClick={() => useMixStore.setState({ fillContiguous: !fillContiguous })}
            className={cn(
              'h-8 rounded-lg px-2.5 text-[11px] font-medium transition',
              fillContiguous ? 'bg-amber-400/20 text-amber-200' : 'text-zinc-400 hover:bg-white/8'
            )}
          >
            Смежные
          </button>
          <button
            onClick={() => useMixStore.setState({ fillSampleAll: !fillSampleAll })}
            className={cn(
              'h-8 rounded-lg px-2.5 text-[11px] font-medium transition',
              fillSampleAll ? 'bg-amber-400/20 text-amber-200' : 'text-zinc-400 hover:bg-white/8'
            )}
          >
            Все слои
          </button>
        </div>
      )}
      {tool === 'smudge' && (
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-zinc-400">Сила</span>
          <Slider
            value={[smudgeStrength]}
            min={0.05}
            max={1}
            step={0.05}
            onValueChange={([v]) => useMixStore.setState({ smudgeStrength: v })}
            className="w-36 [&_[data-slot=slider-range]]:bg-amber-400 [&_[data-slot=slider-thumb]]:border-amber-300 [&_[data-slot=slider-thumb]]:bg-amber-200 [&_[data-slot=slider-thumb]]:size-3.5"
          />
          <span className="w-9 font-mono text-[11px] text-zinc-500">{Math.round(smudgeStrength * 100)}%</span>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ hidden import ---------------------------- */

export function HiddenFileImport() {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const handler = () => inputRef.current?.click();
    window.addEventListener('mix:import-image', handler);
    return () => window.removeEventListener('mix:import-image', handler);
  }, []);
  return (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      className="hidden"
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) importImage(f);
        e.target.value = '';
      }}
    />
  );
}

/* ------------------------------ coach marks ------------------------------ */

export function CoachMarks() {
  // client-only render (MixApp renders after mount), so lazy init is hydration-safe
  const [visible, setVisible] = useState(
    () => typeof window !== 'undefined' && !localStorage.getItem('mix.coachSeen')
  );

  if (!visible) return null;

  const close = () => {
    localStorage.setItem('mix.coachSeen', '1');
    setVisible(false);
  };

  return (
    <div className="absolute inset-x-0 bottom-3 z-30 mx-auto w-[92%] max-w-md rounded-2xl border border-white/10 bg-zinc-900/92 p-4 shadow-2xl backdrop-blur-xl">
      <div className="pb-2 text-[13px] font-semibold text-zinc-100">Быстрый старт</div>
      <ul className="space-y-1 text-[11.5px] leading-relaxed text-zinc-400">
        <li>Рисуйте пальцем или Apple Pencil — кисть чувствует нажим и наклон</li>
        <li>Два пальца: масштаб и перемещение · поворот двумя пальцами вращает холст</li>
        <li>Тап двумя пальцами — отмена, тремя — повтор</li>
        <li>Долгое нажатие пером — пипетка цвета</li>
        <li>Кнопка со звёздочкой слева открывает быстрое меню</li>
      </ul>
      <button
        onClick={close}
        className="mt-3 h-9 w-full rounded-xl bg-amber-400 text-[13px] font-semibold text-zinc-950 transition active:scale-[0.98]"
      >
        Понятно, рисуем!
      </button>
    </div>
  );
}
