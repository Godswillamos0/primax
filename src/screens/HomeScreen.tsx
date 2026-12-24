import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Clapperboard,
  Clock,
  Cpu,
  Film as FilmIcon,
  Gift,
  Layers,
  Lock,
  Sparkle,
  Star,
  TrendingUp,
  X,
} from 'lucide-react';
import { FilmDetailPanel } from '@/components/FilmDetailPanel';
import { HeroCarousel } from '@/components/HeroCarousel';
import { TextReveal } from '@/components/motion/TextReveal';
import { PosterCard } from '@/components/PosterCard';
import { PosterRow } from '@/components/PosterRow';
import { ScriptRow } from '@/components/ScriptRow';
import { SectionTabs } from '@/components/SectionTabs';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { NativeSelect } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import type { SeasonTheme } from '@/config/season';
import { ADVENT_NIGHTS, FESTIVE_BUNDLES } from '@/data/mockData';
import { money } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { CheckoutItem, FestiveBundle, Film, RailCategory, ScriptItem } from '@/types';

interface HomeScreenProps {
  seasonTheme: SeasonTheme;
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
  onOpenCheckout: (item: CheckoutItem) => void;
}

type FilmTab = 'all' | 'Trending Shorts' | 'Episodic Series';
type Sort = 'latest' | 'rating' | 'title' | 'price';

const RAIL_TABS = [
  { value: 'Trending Shorts' as const, label: 'Trending Shorts', icon: TrendingUp },
  { value: 'Episodic Series' as const, label: 'Episodic Series', icon: Layers },
  { value: 'Cyberpunk & Sci-Fi' as const, label: 'Cyberpunk & Sci-Fi', icon: Cpu },
  { value: 'New Releases' as const, label: 'New Releases', icon: Sparkle },
];

const FILM_TABS = [
  { value: 'all' as const, label: 'Cinema', icon: Clapperboard },
  { value: 'Trending Shorts' as const, label: 'Trending Shorts', icon: FilmIcon },
  { value: 'Episodic Series' as const, label: 'Episodic Series', icon: Layers },
];

