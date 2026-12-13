'use client';

// MIX — color panel: HSV wheel, value/opacity sliders, harmony, swatches, palettes
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Pipette, SwatchBook } from 'lucide-react';
import { useMixStore } from '@/lib/store';
import { togglePanel } from '@/lib/ops';
import { DEFAULT_PALETTES, harmonyHues, hexToHsv, hsvToCss, hsvToHex, hsvToRgb } from '@/lib/drawing/color';
import { colorHex, colorLabel } from '@/lib/drawing/palettes';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const WHEEL = 200;

function ColorWheel({
  h,
  s,
  onChange,
}: {
  h: number;
  s: number;
  onChange: (h: number, s: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dragging = useRef(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = WHEEL;
    canvas.height = WHEEL;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(WHEEL, WHEEL);
    const R = WHEEL / 2;
    for (let y = 0; y < WHEEL; y++) {
      for (let x = 0; x < WHEEL; x++) {
        const dx = x - R + 0.5;
        const dy = y - R + 0.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const i = (y * WHEEL + x) * 4;
        if (dist > R) {
          img.data[i + 3] = 0;
          continue;
        }
        const hue = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
        const sat = Math.min(1, dist / R);
        const { r, g, b } = hsvToRgb(hue, sat, 1);
        img.data[i] = r;
        img.data[i + 1] = g;
        img.data[i + 2] = b;
        // anti-aliased edge
        img.data[i + 3] = dist > R - 1.5 ? Math.round(255 * (R - dist) / 1.5) : 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, []);

  const pick = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const scale = WHEEL / rect.width;
    const x = (clientX - rect.left) * scale - WHEEL / 2;
    const y = (clientY - rect.top) * scale - WHEEL / 2;
    const R = WHEEL / 2;
    const dist = Math.min(Math.sqrt(x * x + y * y), R);
    const hue = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    onChange(hue, dist / R);
  };

  const R = WHEEL / 2;
  const tx = R + Math.cos((h * Math.PI) / 180) * s * R;
  const ty = R + Math.sin((h * Math.PI) / 180) * s * R;

  return (
    <div className="relative" style={{ width: WHEEL, height: WHEEL }}>
      <canvas
        ref={ref}
        className="h-full w-full cursor-crosshair touch-none rounded-full shadow-inner"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
          pick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging.current) pick(e.clientX, e.clientY);
        }}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      />
      <div
        className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.6)]"
        style={{ left: tx, top: ty, backgroundColor: hsvToCss(h, s, 1) }}
      />
    </div>
  );
}

