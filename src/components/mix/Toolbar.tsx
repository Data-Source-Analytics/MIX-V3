'use client';

// MIX — left floating tool dock + Procreate-style side sliders
import { useRef, useState } from 'react';
import {
  Brush,
  Droplets,
  Eraser,
  Move,
  PaintBucket,
  Paintbrush,
  Pipette,
  Shapes,
  Sparkles,
  Type,
} from 'lucide-react';
import { useMixStore } from '@/lib/store';
import { setTool } from '@/lib/ops';
import { engine } from '@/lib/drawing/engine';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { Tool } from '@/lib/drawing/types';

const TOOLS: { id: Tool; icon: typeof Brush; label: string }[] = [
  { id: 'brush', icon: Paintbrush, label: 'Кисть' },
  { id: 'eraser', icon: Eraser, label: 'Ластик' },
  { id: 'smudge', icon: Droplets, label: 'Растушёвка' },
  { id: 'fill', icon: PaintBucket, label: 'Заливка' },
  { id: 'shape', icon: Shapes, label: 'Фигуры' },
  { id: 'eyedropper', icon: Pipette, label: 'Пипетка' },
  { id: 'text', icon: Type, label: 'Текст' },
  { id: 'transform', icon: Move, label: 'Переместить слой' },
];

export function Toolbar() {
  const tool = useMixStore((s) => s.tool);
  const leftHanded = useMixStore((s) => s.settings.leftHanded);

  return (
    <div
      className={cn(
        'pointer-events-auto absolute top-1/2 z-20 -translate-y-1/2',
        leftHanded ? 'right-2' : 'left-14 sm:left-16'
      )}
    >
      <div className="flex flex-col gap-1 rounded-2xl border border-white/10 bg-zinc-900/80 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl">
        {TOOLS.map((t) => (
          <Tooltip key={t.id}>
            <TooltipTrigger asChild>
              <button
                onClick={() => setTool(t.id)}
                aria-label={t.label}
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-xl transition-all active:scale-95',
                  tool === t.id
                    ? 'bg-gradient-to-br from-amber-300 via-orange-400 to-rose-400 text-zinc-950 shadow-lg shadow-orange-500/35'
                    : 'text-zinc-400 hover:bg-white/8 hover:text-zinc-100'
                )}
              >
                <t.icon className="h-[19px] w-[19px]" />
              </button>
            </TooltipTrigger>
            <TooltipContent side={leftHanded ? 'left' : 'right'}>{t.label}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}

/* --------------------------- side sliders (Procreate) ------------------- */

export function SideSliders() {
  const size = useMixStore((s) => s.size);
  const opacity = useMixStore((s) => s.opacity);
  const leftHanded = useMixStore((s) => s.settings.leftHanded);
  const [dragging, setDragging] = useState<'size' | 'opacity' | null>(null);

  const pos = leftHanded ? 'right-2' : 'left-2';

  const apply = (kind: 'size' | 'opacity', clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const t = 1 - (clientY - rect.top) / rect.height;
    const v = Math.max(0, Math.min(1, t));
    if (kind === 'size') {
      // logarithmic size mapping 1..400
      const s = Math.round(Math.pow(400, v));
      useMixStore.setState({ size: s });
    } else {
      useMixStore.setState({ opacity: Math.round(v * 100) / 100 });
    }
  };

  const onDown = (kind: 'size' | 'opacity') => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    setDragging(kind);
    apply(kind, e.clientY, el);
  };
  const onMove = (kind: 'size' | 'opacity') => (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    apply(kind, e.clientY, e.currentTarget);
  };

  const sizeT = Math.log(size) / Math.log(400);

  return (
    <div className={cn('pointer-events-auto absolute top-1/2 z-20 -translate-y-1/2', pos)}>
      <div className="flex flex-col items-center gap-3">
        {/* size slider */}
        <div
          className="group relative h-40 w-9 cursor-pointer touch-none select-none rounded-full border border-white/10 bg-zinc-900/80 shadow-xl backdrop-blur-xl sm:h-56"
          onPointerDown={onDown('size')}
          onPointerMove={onMove('size')}
          onPointerUp={() => setDragging(null)}
          onPointerCancel={() => setDragging(null)}
          onDoubleClick={() => useMixStore.setState({ size: 16 })}
          role="slider"
          aria-label="Размер кисти"
          aria-valuenow={size}
        >
          <div
            className="absolute bottom-0 left-0 right-0 rounded-full bg-gradient-to-t from-amber-500/40 to-amber-300/60"
            style={{ height: `${sizeT * 100}%` }}
          />
          <div
            className="absolute left-1/2 h-2 w-7 -translate-x-1/2 rounded-full bg-amber-300 shadow-md shadow-amber-500/40"
            style={{ bottom: `calc(${sizeT * 100}% - 4px)` }}
          />
          {dragging === 'size' && (
            <div className="absolute -right-2 top-1/2 translate-x-full -translate-y-1/2 whitespace-nowrap rounded-lg bg-zinc-800 px-2 py-1 text-xs font-semibold text-amber-200 shadow-lg">
              {size} px
            </div>
          )}
        </div>

        {/* modify / quick menu button */}
        <button
          onClick={() => useMixStore.setState((s) => ({ quickMenuOpen: !s.quickMenuOpen }))}
          aria-label="Быстрое меню"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-zinc-800/90 text-amber-300 shadow-lg transition active:scale-95 hover:bg-zinc-700/90"
        >
          <Sparkles className="h-4 w-4" />
        </button>

        {/* opacity slider */}
        <div
          className="group relative h-40 w-9 cursor-pointer touch-none select-none rounded-full border border-white/10 bg-zinc-900/80 shadow-xl backdrop-blur-xl sm:h-56"
          onPointerDown={onDown('opacity')}
          onPointerMove={onMove('opacity')}
          onPointerUp={() => setDragging(null)}
          onPointerCancel={() => setDragging(null)}
          onDoubleClick={() => useMixStore.setState({ opacity: 1 })}
          role="slider"
          aria-label="Непрозрачность кисти"
          aria-valuenow={Math.round(opacity * 100)}
        >
          <div
            className="absolute bottom-0 left-0 right-0 rounded-full bg-gradient-to-t from-white/25 to-white/50"
            style={{ height: `${opacity * 100}%` }}
          />
          <div
            className="absolute left-1/2 h-2 w-7 -translate-x-1/2 rounded-full bg-zinc-100 shadow-md"
            style={{ bottom: `calc(${opacity * 100}% - 4px)` }}
          />
          {dragging === 'opacity' && (
            <div className="absolute -right-2 top-1/2 translate-x-full -translate-y-1/2 whitespace-nowrap rounded-lg bg-zinc-800 px-2 py-1 text-xs font-semibold text-zinc-100 shadow-lg">
              {Math.round(opacity * 100)}%
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
