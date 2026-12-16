'use client';

// MIX — application shell
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Toaster } from '@/components/ui/sonner';
import { useMixStore, loadPersistedSettings } from '@/lib/store';
import { saveProject, scheduleSave, tryRestoreLast } from '@/lib/ops';
import { BrandMark } from './BrandMark';
import { CanvasStage } from './CanvasStage';
import { TopBar } from './TopBar';
import { Toolbar, SideSliders } from './Toolbar';
import { QuickMenu } from './QuickMenu';
import { ColorPanel, ColorDock } from './ColorPanel';
import { BrushPanel } from './BrushPanel';
import { LayersPanel } from './LayersPanel';
import { PalettesDialog } from './PalettesDialog';
import {
  CoachMarks,
  ExportDialog,
  GalleryDialog,
  HiddenFileImport,
  NewCanvasDialog,
  SettingsDialog,
  TextDialog,
  TimelapseDialog,
  ToolOptions,
} from './Dialogs';
import { TooltipProvider } from '@/components/ui/tooltip';

function Splash() {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-zinc-950">
      {/* живой градиентный фон */}
      <div
        className="mix-splash-aurora pointer-events-none absolute inset-0"
        aria-hidden
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      >
        <BrandMark size={96} className="shadow-2xl shadow-orange-500/25" />
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="pt-5 text-sm font-bold tracking-[0.35em] text-zinc-300"
      >
        MIX STUDIO
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mix-splash-tagline bg-gradient-to-r from-amber-200 via-orange-300 to-rose-300 bg-clip-text pt-1 text-[11px] tracking-[0.18em] text-transparent"
      >
        РИСУЙ · СМЕШИВАЙ · ТВОРИ
      </motion.div>
    </div>
  );
}

export function MixApp() {
  const [mounted, setMounted] = useState(false);
  const dirty = useMixStore((s) => s.dirty);

  useEffect(() => {
    // mount guard: switch from SSR splash to the client-only studio
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    // restore persisted settings
    const restored = loadPersistedSettings();
    if (Object.keys(restored).length) {
      useMixStore.setState({ settings: { ...useMixStore.getState().settings, ...restored } });
    }
    // service worker (PWA) — относительный путь: сайт живёт в подпапке /MIX-V3/
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => undefined);
    }
    // restore last project or show welcome
    (async () => {
      const restored = await tryRestoreLast();
      if (!restored) {
        useMixStore.setState({ dialogNew: true });
      }
    })();
  }, []);

  // autosave loop
  useEffect(() => {
    const interval = setInterval(() => {
      const st = useMixStore.getState();
      if (st.dirty && st.projectId) scheduleSave();
    }, 1500);
    const flush = () => {
      const st = useMixStore.getState();
      if (st.dirty && st.projectId) saveProject();
    };
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', flush);
    };
  }, []);

  if (!mounted) return <Splash />;

  return (
    <TooltipProvider delayDuration={350}>
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100 select-none mix-app">
        <TopBar />
        <main className="relative flex-1 overflow-hidden">
          <CanvasStage />
          <Toolbar />
          <SideSliders />
          <LayersPanel />
          <BrushPanel />
          <ColorPanel />
          <ColorDock />
          <ToolOptions />
          <QuickMenu />
          <CoachMarks />
        </main>

        {/* dialogs */}
        <NewCanvasDialog welcome />
        <GalleryDialog />
        <ExportDialog />
        <TimelapseDialog />
        <PalettesDialog />
        <SettingsDialog />
        <TextDialog />
        <HiddenFileImport />

        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: 'rgba(24,24,27,0.95)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#e4e4e7',
              backdropFilter: 'blur(12px)',
            },
          }}
        />
        <span className="sr-only">{dirty ? 'Есть несохранённые изменения' : 'Сохранено'}</span>
      </div>
    </TooltipProvider>
  );
}
