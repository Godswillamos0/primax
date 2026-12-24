import { useState } from 'react';
import { Check, Globe, Play, UserPlus } from 'lucide-react';
import { FadeUp } from '@/components/motion/FadeUp';
import { TextReveal } from '@/components/motion/TextReveal';
import { PosterCard } from '@/components/PosterCard';
import { ScriptRow } from '@/components/ScriptRow';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';
import { money } from '@/lib/currency';
import type { Creator, Film, ScriptItem } from '@/types';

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

type ProfileTab = 'films' | 'scripts' | 'packs' | 'about';

export function CreatorProfileScreen({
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
}: CreatorProfileScreenProps) {
  const [tab, setTab] = useState<ProfileTab>('films');
  const creatorFilms = films.filter((f) => f.creatorId === creator.id);
  const creatorScripts = scripts.filter((s) => s.writerId === creator.id);
  const spotlight = films.find((f) => f.id === creator.spotlightFilmId) ?? creatorFilms[0];

  return (
    <div>
      <section className="relative flex min-h-[520px] items-end overflow-hidden lg:min-h-[600px]">
        <img src={creator.banner} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/20" />
        <div className="container-page relative pt-32 pb-10">
          <TextReveal
            as="h1"
            text={creator.name}
            className="text-5xl leading-[1.02] font-bold tracking-[-0.035em] sm:text-8xl"
          />
          <FadeUp delay={0.25} className="mt-5 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-sm">
                {creator.handle} · {(creator.followers + (followed ? 1 : 0)).toLocaleString('en-US')} followers ·{' '}
                {creator.totalViews} total views
              </p>
              <p className="mt-1 text-sm font-semibold text-primary">
                {creator.roles.join(' · ')}
              </p>
              <p className="mt-3 text-base leading-relaxed text-foreground/85 sm:text-lg">{creator.bio}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" variant={followed ? 'secondary' : 'default'} onClick={() => onToggleFollow(creator.id)}>
                {followed ? <Check /> : <UserPlus />}
                {followed ? 'Following' : 'Follow Studio'}
              </Button>
              {spotlight && (
                <Button size="lg" variant="secondary" onClick={() => onSelectFilm(spotlight.id)}>
                  <Play className="fill-current" /> Watch Spotlight
                </Button>
              )}
              {creator.socials.website && (
                <Button asChild size="icon" variant="secondary" className="size-12">
                  <a
                    href={`https://${creator.socials.website}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${creator.socials.website}`}
                  >
                    <Globe />
                  </a>
                </Button>
              )}
            </div>
          </FadeUp>
        </div>
      </section>

      <div className="container-page pt-6">
        <Tabs
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'films', label: 'Films', count: creatorFilms.length },
            { value: 'scripts', label: 'Scripts', count: creatorScripts.length },
            { value: 'packs', label: 'Production Packs', count: creatorFilms.length },
            { value: 'about', label: 'About' },
          ]}
        />

        <FadeUp key={tab} className="min-h-80 pt-8">
          {tab === 'films' &&
            (creatorFilms.length ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:gap-x-6 xl:grid-cols-6">
                {creatorFilms.map((film) => (
                  <PosterCard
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
              <p className="text-muted-foreground">No films published yet.</p>
            ))}

          {tab === 'scripts' &&
            (creatorScripts.length ? (
              <ul className="border-t">
                {creatorScripts.map((s) => (
                  <ScriptRow key={s.id} script={s} onSelect={onSelectScript} />
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">No scripts listed on this studio profile yet.</p>
            ))}

          {tab === 'packs' && (
            <ul className="border-t">
              {creatorFilms.map((film) => (
                <li key={film.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b py-5">
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-semibold">{film.title} — Production Pack</p>
                    <p className="text-sm text-muted-foreground">{film.packContents.join(', ')}</p>
                  </div>
                  <span className="font-semibold">{money(film.packPrice)}</span>
                  <Button variant="secondary" size="sm" onClick={() => onSelectFilm(film.id)}>
                    View Pack Details
                  </Button>
                </li>
              ))}
            </ul>
          )}

          {tab === 'about' && (
            <dl className="max-w-2xl border-t">
              {[
                ['Studio Manifesto', creator.bio],
                ['Tools', creator.tools.join(', ')],
                ['Location', creator.location],
                ['Joined Primax', creator.joined],
                ['Total Views', creator.totalViews],
                ...(creator.socials.x ? [['X / Twitter', `@${creator.socials.x}`]] : []),
                ...(creator.socials.instagram ? [['Instagram', `@${creator.socials.instagram}`]] : []),
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[120px_1fr] gap-4 border-b py-4 sm:grid-cols-[200px_1fr]">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </FadeUp>
      </div>
    </div>
  );
}
