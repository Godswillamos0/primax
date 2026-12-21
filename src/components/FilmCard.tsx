import React from 'react';
import { Bookmark, Play } from 'lucide-react';
import { getCreatorById } from '../data/mockData';
import { Film } from '../types';

interface FilmCardProps {
  film: Film;
  saved: boolean;
  unlocked: boolean;
  onSelect: (filmId: string) => void;
  onToggleSave: (filmId: string, e: React.MouseEvent) => void;
}

export const FilmCard: React.FC<FilmCardProps> = ({
  film,
  saved,
  unlocked,
  onSelect,
  onToggleSave,
}) => {
  const creator = getCreatorById(film.creatorId);
  const priceLabel = unlocked ? 'OWNED' : film.price === 0 ? 'FREE' : `$${film.price.toFixed(2)}`;

  return (
    <article
      onClick={() => onSelect(film.id)}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[8px] border border-[#27272F]/80 bg-[#141418] transition-all duration-300 hover:border-[#FF4D00]/50 hover:bg-[#1E1E24]"
    >
      {/* 16:9 thumbnail with silent 3s hover preview simulation */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#0A0A0C]">
        <img
          src={film.thumbnail}
          alt={film.title}
          style={{ filter: film.thumbnailFilter }}
          className="h-full w-full object-cover transition-transform duration-500 animate-card-preview"
          loading="lazy"
        />

        {/* Cinema scrim */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/90 via-transparent to-[#0A0A0C]/20" />

        {/* 3-second silent preview indicator on desktop hover */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-black/70 px-2 py-0.5 backdrop-blur-md opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF4D00]" />
          <span className="font-mono text-[9px] tracking-wider text-[#F4F4F6]">PREVIEW</span>
        </div>

        {/* Hover Quick-Save Bookmark + Price Badge */}
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide backdrop-blur-md transition-opacity duration-200 ${
              unlocked
                ? 'bg-[#10B981]/90 text-[#0A0A0C]'
                : film.price === 0
                  ? 'bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/40'
                  : 'bg-black/75 text-[#F4F4F6] border border-[#27272F]'
            }`}
          >
            {priceLabel}
          </span>
          <button
            type="button"
            onClick={(e) => onToggleSave(film.id, e)}
            aria-label={saved ? 'Remove from watchlist' : 'Save to watchlist'}
            className={`flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition-all ${
              saved
                ? 'border-[#FF4D00] bg-[#FF4D00] text-white opacity-100'
                : 'border-white/15 bg-black/65 text-[#F4F4F6] opacity-100 md:opacity-0 md:group-hover:opacity-100 hover:border-[#FF4D00] hover:text-[#FF4D00]'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-white' : ''}`} />
          </button>
        </div>

        {/* Center subtle play indicator on hover */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FF4D00]/90 text-white shadow-[0_0_24px_rgba(255,77,0,0.6)]">
            <Play className="h-4 w-4 translate-x-[1px] fill-white" />
          </span>
        </div>

        {/* Bottom runtime + resolution tag */}
        <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between">
          <span className="rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-[#F4F4F6] backdrop-blur-sm">
            {film.resolution}
          </span>
          <span className="font-mono text-[11px] text-[#F4F4F6] drop-shadow">
            {film.runtime}
          </span>
        </div>

        {/* Animated 3s preview progress line */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-white/10">
          <div className="h-full w-0 bg-[#FF4D00] animate-preview-bar" />
        </div>
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate font-display text-[15px] font-semibold text-[#F4F4F6] transition-colors group-hover:text-white">
            {film.title}
          </h3>
        </div>
        <div className="flex items-center justify-between text-[12px] text-[#9A9AA6]">
          <span className="truncate">{creator.name}</span>
          <span className="font-mono text-[10px] text-[#9A9AA6]">{film.genre}</span>
        </div>
        {film.tools.length > 0 && (
          <div className="mt-1.5 flex items-center gap-1.5 overflow-hidden">
            {film.tools.slice(0, 2).map((tool) => (
              <span
                key={tool}
                className="truncate rounded-full border border-[#27272F] bg-[#0A0A0C] px-2 py-0.5 font-mono text-[9.5px] text-[#9A9AA6]"
              >
                {tool}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
};
