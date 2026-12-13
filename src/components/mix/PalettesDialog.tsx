'use client';

// MIX — библиотека палитр в духе Вада Сандзо («A Dictionary of Color Combinations»).
// Поиск, категории, избранное; тап по цвету — рисовать этим цветом,
// «в панель» — загрузить палитру в панель цвета.
import { useMemo, useState } from 'react';
import { Heart, Palette as PaletteIcon, Search, Shuffle, UploadCloud } from 'lucide-react';
import { useMixStore } from '@/lib/store';
import { hexToHsv } from '@/lib/drawing/color';
import {
  PALETTES,
  PALETTE_CATEGORIES,
  colorHex,
  colorLabel,
  type Palette,
  type PaletteCategory,
} from '@/lib/drawing/palettes';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const FAV_KEY = 'mix.favPalettes';

function loadFavs(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    return new Set(JSON.parse(localStorage.getItem(FAV_KEY) || '[]') as string[]);
  } catch {
    return new Set();
  }
}

/** Текст на цветном фоне: белый или чёрный — по яркости */
function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return lum > 0.6 ? '#1c1917' : '#ffffff';
}

function PaletteCard({
  palette,
  fav,
  onToggleFav,
  onPickColor,
  onLoadToPanel,
}: {
  palette: Palette;
  fav: boolean;
  onToggleFav: () => void;
  onPickColor: (hex: string) => void;
  onLoadToPanel: () => void;
}) {
  return (
    <div className="group overflow-hidden rounded-xl border border-white/10 bg-zinc-950/50 transition hover:border-amber-400/30">
      {/* полоса цветов — как цветные чипы в книге Вада */}
      <div className="flex h-24">
        {palette.colors.map((key) => {
          const hex = colorHex(key);
          return (
            <button
              key={key}
              onClick={() => onPickColor(hex)}
              className="relative flex-1 cursor-pointer transition-[flex] duration-200 hover:flex-[1.6]"
              style={{ backgroundColor: hex }}
              title={colorLabel(key)}
              aria-label={`Цвет ${colorLabel(key)}`}
            >
              <span
                className="absolute bottom-1 left-1 hidden font-mono text-[9px] font-semibold uppercase opacity-0 transition-opacity group-hover:opacity-80 sm:block"
                style={{ color: readableOn(hex) }}
              >
                {hex}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1 px-2.5 py-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold text-zinc-100">{palette.name}</div>
          <div className="truncate text-[11px] text-zinc-500">{palette.jp}</div>
        </div>
        <button
          onClick={onLoadToPanel}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 opacity-100 transition hover:bg-white/8 hover:text-amber-300 md:opacity-0 md:group-hover:opacity-100"
          title="Загрузить в панель цвета"
          aria-label="Загрузить палитру в панель цвета"
        >
          <UploadCloud className="h-4 w-4" />
        </button>
        <button
          onClick={onToggleFav}
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition hover:bg-white/8',
            fav ? 'text-rose-400 hover:text-rose-300' : 'text-zinc-500 hover:text-zinc-200',
          )}
          title={fav ? 'Убрать из избранного' : 'В избранное'}
          aria-label={fav ? 'Убрать палитру из избранного' : 'Добавить палитру в избранное'}
        >
          <Heart className={cn('h-4 w-4', fav && 'fill-rose-400')} />
        </button>
      </div>
    </div>
  );
}

export function PalettesDialog() {
  const open = useMixStore((s) => s.dialogPalettes);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<PaletteCategory | 'all' | 'fav'>('all');
  // избранное живёт в localStorage и меняется только здесь — читаем лениво один раз
  const [favs, setFavs] = useState<Set<string>>(() => loadFavs());

  const toggleFav = (id: string) => {
    setFavs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const pickColor = (hex: string) => {
    const parsed = hexToHsv(hex);
    if (parsed) useMixStore.setState({ color: parsed });
  };

  const loadToPanel = (p: Palette) => {
    useMixStore.setState({
      activePaletteColors: p.colors,
      panelColor: true,
    });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const catName = (id: PaletteCategory) =>
      PALETTE_CATEGORIES.find((c) => c.id === id)?.name ?? '';
    return PALETTES.filter((p) => {
      if (cat === 'fav' && !favs.has(p.id)) return false;
      if (cat !== 'all' && cat !== 'fav' && p.cat !== cat) return false;
      if (q) {
        // ищем по названию, ромадзи, цветам и категории («осень», «весна»…)
        const hay = `${p.name} ${p.jp} ${catName(p.cat)} ${p.colors
          .map(colorLabel)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, cat, favs]);

  const shuffle = () => {
    const pool = filtered.length ? filtered : PALETTES;
    const p = pool[Math.floor(Math.random() * pool.length)];
    setQuery(p.name);
    setCat('all');
  };

  return (
    <Dialog open={open} onOpenChange={(v) => useMixStore.setState({ dialogPalettes: v })}>
      <DialogContent className="flex max-h-[90vh] w-[calc(100vw-2rem)] max-w-5xl flex-col gap-0 overflow-hidden border-white/10 bg-zinc-900/95 p-0 backdrop-blur-xl sm:w-full">
        <DialogHeader className="border-b border-white/10 px-5 pb-3 pt-5">
          <DialogTitle className="flex flex-wrap items-center gap-2 text-zinc-100">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500 shadow-lg shadow-orange-500/25">
              <PaletteIcon className="h-4 w-4 text-zinc-950" />
            </span>
            Библиотека палитр
            <span className="rounded-full bg-white/8 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
              {PALETTES.length} сочетаний · в духе словаря Вада Сандзо
            </span>
          </DialogTitle>
          <div className="flex flex-col gap-2 pt-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск: сакура, закат, momiji…"
                className="h-9 border-white/10 bg-zinc-950/60 pl-8 text-[13px] text-zinc-200"
                aria-label="Поиск палитры"
              />
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={shuffle}
              className="h-9 shrink-0 gap-1.5 border-white/10 bg-zinc-950/60 text-zinc-300 hover:bg-white/8 hover:text-amber-200"
            >
              <Shuffle className="h-4 w-4" />
              Вдохновение
            </Button>
          </div>
          {/* категории */}
          <div className="mix-tabs-scroll flex gap-1.5 overflow-x-auto pt-1">
            {PALETTE_CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setCat(c.id)}
                className={cn(
                  'h-8 shrink-0 rounded-full border px-3 text-[12px] font-medium transition',
                  cat === c.id
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                    : 'border-white/10 bg-zinc-950/40 text-zinc-400 hover:border-white/20 hover:text-zinc-200',
                )}
              >
                {c.id === 'fav' && favs.size > 0 ? `${c.name} · ${favs.size}` : c.name}
              </button>
            ))}
          </div>
        </DialogHeader>

        {/* сетка палитр */}
        <div className="mix-scroll flex-1 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center gap-2 text-zinc-500">
              <PaletteIcon className="h-8 w-8 opacity-40" />
              {cat === 'fav' ? (
                <span className="text-sm">Нажмите ♥ на палитре, чтобы добавить её сюда</span>
              ) : (
                <span className="text-sm">Ничего не найдено — попробуйте другой запрос</span>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((p) => (
                <PaletteCard
                  key={p.id}
                  palette={p}
                  fav={favs.has(p.id)}
                  onToggleFav={() => toggleFav(p.id)}
                  onPickColor={pickColor}
                  onLoadToPanel={() => loadToPanel(p)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-white/10 px-5 py-2.5 text-[11px] text-zinc-500">
          Тап по цвету — рисовать им · ↗ — в панель цвета · ♥ — избранное
        </div>
      </DialogContent>
    </Dialog>
  );
}
