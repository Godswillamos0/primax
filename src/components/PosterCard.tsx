import { Bookmark, Check, Star } from 'lucide-react';
import { getCreatorById } from '@/data/mockData';
import { priceLabel } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { Film } from '@/types';

interface PosterCardProps {
  film: Film;
  saved: boolean;
  unlocked: boolean;
  active?: boolean;
  onSelect: (filmId: string) => void;
  onToggleSave: (filmId: string, e: React.MouseEvent) => void;
}

export function PosterImage({ film, className }: { film: Film; className?: string }) {
  return (
    <img
      src={film.thumbnail}
      alt=""
      loading="lazy"
      style={{ filter: film.thumbnailFilter, objectPosition: `${film.posterFocus ?? '50%'} 50%` }}
      className={cn('size-full object-cover', className)}
    />
  );
}

export function PosterCard({ film, saved, unlocked, active, onSelect, onToggleSave }: PosterCardProps) {
  return (
    <article className="group relative">
      <button
        type="button"
        onClick={() => onSelect(film.id)}
        aria-expanded={active}
        className="block w-full rounded-lg text-left"
      >
        <span
          className={cn(
            'relative block aspect-[2/3] overflow-hidden rounded-lg bg-card ring-primary transition-shadow duration-200 group-hover:ring-2',
            active && 'ring-2'
          )}
        >
          <PosterImage film={film} className="transition-transform duration-500 ease-out group-hover:scale-105" />
        </span>
        <span className="mt-3 block truncate text-base font-semibold">{film.title}</span>
        <span className="block truncate text-sm text-muted-foreground">{getCreatorById(film.creatorId).name}</span>
      </button>
      <div className="mt-1 flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span className="flex items-center gap-1">
          {unlocked ? (
            <>
              <Check className="size-3.5" /> OWNED
            </>
          ) : (
            priceLabel(film.price)
          )}
        </span>
        <span className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => onToggleSave(film.id, e)}
            aria-label={saved ? `Remove ${film.title} from watchlist` : `Save ${film.title} to watchlist`}
            aria-pressed={saved}
            className="flex size-8 items-center justify-center rounded-md transition-colors hover:text-foreground"
          >
            <Bookmark className={cn('size-4', saved && 'fill-foreground text-foreground')} />
          </button>
          <Star className="size-3.5 fill-primary text-primary" />
          <span className="font-medium text-foreground">{film.rating}</span>
        </span>
      </div>
    </article>
  );
}
