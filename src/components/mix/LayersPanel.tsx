'use client';

// MIX — layers panel: list, blend modes, opacity, reorder, quick actions
import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Layers,
  Lock,
  LockOpen,
  Merge,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  FlipHorizontal2,
  FlipVertical2,
  X,
} from 'lucide-react';
import { engine } from '@/lib/drawing/engine';
import { useMixStore } from '@/lib/store';
import { addLayer, clearLayer, duplicateLayer, mergeDown, moveLayer, removeLayer } from '@/lib/ops';
import { BLEND_MODES } from '@/lib/drawing/types';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

function LayerThumb({ layerId }: { layerId: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const version = useMixStore((s) => s.layersVersion);
  useEffect(() => {
    if (ref.current) engine.drawLayerThumb(ref.current, layerId);
  }, [layerId, version]);
  return (
    <canvas
      ref={ref}
      width={48}
      height={36}
      className="h-9 w-12 shrink-0 rounded-md border border-white/12"
    />
  );
}

export function LayersPanel() {
  const open = useMixStore((s) => s.panelLayers);
  const layers = useMixStore((s) => s.layers);
  const activeLayerId = useMixStore((s) => s.activeLayerId);
  const leftHanded = useMixStore((s) => s.settings.leftHanded);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  if (!open) return null;

  const active = layers.find((l) => l.id === activeLayerId);
  const ordered = [...layers].reverse(); // top layer first

  return (
    <div
      className={cn(
        'pointer-events-auto absolute top-2 z-20 flex max-h-[calc(100%-1rem)] w-[264px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/92 shadow-2xl shadow-black/60 backdrop-blur-xl',
        leftHanded ? 'left-14' : 'right-2'
      )}
    >
      <div className="flex items-center justify-between border-b border-white/8 px-3 py-2">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-zinc-200">
          <Layers className="h-4 w-4 text-amber-300/80" /> Слои
          <span className="text-[11px] font-normal text-zinc-500">{layers.length}</span>
        </span>
        <div className="flex items-center gap-0.5">
          <button
            onClick={addLayer}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-amber-300 transition hover:bg-amber-400/15"
            aria-label="Новый слой"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            onClick={() => useMixStore.setState({ panelLayers: false })}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-white"
            aria-label="Закрыть"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* list */}
      <div className="mix-scroll min-h-[80px] flex-1 overflow-y-auto p-1.5">
        {ordered.map((l) => (
          <div key={l.id} className="pb-1">
            <button
              onClick={() => useMixStore.setState({ activeLayerId: l.id })}
              onDoubleClick={() => {
                setRenaming(l.id);
                setRenameValue(l.name);
              }}
              className={cn(
                'flex w-full items-center gap-2 rounded-xl p-1.5 text-left transition active:scale-[0.99]',
                l.id === activeLayerId ? 'bg-amber-400/15 ring-1 ring-amber-400/40' : 'hover:bg-white/6'
              )}
            >
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  engine.setLayerMeta(l.id, { visible: !l.visible });
                }}
                onKeyDown={(e) => e.key === 'Enter' && engine.setLayerMeta(l.id, { visible: !l.visible })}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
                aria-label={l.visible ? 'Скрыть слой' : 'Показать слой'}
              >
                {l.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-zinc-600" />}
              </span>
              <LayerThumb layerId={l.id} />
              <div className="min-w-0 flex-1">
                {renaming === l.id ? (
                  <input
                    autoFocus
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={() => {
                      engine.setLayerMeta(l.id, { name: renameValue || l.name });
                      setRenaming(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        engine.setLayerMeta(l.id, { name: renameValue || l.name });
                        setRenaming(null);
                      }
                    }}
                    className="w-full rounded-md bg-zinc-950/70 px-1.5 py-0.5 text-[12px] text-zinc-100 outline-none ring-1 ring-amber-400/50"
                  />
                ) : (
                  <div className="flex items-center gap-1">
                    <span className="truncate text-[12px] font-medium text-zinc-200">{l.name}</span>
                    {l.locked && <Lock className="h-3 w-3 shrink-0 text-rose-400/80" />}
                    {l.alphaLock && <Sparkles className="h-3 w-3 shrink-0 text-sky-300/80" />}
                  </div>
                )}
                <div className="text-[10px] text-zinc-500">
                  {BLEND_MODES.find((b) => b.value === l.blend)?.label} · {Math.round(l.opacity * 100)}%
                </div>
              </div>
            </button>

            {/* expanded controls for active layer */}
            {l.id === activeLayerId && (
              <div className="mx-1 mt-1 space-y-2 rounded-xl border border-white/8 bg-zinc-950/50 p-2.5">
                <div className="flex items-center gap-2">
                  <span className="w-[52px] text-[10px] font-medium uppercase tracking-wide text-zinc-500">
                    Прозр.
                  </span>
                  <Slider
                    value={[l.opacity]}
                    min={0}
                    max={1}
                    step={0.01}
                    onValueChange={([v]) => engine.setLayerMeta(l.id, { opacity: v })}
                    className="flex-1 [&_[data-slot=slider-range]]:bg-amber-400 [&_[data-slot=slider-thumb]]:border-amber-300 [&_[data-slot=slider-thumb]]:bg-amber-200 [&_[data-slot=slider-thumb]]:size-3.5"
                  />
                  <span className="w-8 text-right font-mono text-[10px] text-zinc-400">
                    {Math.round(l.opacity * 100)}
                  </span>
                </div>
                <Select
                  value={l.blend}
                  onValueChange={(v) => engine.setLayerMeta(l.id, { blend: v as typeof l.blend })}
                >
                  <SelectTrigger className="h-8 border-white/10 bg-zinc-950/60 text-[12px] text-zinc-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-64 border-white/10 bg-zinc-900/95 backdrop-blur-xl">
                    {BLEND_MODES.map((b) => (
                      <SelectItem key={b.value} value={b.value} className="text-[12px]">
                        {b.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="grid grid-cols-4 gap-1">
                  <button
                    onClick={() => engine.setLayerMeta(l.id, { locked: !l.locked })}
                    className={cn(
                      'flex h-8 items-center justify-center rounded-lg transition',
                      l.locked ? 'bg-rose-400/20 text-rose-300' : 'text-zinc-400 hover:bg-white/8 hover:text-white'
                    )}
                    aria-label="Блокировка слоя"
                    title="Блокировка"
                  >
                    {l.locked ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => engine.setLayerMeta(l.id, { alphaLock: !l.alphaLock })}
                    className={cn(
                      'flex h-8 items-center justify-center rounded-lg transition',
                      l.alphaLock ? 'bg-sky-400/20 text-sky-300' : 'text-zinc-400 hover:bg-white/8 hover:text-white'
                    )}
                    aria-label="Альфа-замок"
                    title="Альфа-замок (рисовать только по пикселям)"
                  >
                    <Sparkles className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => moveLayer(l.id, 1)}
                    className="flex h-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-white"
                    aria-label="Слой выше"
                    title="Выше"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => moveLayer(l.id, -1)}
                    className="flex h-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-white"
                    aria-label="Слой ниже"
                    title="Ниже"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => duplicateLayer(l.id)}
                    className="flex h-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-white"
                    aria-label="Дублировать слой"
                    title="Дублировать"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => mergeDown(l.id)}
                    className="flex h-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-white"
                    aria-label="Объединить с нижним"
                    title="Объединить с нижним"
                  >
                    <Merge className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => engine.flipLayer(l.id, true)}
                    className="flex h-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-white"
                    aria-label="Отразить по горизонтали"
                    title="Отразить горизонтально"
                  >
                    <FlipHorizontal2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => engine.flipLayer(l.id, false)}
                    className="flex h-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-white"
                    aria-label="Отразить по вертикали"
                    title="Отразить вертикально"
                  >
                    <FlipVertical2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => clearLayer(l.id)}
                    className="flex h-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-white"
                    aria-label="Очистить слой"
                    title="Очистить"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => removeLayer(l.id)}
                    className="col-span-3 flex h-8 items-center justify-center gap-1.5 rounded-lg text-rose-300/90 transition hover:bg-rose-400/10 hover:text-rose-200"
                    aria-label="Удалить слой"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="text-[11px] font-medium">Удалить слой</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {active && layers.length === 1 && (
        <div className="border-t border-white/8 px-3 py-2 text-[10.5px] leading-snug text-zinc-500">
          Совет: дублируйте слой перед смелыми правками — так легче вернуться.
        </div>
      )}
    </div>
  );
}
