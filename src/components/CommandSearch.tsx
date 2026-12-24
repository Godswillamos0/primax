import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Search } from 'lucide-react';
import { PosterImage } from '@/components/PosterCard';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ALL_TOOLS, getCreatorById } from '@/data/mockData';
import { moneyShort, priceLabel } from '@/lib/currency';
import type { Creator, Film, ScriptItem } from '@/types';

interface CommandSearchProps {
  open: boolean;
  onClose: () => void;
  films: Film[];
  scripts: ScriptItem[];
  creators: Creator[];
  onSelectFilm: (id: string) => void;
  onSelectScript: (id: string) => void;
  onSelectCreator: (id: string) => void;
  onSelectTool: (tool: string) => void;
}

export function CommandSearch({
  open,
  onClose,
  films,
  scripts,
  creators,
  onSelectFilm,
  onSelectScript,
  onSelectCreator,
  onSelectTool,
}: CommandSearchProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return {
      films: films
        .filter(
          (f) =>
            !q ||
            f.title.toLowerCase().includes(q) ||
            f.genre.toLowerCase().includes(q) ||
            f.tools.some((t) => t.toLowerCase().includes(q))
        )
        .slice(0, 4),
      scripts: scripts
        .filter(
          (s) =>
            !q ||
            s.title.toLowerCase().includes(q) ||
            s.genre.toLowerCase().includes(q) ||
            s.format.toLowerCase().includes(q)
        )
        .slice(0, 3),
      creators: creators
        .filter(
          (c) =>
            !q ||
            c.name.toLowerCase().includes(q) ||
            c.handle.toLowerCase().includes(q)
        )
        .slice(0, 3),
      tools: ALL_TOOLS.filter((t) => !q || t.toLowerCase().includes(q)).slice(0, 5),
    };
  }, [query, films, scripts, creators]);

  const pick = (action: () => void) => () => {
    action();
    onClose();
  };

  const empty =
    !results.films.length && !results.scripts.length && !results.creators.length && !results.tools.length;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Search" hideHeader className="h-[85vh] sm:h-auto sm:max-w-2xl">
        <div className="flex items-center gap-3 border-b px-5">
          <Search className="size-5 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search"
            placeholder="Search films, scripts, creators, or AI models (e.g. Kling 1.6)..."
            className="h-16 min-w-0 flex-1 bg-transparent text-base text-ellipsis outline-none sm:text-lg placeholder:text-muted-foreground"
          />
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="max-h-[65vh] space-y-7 overflow-y-auto p-5">
          {results.films.length > 0 && (
            <Group title="Cinema">
              {results.films.map((f) => (
                <Row
                  key={f.id}
                  onClick={pick(() => onSelectFilm(f.id))}
                  media={
                    <span className="h-14 w-10 shrink-0 overflow-hidden rounded-sm">
                      <PosterImage film={f} />
                    </span>
                  }
                  title={f.title}
                  note={`${getCreatorById(f.creatorId).name} · ${f.genre} · ${f.runtime}`}
                  end={priceLabel(f.price)}
                />
              ))}
            </Group>
          )}
          {results.scripts.length > 0 && (
            <Group title="Script Marketplace">
              {results.scripts.map((s) => (
                <Row
                  key={s.id}
                  onClick={pick(() => onSelectScript(s.id))}
                  title={s.title}
                  note={`${s.format} · ${s.genre} · ${s.pageCount} pp`}
                  end={moneyShort(s.nonExclusivePrice)}
                />
              ))}
            </Group>
          )}
          {results.creators.length > 0 && (
            <Group title="Creators">
              {results.creators.map((c) => (
                <Row
                  key={c.id}
                  onClick={pick(() => onSelectCreator(c.id))}
                  media={<Avatar initials={c.avatar} className="size-9 text-xs" />}
                  title={c.name}
                  note={c.roles.join(', ')}
                />
              ))}
            </Group>
          )}
          {results.tools.length > 0 && (
            <Group title="Filter Cinema by AI Model">
              <div className="flex flex-wrap gap-2 px-2 pt-1">
                {results.tools.map((t) => (
                  <Button key={t} size="sm" variant="secondary" onClick={pick(() => onSelectTool(t))}>
                    {t}
                  </Button>
                ))}
              </div>
            </Group>
          )}
          {empty && <p className="py-10 text-center text-muted-foreground">No results matching “{query}”.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 px-2 text-sm text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function Row({
  media,
  title,
  note,
  end,
  onClick,
}: {
  media?: ReactNode;
  title: string;
  note: string;
  end?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3.5 rounded-md p-2 text-left -outline-offset-2 transition-colors hover:bg-accent"
    >
      {media}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{title}</span>
        <span className="block truncate text-sm text-muted-foreground">{note}</span>
      </span>
      {end && <span className="text-sm font-semibold">{end}</span>}
    </button>
  );
}
