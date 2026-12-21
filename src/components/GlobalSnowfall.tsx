import React, { useEffect, useRef } from 'react';

interface GlobalSnowfallProps {
  active: boolean;
  /** Keep snow subtle/off over video playback or screenplay reader */
  dimmed?: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  tint: string;
  isCrystal: boolean;
}

/**
 * Smooth hardware-accelerated canvas snowfall for the Christmas Special overlay.
 * Automatically disabled when prefers-reduced-motion is enabled.
 */
export const GlobalSnowfall: React.FC<GlobalSnowfallProps> = ({ active, dimmed = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = width < 768 ? 55 : 95;
    const tints = ['244, 244, 246', '224, 242, 254', '212, 175, 55'];

    const flakes: Flake[] = Array.from({ length: count }).map((_, i) => {
      const depth = Math.random(); // 0 = far, 1 = near
      const isCrystal = i % 9 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: isCrystal ? 2.4 + depth * 1.8 : 1.1 + depth * 2.2,
        speedY: 0.45 + depth * 1.25,
        speedX: -0.15 + Math.random() * 0.45,
        swayAmp: 0.35 + Math.random() * 0.7,
        swayFreq: 0.008 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        opacity: (0.22 + depth * 0.45) * (dimmed ? 0.35 : 1),
        tint: i % 14 === 0 ? tints[2] : i % 4 === 0 ? tints[1] : tints[0],
        isCrystal,
      };
    });

    let tick = 0;

    const render = () => {
      tick += 1;
      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(tick * f.swayFreq + f.phase) * f.swayAmp;

        if (f.y > height + 10) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width + 10) f.x = -10;
        if (f.x < -10) f.x = width + 10;

        ctx.save();
        ctx.fillStyle = `rgba(${f.tint}, ${f.opacity})`;
        ctx.strokeStyle = `rgba(${f.tint}, ${f.opacity * 0.9})`;

        if (f.isCrystal) {
          // Delicate 6-point winter star glint
          ctx.translate(f.x, f.y);
          ctx.rotate(tick * 0.006 + f.phase);
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          for (let a = 0; a < 3; a++) {
            const angle = (a * Math.PI) / 3;
            const dx = Math.cos(angle) * f.r;
            const dy = Math.sin(angle) * f.r;
            ctx.moveTo(-dx, -dy);
            ctx.lineTo(dx, dy);
          }
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [active, dimmed]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="snow-overlay pointer-events-none fixed inset-0 z-20"
    />
  );
};
