'use client';

// MIX — radial quick menu (Procreate QuickMenu style)
import { AnimatePresence, motion } from 'framer-motion';
import {
  Droplets,
  Download,
  Film,
  Grid3x3,
  Images,
  Layers,
  Paintbrush,
  Palette,
  Redo2,
  Trash2,
  Undo2,
  X,
  FlipHorizontal2,
} from 'lucide-react';
import { engine } from '@/lib/drawing/engine';
import { useMixStore } from '@/lib/store';
import { clearLayer, flushTimelapse, togglePanel } from '@/lib/ops';
import { toggleRecording } from '@/lib/drawing/timelapse';
import { cn } from '@/lib/utils';

export function QuickMenu() {
  const open = useMixStore((s) => s.quickMenuOpen);
  const symmetry = useMixStore((s) => s.symmetry);
  const gridEnabled = useMixStore((s) => s.gridEnabled);
  const recording = useMixStore((s) => s.recording);

  const items = [
    { icon: Undo2, label: 'Отменить', action: () => engine.undo() },
    { icon: Redo2, label: 'Повторить', action: () => engine.redo() },
    { icon: Layers, label: 'Слои', action: () => togglePanel('layers') },
    { icon: Palette, label: 'Цвет', action: () => togglePanel('color') },
    { icon: Paintbrush, label: 'Кисти', action: () => togglePanel('brushes') },
    {
      icon: Film,
      label: recording ? 'Стоп запись' : 'Таймлапс',
      active: recording,
      action: () => {
        if (recording) {
          toggleRecording(); // stop → save frames, maybe show the export dialog
          flushTimelapse();
          if (useMixStore.getState().timelapseFrames >= 2) {
            useMixStore.setState({ dialogTimelapse: true });
          }
        } else {
          toggleRecording(); // start
        }
      },
    },
    {
      icon: FlipHorizontal2,
      label: 'Симметрия',
      active: symmetry !== 'off',
      action: () => {
        const order = ['off', 'v', 'h', 'both'] as const;
        const st = useMixStore.getState();
        useMixStore.setState({ symmetry: order[(order.indexOf(st.symmetry) + 1) % order.length] });
        engine.requestRender();
      },
    },
    {
      icon: Grid3x3,
      label: 'Сетка',
      active: gridEnabled,
      action: () => {
        const st = useMixStore.getState();
        useMixStore.setState({ gridEnabled: !st.gridEnabled });
        engine.requestRender();
      },
    },
    { icon: Droplets, label: 'Растушёвка', action: () => useMixStore.setState({ tool: 'smudge' }) },
    { icon: Images, label: 'Галерея', action: () => useMixStore.setState({ dialogGallery: true }) },
    { icon: Download, label: 'Экспорт', action: () => useMixStore.setState({ dialogExport: true }) },
    { icon: Trash2, label: 'Очистить слой', action: () => clearLayer(useMixStore.getState().activeLayerId) },
  ];

  const R = 128;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="quickmenu"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-40 flex items-center justify-center bg-zinc-950/45 backdrop-blur-[2px]"
          onPointerDown={() => useMixStore.setState({ quickMenuOpen: false })}
        >
          <div className="relative h-0 w-0" onPointerDown={(e) => e.stopPropagation()}>
            {items.map((item, i) => {
              const angle = (i / items.length) * Math.PI * 2 - Math.PI / 2;
              const x = Math.cos(angle) * R;
              const y = Math.sin(angle) * R;
              return (
                <motion.button
                  key={item.label}
                  initial={{ opacity: 0, scale: 0.3, x: 0, y: 0 }}
                  animate={{ opacity: 1, scale: 1, x, y }}
                  exit={{ opacity: 0, scale: 0.3, x: 0, y: 0 }}
                  transition={{ delay: i * 0.02, type: 'spring', stiffness: 420, damping: 26 }}
                  onClick={() => {
                    item.action();
                    useMixStore.setState({ quickMenuOpen: false });
                  }}
                  className={cn(
                    'absolute -ml-8 -mt-9 flex h-[72px] w-16 flex-col items-center justify-center gap-1 rounded-2xl border border-white/10 bg-zinc-900/90 text-zinc-300 shadow-xl backdrop-blur-xl transition-colors hover:border-amber-400/40 hover:bg-zinc-800 hover:text-amber-200 active:scale-95',
                    item.active && 'border-amber-400/40 bg-amber-400/15 text-amber-300'
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="px-1 text-center text-[9.5px] font-medium leading-tight">{item.label}</span>
                </motion.button>
              );
            })}
            <motion.button
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              onClick={() => useMixStore.setState({ quickMenuOpen: false })}
              className="absolute -ml-7 -mt-7 flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-zinc-950 text-zinc-400 shadow-2xl hover:text-zinc-100"
              aria-label="Закрыть меню"
            >
              <X className="h-6 w-6" />
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
