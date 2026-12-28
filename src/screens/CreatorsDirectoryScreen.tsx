import { Check, UserPlus } from 'lucide-react';
import { motion } from 'motion/react';
import { FadeUp } from '@/components/motion/FadeUp';
import { TextReveal } from '@/components/motion/TextReveal';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import type { Creator, Film, ScriptItem } from '@/types';

interface CreatorsDirectoryScreenProps {
  creators: Creator[];
  films: Film[];
  scripts: ScriptItem[];
  followedCreatorIds: string[];
  onSelectCreator: (creatorId: string) => void;
  onToggleFollow: (creatorId: string, e: React.MouseEvent) => void;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function CreatorsDirectoryScreen({
  creators,
  films,
  scripts,
  followedCreatorIds,
  onSelectCreator,
  onToggleFollow,
}: CreatorsDirectoryScreenProps) {
  return (
    <div className="container-page pt-28 lg:pt-36">
      <p className="mb-4 text-sm font-semibold text-primary">Verified Studios & Writers</p>
      <TextReveal
        as="h1"
        text="Creators on Primax"
        className="max-w-4xl text-5xl leading-[1.02] font-bold tracking-[-0.035em] sm:text-7xl"
      />
      <FadeUp delay={0.25}>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Independent AI directors, worldbuilders, and screenwriters launching cinema-grade projects directly to audiences.
        </p>
      </FadeUp>

      <ul className="mt-14 border-t">
        {creators.map((creator, i) => {
          const following = followedCreatorIds.includes(creator.id);
          const filmCount = films.filter((f) => f.creatorId === creator.id).length;
          const scriptCount = scripts.filter((s) => s.writerId === creator.id).length;
          const cover = creator.banner || films.find((f) => f.creatorId === creator.id)?.thumbnail;
          const work = [filmCount && plural(filmCount, 'Film'), scriptCount && plural(scriptCount, 'Script')]
            .filter(Boolean)
            .join(' · ');
          return (
            <motion.li
              key={creator.id}
              className="border-b"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: i === 0 ? 0.3 : 0, ease: [0.22, 1, 0.36, 1] }}
            >
              <article className="group relative grid items-center gap-x-10 gap-y-5 py-7 md:grid-cols-[320px_minmax(0,1fr)_auto]">
                <div className="aspect-[2/1] overflow-hidden rounded-lg md:aspect-video">
                  {cover ? (
                    <img
                      src={cover}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-card">
                      <Avatar initials={creator.avatar} className="size-20 text-2xl" />
                    </div>
                  )}
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    <button
                      type="button"
                      onClick={() => onSelectCreator(creator.id)}
                      className="text-left transition-colors group-hover:text-primary after:absolute after:inset-0"
                    >
                      {creator.name}
                    </button>
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {creator.handle}{creator.verified ? ' · Verified creator' : ''}
                  </p>
                  <p className="mt-3 line-clamp-2 max-w-xl leading-relaxed text-foreground/85">{creator.bio}</p>
                </div>
                <div className="flex items-center justify-between gap-6 md:flex-col md:items-end">
                  <p className="text-sm text-muted-foreground md:text-right">
                    <span className="block text-foreground">{work || 'No published work yet'}</span>
                  </p>
                  <Button
                    variant={following ? 'secondary' : 'outline'}
                    className="relative z-10"
                    onClick={(e) => onToggleFollow(creator.id, e)}
                  >
                    {following ? <Check /> : <UserPlus />}
                    {following ? 'Following' : 'Follow'}
                  </Button>
                </div>
              </article>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
