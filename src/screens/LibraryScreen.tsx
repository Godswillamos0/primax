import { useState } from 'react';
import { Award, Download } from 'lucide-react';
import { FadeUp } from '@/components/motion/FadeUp';
import { TextReveal } from '@/components/motion/TextReveal';
import { PosterCard } from '@/components/PosterCard';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Tabs } from '@/components/ui/tabs';
import { getCreatorById } from '@/data/mockData';
import type { Film, ScriptItem, UserState } from '@/types';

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

export function LibraryScreen({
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
}: LibraryScreenProps) {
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

  const posterGrid = (list: Film[], emptyText: string) =>
    list.length ? (
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:gap-x-6 xl:grid-cols-6">
        {list.map((film) => (
          <PosterCard
            key={film.id}
            film={film}
            saved={savedFilmIds.includes(film.id)}
            unlocked={unlockedFilmIds.includes(film.id)}
            onSelect={onSelectFilm}
            onToggleSave={(id) => onToggleSave(id)}
          />
        ))}
      </div>
    ) : (
      <p className="text-muted-foreground">{emptyText}</p>
    );

  return (
    <div className="container-page pt-28 lg:pt-36">
      <p className="mb-4 text-sm font-semibold text-primary">Personal Vault</p>
      <TextReveal as="h1" text="Library & Purchases" className="text-5xl font-bold tracking-[-0.035em] sm:text-7xl" />
      <FadeUp delay={0.25}>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Access every unlocked film, licensed screenplay PDF, certificate, and saved watchlist item.
        </p>
      </FadeUp>

      <Tabs
        className="mt-10"
        value={tab}
        onValueChange={setTab}
        items={[
          { value: 'films', label: 'Unlocked Films', count: unlockedFilms.length },
          { value: 'saved', label: 'Saved Watchlist', count: savedFilms.length },
          { value: 'scripts', label: 'Licensed Scripts', count: licensedScripts.length },
          { value: 'packs', label: 'Production Packs', count: ownedPacks.length },
        ]}
      />

      <FadeUp key={tab} className="min-h-96 pt-8">
        {tab === 'films' && posterGrid(unlockedFilms, 'No films unlocked yet.')}
        {tab === 'saved' && posterGrid(savedFilms, 'Your watchlist is empty. Click the bookmark icon on any film to save it.')}

        {tab === 'scripts' &&
          (licensedScripts.length ? (
            <ul className="border-t">
              {licensedScripts.map((script) => (
                <li key={script.id} className="flex flex-wrap items-center gap-x-6 gap-y-4 border-b py-6">
                  <div className="min-w-0 flex-1 basis-64">
                    <button
                      type="button"
                      onClick={() => onSelectScript(script.id)}
                      className="text-left text-xl font-semibold tracking-tight hover:text-primary sm:text-2xl"
                    >
                      {script.title}
                    </button>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Written by {getCreatorById(script.writerId).name} · {script.format} · {script.pageCount} pp
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => setCertScript(script)}>
                      <Award /> Certificate
                    </Button>
                    <Button onClick={() => handleDownloadScript(script)}>
                      <Download /> Download PDF
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No scripts licensed yet. Browse the Script Marketplace to acquire rights.</p>
          ))}

        {tab === 'packs' &&
          (ownedPacks.length ? (
            <ul className="border-t">
              {ownedPacks.map((film) => (
                <li key={film.id} className="flex flex-wrap items-center gap-x-6 gap-y-4 border-b py-6">
                  <div className="min-w-0 flex-1 basis-64">
                    <p className="text-xl font-semibold tracking-tight sm:text-2xl">{film.title} — Production Pack</p>
                    <p className="mt-1 text-sm text-muted-foreground">{film.packContents.length} prompt, LUT & character sheet archives ready.</p>
                  </div>
                  <Button
                    onClick={() =>
                      downloadFile(
                        `${film.id}-production-pack.txt`,
                        `${film.title} — Production Pack\n\n${film.packContents.map((c) => `• ${c}`).join('\n')}`
                      )
                    }
                  >
                    <Download /> Download Pack Archive
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No Production Packs owned yet. Visit any film watch page to unlock prompts, LUTs & character sheets.</p>
          ))}
      </FadeUp>

      <Dialog open={certScript !== null} onOpenChange={(o) => !o && setCertScript(null)}>
        {certScript && (
          <DialogContent title="Verified License Certificate" description={certScript.title}>
            <dl className="mx-6 mb-6 border-t text-sm">
              {[
                ['Certificate ID', 'KNT-CERT-88421'],
                ['Licensee', `${user.name} (${user.handle})`],
                ['Original Writer', getCreatorById(certScript.writerId).name],
                ['Scope', 'Commercial Adaptation Rights'],
                ['Issued', 'Dec 20, 2026'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 border-b py-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