export function ColorPanel() {
  const open = useMixStore((s) => s.panelColor);
  const color = useMixStore((s) => s.color);
  const swatches = useMixStore((s) => s.swatches);
  const activePalette = useMixStore((s) => s.activePalette);
  const libraryColors = useMixStore((s) => s.activePaletteColors);
  // derived hex + draft while typing (avoids state-syncing effect)
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const hex = hexDraft ?? hsvToHex(color);

  const setColor = (patch: Partial<typeof color>) => {
    useMixStore.setState({ color: { ...color, ...patch } });
    setHexDraft(null);
  };

  const pushSwatch = (hexColor: string) => {
    useMixStore.setState({
      swatches: [hexColor, ...swatches.filter((x) => x !== hexColor)].slice(0, 24),
    });
  };

  const palette = useMemo(
    () => DEFAULT_PALETTES.find((p) => p.id === activePalette) ?? DEFAULT_PALETTES[0],
    [activePalette]
  );

  if (!open) return null;

  const currentCss = hsvToCss(color.h, color.s, color.v, color.a);
  const harmonies = harmonyHues(color.h, 'analogous')
    .concat(harmonyHues(color.h, 'complement').slice(1))
    .concat(harmonyHues(color.h, 'triad').slice(1));

  return (
    <div className="pointer-events-auto mix-scroll absolute bottom-20 right-2 z-20 max-h-[calc(100%-6rem)] w-[248px] overflow-y-auto rounded-2xl border border-white/10 bg-zinc-900/92 p-3 pb-2 shadow-2xl shadow-black/60 backdrop-blur-xl sm:bottom-4 sm:right-14">
      <div className="flex items-center justify-between pb-2">
        <span className="text-[13px] font-semibold text-zinc-200">Цвет</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => useMixStore.setState({ tool: 'eyedropper' })}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-white"
            aria-label="Пипетка"
          >
            <Pipette className="h-4 w-4" />
          </button>
          <button
            onClick={() => pushSwatch(hsvToHex(color))}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-white"
            aria-label="Сохранить в образцы"
          >
            <Check className="h-4 w-4" />
          </button>
          <button
            onClick={() => useMixStore.setState({ dialogPalettes: true })}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/8 hover:text-amber-300"
            aria-label="Библиотека палитр"
          >
            <SwatchBook className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex justify-center pb-2">
        <div style={{ filter: `brightness(${Math.max(0.06, color.v)})` }}>
          <ColorWheel
            h={color.h}
            s={color.s}
            onChange={(h, s) => setColor({ h, s })}
          />
        </div>
      </div>

      {/* value + alpha sliders */}
      <div className="space-y-2 pb-0.5">
        <div className="flex items-center gap-2">
          <span className="w-12 text-[10px] font-medium uppercase tracking-wide text-zinc-500">Ярк</span>
          <div
            className="relative h-4 flex-1 overflow-hidden rounded-full border border-white/15"
            style={{
              background: `linear-gradient(to right, #000, ${hsvToCss(color.h, color.s, 1)})`,
            }}
          >
            <Slider
              value={[color.v]}
              min={0}
              max={1}
              step={0.01}
              onValueChange={([v]) => setColor({ v })}
              className="absolute inset-0 [&_[data-slot=slider-track]]:bg-transparent [&_[data-slot=slider-range]]:bg-transparent"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-12 text-[10px] font-medium uppercase tracking-wide text-zinc-500">Альфа</span>
          <div className="relative h-4 flex-1 overflow-hidden rounded-full border border-white/15 mix-checker-bg">
            <div
              className="absolute inset-y-0 left-0"
              style={{
                width: `${color.a * 100}%`,
                background: `linear-gradient(to right, transparent, ${hsvToCss(color.h, color.s, color.v, 1)})`,
              }}
            />
            <Slider
              value={[color.a]}
              min={0}
              max={1}
              step={0.01}
              onValueChange={([a]) => setColor({ a })}
              className="absolute inset-0 [&_[data-slot=slider-track]]:bg-transparent [&_[data-slot=slider-range]]:bg-transparent"
            />
          </div>
        </div>
      </div>

      {/* hex input + current */}
      <div className="flex items-center gap-2 py-2">
        <div
          className="h-9 w-9 shrink-0 rounded-lg border border-white/20 mix-checker-bg"
          style={{ boxShadow: `inset 0 0 0 3px ${currentCss}` }}
        />
        <Input
          value={hex}
          onChange={(e) => {
            setHexDraft(e.target.value);
            const parsed = hexToHsv(e.target.value);
            if (parsed) setColor({ h: parsed.h, s: parsed.s, v: parsed.v });
          }}
          className="h-9 border-white/10 bg-zinc-950/60 font-mono text-[13px] uppercase text-zinc-200"
          aria-label="HEX код цвета"
        />
      </div>

      {/* harmony */}
      <div className="pb-2">
        <div className="pb-1 text-[10px] font-medium uppercase tracking-wide text-zinc-500">Гармония</div>
        <div className="flex gap-1.5">
          {harmonies.map((hh, i) => (
            <button
              key={i}
              onClick={() => setColor({ h: hh })}
              className="h-6 w-6 rounded-md border border-white/15 transition hover:scale-110"
              style={{ backgroundColor: hsvToCss(hh, color.s, color.v) }}
              aria-label={`Гармоничный цвет ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* recent swatches */}
      {swatches.length > 0 && (
        <div className="pb-2">
          <div className="pb-1 text-[10px] font-medium uppercase tracking-wide text-zinc-500">Недавние</div>
          <div className="grid grid-cols-8 gap-1.5">
            {swatches.slice(0, 8).map((sw, i) => (
              <button
                key={i}
                onClick={() => {
                  const parsed = hexToHsv(sw);
                  if (parsed) setColor({ h: parsed.h, s: parsed.s, v: parsed.v });
                }}
                className="aspect-square rounded-md border border-white/15 transition hover:scale-110"
                style={{ backgroundColor: sw }}
                aria-label={`Цвет ${sw}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* palettes */}
      <div>
        <Tabs value={activePalette} onValueChange={(v) => useMixStore.setState({ activePalette: v })}>
          <TabsList className="h-8 w-full justify-start overflow-x-auto bg-zinc-950/60 p-0.5 mix-tabs-scroll">
            {DEFAULT_PALETTES.map((p) => (
              <TabsTrigger
                key={p.id}
                value={p.id}
                className="h-7 shrink-0 px-2.5 text-[11px] data-[state=active]:bg-amber-400/20 data-[state=active]:text-amber-200"
              >
                {p.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="mt-2 grid grid-cols-8 gap-1.5">
          {palette.colors.map((c, i) => (
            <button
              key={i}
              onClick={() => {
                const parsed = hexToHsv(c);
                if (parsed) setColor({ h: parsed.h, s: parsed.s, v: parsed.v });
              }}
              className={cn(
                'aspect-square rounded-md border border-white/15 transition hover:scale-110',
                hsvToHex(color) === c && 'ring-2 ring-amber-300 ring-offset-1 ring-offset-zinc-900'
              )}
              style={{ backgroundColor: c }}
              aria-label={`Палитра ${c}`}
            />
          ))}
        </div>
      </div>

      {/* палитра из библиотеки Вада Сандзо */}
      {libraryColors && (
        <div className="pt-2">
          <div className="flex items-center justify-between pb-1">
            <span className="text-[10px] font-medium uppercase tracking-wide text-amber-300/80">Из библиотеки</span>
            <button
              onClick={() => useMixStore.setState({ dialogPalettes: true })}
              className="text-[10px] font-medium text-zinc-400 underline-offset-2 transition hover:text-amber-300 hover:underline"
            >
              открыть библиотеку
            </button>
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {libraryColors.map((key) => {
              const c = colorHex(key);
              return (
                <button
                  key={key}
                  onClick={() => {
                    const parsed = hexToHsv(c);
                    if (parsed) setColor({ h: parsed.h, s: parsed.s, v: parsed.v });
                  }}
                  title={colorLabel(key)}
                  className={cn(
                    'aspect-square rounded-md border border-white/15 transition hover:scale-110',
                    hsvToHex(color) === c && 'ring-2 ring-amber-300 ring-offset-1 ring-offset-zinc-900'
                  )}
                  style={{ backgroundColor: c }}
                  aria-label={`Цвет ${colorLabel(key)}`}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* --------------------------- floating color dock ------------------------- */

export function ColorDock() {
  const open = useMixStore((s) => s.panelColor);
  const color = useMixStore((s) => s.color);
  const leftHanded = useMixStore((s) => s.settings.leftHanded);

  return (
    <button
      onClick={() => togglePanel('color')}
      className={cn(
        'pointer-events-auto absolute bottom-3 z-20 flex h-12 w-12 items-center justify-center rounded-full border-[3px] shadow-xl transition active:scale-95',
        leftHanded ? 'left-3' : 'right-3',
        open ? 'border-amber-300' : 'border-white/25'
      )}
      style={{ backgroundColor: hsvToCss(color.h, color.s, color.v) }}
      aria-label="Цвет"
    >
      <span className="sr-only">Открыть выбор цвета</span>
    </button>
  );
}
