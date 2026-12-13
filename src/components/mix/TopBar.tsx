'use client';

// MIX — top bar: logo, doc name, undo/redo, actions, export
import { useRef } from 'react';
import { toast } from 'sonner';
import {
  Check,
  Clapperboard,
  Cloud,
  Download,
  Grid3x3,
  Images,
  Layers,
  Menu,
  Plus,
  Redo2,
  Settings,
  Share2,
  SwatchBook,
  Undo2,
  FlipHorizontal2,
  FlipVertical2,
} from 'lucide-react';
import { engine } from '@/lib/drawing/engine';
import { useMixStore } from '@/lib/store';
import { flushTimelapse, saveProject, togglePanel } from '@/lib/ops';
import { startRecording, stopRecording } from '@/lib/drawing/timelapse';
import { BrandMark } from './BrandMark';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export function TopBar() {
  const docName = useMixStore((s) => s.docName);
  const canUndo = useMixStore((s) => s.canUndo);
  const canRedo = useMixStore((s) => s.canRedo);
  const dirty = useMixStore((s) => s.dirty);
  const saving = useMixStore((s) => s.saving);
  const gridEnabled = useMixStore((s) => s.gridEnabled);
  const symmetry = useMixStore((s) => s.symmetry);
  const recording = useMixStore((s) => s.recording);
  const tlFrames = useMixStore((s) => s.timelapseFrames);
  const activePaletteColors = useMixStore((s) => s.activePaletteColors);
  const nameRef = useRef<HTMLInputElement>(null);

  const toggleRec = () => {
    if (recording) {
      stopRecording();
      flushTimelapse();
      if (tlFrames >= 2) useMixStore.setState({ dialogTimelapse: true });
      else toast.message('Запись остановлена', { description: 'Нарисуйте больше штрихов для видео' });
    } else {
      startRecording();
      toast.success('Запись процесса началась', {
        description: 'Каждый штрих попадёт в ускоренное видео',
      });
    }
  };

  const setSymmetry = () => {
    const order = ['off', 'v', 'h', 'both'] as const;
    const next = order[(order.indexOf(symmetry) + 1) % order.length];
    useMixStore.setState({ symmetry: next });
    engine.requestRender();
  };

  const symmetryLabel = { off: 'Симметрия выкл.', v: 'Симметрия: вертикаль', h: 'Симметрия: горизонталь', both: 'Симметрия: крест' };

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-1 border-b border-white/8 bg-zinc-950/80 px-2 backdrop-blur-xl sm:gap-2 sm:px-3 mix-safe-top">
      {/* фирменная градиентная линия под шапкой */}
      <div
        className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-amber-400/45 to-transparent"
        aria-hidden
      />
      {/* logo */}
      <div className="flex items-center gap-2 pl-1">
        <BrandMark size={32} />
        <span className="hidden text-[15px] font-bold tracking-wide text-zinc-100 sm:block">MIX</span>
      </div>

      <div className="mx-1 h-6 w-px bg-white/10" />

      {/* doc name + save state */}
      <div className="flex min-w-0 items-center gap-2">
        <input
          ref={nameRef}
          value={docName}
          onChange={(e) => useMixStore.setState({ docName: e.target.value, dirty: true })}
          className="w-24 min-w-0 truncate rounded-md bg-transparent px-2 py-1 text-sm font-medium text-zinc-200 outline-none transition hover:bg-white/5 focus:bg-white/10 focus:ring-1 focus:ring-amber-400/50 sm:w-44"
          aria-label="Название проекта"
        />
        <span className="hidden items-center gap-1 text-[11px] text-zinc-500 md:flex">
          {saving ? (
            <>
              <Cloud className="h-3.5 w-3.5 animate-pulse" /> Сохранение…
            </>
          ) : dirty ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> есть изменения
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" /> сохранено
            </>
          )}
        </span>
      </div>

      <div className="flex-1" />

      {/* undo / redo */}
      <div className="flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              disabled={!canUndo}
              onClick={() => engine.undo()}
              className="text-zinc-300 hover:bg-white/8 hover:text-white disabled:opacity-30"
              aria-label="Отменить"
            >
              <Undo2 className="h-[18px] w-[18px]" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Отменить · два пальца тап</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              disabled={!canRedo}
              onClick={() => engine.redo()}
              className="text-zinc-300 hover:bg-white/8 hover:text-white disabled:opacity-30"
              aria-label="Повторить"
            >
              <Redo2 className="h-[18px] w-[18px]" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Повторить · три пальца тап</TooltipContent>
        </Tooltip>
      </div>

      <div className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />

      {/* symmetry — на узких экранах доступна из меню */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={setSymmetry}
            className={cn(
              'hidden text-zinc-300 hover:bg-white/8 hover:text-white sm:inline-flex',
              symmetry !== 'off' && 'bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 hover:text-amber-200'
            )}
            aria-label="Симметрия"
          >
            <FlipHorizontal2 className="h-[18px] w-[18px]" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{symmetryLabel[symmetry]}</TooltipContent>
      </Tooltip>

      {/* grid — на узких экранах доступна из меню */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              useMixStore.setState({ gridEnabled: !gridEnabled });
              engine.requestRender();
            }}
            className={cn(
              'hidden text-zinc-300 hover:bg-white/8 hover:text-white sm:inline-flex',
              gridEnabled && 'bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 hover:text-amber-200'
            )}
            aria-label="Сетка"
          >
            <Grid3x3 className="h-[18px] w-[18px]" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Сетка и направляющие</TooltipContent>
      </Tooltip>

      {/* palettes library */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => useMixStore.setState({ dialogPalettes: true })}
            className={cn(
              'text-zinc-300 hover:bg-white/8 hover:text-white',
              activePaletteColors && 'bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 hover:text-amber-200'
            )}
            aria-label="Библиотека палитр"
          >
            <SwatchBook className="h-[18px] w-[18px]" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Библиотека палитр · Вада Сандзо</TooltipContent>
      </Tooltip>

      {/* timelapse record */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleRec}
            className={cn(
              'relative text-zinc-300 hover:bg-white/8 hover:text-white',
              !recording &&
                tlFrames > 0 &&
                'bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 hover:text-amber-200',
              recording && 'bg-red-500/20 text-red-400 hover:bg-red-500/30 hover:text-red-300'
            )}
            aria-label={
              recording
                ? 'Остановить запись таймлапса'
                : tlFrames > 0
                  ? 'Продолжить запись таймлапса'
                  : 'Записать таймлапс'
            }
          >
            {recording ? (
              <span className="relative flex h-4 w-4 items-center justify-center">
                <span className="absolute h-4 w-4 animate-ping rounded-full bg-red-400/60" />
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              </span>
            ) : (
              <Clapperboard className="h-[18px] w-[18px]" />
            )}
            {recording && (
              <span className="absolute -right-0.5 -top-0.5 min-w-[16px] rounded-full bg-red-500 px-1 text-[9px] font-bold leading-4 text-white">
                {tlFrames}
              </span>
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {recording
            ? `Запись · ${tlFrames} кадров — остановить`
            : tlFrames > 0
              ? `Продолжить запись · ${tlFrames} кадров`
              : 'Записать таймлапс процесса'}
        </TooltipContent>
      </Tooltip>

      {/* layers quick toggle */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => togglePanel('layers')}
            className="hidden text-zinc-300 hover:bg-white/8 hover:text-white sm:inline-flex"
            aria-label="Слои"
          >
            <Layers className="h-[18px] w-[18px]" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Слои</TooltipContent>
      </Tooltip>

      {/* actions menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="text-zinc-300 hover:bg-white/8 hover:text-white" aria-label="Меню">
            <Menu className="h-[18px] w-[18px]" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 border-white/10 bg-zinc-900/95 backdrop-blur-xl">
          <DropdownMenuLabel className="text-zinc-400">Проект</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => useMixStore.setState({ dialogNew: true })} className="gap-2">
            <Plus className="h-4 w-4" /> Новый холст
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => useMixStore.setState({ dialogGallery: true })} className="gap-2">
            <Images className="h-4 w-4" /> Галерея
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => useMixStore.setState({ dialogPalettes: true })} className="gap-2">
            <SwatchBook className="h-4 w-4" /> Библиотека палитр
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => saveProject(false)} className="gap-2">
            <Cloud className="h-4 w-4" /> Сохранить
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-white/10" />
          <DropdownMenuLabel className="text-zinc-400">Видео</DropdownMenuLabel>
          <DropdownMenuItem
            onClick={() => {
              if (useMixStore.getState().timelapseFrames >= 2) {
                useMixStore.setState({ dialogTimelapse: true });
              } else {
                startRecording();
                toast.success('Запись процесса началась', {
                  description: 'Остановите её кнопкой ⏺ на панели сверху',
                });
              }
            }}
            className="gap-2"
          >
            <Clapperboard className="h-4 w-4" /> Таймлапс-видео
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-white/10" />
          <DropdownMenuLabel className="text-zinc-400">Вид</DropdownMenuLabel>
          <DropdownMenuItem onClick={setSymmetry} className="gap-2">
            <FlipHorizontal2 className="h-4 w-4" /> {symmetryLabel[symmetry]}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              useMixStore.setState((s) => ({ gridEnabled: !s.gridEnabled }));
              engine.requestRender();
            }}
            className="gap-2"
          >
            <Grid3x3 className="h-4 w-4" /> {gridEnabled ? 'Сетка выключена' : 'Сетка и направляющие'}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => engine.fitToScreen()} className="gap-2">
            <Layers className="h-4 w-4" /> Вписать холст · 2 пальца дабл-тап
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => engine.setZoom100()} className="gap-2">
            <FlipVertical2 className="h-4 w-4" /> Масштаб 100%
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-white/10" />
          <DropdownMenuItem onClick={() => useMixStore.setState({ dialogSettings: true })} className="gap-2">
            <Settings className="h-4 w-4" /> Настройки
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* export */}
      <Button
        size="sm"
        onClick={() => useMixStore.setState({ dialogExport: true })}
        className="gap-1.5 rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 text-[13px] font-semibold text-zinc-950 shadow-lg shadow-orange-500/25 hover:from-orange-300 hover:to-amber-400"
      >
        <Download className="h-4 w-4" />
        <span className="hidden sm:inline">Экспорт</span>
        <Share2 className="h-3.5 w-3.5 sm:hidden" />
      </Button>
    </header>
  );
}
