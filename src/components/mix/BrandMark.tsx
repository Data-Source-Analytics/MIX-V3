'use client';

// MIX — эмблема приложения: кистевой знак «X» с иконки (favicon / PWA icon).
// Один источник для всех мест: топбар, сплэш, приветственный диалог.
import { cn } from '@/lib/utils';

export function BrandMark({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <img
      src="/icons/icon-192.png"
      alt="MIX"
      width={size}
      height={size}
      draggable={false}
      className={cn(
        'shrink-0 select-none object-cover shadow-lg shadow-black/40 ring-1 ring-white/15',
        className,
      )}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.22) }}
    />
  );
}
