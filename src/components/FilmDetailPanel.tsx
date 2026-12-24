import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, Check, Play, Star, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';
import { TextReveal } from '@/components/motion/TextReveal';
import { PosterImage } from '@/components/PosterCard';
import { getCreatorById } from '@/data/mockData';
import { money, priceLabel } from '@/lib/currency';
import type { Film } from '@/types';

type PanelTab = 'about' | 'pack' | 'similar' | 'reviews';

interface FilmDetailPanelProps {
  film: Film;
  films: Film[];
  saved: boolean;
  unlocked: boolean;
  /** Centre of the poster that opened the panel, as a percentage of the grid width. */
  pointerX: number;
  onWatch: (filmId: string) => void;
  onToggleSave: (filmId: string, e: React.MouseEvent) => void;
  onSelect: (filmId: string) => void;
  onClose: () => void;
}

/** Opens under the row of the poster that was clicked. */
export function FilmDetailPanel({
  film,
  films,
  saved,
  unlocked,
  pointerX,
  onWatch,
  onToggleSave,
  onSelect,
  onClose,
}: FilmDetailPanelProps) {
  const [tab, setTab] = useState<PanelTab>('about');
  const similar = films
    .filter((f) => f.id !== film.id && (f.genre === film.genre || f.creatorId === film.creatorId))
    .slice(0, 4);

  return (
    <motion.section
      aria-label={film.title}
      className="col-span-full overflow-hidden"
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="relative pt-3">
        <span
          aria-hidden="true"
          className="absolute top-1 size-5 -translate-x-1/2 rotate-45 rounded-[3px] bg-secondary transition-[left] duration-300"
          style={{ left: `${pointerX}%` }}
        />
        <div className="relative overflow-hidden rounded-xl bg-card">
          <AnimatePresence initial={false}>
            <motion.img
              key={film.id}
              src={film.thumbnail}
              alt=""
              style={{ filter: film.thumbnailFilter }}
              className="absolute inset-0 size-full object-cover"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-background/70 lg:bg-transparent lg:bg-gradient-to-r lg:from-background/95 lg:via-background/75 lg:to-background/25" />

          <Button
            variant="secondary"
            size="icon"
            aria-label="Close details"
            onClick={onClose}
            className="absolute top-4 right-4 z-10 rounded-full"
          >
            <X />
          </Button>

          <div className="relative flex min-h-[440px] flex-col justify-between gap-10 p-6 sm:p-10">
            <div className="max-w-2xl pr-10">
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="flex items-center gap-1.5 text-base font-semibold">
                  <Star className="size-4 fill-primary text-primary" />
                  {film.rating}
                </span>
                <span>{film.genre}</span>
                <span>{film.runtime}</span>
                <span>{film.year}</span>
              </p>
              <TextReveal
                key={film.id}
                as="h3"
                text={film.title}
                className="mt-3 text-4xl font-bold tracking-[-0.03em] sm:text-5xl"
              />

              <div className="mt-5 min-h-28 text-base leading-relaxed text-foreground/85">
                {tab === 'about' && (
                  <>
                    <p>{film.logline}</p>
                    <p className="mt-3 text-sm text-muted-foreground">
                      {getCreatorById(film.creatorId).name} · {film.tools.join(', ')}
                    </p>
                  </>
                )}
                {tab === 'pack' && (
                  <>
                    <p>Included in Production Pack: {money(film.packPrice)}</p>
                    <ul className="mt-3 space-y-1.5 text-sm">
                      {film.packContents.map((c) => (
                        <li key={c} className="flex gap-2">
                          <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {tab === 'similar' && (
                  <div className="flex gap-4">
                    {similar.map((f) => (
                      <button key={f.id} type="button" onClick={() => onSelect(f.id)} className="w-24 text-left sm:w-28">
                        <span className="block aspect-[2/3] overflow-hidden rounded-md">
                          <PosterImage film={f} />
                        </span>
                        <span className="mt-2 block truncate text-sm font-medium">{f.title}</span>
                      </button>
                    ))}
                  </div>
                )}
                {tab === 'reviews' &&
                  (film.comments.length ? (
                    <ul className="space-y-4">
                      {film.comments.slice(0, 2).map((c) => (
                        <li key={c.id}>
                          <p>{c.text}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{c.author}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Be the first viewer to leave a screening note.</p>
                  ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button size="lg" onClick={() => onWatch(film.id)}>
                  <Play className="fill-current" />
                  {unlocked || film.price === 0 ? 'Watch Full Film' : `Watch Trailer / Unlock — ${priceLabel(film.price)}`}
                </Button>
                <Button size="lg" variant="secondary" onClick={(e) => onToggleSave(film.id, e)}>
                  {saved ? <Check /> : <Bookmark />}
                  {saved ? 'Saved' : 'Save'}
                </Button>
              </div>
            </div>

            <Tabs
              size="sm"
              value={tab}
              onValueChange={setTab}
              className="border-foreground/20"
              items={[
                { value: 'about', label: 'Overview' },
                { value: 'pack', label: 'Production Pack' },
                ...(similar.length ? [{ value: 'similar' as const, label: 'Similar' }] : []),
                { value: 'reviews', label: 'Screening Notes' },
              ]}
            />
          </div>
        </div>
      </div>
    </motion.section>
  );
}
