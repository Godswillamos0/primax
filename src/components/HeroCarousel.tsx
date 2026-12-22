import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Bookmark, FileText, Gift, Pause, Play, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FadeUp } from '@/components/motion/FadeUp';
import { TextReveal } from '@/components/motion/TextReveal';
import { cn, money } from '@/lib/utils';
import type { Film } from '@/types';

const SLIDE_MS = 8000;

interface HeroCarouselProps {
  films: Film[];
  savedFilmIds: string[];
  unlockedFilmIds: string[];
  isChristmas: boolean;
  onGift: (film: Film) => void;
  onSelectScript: (scriptId: string) => void;
  onWatch: (filmId: string) => void;
  onToggleSave: (filmId: string, e: React.MouseEvent) => void;
}

export function HeroCarousel({
  films,
  savedFilmIds,
  unlockedFilmIds,
  isChristmas,
  onWatch,
  onGift,
  onSelectScript,
  onToggleSave,
}: HeroCarouselProps) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(!reduceMotion);
  const film = films[index];
  const saved = savedFilmIds.includes(film.id);

  const watchLabel =
    isChristmas && film.featured
      ? 'Watch Free Holiday Short'
      : film.price === 0 || unlockedFilmIds.includes(film.id)
        ? 'Watch Full Film'
        : `Watch Trailer / Unlock — ${Number.isInteger(film.price) ? `$${film.price}` : money(film.price)}`;

  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % films.length), SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [index, playing, films.length]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured films"
      className="relative flex min-h-[640px] flex-col justify-end overflow-hidden lg:h-[86vh] lg:max-h-[860px]"
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={film.id}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1 }}
        >
          <motion.img
            src={film.thumbnail}
            alt=""
            className="size-full object-cover"
            style={{ objectPosition: `${film.posterFocus ?? '50%'} 30%` }}
            initial={{ scale: reduceMotion ? 1 : 1.12 }}
            animate={{ scale: 1 }}
            transition={{ duration: SLIDE_MS / 1000 + 1, ease: 'linear' }}
          />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-background/30 lg:bg-gradient-to-r lg:from-background/90 lg:via-background/45 lg:to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />

      <div className="container-page relative pt-32 pb-10 lg:pb-14">
        <div key={film.id} className="max-w-4xl">
          {film.featured && (
            <FadeUp className="mb-4 flex flex-wrap gap-x-4 text-sm font-semibold">
              <span className="text-primary">{isChristmas ? 'CHRISTMAS SPECIAL · 2026' : 'FEATURED RELEASE'}</span>
              <span>{isChristmas ? 'Winter Screening Room' : 'Primax Original'}</span>
            </FadeUp>
          )}
          <FadeUp className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="flex items-center gap-1.5 text-base font-semibold">
              <Star className="size-4 fill-primary text-primary" />
              {film.rating}
            </span>
            <span>{film.resolution}</span>
            <span>{film.runtime}</span>
            <span>{film.genre}</span>
            <span>{film.year}</span>
            <span>{film.tools[0]}</span>
          </FadeUp>
          <TextReveal
            as="h1"
            text={film.title}
            delay={0.1}
            className="mt-4 text-5xl leading-[1.02] font-bold tracking-[-0.035em] sm:text-7xl lg:text-8xl"
          />
          <FadeUp delay={0.35}>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-foreground/85 lg:text-lg">{film.logline}</p>
          </FadeUp>
          <FadeUp delay={0.45} className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => onWatch(film.id)}>
              <Play className="fill-current" />
              {watchLabel}
            </Button>
            {isChristmas && (
              <Button size="lg" variant="secondary" className="order-2 sm:order-none" onClick={() => onGift(film)}>
                <Gift /> Gift This Film
              </Button>
            )}
            {film.scriptId && (
              <Button size="lg" variant="secondary" className="order-2 sm:order-none" onClick={() => onSelectScript(film.scriptId!)}>
                <FileText /> View Script
              </Button>
            )}
            <Button
              size="icon"
              variant="secondary"
              className="order-1 size-12 sm:order-none"
              aria-pressed={saved}
              aria-label={saved ? 'Remove from watchlist' : 'Save to watchlist'}
              onClick={(e) => onToggleSave(film.id, e)}
            >
              <Bookmark className={cn(saved && 'fill-current')} />
            </Button>
          </FadeUp>
        </div>

        <div className="mt-12 flex items-center gap-3">
          {films.map((f, i) => (
            <button
              key={f.id}
              type="button"
              aria-label={`Show ${f.title}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              className="group flex h-8 w-14 items-center sm:w-20"
            >
              <span className="relative h-0.5 w-full overflow-hidden bg-foreground/30 transition-colors group-hover:bg-foreground/60">
                {i === index && (
                  <motion.span
                    key={`${f.id}-${playing}`}
                    className={cn('absolute inset-0 origin-left bg-primary')}
                    initial={{ scaleX: playing ? 0 : 1 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: playing ? SLIDE_MS / 1000 : 0, ease: 'linear' }}
                  />
                )}
              </span>
            </button>
          ))}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={playing ? 'Pause trailer loop' : 'Play trailer loop'}
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? <Pause /> : <Play />}
          </Button>
        </div>
      </div>
    </section>
  );
}
