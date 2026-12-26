import { FormEvent, useState } from 'react';
import { Award, Download } from 'lucide-react';
import { api } from '@/lib/api';
import { FadeUp } from '@/components/motion/FadeUp';
import { TextReveal } from '@/components/motion/TextReveal';
import { PosterCard } from '@/components/PosterCard';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Tabs } from '@/components/ui/tabs';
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
  onRedeemGift: (code: string) => Promise<void>;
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
  onRedeemGift,
}: LibraryScreenProps) {
  const [tab, setTab] = useState<LibTab>('films');
  const [certScript, setCertScript] = useState<ScriptItem | null>(null);
  const [certificateUrl, setCertificateUrl] = useState<string | null>(null);
  const [redeemCode, setRedeemCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const unlockedFilms = films.filter((f) => f.price === 0 || unlockedFilmIds.includes(f.id));
  const licensedScripts = scripts.filter((s) => licensedScriptIds.includes(s.id));
  const savedFilms = films.filter((f) => savedFilmIds.includes(f.id));
  const ownedPacks = films.filter((f) => ownedPackIds.includes(f.id));

  const openDownload = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadScript = async (script: ScriptItem) => {
    setError(null);
    try {
      const result = await api.downloadScript(script.id);
      openDownload(result.download_url);
      setCertificateUrl(result.certificate_url);
      setCertScript(script);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to retrieve the licensed script.');
    }
  };

  const handleDownloadPack = async (filmId: string) => {
    setError(null);
    try {
      const result = await api.downloadFilmPack(filmId);
      openDownload(result.download_url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to retrieve the production pack.');
    }
  };

  const redeem = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      await onRedeemGift(redeemCode.trim());
      setRedeemCode('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to redeem gift.');
    }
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
          Access films, licensed scripts, production packs, and saved films linked to your account.
        </p>
      </FadeUp>
      <form onSubmit={redeem} className="mt-6 flex max-w-xl gap-2">
        <input
          aria-label="Gift redemption code"
          value={redeemCode}
          onChange={(event) => setRedeemCode(event.target.value)}
          placeholder="Gift redemption code"
          className="h-11 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm"
          required
        />
        <Button type="submit">Redeem Gift</Button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}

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
                      Written by {script.writerName} · {script.format} · {script.pageCount} pp
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => void handleDownloadScript(script)}>
                      <Award /> Certificate
                    </Button>
                    <Button onClick={() => void handleDownloadScript(script)}>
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
                    <p className="mt-1 text-sm text-muted-foreground">Production pack access for this film.</p>
                  </div>
                  <Button onClick={() => void handleDownloadPack(film.id)}>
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
          <DialogContent title="License Certificate" description={certScript.title}>
            <dl className="mx-6 mb-6 border-t text-sm">
              {[
                ['Licensee', `${user.name} (${user.handle})`],
                ['Original Writer', certScript.writerName],
                ['Certificate', certificateUrl ? 'Available' : 'Not issued by storage provider'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 border-b py-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            {certificateUrl && (
              <a className="mx-6 mb-6 block text-primary underline" href={certificateUrl} target="_blank" rel="noreferrer">
                Open certificate
              </a>
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
