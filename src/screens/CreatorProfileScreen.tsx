import { useState } from 'react';
import { Check, Globe, MapPin, Pencil, Play, UserPlus } from 'lucide-react';
import { FadeUp } from '@/components/motion/FadeUp';
import { TextReveal } from '@/components/motion/TextReveal';
import { PosterCard } from '@/components/PosterCard';
import { ScriptRow } from '@/components/ScriptRow';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';
import { money } from '@/lib/currency';
import type { Creator, Film, ScriptItem } from '@/types';

interface CreatorProfileScreenProps {
  creator: Creator;
  isOwner: boolean;
  onEdit: () => void;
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
  isOwner,
  onEdit,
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
  const spotlight = creatorFilms[0];
  const banner = creator.banner || spotlight?.thumbnail;

  return (
    <div>
      <section className="relative flex min-h-[520px] items-end overflow-hidden bg-card lg:min-h-[600px]">
        {banner && <img src={banner} alt="" className="absolute inset-0 size-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/20" />
        <div className="container-page relative pt-32 pb-10">
          {/^https?:/.test(creator.avatar) && (
            <Avatar initials={creator.avatar} className="mb-5 size-20 sm:size-24" />
          )}
          <TextReveal
            as="h1"
            text={creator.name}
            className="text-5xl leading-[1.02] font-bold tracking-[-0.035em] sm:text-8xl"
          />
          <FadeUp delay={0.25} className="mt-5 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span>{creator.handle}{creator.verified ? ' · Verified creator' : ''}</span>
                {creator.location && (
                  <span className="flex items-center gap-1.5"><MapPin className="size-3.5" /> {creator.location}</span>
                )}
              </p>
              <p className="mt-3 text-base leading-relaxed text-foreground/85 sm:text-lg">{creator.bio}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {isOwner ? (
                <Button size="lg" onClick={onEdit}>
                  <Pencil /> Edit Profile
                </Button>
              ) : (
                <Button size="lg" variant={followed ? 'secondary' : 'default'} onClick={() => onToggleFollow(creator.id)}>
                  {followed ? <Check /> : <UserPlus />}
                  {followed ? 'Following' : 'Follow Studio'}
                </Button>
              )}
              {spotlight && (
                <Button size="lg" variant="secondary" onClick={() => onSelectFilm(spotlight.id)}>
                  <Play className="fill-current" /> Watch Spotlight
                </Button>
              )}
              {creator.socials?.website && (
                <Button asChild size="icon" variant="secondary" className="size-12">
                  <a
                    href={creator.socials.website}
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
                    <p className="text-sm text-muted-foreground">Production pack listed by the creator.</p>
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
                ['Username', creator.handle],
                ['Verified', creator.verified ? 'Yes' : 'No'],
                ...(creator.bio ? [['About', creator.bio]] : []),
                ...(creator.roles.length ? [['What they do', creator.roles.join(', ')]] : []),
                ...(creator.location ? [['Location', creator.location]] : []),
                ...(creator.socials?.website ? [['Website', <ProfileLink key="web" href={creator.socials.website} />]] : []),
                ...(creator.socials?.x ? [['X', <ProfileLink key="x" href={`https://x.com/${creator.socials.x}`} text={`@${creator.socials.x}`} />]] : []),
                ...(creator.socials?.instagram ? [['Instagram', <ProfileLink key="ig" href={`https://instagram.com/${creator.socials.instagram}`} text={`@${creator.socials.instagram}`} />]] : []),
              ].map(([k, v]) => (
                <div key={String(k)} className="grid grid-cols-[120px_1fr] gap-4 border-b py-4 sm:grid-cols-[200px_1fr]">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 break-words">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </FadeUp>
      </div>
    </div>
  );
}

function ProfileLink({ href, text }: { href: string; text?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer nofollow" className="underline underline-offset-4 hover:text-primary">
      {text ?? href.replace(/^https?:\/\//, '').replace(/\/$/, '')}
    </a>
  );
}
