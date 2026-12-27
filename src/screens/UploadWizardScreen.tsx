import { FormEvent, useState } from 'react';
import { Loader2, UploadCloud, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Field, Input, NativeSelect, Textarea } from '@/components/ui/input';
import { money } from '@/lib/utils';
import type { Film, ScriptItem } from '@/types';

interface UploadWizardScreenProps {
  scripts: ScriptItem[];
  availableTools: string[];
  onPublishFilm: (film: Film) => void;
  onCancel: () => void;
}

type UploadKey = 'main_video' | 'trailer' | 'thumbnail' | 'poster';
type UploadProgress = Partial<Record<UploadKey, { loaded: number; total: number }>>;
const STREAM_POLL_INTERVAL_MS = 5000;
const STREAM_POLL_ATTEMPTS = 120;

const UPLOAD_FIELDS: Array<{ key: UploadKey; label: string; accept: string }> = [
  { key: 'main_video', label: 'Film master', accept: 'video/mp4,video/quicktime' },
  { key: 'trailer', label: 'Trailer', accept: 'video/mp4,video/quicktime' },
  { key: 'thumbnail', label: 'Thumbnail', accept: 'image/*' },
  { key: 'poster', label: 'Poster', accept: 'image/*' },
];

function uploadFile(
  url: string,
  file: File,
  label: string,
  onProgress: (loaded: number, total: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', url);
    request.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    request.upload.addEventListener('progress', (event) => {
      onProgress(event.loaded, event.lengthComputable ? event.total : file.size);
    });
    request.addEventListener('load', () => {
      if (request.status >= 200 && request.status < 300) {
        resolve();
      } else {
        reject(new Error(`${label} upload failed (${request.status}).`));
      }
    });
    request.addEventListener('error', () => {
      reject(new Error(
        `${label} upload could not reach R2. Check that the bucket CORS policy allows PUT from this site with the Content-Type header. The draft remains unpublished.`,
      ));
    });
    request.addEventListener('abort', () => {
      reject(new Error(`${label} upload was interrupted. The draft remains unpublished.`));
    });
    request.send(file);
  });
}

function parseRuntime(value: string) {
  const parts = value.split(':').map(Number);
  if (parts.length === 2 && parts.every(Number.isFinite)) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}

async function waitForStreamReady(filmId: string) {
  for (let attempt = 0; attempt < STREAM_POLL_ATTEMPTS; attempt += 1) {
    const status = await api.getStreamStatus(filmId);
    if (status.ready_to_stream) return;
    if (status.state === 'error') {
      throw new Error(`Cloudflare Stream could not process this video: ${status.error || 'Unknown processing error'}`);
    }
    if (attempt < STREAM_POLL_ATTEMPTS - 1) {
      await new Promise((resolve) => window.setTimeout(resolve, STREAM_POLL_INTERVAL_MS));
    }
  }
  throw new Error('Cloudflare Stream is still processing the video. The uploaded draft is saved; click “Check & Publish” to try again.');
}

