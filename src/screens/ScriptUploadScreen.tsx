import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eye, FileText, Loader2, Rocket, X } from 'lucide-react';
import { FileDrop } from '@/components/studio/FileDrop';
import { ScriptRow } from '@/components/ScriptRow';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Chip } from '@/components/ui/chip';
import { Field, Input, Textarea } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { api, type ScriptInput } from '@/lib/api';
import { fileSize, uploadFile } from '@/lib/uploads';
import { cn } from '@/lib/utils';
import type { ScriptItem, UserState } from '@/types';

interface ScriptUploadScreenProps {
  /** An unfinished script to continue with. */
  draft?: ScriptItem;
  genres: string[];
  user: UserState;
  onLaunched: (script: ScriptItem) => void;
  onCancel: () => void;
}

const FORMATS: Array<{ id: ScriptInput['format']; label: string }> = [
  { id: 'short', label: 'Short Film' },
  { id: 'feature', label: 'Feature' },
  { id: 'pilot', label: 'Pilot Episode' },
  { id: 'spec', label: 'Ad/Spec' },
];
const MAX_PDF_BYTES = 50 * 1024 * 1024;
const MAX_PREVIEW_PAGES = 15;
const SAVED_KEY = 'primax.scriptForm';

interface FormValues {
  title: string;
  logline: string;
  genre: string;
  format: ScriptInput['format'];
  price: string;
  exclusive: boolean;
  exclusivePrice: string;
  revShare: boolean;
  revSharePct: number;
  productionReady: boolean;
}

const EMPTY: FormValues = {
  title: '',
  logline: '',
  genre: '',
  format: 'short',
  price: '',
  exclusive: false,
  exclusivePrice: '',
  revShare: false,
  revSharePct: 15,
  productionReady: false,
};

function initialValues(draft?: ScriptItem): FormValues {
  if (draft) {
    return {
      title: draft.title,
      logline: draft.logline,
      genre: draft.genre,
      format: draft.formatId ?? 'short',
      price: String(draft.nonExclusivePrice),
      exclusive: draft.exclusivePrice > 0,
      exclusivePrice: draft.exclusivePrice ? String(draft.exclusivePrice) : '',
      revShare: draft.coRevenueShare,
      revSharePct: draft.coRevenuePercent || 15,
      productionReady: draft.productionReady,
    };
  }
  try {
    return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(SAVED_KEY) || '{}') };
  } catch {
    return EMPTY;
  }
}

const cents = (value: string) => Math.round(Number(value || 0) * 100);

