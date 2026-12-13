'use client';

// MIX — brush library panel + brush editor (Brush Studio lite)
import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Pencil, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { BRUSH_PRESETS, findPreset, renderBrushPreview } from '@/lib/drawing/brushes';
import { useMixStore } from '@/lib/store';
import { saveBrushCopy, selectBrush, deleteCustomBrush } from '@/lib/ops';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { BrushPreset } from '@/lib/drawing/types';

function BrushPreview({ brush }: { brush: BrushPreset }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const color = useMixStore((s) => s.color);
  useEffect(() => {
    if (ref.current) renderBrushPreview(ref.current, brush.params, color, 0.6);
  }, [brush, color]);
  return <canvas ref={ref} width={132} height={40} className="h-10 w-[132px] rounded-md" />;
}

const EDITOR_FIELDS: { key: keyof BrushPreset['params']; label: string; min: number; max: number; step: number; unit?: string }[] = [
  { key: 'opacity', label: 'Непрозрачность', min: 0.05, max: 1, step: 0.01 },
  { key: 'flow', label: 'Поток', min: 0.02, max: 1, step: 0.01 },
  { key: 'hardness', label: 'Жёсткость', min: 0, max: 1, step: 0.01 },
  { key: 'spacing', label: 'Интервал', min: 0.02, max: 0.6, step: 0.01 },
  { key: 'jitter', label: 'Дрожание', min: 0, max: 12, step: 0.5 },
  { key: 'scatter', label: 'Разброс', min: 0, max: 1.5, step: 0.05 },
  { key: 'streamline', label: 'Стабилизация', min: 0, max: 0.95, step: 0.05 },
  { key: 'pressureSize', label: 'Давление: размер', min: 0, max: 1, step: 0.05 },
  { key: 'pressureOpacity', label: 'Давление: плотность', min: 0, max: 1, step: 0.05 },
  { key: 'velocityWidth', label: 'Скорость: тоньше', min: 0, max: 1, step: 0.05 },
  { key: 'grainDensity', label: 'Плотность зерна', min: 0.1, max: 2, step: 0.1 },
  { key: 'grainSize', label: 'Размер зерна', min: 0.01, max: 0.2, step: 0.005 },
  { key: 'grow', label: 'Растекание', min: 0, max: 1, step: 0.05 },
];

