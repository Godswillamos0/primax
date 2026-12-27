import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { FilmDetailPanel } from '@/components/FilmDetailPanel';
import { HeroCarousel } from '@/components/HeroCarousel';
import { TextReveal } from '@/components/motion/TextReveal';
import { PosterCard } from '@/components/PosterCard';
import { ScriptRow } from '@/components/ScriptRow';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { NativeSelect } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { Film, ScriptItem } from '@/types';

interface HomeScreenProps {
  films: Film[];
  scripts: ScriptItem[];
  savedFilmIds: string[];
  unlockedFilmIds: string[];
  toolFilter: string | null;
  onClearToolFilter: () => void;
  onSelectFilm: (filmId: string) => void;
  onSelectScript: (scriptId: string) => void;
  onToggleSave: (filmId: string, e: React.MouseEvent) => void;
  onOpenScriptsMarketplace: () => void;
  onOpenGiftModal: (film: Film) => void;
}
type Sort = 'latest' | 'title' | 'price';

const SORTS: Record<Sort, (a: Film, b: Film) => number> = {
  latest: (a, b) => b.year - a.year || a.title.localeCompare(b.title),
  title: (a, b) => a.title.localeCompare(b.title),
  price: (a, b) => a.price - b.price,
};

/** Matches the grid breakpoints below, so the detail panel lands under the right row. */
function useColumns() {
  const read = () => {
    const w = window.innerWidth;
    return w >= 1280 ? 6 : w >= 1024 ? 5 : w >= 768 ? 4 : w >= 640 ? 3 : 2;
  };
  const [cols, setCols] = useState(read);
  useEffect(() => {
    const onResize = () => setCols(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return cols;
}

export function HomeScreen({
  films,
  scripts,
  savedFilmIds,
  unlockedFilmIds,
  toolFilter,
  onClearToolFilter,
  onSelectFilm,
  onSelectScript,
  onToggleSave,
  onOpenScriptsMarketplace,
  onOpenGiftModal,
}: HomeScreenProps) {
  const cols = useColumns();
  const [genres, setGenres] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('latest');
  const [openId, setOpenId] = useState<string | null>(null);

  const heroFilms = useMemo(() => {
    const featured = films.filter((f) => f.featured);
    return [...featured, ...films.filter((f) => !f.featured)].slice(0, 5);
  }, [films]);
  const allGenres = useMemo(() => Array.from(new Set(films.map((f) => f.genre))), [films]);

  const visible = useMemo(
    () =>
      films
        .filter((f) => !toolFilter || f.tools.includes(toolFilter))
        .filter((f) => genres.length === 0 || genres.includes(f.genre))
        .sort(SORTS[sort]),
    [films, toolFilter, genres, sort]
  );

  const openIndex = visible.findIndex((f) => f.id === openId);
  const openFilm = openIndex >= 0 ? visible[openIndex] : null;
  const panelAfter = openFilm ? Math.min(visible.length - 1, (Math.floor(openIndex / cols) + 1) * cols - 1) : -1;
  // Remember the slot so the panel can animate closed in the place it was opened.
  const slotRef = useRef(-1);
  if (openFilm) slotRef.current = panelAfter;
  const panelSlot = Math.min(slotRef.current, visible.length - 1);

  const resetFilters = () => {
    setGenres([]);
    onClearToolFilter();
  };

  const cardProps = (film: Film) => ({
    film,
    saved: savedFilmIds.includes(film.id),
    unlocked: unlockedFilmIds.includes(film.id),
    onToggleSave,
  });

  return (
    <div>
      {!toolFilter && heroFilms.length > 0 && (
        <>
          <HeroCarousel
            films={heroFilms}
            savedFilmIds={savedFilmIds}
            unlockedFilmIds={unlockedFilmIds}
            onGift={onOpenGiftModal}
            onSelectScript={onSelectScript}
            onWatch={onSelectFilm}
            onToggleSave={onToggleSave}
          />
        </>
      )}

      <section className={cn('container-page', toolFilter ? 'pt-28 lg:pt-32' : 'pt-20 lg:pt-28')}>
        {toolFilter && (
          <div className="mb-6 flex flex-wrap items-center gap-4">
            <h1 className="text-3xl font-bold tracking-tight">
              Showing cinema crafted with <span className="text-primary">{toolFilter}</span>
            </h1>
            <span className="text-sm text-muted-foreground">
              ({visible.length} {visible.length === 1 ? 'film' : 'films'})
            </span>
            <Button variant="secondary" size="sm" onClick={onClearToolFilter}>
              <X /> Clear filter
            </Button>
          </div>
        )}
        <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:gap-3 sm:px-0">
          {allGenres.map((g) => (
            <Chip
              key={g}
              selected={genres.includes(g)}
              onClick={() => setGenres((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]))}
            >
              {g}
            </Chip>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-x-8 gap-y-4">
          <label className="flex items-center gap-3 text-sm text-muted-foreground">
            Sort by
            <NativeSelect value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="w-36">
              <option value="latest">Latest</option>
              <option value="title">Title, A to Z</option>
              <option value="price">Price</option>
            </NativeSelect>
          </label>
        </div>

        {visible.length > 0 ? (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-6 xl:grid-cols-6">
            {visible.map((film, i) => (
              <Fragment key={film.id}>
                <motion.div
                  layout="position"
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: (i % cols) * 0.05, ease: [0.22, 1, 0.36, 1] }}
                >
                  <PosterCard
                    {...cardProps(film)}
                    active={film.id === openId}
                    onSelect={(id) => setOpenId((cur) => (cur === id ? null : id))}
                  />
                </motion.div>
                {i === panelSlot ? (
                  <AnimatePresence>
                    {openFilm && (
                      <FilmDetailPanel
                        key="panel"
                        film={openFilm}
                        films={films}
                        saved={savedFilmIds.includes(openFilm.id)}
                        unlocked={unlockedFilmIds.includes(openFilm.id)}
                        pointerX={(((openIndex % cols) + 0.5) / cols) * 100}
                        onWatch={onSelectFilm}
                        onToggleSave={onToggleSave}
                        onSelect={onSelectFilm}
                        onClose={() => setOpenId(null)}
                      />
                    )}
                  </AnimatePresence>
                ) : null}
              </Fragment>
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-dashed px-6 py-16 text-center">
            <p className="text-lg font-semibold">{toolFilter ? `No films found using ${toolFilter} yet.` : 'No films match your current filters.'}</p>
            <Button variant="secondary" className="mt-5" onClick={resetFilters}>
              Browse All Cinema
            </Button>
          </div>
        )}
      </section>

      <section className="container-page pt-24 lg:pt-32">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="mb-3 text-sm font-semibold text-primary">Script-to-Screen Pipeline</p>
            <TextReveal onView text="Script Marketplace Peek" className="text-4xl font-bold tracking-[-0.03em] sm:text-5xl" />
            <p className="mt-3 max-w-lg text-muted-foreground">
              License vetted screenplays with built-in revenue splits and character reference packs.
            </p>
          </div>
          <Button variant="outline" onClick={onOpenScriptsMarketplace}>
            Browse All Scripts
          </Button>
        </div>
        <ul className="mt-8 border-t">
          {scripts.slice(0, 3).map((s) => (
            <ScriptRow key={s.id} script={s} onSelect={onSelectScript} />
          ))}
        </ul>
      </section>
    </div>
  );
}

