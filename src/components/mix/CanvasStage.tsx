'use client';

// MIX — canvas stage: hosts the engine canvas, brush cursor ring,
// eyedropper loupe and keyboard shortcuts.
import { useEffect, useRef, useState } from 'react';
import { engine } from '@/lib/drawing/engine';
import { useMixStore } from '@/lib/store';
import { setTool, togglePanel } from '@/lib/ops';

export function CanvasStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number; size: number } | null>(null);
  const [loupe, setLoupe] = useState<{ x: number; y: number; color: string; vw: number } | null>(null);
  const zoom = useMixStore((s) => s.zoom);
  const rotation = useMixStore((s) => s.rotation);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    engine.attach(canvas);
    engine.onCursor = (pos, size) => {
      setCursor(pos ? { ...pos, size } : null);
    };
    engine.onEyedropper = (active, pos, color) => {
      // capture viewport width here (event context) — refs must not be read during render
      const vw = containerRef.current?.clientWidth ?? 800;
      setLoupe(active && pos ? { ...pos, color: color ?? '#000', vw } : null);
    };
    engine.onNotice = (msg) => {
      import('sonner').then(({ toast }) => toast(msg));
    };
    engine.onTextRequest = (pos) => {
      useMixStore.setState({ textToolPos: pos });
    };
    return () => {
      engine.detach();
    };
  }, []);

  // keyboard shortcuts (desktop)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) engine.redo();
        else engine.undo();
        return;
      }
      if (meta) return;
      switch (e.key.toLowerCase()) {
        case 'b':
          setTool('brush');
          break;
        case 'e':
          setTool('eraser');
          break;
        case 'u':
          setTool('smudge');
          break;
        case 'g':
          setTool('fill');
          break;
        case 'i':
          setTool('eyedropper');
          break;
        case 's':
          setTool('shape');
          break;
        case 'l':
          togglePanel('layers');
          break;
        case 'c':
          togglePanel('color');
          break;
        case '[': {
          const s = useMixStore.getState();
          useMixStore.setState({ size: Math.max(1, Math.round(s.size * 0.8)) });
          break;
        }
        case ']': {
          const s = useMixStore.getState();
          useMixStore.setState({ size: Math.min(400, Math.round(s.size * 1.25) + 1) });
          break;
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const rotationDeg = Math.round(((rotation * 180) / Math.PI) * 10) / 10;

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden mix-canvas-stage">
      <canvas ref={canvasRef} className="block h-full w-full touch-none" />

      {/* brush cursor ring */}
      {cursor && cursor.size > 3 && (
        <div
          className="pointer-events-none absolute rounded-full border border-white/80 mix-cursor-ring"
          style={{
            left: cursor.x,
            top: cursor.y,
            width: Math.max(4, cursor.size),
            height: Math.max(4, cursor.size),
            transform: 'translate(-50%, -50%)',
            boxShadow: '0 0 0 1px rgba(0,0,0,0.5)',
          }}
        />
      )}

      {/* eyedropper loupe */}
      {loupe && (
        <div
          className="pointer-events-none absolute z-30 flex h-24 w-24 items-center justify-center rounded-full border-2 bg-zinc-900/90 shadow-xl backdrop-blur"
          style={{
            left: Math.min(Math.max(loupe.x, 60), loupe.vw - 60),
            top: Math.max(loupe.y - 110, 12),
            transform: 'translate(-50%, 0)',
          }}
        >
          <div className="flex h-full w-full items-center justify-center rounded-full">
            <div
              className="h-10 w-10 rounded-full border border-white/40 shadow-inner"
              style={{ backgroundColor: loupe.color }}
            />
          </div>
          <div className="absolute -bottom-1 h-3 w-3 rotate-45 bg-zinc-900/90" />
        </div>
      )}

      {/* zoom badge */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-zinc-900/70 px-3 py-1 text-[11px] font-medium text-zinc-300 opacity-80 backdrop-blur mix-zoom-badge">
        {Math.round(zoom * 100)}%
        {rotationDeg !== 0 ? ` · ${rotationDeg}°` : ''}
      </div>
    </div>
  );
}
