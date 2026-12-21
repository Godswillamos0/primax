import React, { useState } from 'react';
import {
  Play,
  Download,
  FileBadge2,
  Bookmark,
  Package,
  Film as FilmIcon,
  FileText,
  X,
  CheckCircle2,
} from 'lucide-react';
import { getCreatorById } from '../data/mockData';
import { Film, ScriptItem, UserState } from '../types';

interface LibraryScreenProps {
  films: Film[];
  scripts: ScriptItem[];
  user: UserState;
  unlockedFilmIds: string[];
  ownedPackIds: string[];
  licensedScriptIds: string[];
  savedFilmIds: string[];
  onSelectFilm: (filmId: string) => void;
  onSelectScript: (scriptId: string) => void;
  onToggleSave: (filmId: string) => void;
}

type LibTab = 'films' | 'scripts' | 'saved' | 'packs';

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  films,
  scripts,
  user,
  unlockedFilmIds,
  ownedPackIds,
  licensedScriptIds,
  savedFilmIds,
  onSelectFilm,
  onSelectScript,
  onToggleSave,
}) => {
  const [tab, setTab] = useState<LibTab>('films');
  const [certScript, setCertScript] = useState<ScriptItem | null>(null);

  const unlockedFilms = films.filter((f) => f.price === 0 || unlockedFilmIds.includes(f.id));
  const licensedScripts = scripts.filter((s) => licensedScriptIds.includes(s.id));
  const savedFilms = films.filter((f) => savedFilmIds.includes(f.id));
  const ownedPacks = films.filter((f) => ownedPackIds.includes(f.id));

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadScript = (script: ScriptItem) => {
    const writer = getCreatorById(script.writerId);
    const content = [
      `${script.title.toUpperCase()}`,
      `Written by ${writer.name}`,
      `Format: ${script.format} | Genre: ${script.genre} | Pages: ${script.pageCount}`,
      `Licensed to: ${user.name} (${user.handle})`,
      `--------------------------------------------------`,
      '',
      script.logline,
      '',
      ...script.previewPages.flatMap((p) => [
        `--- PAGE ${p.pageNumber} ---`,
        ...p.elements.map((e) => e.text),
        '',
      ]),
    ].join('\n');
    downloadFile(`${script.id}-primax-script.txt`, content);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] pb-24 pt-20 lg:pb-16 lg:pt-24">
      <div className="mx-auto max-w-[1440px] px-4 lg:px-8">
        <div className="mb-7 border-b border-[#27272F] pb-5">
          <p className="font-mono text-[10px] uppercase tracking-widest text-[#FF4D00]">
            Personal Vault
          </p>
          <h1 className="mt-1.5 font-display text-3xl lg:text-4xl font-bold text-[#F4F4F6]">
            Library & Purchases
          </h1>
          <p className="mt-1 text-[14px] text-[#9A9AA6]">
            Access every unlocked film, licensed screenplay PDF, certificate, and saved watchlist item.
          </p>
        </div>

        {/* Mobile Segmented Control Toggle (Films | Scripts | Saved) + Packs button */}
        <div className="mb-6 flex flex-col gap-2 md:hidden">
          <div className="grid grid-cols-3 rounded-[8px] border border-[#27272F] bg-[#141418] p-1">
            {[
              { id: 'films', label: 'Films' },
              { id: 'scripts', label: 'Scripts' },
              { id: 'saved', label: 'Saved' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as LibTab)}
                className={`rounded-[6px] py-2 text-[12px] font-semibold transition-all ${
                  tab === item.id ? 'bg-[#1E1E24] text-[#F4F4F6]' : 'text-[#9A9AA6]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setTab('packs')}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-[6px] border text-[12px] font-medium ${
              tab === 'packs'
                ? 'border-[#FF4D00] bg-[#FF4D00]/15 text-[#FF4D00]'
                : 'border-[#27272F] bg-[#141418] text-[#9A9AA6]'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            Production Packs ({ownedPacks.length})
          </button>
        </div>

        {/* Desktop Tabbed Bar */}
        <div className="mb-7 hidden md:flex items-center gap-1 border-b border-[#27272F]">
          {[
            { id: 'films', label: `Unlocked Films (${unlockedFilms.length})`, icon: <FilmIcon className="h-4 w-4" /> },
            { id: 'scripts', label: `Licensed Scripts (${licensedScripts.length})`, icon: <FileText className="h-4 w-4" /> },
            { id: 'saved', label: `Saved Watchlist (${savedFilms.length})`, icon: <Bookmark className="h-4 w-4" /> },
            { id: 'packs', label: `Production Packs (${ownedPacks.length})`, icon: <Package className="h-4 w-4" /> },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as LibTab)}
              className={`relative flex items-center gap-2 px-5 py-3.5 text-[13px] font-medium transition-colors ${
                tab === item.id ? 'text-[#F4F4F6]' : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
              }`}
            >
              {item.icon}
              {item.label}
              {tab === item.id && (
                <span
                  className={`absolute bottom-0 left-0 right-0 h-[2px] ${
                    item.id === 'scripts' ? 'bg-[#3B82F6]' : 'bg-[#FF4D00]'
                  }`}
                />
              )}
            </button>
          ))}
        </div>

        {/* UNLOCKED FILMS */}
        {tab === 'films' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {unlockedFilms.map((film) => (
              <article
                key={film.id}
                onClick={() => onSelectFilm(film.id)}
                className="group flex md:flex-col cursor-pointer overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418] hover:border-[#FF4D00]/60 transition-colors"
              >
                <div className="relative w-32 shrink-0 md:w-full aspect-video bg-black">
                  <img
                    src={film.thumbnail}
                    alt={film.title}
                    style={{ filter: film.thumbnailFilter }}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <Play className="h-6 w-6 fill-white text-white" />
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <h3 className="font-display text-[14px] md:text-[15px] font-bold text-[#F4F4F6]">
                      {film.title}
                    </h3>
                    <p className="mt-0.5 font-mono text-[10px] text-[#10B981]">
                      ● UNLOCKED · {film.resolution}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-[#9A9AA6]">
                    <span>{film.runtime}</span>
                    <span className="text-[#FF4D00]">Watch →</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* LICENSED SCRIPTS */}
        {tab === 'scripts' && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {licensedScripts.length === 0 ? (
              <div className="col-span-full rounded-[8px] border border-[#27272F] bg-[#141418] p-12 text-center text-[#9A9AA6]">
                No scripts licensed yet. Browse the Script Marketplace to acquire rights.
              </div>
            ) : (
              licensedScripts.map((script) => {
                const writer = getCreatorById(script.writerId);
                return (
                  <article
                    key={script.id}
                    className="flex flex-col justify-between rounded-[8px] border border-[#3B82F6]/35 bg-[#141418] p-5 space-y-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-[#3B82F6]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#3B82F6]">
                          {script.format} · {script.pageCount} pp
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#10B981]">
                          <CheckCircle2 className="h-3 w-3" />
                          Licensed
                        </span>
                      </div>
                      <h3
                        onClick={() => onSelectScript(script.id)}
                        className="mt-3 cursor-pointer font-display text-lg font-bold text-[#F4F4F6] hover:text-[#3B82F6]"
                      >
                        {script.title}
                      </h3>
                      <p className="mt-0.5 font-mono text-[11px] text-[#9A9AA6]">
                        Written by {writer.name}
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadScript(script)}
                        className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[6px] bg-[#3B82F6] text-[12px] font-semibold text-white hover:brightness-110"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => setCertScript(script)}
                        className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[6px] border border-[#27272F] bg-[#0A0A0C] text-[12px] font-medium text-[#F4F4F6] hover:border-[#10B981] hover:text-[#10B981]"
                      >
                        <FileBadge2 className="h-3.5 w-3.5" />
                        Certificate
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* SAVED WATCHLIST */}
        {tab === 'saved' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {savedFilms.length === 0 ? (
              <div className="col-span-full rounded-[8px] border border-[#27272F] bg-[#141418] p-12 text-center text-[#9A9AA6]">
                Your watchlist is empty. Hover any cinema card and click the bookmark icon to save it.
              </div>
            ) : (
              savedFilms.map((film) => (
                <article
                  key={film.id}
                  onClick={() => onSelectFilm(film.id)}
                  className="flex md:flex-col cursor-pointer overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418] hover:border-[#FF4D00]/60 transition-colors"
                >
                  <div className="w-32 shrink-0 md:w-full aspect-video bg-black">
                    <img
                      src={film.thumbnail}
                      alt={film.title}
                      style={{ filter: film.thumbnailFilter }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-2 p-3.5">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-[14px] font-bold text-[#F4F4F6]">
                        {film.title}
                      </h3>
                      <p className="font-mono text-[10px] text-[#9A9AA6]">
                        {film.genre} · {film.runtime}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(film.id);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FF4D00]/15 text-[#FF4D00]"
                    >
                      <Bookmark className="h-3.5 w-3.5 fill-[#FF4D00]" />
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {/* PRODUCTION PACKS */}
        {tab === 'packs' && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {ownedPacks.length === 0 ? (
              <div className="col-span-full rounded-[8px] border border-[#27272F] bg-[#141418] p-12 text-center text-[#9A9AA6]">
                No Production Packs owned yet. Visit any film watch page to unlock prompts, LUTs & character sheets.
              </div>
            ) : (
              ownedPacks.map((film) => (
                <article
                  key={film.id}
                  className="rounded-[8px] border border-[#27272F] bg-[#141418] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-[6px] bg-[#FF4D00]/15 text-[#FF4D00]">
                      <Package className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-[10px] text-[#10B981]">OWNED</span>
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#F4F4F6]">
                      {film.title} — Production Pack
                    </h3>
                    <p className="mt-1 text-[12px] text-[#9A9AA6]">
                      {film.packContents.length} prompt, LUT & character sheet archives ready.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(
                        `${film.id}-production-pack.txt`,
                        `${film.title} — Production Pack\n\n${film.packContents.map((c) => `• ${c}`).join('\n')}`
                      )
                    }
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-[6px] bg-[#FF4D00] text-[12px] font-semibold text-white hover:brightness-110"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Pack Archive
                  </button>
                </article>
              ))
            )}
          </div>
        )}
      </div>

      {/* Signed License Certificate Modal */}
      {certScript && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setCertScript(null)}
        >
          <div
            className="animate-modal w-full max-w-lg rounded-[8px] border border-[#10B981]/40 bg-[#141418] p-6 sm:p-8 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <FileBadge2 className="h-6 w-6 text-[#10B981]" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-[#10B981]">
                    Verified License Certificate
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#F4F4F6]">
                    {certScript.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCertScript(null)}
                className="rounded-[6px] p-1 text-[#9A9AA6] hover:bg-[#1E1E24]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-5 space-y-2.5 font-mono text-[12px]">
              <div className="flex justify-between">
                <span className="text-[#9A9AA6]">Certificate ID</span>
                <span className="text-[#F4F4F6]">KNT-CERT-88421</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9A9AA6]">Licensee</span>
                <span className="text-[#F4F4F6]">{user.name} ({user.handle})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9A9AA6]">Original Writer</span>
                <span className="text-[#3B82F6]">{getCreatorById(certScript.writerId).name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9A9AA6]">Scope</span>
                <span className="text-[#10B981]">Commercial Adaptation Rights</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9A9AA6]">Issued</span>
                <span className="text-[#F4F4F6]">Dec 20, 2026</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCertScript(null)}
              className="h-10 w-full rounded-[6px] bg-[#10B981] font-display text-[13px] font-semibold text-[#0A0A0C]"
            >
              Close Certificate
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