export function ScriptUploadScreen({ draft, genres, user, onLaunched, onCancel }: ScriptUploadScreenProps) {
  const [form, setForm] = useState<FormValues>(() => initialValues(draft));
  const [script, setScript] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [reading, setReading] = useState(false);
  const [previewPages, setPreviewPages] = useState(3);
  const [ownPreview, setOwnPreview] = useState<File | null>(null);
  const [openingPreview, setOpeningPreview] = useState(false);
  const [stage, setStage] = useState<'idle' | 'preparing' | 'uploading' | 'launching'>('idle');
  const [progress, setProgress] = useState({ preview: 0, full: 0 });
  const [error, setError] = useState<string | null>(null);
  // Kept between attempts, so a retry continues the same draft instead of making a second one.
  const draftId = useRef(draft?.id);
  const uploaded = useRef<{ full?: File; preview?: string }>({});
  const errorRef = useRef<HTMLParagraphElement>(null);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setError(null);
    setForm((current) => ({ ...current, [key]: value }));
  };
  const busy = stage !== 'idle';

  useEffect(() => {
    if (draft) return;
    try {
      sessionStorage.setItem(SAVED_KEY, JSON.stringify(form));
    } catch {
      // Private mode: the form is simply not remembered.
    }
  }, [form, draft]);

  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [error]);

  const chooseScript = async (file: File) => {
    setError(null);
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      setError('Choose a PDF. Final Draft, Celtx, WriterDuet and Word can all export one.');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError(`This PDF is ${fileSize(file.size)}. The limit is ${fileSize(MAX_PDF_BYTES)}.`);
      return;
    }
    setReading(true);
    try {
      const { countPages } = await import('@/lib/scriptPdf');
      const pages = await countPages(file);
      setScript(file);
      setPageCount(pages);
      setPreviewPages(Math.max(1, Math.min(5, Math.floor(pages * 0.3))));
      if (!form.title) {
        set('title', file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim());
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'This PDF could not be read.');
    } finally {
      setReading(false);
    }
  };

  const chooseOwnPreview = (file: File) => {
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      setError('The preview must be a PDF.');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError(`This preview is ${fileSize(file.size)}. The limit is ${fileSize(MAX_PDF_BYTES)}.`);
      return;
    }
    setError(null);
    setOwnPreview(file);
  };

  const buildPreview = async () => {
    if (ownPreview) return ownPreview;
    const { makePreview } = await import('@/lib/scriptPdf');
    return makePreview(script!, previewPages, user.handle);
  };

  const openPreview = async () => {
    // Opened before the work starts, or the browser treats it as a pop-up and blocks it.
    const tab = window.open('', '_blank');
    setOpeningPreview(true);
    try {
      const url = URL.createObjectURL(await buildPreview());
      if (tab) tab.location.href = url;
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (reason) {
      tab?.close();
      setError(reason instanceof Error ? reason.message : 'The preview could not be made.');
    } finally {
      setOpeningPreview(false);
    }
  };

  const steps = [
    { label: 'Screenplay PDF', done: Boolean(script) },
    { label: 'Title, logline and genre', done: Boolean(form.title.trim() && form.logline.trim() && form.genre.trim()) },
    { label: 'License price', done: form.price !== '' && (!form.exclusive || cents(form.exclusivePrice) > 0) },
  ];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!script) {
      setError('Add the screenplay PDF before launching.');
      return;
    }
    if (form.exclusive && cents(form.exclusivePrice) <= cents(form.price)) {
      setError('Exclusive rights should cost more than a non-exclusive license.');
      return;
    }

    const input: ScriptInput = {
      title: form.title.trim(),
      logline: form.logline.trim(),
      genre: form.genre.trim(),
      format: form.format,
      page_count: pageCount,
      production_ready: form.productionReady,
      price_cents: cents(form.price),
      exclusive_price_cents: form.exclusive ? cents(form.exclusivePrice) : null,
      allow_rev_share: form.revShare,
      default_rev_share_pct: form.revShare ? form.revSharePct : 0,
    };

    try {
      setStage('preparing');
      const preview = await buildPreview();
      let urls: Record<'preview' | 'full_pdf', string>;
      if (draftId.current) {
        await api.updateScript(draftId.current, input);
        urls = (await api.renewScriptUploads(draftId.current)).upload_urls;
      } else {
        const created = await api.createScript(input);
        draftId.current = created.script.id;
        urls = created.upload_urls;
      }

      setStage('uploading');
      const previewVersion = ownPreview
        ? `${ownPreview.name}-${ownPreview.size}-${ownPreview.lastModified}`
        : `${script.name}-${script.size}-${script.lastModified}-${previewPages}`;
      setProgress({
        preview: uploaded.current.preview === previewVersion ? 1 : 0,
        full: uploaded.current.full === script ? 1 : 0,
      });
      const results = await Promise.allSettled([
        uploaded.current.preview === previewVersion
          ? undefined
          : uploadFile(urls.preview, preview, 'Preview', (loaded, total) =>
              setProgress((current) => ({ ...current, preview: loaded / total }))
            ).then(() => { uploaded.current.preview = previewVersion; }),
        uploaded.current.full === script
          ? undefined
          : uploadFile(urls.full_pdf, script, 'Screenplay', (loaded, total) =>
              setProgress((current) => ({ ...current, full: loaded / total }))
            ).then(() => { uploaded.current.full = script; }),
      ]);
      const failed = results.find((result) => result.status === 'rejected');
      if (failed?.status === 'rejected') throw failed.reason;

      setStage('launching');
      const launched = await api.publishScript(draftId.current);
      try {
        sessionStorage.removeItem(SAVED_KEY);
      } catch {
        // Nothing was stored.
      }
      onLaunched(launched);
    } catch (reason) {
      const detail = reason instanceof Error ? reason.message : 'Something went wrong.';
      setError(draftId.current ? `${detail} Your draft is saved. Press Launch Script to continue.` : detail);
      setStage('idle');
    }
  };

  const listing = useMemo<ScriptItem>(
    () => ({
      id: 'preview',
      slug: '',
      title: form.title || 'Your title',
      writerId: user.id,
      writerName: user.name,
      genre: form.genre || 'Genre',
      format: FORMATS.find((item) => item.id === form.format)!.label,
      pageCount,
      logline: form.logline || 'Your logline appears here.',
      nonExclusivePrice: cents(form.price) / 100,
      exclusivePrice: form.exclusive ? cents(form.exclusivePrice) / 100 : 0,
      coRevenueShare: form.revShare,
      coRevenuePercent: form.revSharePct,
      productionReady: form.productionReady,
      characterBios: [],
      worldBuilding: '',
      previewPages: [],
      attachments: [],
      tags: [],
      licenseCount: 0,
      updatedAt: '',
    }),
    [form, pageCount, user.id, user.name]
  );

  const maxPreview = Math.max(1, Math.min(MAX_PREVIEW_PAGES, pageCount - 1));
  const overall = Math.round(((progress.preview + progress.full) / 2) * 100);
  const buttonLabel = { idle: 'Launch Script', preparing: 'Preparing preview…', uploading: `Uploading… ${overall}%`, launching: 'Launching…' }[stage];

  return (
    <div className="container-page pt-24 pb-28 lg:pt-32 lg:pb-20">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold text-primary">Creator Studio</p>
          <h1 className="text-3xl font-bold tracking-[-0.03em] sm:text-5xl">{draft ? 'Finish Your Script' : 'Launch a Script'}</h1>
        </div>
        <Button variant="ghost" onClick={onCancel} disabled={busy}><X /> Exit</Button>
      </div>

      <section aria-label="Marketplace listing preview" className="mt-10">
        <p className="mb-2 text-sm text-muted-foreground">How it will look in the Script Marketplace</p>
        <ul {...{ inert: '' }} className="border-t [&_span]:break-words">
          <ScriptRow script={listing} onSelect={() => undefined} />
        </ul>
      </section>

      <form onSubmit={submit} className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <fieldset disabled={busy} className="min-w-0 space-y-7">
          <Card className="space-y-5">
            <h2 className="text-xl font-semibold">Screenplay</h2>
            {script ? (
              <div className="flex flex-wrap items-center gap-4 rounded-lg border p-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <FileText className="size-5" />
                </span>
                <span className="min-w-0 flex-1 basis-40">
                  <span className="block truncate text-sm font-semibold">{script.name}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {pageCount} {pageCount === 1 ? 'page' : 'pages'}, {fileSize(script.size)}
                  </span>
                </span>
                <Button variant="outline" size="sm" onClick={() => setScript(null)}>Replace</Button>
              </div>
            ) : (
              <FileDrop
                accept="application/pdf,.pdf"
                label={reading ? 'Reading your script…' : 'Choose the screenplay PDF or drop it here'}
                hint="Up to 50 MB. Only people who license the script can download the full file."
                disabled={reading}
                onFile={(file) => void chooseScript(file)}
              />
            )}

            {script && (
              <div className="border-t pt-5">
                <h3 className="font-semibold">Free preview</h3>
                {ownPreview ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Using your own preview, {ownPreview.name}. It is shown as it is, so check that it has a watermark.
                  </p>
                ) : (
                  <>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Anyone can read these pages before buying. A Primax watermark with your handle is added to each one.
                    </p>
                    {maxPreview > 1 && (
                      <div className="mt-5">
                        <p className="mb-2 flex justify-between text-sm">
                          <span className="font-medium">Pages to share</span>
                          <span className="text-muted-foreground">First {previewPages} of {pageCount}</span>
                        </p>
                        <Slider
                          aria-label="Preview pages"
                          min={1}
                          max={maxPreview}
                          value={[Math.min(previewPages, maxPreview)]}
                          onValueChange={([value]) => setPreviewPages(value)}
                        />
                      </div>
                    )}
                    {pageCount === 1 && (
                      <p className="mt-2 text-sm">This script has one page, so the preview shows all of it.</p>
                    )}
                  </>
                )}
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <Button variant="secondary" size="sm" disabled={openingPreview} onClick={() => void openPreview()}>
                    {openingPreview ? <Loader2 className="animate-spin" /> : <Eye />} Open preview
                  </Button>
                  {ownPreview ? (
                    <Button variant="ghost" size="sm" onClick={() => setOwnPreview(null)}>Use the automatic preview</Button>
                  ) : (
                    <Button asChild variant="ghost" size="sm">
                      <label className="cursor-pointer focus-within:ring-2 focus-within:ring-primary">
                        Use my own preview PDF
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          className="sr-only"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) chooseOwnPreview(file);
                          }}
                        />
                      </label>
                    </Button>
                  )}
                </div>
              </div>
            )}
          </Card>

          <Card className="space-y-5">
            <h2 className="text-xl font-semibold">Script details</h2>
            <Field label="Title">
              <Input value={form.title} onChange={(event) => set('title', event.target.value)} required maxLength={200} />
            </Field>
            <Field label="Logline" hint={`One or two sentences that sell the story. ${form.logline.length}/300`}>
              <Textarea value={form.logline} onChange={(event) => set('logline', event.target.value)} required rows={3} maxLength={300} />
            </Field>
            <Field label="Genre">
              <Input list="script-genres" value={form.genre} onChange={(event) => set('genre', event.target.value)} required maxLength={60} />
              <datalist id="script-genres">{genres.map((genre) => <option key={genre} value={genre} />)}</datalist>
            </Field>
            <div>
              <p className="text-sm font-medium">Format</p>
              <div role="group" aria-label="Format" className="mt-3 flex flex-wrap gap-2">
                {FORMATS.map(({ id, label }) => (
                  <Chip key={id} selected={form.format === id} onClick={() => set('format', id)}>{label}</Chip>
                ))}
              </div>
            </div>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <Checkbox
                className="mt-0.5"
                checked={form.productionReady}
                onCheckedChange={(value) => set('productionReady', value === true)}
              />
              <span>
                <span className="font-medium">Production Ready</span>
                <span className="block text-muted-foreground">The PDF includes character sheets, a worldbuilding bible or a starter storyboard.</span>
              </span>
            </label>
          </Card>

          <Card className="space-y-6">
            <h2 className="text-xl font-semibold">Licensing</h2>
            <Field label="Non-exclusive license price (USD)" hint="Many creators can license the script. Enter 0 to offer it free." className="sm:max-w-xs">
              <Input type="number" min="0" max="1000000" step="0.01" inputMode="decimal" value={form.price} onChange={(event) => set('price', event.target.value)} required />
            </Field>

            <ToggleRow
              title="Offer exclusive rights"
              note="One buyer gets sole adaptation rights and the listing closes to other buyers."
              checked={form.exclusive}
              onChange={(value) => set('exclusive', value)}
            >
              <Field label="Exclusive price (USD)" className="sm:max-w-xs">
                <Input type="number" min="0.01" max="1000000" step="0.01" inputMode="decimal" value={form.exclusivePrice} onChange={(event) => set('exclusivePrice', event.target.value)} required />
              </Field>
            </ToggleRow>

            <ToggleRow
              title="Share film revenue"
              note="You receive a share of every sale of a film made from this script."
              checked={form.revShare}
              onChange={(value) => set('revShare', value)}
            >
              <div className="sm:max-w-sm">
                <p className="mb-2 flex justify-between text-sm">
                  <span className="font-medium">Your share</span>
                  <span className="text-muted-foreground">{form.revSharePct}%</span>
                </p>
                <Slider aria-label="Revenue share percent" min={5} max={50} step={5} value={[form.revSharePct]} onValueChange={([value]) => set('revSharePct', value)} />
              </div>
            </ToggleRow>
          </Card>
          {error && (
            <p ref={errorRef} role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{error}</p>
          )}
        </fieldset>

        <aside>
          <Card className="space-y-5 lg:sticky lg:top-28">
            <h2 className="text-lg font-semibold">Before you launch</h2>
            <ul className="space-y-3 text-sm">
              {steps.map(({ label, done }) => (
                <li key={label} className={cn('flex items-center gap-3', !done && 'text-muted-foreground')}>
                  <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full border', done && 'border-primary bg-primary text-primary-foreground')}>
                    {done && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  {label}
                  <span className="sr-only">{done ? ' done' : ' missing'}</span>
                </li>
              ))}
            </ul>
            <Button className="w-full" size="lg" type="submit" disabled={busy || reading}>
              {busy ? <Loader2 className="animate-spin" /> : <Rocket />}
              {buttonLabel}
            </Button>
            {stage === 'uploading' && (
              <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-secondary">
                <div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${overall}%` }} />
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              The platform keeps 15% of each license and the rest is yours. You can change prices or hide the script later in your dashboard.
            </p>
          </Card>
        </aside>
      </form>
    </div>
  );
}

function ToggleRow({
  title,
  note,
  checked,
  onChange,
  children,
}: {
  title: string;
  note: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t pt-6">
      <label className="flex cursor-pointer items-start justify-between gap-6">
        <span>
          <span className="block text-sm font-medium">{title}</span>
          <span className="mt-0.5 block text-sm text-muted-foreground">{note}</span>
        </span>
        <Switch aria-label={title} checked={checked} onCheckedChange={onChange} />
      </label>
      {checked && <div className="mt-5">{children}</div>}
    </div>
  );
}
