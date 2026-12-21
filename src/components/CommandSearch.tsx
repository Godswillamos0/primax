import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, Film as FilmIcon, FileText, User, Cpu, ArrowRight } from 'lucide-react';
import { ALL_TOOLS, getCreatorById } from '../data/mockData';
import { Creator, Film, ScriptItem } from '../types';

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

export const CommandSearch: React.FC<CommandSearchProps> = ({
  open,
  onClose,
  films,
  scripts,
  creators,
  onSelectFilm,
  onSelectScript,
  onSelectCreator,
  onSelectTool,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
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

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/75 px-4 pt-16 sm:pt-24 backdrop-blur-md animate-fade"
      onClick={onClose}
    >
      <div
        className="animate-modal w-full max-w-2xl overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418] shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#27272F] px-4 py-3.5">
          <Search className="h-4 w-4 text-[#9A9AA6]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search films, scripts, creators, or AI models (e.g. Kling 1.6)..."
            className="flex-1 bg-transparent text-[14px] text-[#F4F4F6] placeholder:text-[#9A9AA6] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#9A9AA6] hover:bg-[#1E1E24] hover:text-[#F4F4F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3 space-y-5">
          {/* AI Tool quick filters */}
          {results.tools.length > 0 && (
            <div>
              <p className="px-2 pb-2 font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
                Filter Cinema by AI Model
              </p>
              <div className="flex flex-wrap gap-1.5 px-2">
                {results.tools.map((tool) => (
                  <button
                    key={tool}
                    type="button"
                    onClick={() => {
                      onSelectTool(tool);
                      onClose();
                    }}
                    className="flex items-center gap-1.5 rounded-full border border-[#27272F] bg-[#0A0A0C] px-3 py-1 font-mono text-[11px] text-[#F4F4F6] transition-colors hover:border-[#FF4D00] hover:text-[#FF4D00]"
                  >
                    <Cpu className="h-3 w-3" />
                    {tool}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Films */}
          {results.films.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
                Cinema
              </p>
              <div className="space-y-1">
                {results.films.map((film) => {
                  const creator = getCreatorById(film.creatorId);
                  return (
                    <button
                      key={film.id}
                      type="button"
                      onClick={() => {
                        onSelectFilm(film.id);
                        onClose();
                      }}
                      className="flex w-full items-center gap-3 rounded-[6px] p-2 text-left transition-colors hover:bg-[#1E1E24]"
                    >
                      <img
                        src={film.thumbnail}
                        alt={film.title}
                        style={{ filter: film.thumbnailFilter }}
                        className="h-10 w-[72px] shrink-0 rounded-[4px] object-cover border border-[#27272F]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-[14px] font-semibold text-[#F4F4F6]">
                          {film.title}
                        </p>
                        <p className="truncate text-[12px] text-[#9A9AA6]">
                          {creator.name} · {film.genre} ·{' '}
                          <span className="font-mono">{film.runtime}</span>
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-[#FF4D00]">
                        {film.price === 0 ? 'FREE' : `$${film.price.toFixed(2)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Scripts */}
          {results.scripts.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#3B82F6]">
                Script Marketplace
              </p>
              <div className="space-y-1">
                {results.scripts.map((script) => (
                  <button
                    key={script.id}
                    type="button"
                    onClick={() => {
                      onSelectScript(script.id);
                      onClose();
                    }}
                    className="flex w-full items-center gap-3 rounded-[6px] p-2 text-left transition-colors hover:bg-[#1E1E24]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[#3B82F6]/30 bg-[#3B82F6]/10 text-[#3B82F6]">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[14px] font-semibold text-[#F4F4F6]">
                        {script.title}
                      </p>
                      <p className="truncate text-[12px] text-[#9A9AA6]">
                        {script.format} · {script.genre} ·{' '}
                        <span className="font-mono">{script.pageCount} pp</span>
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-[#3B82F6]">
                      ${script.nonExclusivePrice}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Creators */}
          {results.creators.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
                Creators
              </p>
              <div className="space-y-1">
                {results.creators.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelectCreator(c.id);
                      onClose();
                    }}
                    className="flex w-full items-center gap-3 rounded-[6px] p-2 text-left transition-colors hover:bg-[#1E1E24]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1E1E24] border border-[#27272F] font-mono text-[11px] font-semibold text-[#F4F4F6]">
                      {c.avatar}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-[#F4F4F6]">{c.name}</p>
                      <p className="truncate font-mono text-[11px] text-[#9A9AA6]">{c.handle}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#9A9AA6]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.films.length === 0 &&
            results.scripts.length === 0 &&
            results.creators.length === 0 && (
              <div className="py-10 text-center text-[#9A9AA6]">
                <FilmIcon className="mx-auto mb-2 h-6 w-6 opacity-50" />
                <p className="text-sm">No results matching “{query}”.</p>
              </div>
            )}
        </div>

        <div className="flex items-center justify-between border-t border-[#27272F] bg-[#0A0A0C] px-4 py-2 font-mono text-[10px] text-[#9A9AA6]">
          <span>ESC to close</span>
          <span>Primax Global Index</span>
        </div>
      </div>
    </div>
  );
};
