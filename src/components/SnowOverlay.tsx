import React, { useMemo } from 'react';

interface SnowOverlayProps {
  active: boolean;
}

/**
 * Minimal low-opacity (8–12%) slow-falling pixel-snow particles
 * rendered strictly inside the Hero banner area.
 * Automatically disabled when prefers-reduced-motion is enabled.
 */
export const SnowOverlay: React.FC<SnowOverlayProps> = ({ active }) => {
  const flakes = useMemo(
    () =>
      Array.from({ length: 28 }).map((_, i) => ({
        id: i,
        left: `${((i * 37.3) % 98) + 1}%`,
        size: i % 3 === 0 ? 3 : 2,
        opacity: 0.08 + ((i * 19) % 5) * 0.01, // 0.08 – 0.12
        duration: `${11 + (i % 7) * 2.1}s`,
        delay: `-${(i * 1.7) % 14}s`,
        drift: `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 6)}px`,
      })),
    []
  );

  if (!active) return null;

  return (
    <div
      className="snow-overlay pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snow-pixel absolute -top-2 bg-[#F4F4F6]"
          style={
            {
              left: f.left,
              width: `${f.size}px`,
              height: `${f.size}px`,
              opacity: f.opacity,
              animationDuration: f.duration,
              animationDelay: f.delay,
              '--snow-drift': f.drift,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