export function UploadWizardScreen({
  scripts,
  availableTools,
  onPublishFilm,
  onCancel,
}: UploadWizardScreenProps) {
  const [title, setTitle] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [genre, setGenre] = useState('');
  const [runtime, setRuntime] = useState('');
  const [sourceScriptId, setSourceScriptId] = useState('');
  const [tools, setTools] = useState<string[]>([]);
  const [price, setPrice] = useState('');
  const [packPrice, setPackPrice] = useState('');
  const [files, setFiles] = useState<Record<UploadKey, File | null>>({
    main_video: null,
    trailer: null,
    thumbnail: null,
    poster: null,
  });
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [draftFilmId, setDraftFilmId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({});
  const [error, setError] = useState<string | null>(null);

  const toggleTool = (tool: string) => {
    setTools((current) => current.includes(tool)
      ? current.filter((value) => value !== tool)
      : [...current, tool]);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const runtimeSeconds = parseRuntime(runtime);
    if (!runtimeSeconds) {
      setError('Enter a runtime as MM:SS or HH:MM:SS.');
      return;
    }
    if (runtimeSeconds > 36000) {
      setError('Cloudflare Stream supports runtimes up to 10 hours.');
      return;
    }
    const requiredUploadKeys: UploadKey[] = ['main_video', 'thumbnail', 'poster'];
    const missingFile = UPLOAD_FIELDS.find(({ key }) => requiredUploadKeys.includes(key) && !files[key]);
    if (missingFile) {
      setError(`Select a ${missingFile.label.toLowerCase()} file before publishing.`);
      return;
    }

    setSaving(true);
    setPublishing(false);
    setProcessing(false);
    setUploadProgress({});
    try {
      if (draftFilmId) {
        setProcessing(true);
        await waitForStreamReady(draftFilmId);
        setProcessing(false);
        setPublishing(true);
        onPublishFilm(await api.publishFilm(draftFilmId));
        return;
      }

      const draft = await api.createFilm({
        title: title.trim(),
        synopsis: synopsis.trim(),
        genre: genre.trim(),
        runtime_seconds: runtimeSeconds,
        tools_used: tools,
        source_script_id: sourceScriptId || undefined,
        price_cents: Math.round(Number(price || 0) * 100),
        pack_price_cents: packPrice ? Math.round(Number(packPrice) * 100) : null,
      });

      const selectedUploads = UPLOAD_FIELDS.filter(({ key }) => files[key]);
      const initialProgress: UploadProgress = {};
      selectedUploads.forEach(({ key }) => {
        const file = files[key];
        if (file) initialProgress[key] = { loaded: 0, total: file.size };
      });
      setUploadProgress(initialProgress);

      const uploadResults = await Promise.allSettled(selectedUploads.map(async ({ key, label }) => {
        const file = files[key];
        if (!file) return;
        const onProgress = (loaded: number, total: number) => {
          setUploadProgress((current) => ({ ...current, [key]: { loaded, total } }));
        };
        const uploadUrl = draft.upload_urls[key];
        if (uploadUrl) {
          await uploadFile(uploadUrl, file, label, onProgress);
        } else if (key === 'main_video' || key === 'trailer') {
          await api.uploadStreamVideo(draft.film.id, key, file, onProgress);
        } else {
          throw new Error(`The API did not provide an upload URL for ${label}.`);
        }
        setUploadProgress((current) => ({
          ...current,
          [key]: { loaded: file.size, total: file.size },
        }));
      }));
      const failedUpload = uploadResults.find((result) => result.status === 'rejected');
      if (failedUpload?.status === 'rejected') throw failedUpload.reason;

      setDraftFilmId(draft.film.id);
      setProcessing(true);
      await waitForStreamReady(draft.film.id);
      setProcessing(false);
      setPublishing(true);
      const publishedFilm = await api.publishFilm(draft.film.id);
      onPublishFilm(publishedFilm);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to publish this film.');
    } finally {
      setSaving(false);
      setPublishing(false);
      setProcessing(false);
    }
  };

  const progressEntries = UPLOAD_FIELDS.flatMap(({ key, label }) => {
    const progress = uploadProgress[key];
    return progress ? [{ key, label, ...progress }] : [];
  });
  const totalUploaded = progressEntries.reduce((total, entry) => total + entry.loaded, 0);
  const totalBytes = progressEntries.reduce((total, entry) => total + entry.total, 0);
  const overallProgress = totalBytes ? Math.round((totalUploaded / totalBytes) * 100) : 0;

  return (
    <div className="container-page pt-24 pb-28 lg:pt-32 lg:pb-20">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold text-primary">Creator Studio</p>
          <h1 className="text-3xl font-bold tracking-[-0.03em] sm:text-5xl">Publish a Film</h1>
        </div>
        <Button variant="ghost" onClick={onCancel}><X /> Exit</Button>
      </div>

      <form onSubmit={submit} className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-7">
          <Card className="space-y-5">
            <h2 className="text-xl font-semibold">Film details</h2>
            <Field label="Title">
              <Input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={200} />
            </Field>
            <Field label="Synopsis">
              <Textarea value={synopsis} onChange={(event) => setSynopsis(event.target.value)} required rows={5} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Genre">
                <Input value={genre} onChange={(event) => setGenre(event.target.value)} required />
              </Field>
              <Field label="Runtime" hint="MM:SS or HH:MM:SS">
                <Input value={runtime} onChange={(event) => setRuntime(event.target.value)} placeholder="12:30" required />
              </Field>
            </div>
            <Field label="Licensed source script">
              <NativeSelect value={sourceScriptId} onChange={(event) => setSourceScriptId(event.target.value)}>
                <option value="">No attached script</option>
                {scripts.map((script) => <option key={script.id} value={script.id}>{script.title}</option>)}
              </NativeSelect>
            </Field>
            <div>
              <p className="text-sm font-medium">Production tools</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {availableTools.map((tool) => (
                  <Chip key={tool} selected={tools.includes(tool)} onClick={() => toggleTool(tool)}>{tool}</Chip>
                ))}
              </div>
            </div>
          </Card>

          <Card className="space-y-5">
            <h2 className="text-xl font-semibold">Media assets</h2>
            <p className="text-sm text-muted-foreground">
              A film master, thumbnail, and poster are required. Adding a trailer is optional.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {UPLOAD_FIELDS.map(({ key, label, accept }) => (
                <Field key={key} label={label}>
                  <Input
                    type="file"
                    accept={accept}
                    required={key !== 'trailer'}
                    onChange={(event) => setFiles((current) => ({
                      ...current,
                      [key]: event.target.files?.[0] || null,
                    }))}
                  />
                </Field>
              ))}
            </div>
          </Card>

          <Card className="space-y-5">
            <h2 className="text-xl font-semibold">Pricing</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Film unlock price (USD)">
                <Input type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} />
              </Field>
              <Field label="Production pack price (USD)" hint="Optional">
                <Input type="number" min="0" step="0.01" value={packPrice} onChange={(event) => setPackPrice(event.target.value)} />
              </Field>
            </div>
          </Card>
          {error && <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}
        </div>

        <aside>
          <Card className="space-y-4 lg:sticky lg:top-28">
            <h2 className="text-lg font-semibold">Publish via API</h2>
            <p className="text-sm text-muted-foreground">
              Media uploads directly to Cloudflare R2 (H.264/AAC MP4 recommended for instant browser playback), or Cloudflare Stream when enabled.
            </p>
            <p className="text-sm">Unlock price: {money(Number(price || 0))}</p>
            <Button className="w-full" disabled={saving} type="submit">
              {saving && <Loader2 className="animate-spin" />}
              <UploadCloud />
              {processing
                ? 'Processing in Stream…'
                : publishing
                  ? 'Publishing…'
                  : saving
                    ? 'Uploading…'
                    : draftFilmId
                      ? 'Check & Publish'
                      : 'Publish film'}
            </Button>
            {saving && (
              <div className="space-y-3" aria-live="polite">
                {progressEntries.length > 0 ? (
                  <>
                    <div className="flex justify-between text-xs">
                      <span>{processing ? 'Cloudflare Stream processing' : 'Uploading media'}</span>
                      <span>{overallProgress}%</span>
                    </div>
                    <progress className="w-full" value={totalUploaded} max={totalBytes} aria-label="Total upload progress" />
                    <ul className="space-y-2">
                      {progressEntries.map(({ key, label, loaded, total }) => {
                        const percent = total ? Math.round((loaded / total) * 100) : 0;
                        return (
                          <li key={key}>
                            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                              <span>{label}</span>
                              <span>{percent}%</span>
                            </div>
                            <progress className="w-full" value={loaded} max={total || 1} aria-label={`${label} upload progress`} />
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {processing
                      ? 'Waiting for Cloudflare Stream to finish encoding…'
                      : publishing
                        ? 'Publishing film…'
                        : 'Creating draft and preparing uploads…'}
                  </p>
                )}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              If storage is not configured, the API draft remains unpublished and the error will be shown here.
            </p>
          </Card>
        </aside>
      </form>
    </div>
  );
}