export function BrushPanel() {
  const open = useMixStore((s) => s.panelBrushes);
  const brushId = useMixStore((s) => s.brushId);
  const customBrushes = useMixStore((s) => s.customBrushes);
  const override = useMixStore((s) => s.brushOverride);
  const color = useMixStore((s) => s.color);
  const leftHanded = useMixStore((s) => s.settings.leftHanded);
  const [tab, setTab] = useState<'brushes' | 'erasers'>('brushes');
  const [editing, setEditing] = useState(false);
  const [copyName, setCopyName] = useState('');

  const current = useMemo(
    () => findPreset(brushId, customBrushes) ?? BRUSH_PRESETS[0],
    [brushId, customBrushes]
  );
  const effective = useMemo(
    () => ({ ...current.params, ...(override ?? {}) }),
    [current, override]
  );

  const groups = useMemo(() => {
    const all = [...customBrushes, ...BRUSH_PRESETS];
    const filtered = all.filter((b) => (tab === 'erasers' ? b.category === 'Ластики' : b.category !== 'Ластики'));
    const map = new Map<string, BrushPreset[]>();
    for (const b of filtered) {
      if (!map.has(b.category)) map.set(b.category, []);
      map.get(b.category)!.push(b);
    }
    return [...map.entries()];
  }, [customBrushes, tab]);

  if (!open) return null;

  const setParam = (key: keyof BrushPreset['params'], value: number | boolean) => {
    useMixStore.setState({
      brushOverride: { ...(override ?? {}), [key]: value } as Partial<BrushPreset['params']>,
    });
  };

  return (
    <div
      className={cn(
        'pointer-events-auto absolute top-1/2 z-20 flex max-h-[78vh] w-[248px] -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/92 shadow-2xl shadow-black/60 backdrop-blur-xl',
        leftHanded ? 'right-[7.25rem]' : 'left-[7.25rem]'
      )}
    >
      <div className="flex items-center justify-between border-b border-white/8 px-3 py-2">
        <div className="flex gap-1">
          <button
            onClick={() => setTab('brushes')}
            className={cn(
              'rounded-lg px-2.5 py-1 text-[12px] font-semibold transition',
              tab === 'brushes' ? 'bg-amber-400/20 text-amber-200' : 'text-zinc-400 hover:text-zinc-200'
            )}
          >
            Кисти
          </button>
          <button
            onClick={() => setTab('erasers')}
            className={cn(
              'rounded-lg px-2.5 py-1 text-[12px] font-semibold transition',
              tab === 'erasers' ? 'bg-amber-400/20 text-amber-200' : 'text-zinc-400 hover:text-zinc-200'
            )}
          >
            Ластики
          </button>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            onClick={() => setEditing(!editing)}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-lg transition',
              editing ? 'bg-amber-400/20 text-amber-200' : 'text-zinc-400 hover:bg-white/8 hover:text-white'
            )}
            aria-label="Редактор кисти"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => useMixStore.setState({ panelBrushes: false })}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-white"
            aria-label="Закрыть"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* current brush preview */}
      <div className="flex items-center gap-2 border-b border-white/8 px-3 py-2">
        <BrushPreview brush={{ ...current, params: effective }} />
        <div className="min-w-0">
          <div className="truncate text-[12px] font-semibold text-zinc-100">{current.name}</div>
          <div className="text-[10px] text-zinc-500">{current.category}</div>
        </div>
      </div>

      {editing ? (
        <div className="mix-scroll flex-1 space-y-3 overflow-y-auto p-3">
          <div className="text-[11px] leading-relaxed text-zinc-500">
            Настройки применяются к текущей кисти. Сохраните копию, чтобы не потерять изменения.
          </div>
          {EDITOR_FIELDS.map((f) => (
            <div key={f.key}>
              <div className="flex items-center justify-between pb-1">
                <span className="text-[11px] text-zinc-400">{f.label}</span>
                <span className="font-mono text-[10px] text-zinc-500">
                  {f.key === 'opacity' || f.key === 'flow' || f.key === 'hardness'
                    ? Math.round(effective[f.key] * 100) + '%'
                    : Math.round((effective[f.key] as number) * 100) / 100}
                </span>
              </div>
              <Slider
                value={[effective[f.key] as number]}
                min={f.min}
                max={f.max}
                step={f.step}
                onValueChange={([v]) => setParam(f.key, v)}
                className=" [&_[data-slot=slider-range]]:bg-amber-400 [&_[data-slot=slider-thumb]]:border-amber-300 [&_[data-slot=slider-thumb]]:bg-amber-200"
              />
            </div>
          ))}
          <div className="flex items-center justify-between rounded-xl border border-white/8 bg-zinc-950/40 p-2.5">
            <label className="flex items-center gap-2 text-[11px] text-zinc-300">
              <input
                type="checkbox"
                checked={effective.multiply}
                onChange={(e) => setParam('multiply', e.target.checked ? 1 : 0)}
                className="h-4 w-4 accent-amber-400"
              />
              Мокрое смешивание (multiply)
            </label>
          </div>
          <div className="space-y-2 pt-1">
            <div className="flex gap-2">
              <Input
                value={copyName}
                onChange={(e) => setCopyName(e.target.value)}
                placeholder="Имя копии кисти"
                className="h-8 border-white/10 bg-zinc-950/60 text-[12px] text-zinc-200"
              />
              <Button
                size="sm"
                onClick={() => {
                  saveBrushCopy(copyName || `${current.name} ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`);
                  setCopyName('');
                }}
                className="h-8 shrink-0 gap-1 bg-amber-400 text-zinc-950 hover:bg-amber-300"
              >
                <Save className="h-3.5 w-3.5" /> Сохранить
              </Button>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => useMixStore.setState({ brushOverride: null })}
                className="h-8 flex-1 gap-1 border-white/15 bg-transparent text-zinc-300 hover:bg-white/8"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Сбросить
              </Button>
              {current.custom && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => deleteCustomBrush(current.id)}
                  className="h-8 flex-1 gap-1 border-rose-400/30 bg-transparent text-rose-300 hover:bg-rose-400/10"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Удалить
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mix-scroll flex-1 overflow-y-auto p-2">
          {groups.map(([category, brushes]) => (
            <div key={category} className="pb-2">
              <div className="px-1.5 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {category}
              </div>
              <div className="grid grid-cols-1 gap-1">
                {brushes.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => selectBrush(b.id)}
                    className={cn(
                      'flex items-center gap-2 rounded-xl p-1.5 text-left transition active:scale-[0.98]',
                      brushId === b.id
                        ? 'bg-amber-400/15 ring-1 ring-amber-400/40'
                        : 'hover:bg-white/6'
                    )}
                  >
                    <BrushPreview brush={b} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px] font-medium text-zinc-200">{b.name}</div>
                    </div>
                    {b.custom && <Copy className="h-3 w-3 shrink-0 text-amber-300/60" />}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
