import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Horizontal rail that bleeds past the page edge, with arrow buttons on desktop. */
export function PosterRow({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdge({
      start: el.scrollLeft < 8,
      end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8,
    });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, children]);

  const move = (dir: 1 | -1) =>
    ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.75, behavior: 'smooth' });

  return (
    <div className="relative">
      <div
        ref={ref}
        onScroll={measure}
        role="group"
        aria-label={label}
        className="no-scrollbar flex snap-x gap-4 overflow-x-auto scroll-px-4 px-4 py-1 sm:scroll-px-6 sm:px-6 lg:gap-6 lg:scroll-px-[max(2.5rem,calc((100vw-1400px)/2+2.5rem))] lg:px-[max(2.5rem,calc((100vw-1400px)/2+2.5rem))]"
      >
        {children}
      </div>
      {!edge.start && (
        <Button
          variant="secondary"
          size="icon"
          aria-label="Scroll back"
          onClick={() => move(-1)}
          className="absolute top-[36%] left-4 hidden rounded-full lg:inline-flex"
        >
          <ChevronLeft className="size-5" />
        </Button>
      )}
      {!edge.end && (
        <Button
          variant="secondary"
          size="icon"
          aria-label="Scroll forward"
          onClick={() => move(1)}
          className="absolute top-[36%] right-4 hidden rounded-full lg:inline-flex"
        >
          <ChevronRight className="size-5" />
        </Button>
      )}
    </div>
  );
}
