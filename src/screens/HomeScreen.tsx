import React, { useEffect, useState } from 'react';
import {
  Play,
  FileText,
  Volume2,
  VolumeX,
  Pause,
  ArrowRight,
  Cpu,
  X,
  Sparkles,
  CheckCircle2,
  Percent,
  Gift,
  Lock,
  Snowflake,
  Layers,
} from 'lucide-react';
import { FilmCard } from '../components/FilmCard';
import { SnowOverlay } from '../components/SnowOverlay';
import { ADVENT_NIGHTS, FESTIVE_BUNDLES, getCreatorById } from '../data/mockData';
import { SeasonTheme } from '../config/season';
import { CheckoutItem, FestiveBundle, Film, RailCategory, ScriptItem } from '../types';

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

const RAILS: RailCategory[] = [
  'Trending Shorts',
  'Episodic Series',
  'Cyberpunk & Sci-Fi',
  'New Releases',
];

function formatCountdown(targetMs: number, nowMs: number) {
  const diff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const d = Math.floor(diff / 86400);
  const h = Math.floor((diff % 86400) / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  if (d > 0) return `${d}d ${h.toString().padStart(2, '0')}h ${m.toString().padStart(2, '0')}m`;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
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
}) => {
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const isChristmas = seasonTheme === 'christmas';

  useEffect(() => {
    if (!isChristmas) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isChristmas]);

  const featuredFilm = films.find((f) => f.featured) ?? films[0];
  const holidayFilms = films.filter((f) => f.holiday);
  const filteredFilms = toolFilter
    ? films.filter((f) => f.tools.includes(toolFilter))
    : films;

  const handleBundleCheckout = (bundle: FestiveBundle) => {
    const platformFee = +(bundle.bundlePrice * 0.15).toFixed(2);
    const creatorNet = +(bundle.bundlePrice - platformFee).toFixed(2);
    onOpenCheckout({
      type: 'festive-bundle',
      id: bundle.id,
      title: bundle.title,
      subtitle: `${bundle.filmIds.length} films · Save ${bundle.savingsPercent}% festive bundle`,
      thumbnail: bundle.coverImage,
      price: bundle.bundlePrice,
      originalPrice: bundle.originalPrice,
      platformFee,
      creatorNet,
      bundleFilmIds: bundle.filmIds,
    });
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] pb-24 lg:pb-16">
      {/* Tool Filter Active Banner (when user clicked an AI model tag like Kling 1.6) */}
      {toolFilter && (
        <div className="border-b border-[#FF4D00]/30 bg-[#FF4D00]/10 pt-16">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 lg:px-8">
            <div className="flex items-center gap-2.5 text-[13px]">
              <Cpu className="h-4 w-4 text-[#FF4D00]" />
              <span className="text-[#F4F4F6]">
                Showing cinema crafted with{' '}
                <span className="rounded-full bg-[#FF4D00]/20 px-2.5 py-0.5 font-mono text-[12px] font-medium text-[#FF4D00]">
                  {toolFilter}
                </span>
              </span>
              <span className="font-mono text-[11px] text-[#9A9AA6]">
                ({filteredFilms.length} {filteredFilms.length === 1 ? 'film' : 'films'})
              </span>
            </div>
            <button
              type="button"
              onClick={onClearToolFilter}
              className="flex items-center gap-1 rounded-[6px] border border-[#27272F] bg-[#141418] px-3 py-1 text-[12px] text-[#F4F4F6] hover:bg-[#1E1E24]"
            >
              <X className="h-3.5 w-3.5" />
              Clear filter
            </button>
          </div>
        </div>
      )}

      {/* Hero Stage (Hidden when filtering by a specific tool for cleaner results) */}
      {!toolFilter && (
        <>
          {/* DESKTOP HERO STAGE: 100vw, 75vh height */}
          <section className="relative hidden md:block h-[75vh] min-h-[540px] max-h-[760px] w-full overflow-hidden bg-[#0A0A0C] film-grain">
            <img
              src={featuredFilm.thumbnail}
              alt={featuredFilm.title}
              className={`h-full w-full object-cover object-center animate-ken-burns ${
                !playing ? 'animate-ken-burns-paused' : ''
              }`}
            />

            {/* Cinematic vignette gradients (with subtle frosted-glass bottom scrim in Christmas Special) */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A0A0C] via-[#0A0A0C]/65 to-transparent" />
            <div
              className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-transparent to-[#0A0A0C]/45 ${
                isChristmas ? 'after:absolute after:inset-x-0 after:bottom-0 after:h-28 after:backdrop-blur-[2px] after:bg-gradient-to-t after:from-[#090B0E]/90 after:to-transparent' : ''
              }`}
            />

            {/* Ambient low-opacity pixel-snow strictly inside the Hero banner area */}
            <SnowOverlay active={isChristmas} />

            {/* Left-aligned overlay */}
            <div className="absolute inset-0 mx-auto flex max-w-[1440px] items-end pb-16 lg:pb-20 px-6 lg:px-8">
              <div className="max-w-xl space-y-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  {isChristmas ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/15 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#D4AF37] backdrop-blur-md shadow-[0_0_20px_rgba(212,175,55,0.22)]">
                      <Snowflake className="h-3 w-3" />
                      CHRISTMAS SPECIAL · 2026
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF4D00] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-white shadow-[0_0_20px_rgba(255,77,0,0.45)]">
                      <Sparkles className="h-3 w-3" />
                      FEATURED RELEASE
                    </span>
                  )}
                  <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#F4F4F6] backdrop-blur-md">
                    {isChristmas ? 'Winter Screening Room' : 'Primax Original'}
                  </span>
                  {playing && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-2.5 py-1 font-mono text-[10px] text-[#9A9AA6] backdrop-blur-md">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF4D00]" />
                      TRAILER LOOP
                    </span>
                  )}
                </div>

                <h1 className="font-display text-5xl lg:text-6xl font-bold leading-[1.03] tracking-[-0.03em] text-[#F4F4F6] drop-shadow-lg">
                  {featuredFilm.title}
                </h1>

                <p className="line-clamp-2 text-[15px] lg:text-[16px] leading-relaxed text-[#D4D4DC]">
                  {featuredFilm.logline}
                </p>

                {/* Runtime / genre / tool tags */}
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#9A9AA6]">
                  <span className="rounded bg-[#141418]/80 border border-[#27272F] px-2 py-0.5 text-[#F4F4F6]">
                    {featuredFilm.resolution}
                  </span>
                  <span>{featuredFilm.runtime}</span>
                  <span>·</span>
                  <span>{featuredFilm.genre}</span>
                  <span>·</span>
                  <span>{featuredFilm.year}</span>
                  <span>·</span>
                  <span className="text-[#F4F4F6]">{featuredFilm.tools[0]}</span>
                </div>

                {/* CTAs */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectFilm(featuredFilm.id)}
                    className={`flex h-12 items-center gap-2.5 rounded-[6px] bg-[#FF4D00] px-6 font-display text-[14px] font-semibold text-white transition-all hover:brightness-110 active:scale-[0.99] ${
                      isChristmas
                        ? 'shadow-[0_8px_28px_rgba(225,29,72,0.4)]'
                        : 'shadow-[0_8px_28px_rgba(255,77,0,0.35)]'
                    }`}
                  >
                    <Play className="h-4 w-4 fill-white" />
                    {isChristmas
                      ? 'Watch Free Holiday Short'
                      : unlockedFilmIds.includes(featuredFilm.id)
                        ? 'Watch Full Film'
                        : `Watch Trailer / Unlock — $${featuredFilm.price.toFixed(0)}`}
                  </button>

                  {isChristmas && (
                    <button
                      type="button"
                      onClick={() => onOpenGiftModal(featuredFilm)}
                      className="flex h-12 items-center gap-2 rounded-[6px] border border-[#D4AF37]/65 bg-[#D4AF37]/10 px-5 font-display text-[14px] font-semibold text-[#D4AF37] backdrop-blur-md transition-all hover:bg-[#D4AF37] hover:text-[#090B0E]"
                    >
                      <Gift className="h-4 w-4" />
                      Gift This Film
                    </button>
                  )}

                  {featuredFilm.scriptId && (
                    <button
                      type="button"
                      onClick={() => onSelectScript(featuredFilm.scriptId!)}
                      className="flex h-12 items-center gap-2 rounded-[6px] border border-[#27272F] bg-[#141418]/85 px-5 font-display text-[14px] font-semibold text-[#F4F4F6] backdrop-blur-md transition-all hover:border-[#3B82F6] hover:bg-[#3B82F6]/15 hover:text-[#3B82F6]"
                    >
                      <FileText className="h-4 w-4" />
                      View Script
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Subtle Trailer Loop Controls (Bottom Right) */}
            <div className="absolute bottom-16 right-8 hidden lg:flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 text-[#F4F4F6] backdrop-blur-md transition-colors hover:border-[#FF4D00] hover:text-[#FF4D00]"
                title={playing ? 'Pause trailer loop' : 'Play trailer loop'}
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 text-[#F4F4F6] backdrop-blur-md transition-colors hover:border-[#FF4D00] hover:text-[#FF4D00]"
                title={muted ? 'Unmute preview' : 'Mute preview'}
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          </section>

          {/* MOBILE HERO: Tall 4:5 poster card with gradient scrim + full-width stacked CTAs */}
          <section className="px-4 pt-20 md:hidden">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418] film-grain">
              <img
                src={featuredFilm.thumbnail}
                alt={featuredFilm.title}
                className="h-full w-full object-cover object-center animate-ken-burns"
              />
              <SnowOverlay active={isChristmas} />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/45 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 space-y-3 p-5">
                <div className="flex items-center gap-2">
                  {isChristmas ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37] backdrop-blur-sm">
                      <Snowflake className="h-2.5 w-2.5" />
                      CHRISTMAS SPECIAL · 2026
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FF4D00] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                      FEATURED RELEASE
                    </span>
                  )}
                  <span className="font-mono text-[10px] text-[#D4D4DC]">
                    {featuredFilm.runtime}
                  </span>
                </div>
                <h1 className="font-display text-3xl font-bold leading-tight text-[#F4F4F6]">
                  {featuredFilm.title}
                </h1>
                <p className="line-clamp-2 text-[13px] leading-relaxed text-[#D4D4DC]">
                  {featuredFilm.logline}
                </p>

                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectFilm(featuredFilm.id)}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-[6px] bg-[#FF4D00] font-display text-[14px] font-semibold text-white"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    {isChristmas
                      ? 'Watch Free Holiday Short'
                      : `Watch Trailer / Unlock — $${featuredFilm.price.toFixed(0)}`}
                  </button>
                  <div className="flex gap-2">
                    {isChristmas && (
                      <button
                        type="button"
                        onClick={() => onOpenGiftModal(featuredFilm)}
                        className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[6px] border border-[#D4AF37]/60 bg-[#D4AF37]/10 font-display text-[13px] font-semibold text-[#D4AF37]"
                      >
                        <Gift className="h-4 w-4" />
                        Gift Film
                      </button>
                    )}
                    {featuredFilm.scriptId && (
                      <button
                        type="button"
                        onClick={() => onSelectScript(featuredFilm.scriptId!)}
                        className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[6px] border border-[#27272F] bg-[#141418]/90 font-display text-[13px] font-semibold text-[#F4F4F6]"
                      >
                        <FileText className="h-4 w-4 text-[#3B82F6]" />
                        View Script
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Cinema Rails */}
      <div className="mx-auto max-w-[1440px] space-y-12 px-4 pt-10 lg:px-8 lg:pt-12">
        {toolFilter ? (
          <section>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl lg:text-2xl font-bold text-[#F4F4F6]">
                Filtered Results
              </h2>
            </div>
            {filteredFilms.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
                {filteredFilms.map((film) => (
                  <FilmCard
                    key={film.id}
                    film={film}
                    saved={savedFilmIds.includes(film.id)}
                    unlocked={unlockedFilmIds.includes(film.id)}
                    onSelect={onSelectFilm}
                    onToggleSave={onToggleSave}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-12 text-center">
                <p className="text-[#9A9AA6]">No films found using {toolFilter} yet.</p>
                <button
                  type="button"
                  onClick={onClearToolFilter}
                  className="mt-4 rounded-[6px] bg-[#FF4D00] px-4 py-2 text-[13px] font-semibold text-white"
                >
                  Browse All Cinema
                </button>
              </div>
            )}
          </section>
        ) : (
          <>
            {/* CHRISTMAS SPECIAL — CURATED HOLIDAY RAILS */}
            {isChristmas && (
              <>
                {/* 1. 24 Nights of Animation (Advent-style rail with countdown timers) */}
                <section>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="h-4 w-[3px] rounded-full bg-[#D4AF37]" />
                      <h2 className="font-display text-lg lg:text-xl font-bold tracking-[-0.02em] text-[#F4F4F6]">
                        24 Nights of Animation
                      </h2>
                      <span className="rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#D4AF37]">
                        WINTER ADVENT
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-[#9A9AA6]">
                      20 / 24 UNLOCKED
                    </span>
                  </div>

                  <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:px-0">
                    {ADVENT_NIGHTS.map((entry) => {
                      const locked = entry.unlockTimestamp > nowMs;
                      return (
                        <article
                          key={entry.night}
                          onClick={() => !locked && onSelectFilm(entry.filmId)}
                          className={`group relative flex w-[180px] sm:w-[196px] shrink-0 flex-col overflow-hidden rounded-[8px] border transition-all ${
                            locked
                              ? 'cursor-default border-[#252A34] bg-[#12151B]/70'
                              : 'cursor-pointer border-[#252A34] bg-[#12151B] hover:border-[#D4AF37]/65'
                          }`}
                        >
                          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#090B0E]">
                            <img
                              src={entry.thumbnail}
                              alt={entry.title}
                              className={`h-full w-full object-cover transition-transform duration-500 ${
                                locked
                                  ? 'scale-105 opacity-25 blur-[4px]'
                                  : 'group-hover:scale-105'
                              }`}
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#090B0E]/90 via-transparent to-transparent" />

                            <span
                              className={`absolute left-2 top-2 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                                locked
                                  ? 'border border-[#252A34] bg-[#12151B]/90 text-[#9A9AA6]'
                                  : 'bg-[#D4AF37] text-[#090B0E]'
                              }`}
                            >
                              NIGHT {entry.night.toString().padStart(2, '0')}
                            </span>

                            {locked ? (
                              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 backdrop-blur-[2px]">
                                <Lock className="h-4 w-4 text-[#D4AF37]" />
                                <span className="rounded bg-black/75 border border-[#D4AF37]/30 px-2 py-0.5 font-mono text-[10px] text-[#D4AF37]">
                                  {formatCountdown(entry.unlockTimestamp, nowMs)}
                                </span>
                              </div>
                            ) : (
                              <span className="absolute bottom-2 right-2 font-mono text-[10px] text-[#F4F4F6]">
                                {entry.runtime}
                              </span>
                            )}
                          </div>
                          <div className="p-2.5">
                            <p className="truncate font-display text-[13px] font-semibold text-[#F4F4F6]">
                              {locked ? `Unlocks ${entry.unlockDateLabel}` : entry.title}
                            </p>
                            <p className="font-mono text-[10px] text-[#9A9AA6]">
                              {locked ? 'Daily screening · 6:00 PM' : entry.unlockDateLabel}
                            </p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>

                {/* 2. Holiday Sci-Fi & Cozy Fantasy */}
                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="h-4 w-[3px] rounded-full bg-[#E11D48]" />
                      <h2 className="font-display text-lg lg:text-xl font-bold tracking-[-0.02em] text-[#F4F4F6]">
                        Holiday Sci-Fi & Cozy Fantasy
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] text-[#D4AF37]">FESTIVAL SELECTION</span>
                  </div>

                  <div className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 lg:grid-cols-4 lg:gap-5">
                    {holidayFilms.map((film) => (
                      <div key={`holiday-${film.id}`} className="w-[75vw] shrink-0 md:w-auto">
                        <FilmCard
                          film={film}
                          saved={savedFilmIds.includes(film.id)}
                          unlocked={unlockedFilmIds.includes(film.id)}
                          onSelect={onSelectFilm}
                          onToggleSave={onToggleSave}
                        />
                      </div>
                    ))}
                  </div>
                </section>

                {/* 3. Festive Bundles (Save 30%) */}
                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="h-4 w-[3px] rounded-full bg-[#D4AF37]" />
                      <h2 className="font-display text-lg lg:text-xl font-bold tracking-[-0.02em] text-[#F4F4F6]">
                        Festive Bundles (Save 30%)
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] text-[#9A9AA6]">
                      ONE-CLICK UNLOCKS
                    </span>
                  </div>

                  <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
                    {FESTIVE_BUNDLES.map((bundle) => (
                      <article
                        key={bundle.id}
                        className="group flex w-[80vw] shrink-0 flex-col justify-between overflow-hidden rounded-[8px] border border-[#D4AF37]/30 bg-[#12151B] transition-all hover:border-[#D4AF37]/75 md:w-auto"
                      >
                        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#090B0E]">
                          <img
                            src={bundle.coverImage}
                            alt={bundle.title}
                            className="h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#12151B] via-[#12151B]/25 to-transparent" />
                          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#D4AF37] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#090B0E]">
                            <Layers className="h-3 w-3" />
                            {bundle.badge}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-4 space-y-4">
                          <div>
                            <h3 className="font-display text-lg font-bold text-[#F4F4F6]">
                              {bundle.title}
                            </h3>
                            <p className="mt-1 text-[12px] text-[#9A9AA6]">{bundle.subtitle}</p>
                          </div>
                          <div className="flex items-center justify-between gap-3 border-t border-[#252A34] pt-3.5">
                            <div>
                              <span className="mr-2 font-mono text-[12px] text-[#9A9AA6] line-through">
                                ${bundle.originalPrice.toFixed(2)}
                              </span>
                              <span className="font-mono text-[18px] font-bold text-[#D4AF37]">
                                ${bundle.bundlePrice.toFixed(2)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleBundleCheckout(bundle)}
                              className="flex h-9 items-center gap-1.5 rounded-[6px] bg-[#D4AF37] px-4 font-display text-[12px] font-bold text-[#090B0E] hover:brightness-110"
                            >
                              Unlock Bundle
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              </>
            )}

            {RAILS.map((rail) => {
              const railFilms = films.filter((f) => f.rails.includes(rail));
              if (railFilms.length === 0) return null;
              return (
                <section key={rail}>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="h-4 w-[3px] rounded-full bg-[#FF4D00]" />
                      <h2 className="font-display text-lg lg:text-xl font-bold tracking-[-0.02em] text-[#F4F4F6]">
                        {rail}
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] text-[#9A9AA6]">
                      {railFilms.length} TITLES
                    </span>
                  </div>

                  {/* Desktop 4-column grid; Mobile horizontal swipe carousel (1.3 cards visible) */}
                  <div className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 lg:grid-cols-4 lg:gap-5">
                    {railFilms.map((film) => (
                      <div key={`${rail}-${film.id}`} className="w-[75vw] shrink-0 md:w-auto">
                        <FilmCard
                          film={film}
                          saved={savedFilmIds.includes(film.id)}
                          unlocked={unlockedFilmIds.includes(film.id)}
                          onSelect={onSelectFilm}
                          onToggleSave={onToggleSave}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </>
        )}

        {/* Script Marketplace Peek directly below cinema rails */}
        <section className="rounded-[8px] border border-[#3B82F6]/25 bg-gradient-to-br from-[#141418] via-[#141418] to-[#3B82F6]/[0.07] p-5 lg:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3B82F6]/40 bg-[#3B82F6]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3B82F6]">
                <FileText className="h-3 w-3" />
                Script-to-Screen Pipeline
              </span>
              <h2 className="mt-2.5 font-display text-2xl lg:text-3xl font-bold tracking-[-0.02em] text-[#F4F4F6]">
                Script Marketplace Peek
              </h2>
              <p className="mt-1 text-[14px] text-[#9A9AA6]">
                License vetted screenplays with built-in revenue splits and character reference packs.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenScriptsMarketplace}
              className="flex h-10 items-center gap-2 rounded-[6px] border border-[#3B82F6]/45 bg-[#3B82F6]/10 px-4 font-display text-[13px] font-semibold text-[#3B82F6] transition-all hover:bg-[#3B82F6] hover:text-white"
            >
              Browse All Scripts
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5 pb-1 md:mx-0 md:grid md:grid-cols-3 md:px-0">
            {scripts.slice(0, 3).map((script) => {
              const writer = getCreatorById(script.writerId);
              return (
                <article
                  key={script.id}
                  onClick={() => onSelectScript(script.id)}
                  className="group flex w-[76vw] shrink-0 cursor-pointer flex-col justify-between rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-5 transition-all hover:border-[#3B82F6]/60 hover:bg-[#141418] md:w-auto"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#3B82F6]/15 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#3B82F6]">
                        {script.genre} / {script.format}
                      </span>
                      <span className="font-mono text-[11px] text-[#9A9AA6]">
                        {script.pageCount} pp
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-[17px] font-bold text-[#F4F4F6] group-hover:text-[#3B82F6] transition-colors">
                      {script.title}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-[#9A9AA6]">
                      BY {writer.name.toUpperCase()}
                    </p>
                    <p className="mt-3 line-clamp-3 font-script text-[12px] leading-relaxed text-[#D4D4DC]/85">
                      {script.logline}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3 border-t border-[#27272F] pt-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {script.productionReady && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] text-[#10B981]">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          Production Ready
                        </span>
                      )}
                      {script.coRevenueShare && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#3B82F6]/35 bg-[#3B82F6]/10 px-2 py-0.5 font-mono text-[10px] text-[#3B82F6]">
                          <Percent className="h-2.5 w-2.5" />
                          Co-Rev Share
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-[#9A9AA6]">Non-Excl. / Excl.</span>
                      <span className="font-mono text-[13px] font-semibold text-[#F4F4F6]">
                        ${script.nonExclusivePrice} <span className="text-[#9A9AA6]">/</span>{' '}
                        <span className="text-[#3B82F6]">${script.exclusivePrice}</span>
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
