import { FormEvent, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { api } from '@/lib/api';
import type { Film, ScriptItem } from '@/types';

export type Work = { kind: 'film'; item: Film } | { kind: 'script'; item: ScriptItem };

const cents = (value: string) => Math.round(Number(value || 0) * 100);

/** Edits a film or script that already exists. Mount with a key so each item starts fresh. */
export function EditWorkDialog({
  work,
  onClose,
  onFilmSaved,
  onScriptSaved,
}: {
  work: Work;
  onClose: () => void;
  onFilmSaved: (film: Film) => void;
  onScriptSaved: (script: ScriptItem) => void;
}) {
  const script = work.kind === 'script' ? work.item : null;
  const film = work.kind === 'film' ? work.item : null;
  const [title, setTitle] = useState(work.item.title);
  const [summary, setSummary] = useState(script ? script.logline : film!.synopsis);
  const [genre, setGenre] = useState(work.item.genre);
  const [price, setPrice] = useState(String(script ? script.nonExclusivePrice : film!.price));
  const [exclusive, setExclusive] = useState(Boolean(script?.exclusivePrice));
  const [exclusivePrice, setExclusivePrice] = useState(script?.exclusivePrice ? String(script.exclusivePrice) : '');
  const [productionReady, setProductionReady] = useState(Boolean(script?.productionReady));
  const [tools, setTools] = useState(film?.tools.join(', ') ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (script && exclusive && cents(exclusivePrice) <= cents(price)) {
      setError('Exclusive rights should cost more than a non-exclusive license.');
      return;
    }
    setSaving(true);
    const shared = { title: title.trim(), genre: genre.trim(), price_cents: cents(price) };
    try {
      if (script) {
        onScriptSaved(await api.updateScript(script.id, {
          ...shared,
          logline: summary.trim(),
          production_ready: productionReady,
          exclusive_price_cents: exclusive ? cents(exclusivePrice) : null,
        }));
      } else {
        onFilmSaved(await api.updateFilm(film!.id, {
          ...shared,
          synopsis: summary.trim(),
          tools_used: Array.from(new Set(tools.split(',').map((tool) => tool.trim()).filter(Boolean))),
        }));
      }
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your changes could not be saved.');
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent title={script ? 'Edit Script' : 'Edit Film'} description="Price changes apply to future sales only." className="sm:max-w-lg">
        <form onSubmit={save} className="space-y-5 overflow-y-auto px-6 pb-6">
          <Field label="Title">
            <Input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={200} />
          </Field>
          <Field label={script ? 'Logline' : 'Synopsis'}>
            <Textarea value={summary} onChange={(event) => setSummary(event.target.value)} required rows={4} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Genre">
              <Input value={genre} onChange={(event) => setGenre(event.target.value)} required maxLength={60} />
            </Field>
            <Field label={script ? 'License price (USD)' : 'Film unlock price (USD)'} hint="0 makes it free">
              <Input type="number" min="0" max="1000000" step="0.01" inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} required />
            </Field>
          </div>
          {film && (
            <Field label="Production tools" hint="Separate tools with commas">
              <Input value={tools} onChange={(event) => setTools(event.target.value)} />
            </Field>
          )}
          {script && (
            <>
              <label className="flex cursor-pointer items-center justify-between gap-6 border-t pt-5 text-sm font-medium">
                Production Ready
                <Switch aria-label="Production Ready" checked={productionReady} onCheckedChange={setProductionReady} />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-6 text-sm font-medium">
                Offer exclusive rights
                <Switch aria-label="Offer exclusive rights" checked={exclusive} disabled={script.exclusiveSold} onCheckedChange={setExclusive} />
              </label>
              {exclusive && (
                <Field label="Exclusive price (USD)">
                  <Input type="number" min="0.01" max="1000000" step="0.01" inputMode="decimal" disabled={script.exclusiveSold} value={exclusivePrice} onChange={(event) => setExclusivePrice(event.target.value)} required />
                </Field>
              )}
            </>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="animate-spin" />}
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