const SORTS: Record<Sort, (a: Film, b: Film) => number> = {
  // Same year: fewer views means a more recent release.
  latest: (a, b) => b.year - a.year || a.views - b.views,
  rating: (a, b) => Number(b.rating) - Number(a.rating),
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

function countdown(target: number, now: number) {
  const s = Math.max(0, Math.floor((target - now) / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
}

export function HomeScreen({
  seasonTheme,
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
  onOpenCheckout,
}: HomeScreenProps) {
  const isChristmas = seasonTheme === 'christmas';
  const cols = useColumns();
  const [rail, setRail] = useState<RailCategory>('Trending Shorts');
  const [filmTab, setFilmTab] = useState<FilmTab>('all');
  const [genres, setGenres] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('latest');
  const [minRating, setMinRating] = useState(4);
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
        .filter((f) => filmTab === 'all' || f.rails.includes(filmTab))
        .filter((f) => genres.length === 0 || genres.includes(f.genre))
        .filter((f) => Number(f.rating) >= minRating)
        .sort(SORTS[sort]),
    [films, toolFilter, filmTab, genres, minRating, sort]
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
    setMinRating(4);
    setFilmTab('all');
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
      {!toolFilter && (
        <>
          <HeroCarousel
            films={heroFilms}
            savedFilmIds={savedFilmIds}
            unlockedFilmIds={unlockedFilmIds}
            isChristmas={isChristmas}
            onGift={onOpenGiftModal}
            onSelectScript={onSelectScript}
            onWatch={onSelectFilm}
            onToggleSave={onToggleSave}
          />

          <section className="pt-8 lg:pt-12">
            <div className="container-page">
              <SectionTabs label="Browse films" items={RAIL_TABS} value={rail} onChange={setRail} />
            </div>
            <motion.div
              key={rail}
              className="mt-8"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <PosterRow label={RAIL_TABS.find((t) => t.value === rail)!.label}>
                {films.filter((f) => f.rails.includes(rail)).map((film) => (
                  <div key={film.id} className="w-40 shrink-0 snap-start sm:w-48 xl:w-[196px]">
                    <PosterCard {...cardProps(film)} onSelect={onSelectFilm} />
                  </div>
                ))}
              </PosterRow>
            </motion.div>
          </section>

          {isChristmas && (
            <>
              <ChristmasSection films={films} onSelectFilm={onSelectFilm} onGift={onOpenGiftModal} onCheckout={onOpenCheckout} />
              <section className="pt-20 lg:pt-28">
                <div className="container-page flex flex-wrap items-end justify-between gap-4">
                  <TextReveal
                    onView
                    text="Holiday Sci-Fi & Cozy Fantasy"
                    className="text-3xl font-bold tracking-[-0.03em] sm:text-5xl"
                  />
                  <span className="text-sm font-semibold text-primary">FESTIVAL SELECTION</span>
                </div>
                <div className="mt-8">
                  <PosterRow label="Holiday Sci-Fi & Cozy Fantasy">
                    {films
                      .filter((f) => f.holiday)
                      .map((film) => (
                        <div key={film.id} className="w-40 shrink-0 snap-start sm:w-48 lg:w-[calc((min(100vw,1400px)-9.5rem)/4)] lg:max-w-[312px]">
                          <PosterCard {...cardProps(film)} onSelect={onSelectFilm} />
                        </div>
                      ))}
                  </PosterRow>
                </div>
              </section>
            </>
          )}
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
        <SectionTabs label="Film type" items={FILM_TABS} value={filmTab} onChange={setFilmTab} />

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

        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <label className="flex items-center gap-3 text-sm text-muted-foreground">
            Sort by
            <NativeSelect value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="w-36">
              <option value="latest">Latest</option>
              <option value="rating">Rating</option>
              <option value="title">Title, A to Z</option>
              <option value="price">Price</option>
            </NativeSelect>
          </label>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted-foreground">Rated at least</span>
            <Slider
              aria-label="Minimum rating"
              min={4}
              max={5}
              step={0.1}
              value={[minRating]}
              onValueChange={([v]) => setMinRating(v)}
              className="w-32 sm:w-40"
            />
            <span className="flex w-12 items-center gap-1 font-semibold">
              <Star className="size-3.5 fill-primary text-primary" />
              {minRating.toFixed(1)}
            </span>
          </div>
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

function ChristmasSection({
  films,
  onSelectFilm,
  onGift,
  onCheckout,
}: {
  films: Film[];
  onSelectFilm: (id: string) => void;
  onGift: (film: Film) => void;
  onCheckout: (item: CheckoutItem) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const released = ADVENT_NIGHTS.filter((n) => n.unlockTimestamp <= now);
  const upcoming = ADVENT_NIGHTS.filter((n) => n.unlockTimestamp > now);
  // Newest first, with the next locked nights leading the row.
  const nights = [...upcoming.slice(0, 2).reverse(), ...[...released].reverse()];
  const giftFilm = films.find((f) => f.featured) ?? films[0];

  const buyBundle = (b: FestiveBundle) => {
    const platformFee = +(b.bundlePrice * 0.15).toFixed(2);
    onCheckout({
      type: 'festive-bundle',
      id: b.id,
      title: b.title,
      subtitle: `${b.filmIds.length} films · Save ${b.savingsPercent}% festive bundle`,
      thumbnail: b.coverImage,
      price: b.bundlePrice,
      originalPrice: b.originalPrice,
      platformFee,
      creatorNet: +(b.bundlePrice - platformFee).toFixed(2),
      bundleFilmIds: b.filmIds,
    });
  };

  return (
    <section className="mt-20 bg-primary py-14 text-primary-foreground lg:mt-28 lg:py-20">
      <div className="container-page flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="mb-3 text-sm font-semibold">WINTER ADVENT</p>
          <TextReveal
            onView
            text="24 Nights of Animation"
            className="text-4xl font-bold tracking-[-0.03em] sm:text-6xl"
          />
          <p className="mt-3 text-primary-foreground/80">
            {released.length} / {ADVENT_NIGHTS.length} UNLOCKED · Daily screening · 6:00 PM
          </p>
        </div>
        <Button
          className="bg-primary-foreground text-foreground hover:bg-primary-foreground/85"
          onClick={() => onGift(giftFilm)}
        >
          <Gift /> Gift This Film
        </Button>
      </div>

      <div className="mt-10">
        <PosterRow label="24 Nights of Animation">
          {nights.map((n) => {
            const locked = n.unlockTimestamp > now;
            return (
              <button
                key={n.night}
                type="button"
                disabled={locked}
                onClick={() => onSelectFilm(n.filmId)}
                className="group w-60 shrink-0 snap-start text-left sm:w-72"
              >
                <span className="relative block aspect-video overflow-hidden rounded-lg bg-primary-foreground">
                  <img
                    src={n.thumbnail}
                    alt=""
                    loading="lazy"
                    className={cn(
                      'size-full object-cover transition-transform duration-500',
                      locked ? 'opacity-25 grayscale' : 'group-hover:scale-105'
                    )}
                  />
                  <span className="absolute bottom-2 left-3 text-5xl font-bold tracking-[-0.05em] text-primary">
                    {n.night}
                  </span>
                  {locked && <Lock className="absolute top-3 right-3 size-4 text-primary" />}
                </span>
                <span className="mt-3 flex items-baseline justify-between gap-3">
                  <span className="truncate font-semibold">{locked ? `Unlocks ${n.unlockDateLabel}` : n.title}</span>
                  <span className="flex shrink-0 items-center gap-1 text-sm text-primary-foreground/75">
                    {locked && <Clock className="size-3.5" />}
                    {locked ? countdown(n.unlockTimestamp, now) : n.runtime}
                  </span>
                </span>
              </button>
            );
          })}
        </PosterRow>
      </div>

      <div className="container-page mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h3 className="text-2xl font-bold tracking-tight">Festive Bundles (Save 30%)</h3>
          <span className="text-sm">ONE-CLICK UNLOCKS</span>
        </div>
        <ul className="mt-5 border-t border-primary-foreground/25">
          {FESTIVE_BUNDLES.map((b) => (
            <li
              key={b.id}
              className="grid grid-cols-[7.5rem_1fr] items-center gap-x-4 gap-y-3 border-b border-primary-foreground/25 py-4 sm:flex sm:gap-x-6"
            >
              <img src={b.coverImage} alt="" className="aspect-video w-24 rounded-md object-cover sm:w-28" />
              <div className="min-w-0 flex-1">
                <p className="leading-snug font-semibold sm:text-lg">{b.title}</p>
                <p className="text-xs font-semibold">{b.badge}</p>
                <p className="text-sm text-primary-foreground/75">{b.subtitle}</p>
              </div>
              <p className="text-lg font-bold whitespace-nowrap">
                <s className="mr-2 block text-sm sm:inline font-normal text-primary-foreground/70">{money(b.originalPrice)}</s>
                {money(b.bundlePrice)}
              </p>
              <Button
                className="justify-self-end bg-primary-foreground text-foreground hover:bg-primary-foreground/85"
                onClick={() => buyBundle(b)}
              >
                Unlock Bundle
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
