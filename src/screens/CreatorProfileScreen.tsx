import React, { useState } from 'react';
import {
  Check,
  UserPlus,
  UserCheck,
  Globe,
  MapPin,
  Play,
  Package,
  Pin,
  CheckCircle2,
  Percent,
} from 'lucide-react';
import { FilmCard } from '../components/FilmCard';
import { Creator, Film, ScriptItem } from '../types';

interface CreatorProfileScreenProps {
  creator: Creator;
  films: Film[];
  scripts: ScriptItem[];
  savedFilmIds: string[];
  unlockedFilmIds: string[];
  followed: boolean;
  onToggleFollow: (creatorId: string) => void;
  onToggleSave: (filmId: string, e: React.MouseEvent) => void;
  onSelectFilm: (filmId: string) => void;
  onSelectScript: (scriptId: string) => void;
}

export const CreatorProfileScreen: React.FC<CreatorProfileScreenProps> = ({
  creator,
  films,
  scripts,
  savedFilmIds,
  unlockedFilmIds,
  followed,
  onToggleFollow,
  onToggleSave,
  onSelectFilm,
  onSelectScript,
}) => {
  const [tab, setTab] = useState<'films' | 'scripts' | 'packs' | 'about'>('films');

  const creatorFilms = films.filter((f) => f.creatorId === creator.id);
  const creatorScripts = scripts.filter((s) => s.writerId === creator.id);
  const spotlightFilm =
    films.find((f) => f.id === creator.spotlightFilmId) ?? creatorFilms[0];

  return (
    <div className="min-h-screen bg-[#0A0A0C] pb-24 pt-16 lg:pb-16">
      {/* Desktop Wide Dark Banner (200px height) */}
      <div className="relative h-[160px] md:h-[200px] w-full overflow-hidden border-b border-[#27272F] bg-[#141418]">
        <img
          src={creator.banner}
          alt={`${creator.name} banner`}
          className="h-full w-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/45 to-transparent" />
      </div>

      <div className="mx-auto max-w-[1440px] px-4 lg:px-8">
        {/* Profile Header — Desktop overlapping left-aligned; Mobile compact centered */}
        <div className="relative -mt-12 md:-mt-14 mb-8 flex flex-col items-center text-center md:flex-row md:items-end md:justify-between md:text-left gap-5">
          <div className="flex flex-col items-center md:flex-row md:items-end gap-4 md:gap-5">
            <div className="flex h-24 w-24 md:h-28 md:w-28 shrink-0 items-center justify-center rounded-full border-4 border-[#0A0A0C] bg-gradient-to-br from-[#FF4D00] to-[#3B82F6] font-display text-3xl font-bold text-white shadow-2xl">
              {creator.avatar}
            </div>
            <div className="space-y-1.5 md:pb-1">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                <h1 className="font-display text-2xl md:text-3xl font-bold text-[#F4F4F6]">
                  {creator.name}
                </h1>
                {creator.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#10B981]">
                    <Check className="h-3 w-3" />
                    Verified
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 font-mono text-[11px] text-[#9A9AA6]">
                <span>{creator.handle}</span>
                <span>·</span>
                <span>{(creator.followers + (followed ? 1 : 0)).toLocaleString()} followers</span>
                <span className="hidden md:inline">·</span>
                <span className="hidden md:inline">{creator.totalViews} total views</span>
              </div>

              {/* Role Tags */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 pt-1">
                {creator.roles.map((role) => (
                  <span
                    key={role}
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium ${
                      role === 'Scriptwriter'
                        ? 'bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/30'
                        : 'bg-[#FF4D00]/15 text-[#FF4D00] border border-[#FF4D00]/30'
                    }`}
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 md:pb-1">
            {creator.socials.website && (
              <a
                href={`https://${creator.socials.website}`}
                target="_blank"
                rel="noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-[6px] border border-[#27272F] bg-[#141418] text-[#9A9AA6] hover:border-[#3A3A46] hover:text-[#F4F4F6]"
                title={creator.socials.website}
              >
                <Globe className="h-4 w-4" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onToggleFollow(creator.id)}
              className={`flex h-10 items-center gap-2 rounded-[6px] px-5 font-display text-[13px] font-semibold transition-all ${
                followed
                  ? 'border border-[#27272F] bg-[#141418] text-[#F4F4F6]'
                  : 'bg-[#FF4D00] text-white shadow-[0_6px_20px_rgba(255,77,0,0.3)] hover:brightness-110'
              }`}
            >
              {followed ? (
                <>
                  <UserCheck className="h-4 w-4 text-[#10B981]" />
                  Following
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Follow Studio
                </>
              )}
            </button>
          </div>
        </div>

        {/* Short Bio (Desktop visible neatly under header) */}
        <p className="mb-8 max-w-2xl text-center md:text-left text-[14px] leading-relaxed text-[#C4C4CE] mx-auto md:mx-0">
          {creator.bio}
        </p>

        {/* Pinned Studio Spotlight */}
        {spotlightFilm && (
          <section className="mb-10 overflow-hidden rounded-[8px] border border-[#FF4D00]/30 bg-[#141418]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div
                onClick={() => onSelectFilm(spotlightFilm.id)}
                className="group relative aspect-video lg:col-span-7 cursor-pointer overflow-hidden bg-black"
              >
                <img
                  src={spotlightFilm.thumbnail}
                  alt={spotlightFilm.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#FF4D00] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                  <Pin className="h-3 w-3" />
                  Studio Spotlight
                </span>
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FF4D00]/90 text-white shadow-xl transition-transform group-hover:scale-110">
                    <Play className="h-5 w-5 translate-x-[1px] fill-white" />
                  </span>
                </span>
              </div>
              <div className="flex flex-col justify-center p-6 lg:col-span-5 lg:p-8 space-y-4">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#FF4D00]">
                  Flagship Release · {spotlightFilm.year}
                </span>
                <h2 className="font-display text-2xl lg:text-3xl font-bold text-[#F4F4F6]">
                  {spotlightFilm.title}
                </h2>
                <p className="text-[14px] leading-relaxed text-[#C4C4CE]">
                  {spotlightFilm.logline}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {spotlightFilm.tools.slice(0, 3).map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-[#27272F] bg-[#0A0A0C] px-2.5 py-0.5 font-mono text-[10px] text-[#9A9AA6]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectFilm(spotlightFilm.id)}
                  className="inline-flex h-10 w-fit items-center gap-2 rounded-[6px] bg-[#FF4D00] px-5 font-display text-[13px] font-semibold text-white hover:brightness-110"
                >
                  <Play className="h-3.5 w-3.5 fill-white" />
                  Watch Spotlight
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Horizontal Scrollable Tabs: Films | Scripts | Production Packs | About */}
        <div className="no-scrollbar mb-6 flex items-center gap-1 overflow-x-auto border-b border-[#27272F]">
          {[
            { id: 'films', label: `Films (${creatorFilms.length})` },
            { id: 'scripts', label: `Scripts (${creatorScripts.length})` },
            { id: 'packs', label: `Production Packs (${creatorFilms.length})` },
            { id: 'about', label: 'About' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`relative shrink-0 px-5 py-3 text-[13px] font-medium transition-colors ${
                tab === item.id ? 'text-[#F4F4F6]' : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
              }`}
            >
              {item.label}
              {tab === item.id && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FF4D00]" />
              )}
            </button>
          ))}
        </div>

        {/* Tab Panels */}
        {tab === 'films' && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {creatorFilms.length > 0 ? (
              creatorFilms.map((film) => (
                <FilmCard
                  key={film.id}
                  film={film}
                  saved={savedFilmIds.includes(film.id)}
                  unlocked={unlockedFilmIds.includes(film.id)}
                  onSelect={onSelectFilm}
                  onToggleSave={onToggleSave}
                />
              ))
            ) : (
              <p className="col-span-full py-12 text-center text-[#9A9AA6]">
                No films published yet.
              </p>
            )}
          </div>
        )}

        {tab === 'scripts' && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {creatorScripts.length > 0 ? (
              creatorScripts.map((script) => (
                <article
                  key={script.id}
                  onClick={() => onSelectScript(script.id)}
                  className="cursor-pointer rounded-[8px] border border-[#27272F] bg-[#141418] p-5 transition-all hover:border-[#3B82F6]/60 hover:bg-[#1E1E24]"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#3B82F6]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#3B82F6]">
                      {script.format}
                    </span>
                    <span className="font-mono text-[11px] text-[#9A9AA6]">
                      {script.pageCount} pp
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-[#F4F4F6]">
                    {script.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-[13px] text-[#9A9AA6]">{script.logline}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {script.productionReady && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] text-[#10B981]">
                        <CheckCircle2 className="h-3 w-3" />
                        Production Ready
                      </span>
                    )}
                    {script.coRevenueShare && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#3B82F6]/10 px-2 py-0.5 font-mono text-[10px] text-[#3B82F6]">
                        <Percent className="h-3 w-3" />
                        Co-Rev
                      </span>
                    )}
                  </div>
                </article>
              ))
            ) : (
              <p className="col-span-full py-12 text-center text-[#9A9AA6]">
                No scripts listed on this studio profile yet.
              </p>
            )}
          </div>
        )}

        {tab === 'packs' && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {creatorFilms.map((film) => (
              <article
                key={film.id}
                onClick={() => onSelectFilm(film.id)}
                className="cursor-pointer overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418] p-5 transition-all hover:border-[#FF4D00]/60"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[6px] bg-[#FF4D00]/15 text-[#FF4D00]">
                    <Package className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-base font-bold text-[#F4F4F6]">
                    ${film.packPrice.toFixed(2)}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-[#F4F4F6]">
                  {film.title} — Production Pack
                </h3>
                <p className="mt-1.5 text-[12px] text-[#9A9AA6]">
                  {film.packContents.length} included assets: prompts, character sheets & LUTs.
                </p>
                <div className="mt-4 border-t border-[#27272F] pt-3 font-mono text-[11px] text-[#FF4D00]">
                  View Pack Details →
                </div>
              </article>
            ))}
          </div>
        )}

        {tab === 'about' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-[8px] border border-[#27272F] bg-[#141418] p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-[#F4F4F6]">Studio Manifesto</h3>
              <p className="text-[14px] leading-relaxed text-[#C4C4CE]">{creator.bio}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                {creator.tools.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-[#27272F] bg-[#0A0A0C] px-3 py-1 font-mono text-[11px] text-[#F4F4F6]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-6 space-y-3 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-[#9A9AA6]">Location</span>
                <span className="flex items-center gap-1 text-[#F4F4F6]">
                  <MapPin className="h-3.5 w-3.5 text-[#FF4D00]" />
                  {creator.location}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#9A9AA6]">Joined Primax</span>
                <span className="font-mono text-[#F4F4F6]">{creator.joined}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#9A9AA6]">Total Views</span>
                <span className="font-mono text-[#10B981]">{creator.totalViews}</span>
              </div>
              {creator.socials.x && (
                <div className="flex items-center justify-between">
                  <span className="text-[#9A9AA6]">X / Twitter</span>
                  <span className="font-mono text-[#F4F4F6]">@{creator.socials.x}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
