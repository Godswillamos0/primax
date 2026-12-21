import React from 'react';
import { Check, MapPin, UserPlus, UserCheck, ArrowRight } from 'lucide-react';
import { Creator, Film, ScriptItem } from '../types';

interface CreatorsDirectoryScreenProps {
  creators: Creator[];
  films: Film[];
  scripts: ScriptItem[];
  followedCreatorIds: string[];
  onSelectCreator: (creatorId: string) => void;
  onToggleFollow: (creatorId: string, e: React.MouseEvent) => void;
}

export const CreatorsDirectoryScreen: React.FC<CreatorsDirectoryScreenProps> = ({
  creators,
  films,
  scripts,
  followedCreatorIds,
  onSelectCreator,
  onToggleFollow,
}) => {
  return (
    <div className="min-h-screen bg-[#0A0A0C] pb-24 pt-20 lg:pb-16 lg:pt-24">
      <div className="mx-auto max-w-[1440px] px-4 lg:px-8">
        <div className="mb-8 border-b border-[#27272F] pb-6">
          <span className="inline-flex items-center rounded-full border border-[#FF4D00]/40 bg-[#FF4D00]/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FF4D00]">
            Verified Studios & Writers
          </span>
          <h1 className="mt-3 font-display text-3xl lg:text-4xl font-bold tracking-[-0.02em] text-[#F4F4F6]">
            Creators on Primax
          </h1>
          <p className="mt-1.5 max-w-2xl text-[14px] text-[#9A9AA6]">
            Independent AI directors, worldbuilders, and screenwriters launching cinema-grade
            projects directly to audiences.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {creators.map((creator) => {
            const filmCount = films.filter((f) => f.creatorId === creator.id).length;
            const scriptCount = scripts.filter((s) => s.writerId === creator.id).length;
            const isFollowing = followedCreatorIds.includes(creator.id);

            return (
              <article
                key={creator.id}
                onClick={() => onSelectCreator(creator.id)}
                className="group cursor-pointer overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418] transition-all hover:border-[#FF4D00]/55 hover:bg-[#1E1E24]"
              >
                <div className="relative h-28 w-full overflow-hidden bg-[#0A0A0C]">
                  <img
                    src={creator.banner}
                    alt={creator.name}
                    className="h-full w-full object-cover opacity-70 transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141418] via-[#141418]/30 to-transparent" />
                </div>

                <div className="px-5 pb-5">
                  <div className="-mt-7 flex items-end justify-between gap-3">
                    <div className="relative flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#141418] bg-gradient-to-br from-[#FF4D00] to-[#3B82F6] font-mono text-base font-bold text-white shadow-lg">
                      {creator.avatar}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => onToggleFollow(creator.id, e)}
                      className={`flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[12px] font-semibold transition-all ${
                        isFollowing
                          ? 'border border-[#27272F] bg-[#0A0A0C] text-[#F4F4F6]'
                          : 'bg-[#F4F4F6] text-[#0A0A0C] hover:bg-white'
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5 text-[#10B981]" />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
                          Follow
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-3">
                    <h2 className="flex items-center gap-1.5 font-display text-lg font-bold text-[#F4F4F6]">
                      {creator.name}
                      {creator.verified && (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981]/20 text-[#10B981]">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </h2>
                    <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-[#9A9AA6]">
                      <span>{creator.handle}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {creator.location}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {creator.roles.map((role) => (
                      <span
                        key={role}
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] ${
                          role === 'Scriptwriter'
                            ? 'bg-[#3B82F6]/15 text-[#3B82F6]'
                            : 'bg-[#FF4D00]/15 text-[#FF4D00]'
                        }`}
                      >
                        {role}
                      </span>
                    ))}
                  </div>

                  <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-[#9A9AA6]">
                    {creator.bio}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-[#27272F] pt-3.5 font-mono text-[11px] text-[#9A9AA6]">
                    <span>
                      {filmCount} Films · {scriptCount} Scripts
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#F4F4F6] group-hover:text-[#FF4D00]">
                      Studio <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
