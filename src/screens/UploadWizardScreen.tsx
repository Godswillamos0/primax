import { useEffect, useState } from 'react';
import { Check, FileVideo, Loader2, Search, Star, UploadCloud, X } from 'lucide-react';
import { motion } from 'motion/react';
import { FadeUp } from '@/components/motion/FadeUp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Field, Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import type { SeasonTheme } from '@/config/season';
import { ALL_TOOLS, getCreatorById } from '@/data/mockData';
import { money, priceLabel } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { Film, ScriptItem } from '@/types';

interface UploadWizardScreenProps {
  seasonTheme: SeasonTheme;
  scripts: ScriptItem[];
  onPublishFilm: (film: Film) => void;
  onCancel: () => void;
}

const STEPS = ['Media', 'Details', 'Rights & Split', 'Pricing', 'Publish'];

export function UploadWizardScreen({
  seasonTheme,
  scripts,
  onPublishFilm,
  onCancel,
}: UploadWizardScreenProps) {
  const isChristmas = seasonTheme === 'christmas';
  const [step, setStep] = useState(0);
  const [videoFile, setVideoFile] = useState<string | null>('glass_horizon_master_4k.mov');
  const [trailerFile, setTrailerFile] = useState<string | null>('trailer_42s_prores.mp4');
  const [thumbFile, setThumbFile] = useState<string>('/images/zero-g-archive.jpg');
  const [posterFocus, setPosterFocus] = useState('58%');

  const [title, setTitle] = useState('Signal Over Meridian');
  const [logline, setLogline] = useState(
    'A lone lighthouse technician orbiting a rogue ocean planet intercepts a lullaby echoing back from her own future.'
  );
  const [genre, setGenre] = useState('Sci-Fi');
  const [runtime, setRuntime] = useState('14:20');
  const [selectedTools, setSelectedTools] = useState<string[]>(['Kling 1.6', 'ElevenLabs', 'Midjourney']);

  const [scriptSearch, setScriptSearch] = useState('');
  const [attachedScriptId, setAttachedScriptId] = useState<string | null>('halo-nine-script');

  const [streamPrice, setStreamPrice] = useState(4.0);
  const [downloadPrice, setDownloadPrice] = useState(9.0);
  const [packPrice, setPackPrice] = useState(14.0);
  const [includeInChristmasBundle, setIncludeInChristmasBundle] = useState(true);
  const [offerHolidayDiscount, setOfferHolidayDiscount] = useState(true);
  const [holidayDiscountPct, setHolidayDiscountPct] = useState(25);
  const [published, setPublished] = useState(false);

  const effectiveStreamPrice =
    isChristmas && offerHolidayDiscount
      ? +(streamPrice * (1 - holidayDiscountPct / 100)).toFixed(2)
      : streamPrice;

  const attachedScript = attachedScriptId
    ? scripts.find((s) => s.id === attachedScriptId)
    : undefined;
  const writerSplitPct = attachedScript ? attachedScript.coRevenuePercent ?? 20 : 0;
  const platformPct = 15;
  const creatorPct = 100 - platformPct - writerSplitPct;

  const filteredScripts = scripts.filter(
    (s) =>
      !scriptSearch.trim() ||
      s.title.toLowerCase().includes(scriptSearch.toLowerCase()) ||
      s.genre.toLowerCase().includes(scriptSearch.toLowerCase())
  );

  const toggleTool = (tool: string) => {
    setSelectedTools((prev) =>
      prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool]
    );
  };

  const handlePublish = () => {
    const newFilm: Film = {
      id: `custom-${Date.now()}`,
      title: title.trim() || 'Untitled Release',
      logline: logline.trim() || 'New Primax premiere.',
      synopsis: logline.trim(),
      creatorId: 'elena-rostova',
      genre,
      rails: ['New Releases', 'Trending Shorts'],
      runtime,
      runtimeSeconds: 860,
      trailerSeconds: 30,
      year: 2026,
      resolution: '4K',
      price: streamPrice,
      downloadPrice,
      packPrice,
      thumbnail: thumbFile,
      posterFocus,
      scriptId: attachedScriptId ?? undefined,
      tools: selectedTools.length ? selectedTools : ['Kling 1.6'],
      chapters: [
        { time: 0, label: 'I. Opening Sequence' },
        { time: 15, label: 'II. Contact' },
      ],
      packContents: ['Master Prompt Library', 'Character Reference Sheets', 'LUT Pack'],
      views: 1,
      rating: '5.0',
      comments: [],
      holiday: includeInChristmasBundle,
      inChristmasBundle: includeInChristmasBundle,
      holidayDiscount: offerHolidayDiscount ? holidayDiscountPct : undefined,
    };
    setPublished(true);
    setTimeout(() => {
      onPublishFilm(newFilm);
    }, 900);
  };

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const last = step === STEPS.length - 1;
  const next = () => (last ? handlePublish() : setStep((s) => s + 1));

  const headings = [
    ['Upload Media Assets', 'Drop your cinema master, trailer cut, widescreen thumbnail, and vertical poster.'],
    ['Film Details & AI Production Stack', 'Watch the live storefront preview card update as you type.'],
    ['Rights & Automated Revenue Split', 'Search and attach a licensed Primax screenplay to automatically lock in the agreed revenue-share split on every sale.'],
    ['Monetization & Pricing Tiers', 'Set stream unlock, DRM-free 4K download, and Production Pack pricing.'],
    ['Ready to Premiere', 'Confirm your release metadata and revenue splits before going live.'],
  ];

  return (
    <div className="container-page pt-24 pb-28 lg:pt-32 lg:pb-20">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold text-primary">Launch Wizard</p>
          <h1 className="text-3xl font-bold tracking-[-0.03em] sm:text-5xl">Launch Your Release</h1>
        </div>
        <Button variant="ghost" onClick={onCancel}>
          <X /> Exit Wizard
        </Button>
      </div>

      <ol className="mt-8 grid grid-cols-5 gap-2 sm:gap-4">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              disabled={i > step + 1}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => setStep(i)}
              className="block w-full rounded-sm text-left disabled:cursor-default"
            >
              <span className="block h-1 overflow-hidden rounded-full bg-secondary">
                <motion.span
                  className="block h-full origin-left bg-primary"
                  initial={false}
                  animate={{ scaleX: i <= step ? 1 : 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
              <span className={cn('mt-2.5 block text-xs font-medium sm:text-sm', i === step ? '' : 'text-muted-foreground')}>
                {label}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-20">
        <FadeUp key={step} className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight">{headings[step][0]}</h2>
          <p className="mt-1 text-muted-foreground">{headings[step][1]}</p>

          <div className="mt-8 space-y-6">
            {step === 0 && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FileDrop
                    icon={FileVideo}
                    label="Main Video File"
                    hint="MP4 / MOV ProRes up to 4K"
                    file={videoFile}
                    onFile={setVideoFile}
                  />
                  <FileDrop
                    icon={UploadCloud}
                    label="Trailer Preview"
                    hint="30–60s hero auto-play loop"
                    file={trailerFile}
                    onFile={setTrailerFile}
                  />
                </div>
                <div>
                  <p className="text-sm font-medium">16:9 Thumbnail</p>
                  <div className="mt-2 grid grid-cols-3 gap-3">
                    {['/images/zero-g-archive.jpg', '/images/obelisk-sun.jpg', '/images/vermilion-dome.jpg'].map((img, i) => (
                      <button
                        key={img}
                        type="button"
                        aria-label={`Artwork ${i + 1}`}
                        aria-pressed={thumbFile === img}
                        onClick={() => setThumbFile(img)}
                        className={cn(
                          'aspect-video overflow-hidden rounded-md transition-opacity',
                          thumbFile === img ? 'ring-2 ring-primary' : 'opacity-60 hover:opacity-100'
                        )}
                      >
                        <img src={img} alt="" className="size-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium">2:3 Vertical Poster</p>
                  <p className="text-xs text-muted-foreground">Slide to frame the poster.</p>
                  <Slider
                    aria-label="Poster crop"
                    className="mt-3"
                    min={0}
                    max={100}
                    value={[parseInt(posterFocus, 10)]}
                    onValueChange={([v]) => setPosterFocus(`${v}%`)}
                  />
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <Field label="Film Title">
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} />
                </Field>
                <Field label="Logline (2 lines)">
                  <Textarea rows={3} value={logline} onChange={(e) => setLogline(e.target.value)} />
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Genre">
                    <NativeSelect value={genre} onChange={(e) => setGenre(e.target.value)}>
                      {['Sci-Fi', 'Cyberpunk', 'Afrofuturism', 'Thriller', 'Drama'].map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <Field label="Runtime">
                    <Input value={runtime} onChange={(e) => setRuntime(e.target.value)} />
                  </Field>
                </div>
                <div>
                  <p className="text-sm font-medium">AI Models & Tools Used</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {ALL_TOOLS.map((tool) => (
                      <Chip key={tool} className="px-4" selected={selectedTools.includes(tool)} onClick={() => toggleTool(tool)}>
                        {tool}
                      </Chip>
                    ))}
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="relative">
                  <Search className="absolute top-3 left-3 size-4 text-muted-foreground" />
                  <Input
                    aria-label="Search scripts"
                    placeholder="Search licensed Primax scripts to attach..."
                    className="pl-9"
                    value={scriptSearch}
                    onChange={(e) => setScriptSearch(e.target.value)}
                  />
                </div>
                <div role="radiogroup" aria-label="Script" className="max-h-80 overflow-y-auto border-y">
                  <ScriptOption
                    title="Original Screenplay (No external split)"
                    note="0% split"
                    selected={attachedScriptId === null}
                    onSelect={() => setAttachedScriptId(null)}
                  />
                  {filteredScripts.map((s) => (
                    <ScriptOption
                      key={s.id}
                      title={s.title}
                      note={`${getCreatorById(s.writerId).name} · ${s.format} · ${s.pageCount} pp · ${s.coRevenuePercent ?? 20}% locked`}
                      selected={attachedScriptId === s.id}
                      onSelect={() => setAttachedScriptId(s.id)}
                    />
                  ))}
                </div>
                <SplitBar creator={creatorPct} writer={writerSplitPct} platform={platformPct} />
              </>
            )}

            {step === 3 && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    { label: 'Stream Unlock (USDC)', val: streamPrice, set: setStreamPrice, hint: '0 = Free screening' },
                    { label: '4K Download (USDC)', val: downloadPrice, set: setDownloadPrice, hint: 'ProRes + MP4' },
                    { label: 'Production Pack (USDC)', val: packPrice, set: setPackPrice, hint: 'Prompts + LUTs' },
                  ].map((f) => (
                    <Field key={f.label} label={f.label} hint={f.hint}>
                      <Input type="number" min={0} step={0.5} value={f.val} onChange={(e) => f.set(Number(e.target.value))} />
                    </Field>
                  ))}
                </div>
                {isChristmas && (
                  <Card className="space-y-5">
                    <p className="font-semibold">Christmas Special Promo Tools</p>
                    <SettingSwitch
                      label="Include in Christmas Special Bundles"
                      note="Eligible for curated 30%-off Festive Bundle anthologies on the storefront."
                      checked={includeInChristmasBundle}
                      onChange={setIncludeInChristmasBundle}
                    />
                    <div className="border-t pt-5">
                      <SettingSwitch
                        label="Offer Holiday Discount (%)"
                        note="Applies automatically through December 27."
                        checked={offerHolidayDiscount}
                        onChange={setOfferHolidayDiscount}
                      />
                      {offerHolidayDiscount && (
                        <div className="mt-4 flex items-center gap-5 text-sm">
                          <Slider
                            aria-label="Holiday discount"
                            min={5}
                            max={60}
                            step={5}
                            value={[holidayDiscountPct]}
                            onValueChange={([v]) => setHolidayDiscountPct(v)}
                          />
                          <span className="shrink-0 font-semibold">
                            {holidayDiscountPct}% off · Now {money(effectiveStreamPrice)}
                          </span>
                        </div>
                      )}
                    </div>
                  </Card>
                )}
              </>
            )}

            {step === 4 && (
              <>
                <dl className="border-t">
                  {[
                    ['Release Title', title || 'Untitled Release'],
                    ['Stream Price', priceLabel(streamPrice)],
                    ...(effectiveStreamPrice !== streamPrice
                      ? [['Holiday Price', money(effectiveStreamPrice)]]
                      : []),
                    ['4K Download', money(downloadPrice)],
                    ['Production Pack', money(packPrice)],
                    ['Attached Script', attachedScript ? `${attachedScript.title} (${writerSplitPct}%)` : 'Original'],
                    ['Your Net Share', `${creatorPct}%`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-6 border-b py-3.5">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="text-right font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <SplitBar creator={creatorPct} writer={writerSplitPct} platform={platformPct} />
              </>
            )}
          </div>

          <div className="fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t bg-background p-4 lg:static lg:mt-10 lg:border-0 lg:p-0">
            <Button
              variant="secondary"
              size="lg"
              className="flex-1 lg:flex-none"
              disabled={step === 0 || published}
              onClick={() => setStep((s) => s - 1)}
            >
              Back
            </Button>
            <Button size="lg" className="flex-1 lg:flex-none" disabled={published} onClick={next}>
              {published && <Loader2 className="animate-spin" />}
              {last ? 'Publish Premiere Live' : 'Next Step'}
            </Button>
          </div>
        </FadeUp>

        <aside className="hidden lg:block">
          <div className="sticky top-28">
            <p className="mb-3 text-sm text-muted-foreground">Live Storefront Card Preview</p>
            <div className="aspect-[2/3] overflow-hidden rounded-lg bg-card">
              <img src={thumbFile} alt="" className="size-full object-cover" style={{ objectPosition: `${posterFocus} 50%` }} />
            </div>
            <p className="mt-3 truncate font-semibold">{title || 'Untitled Release'}</p>
            <p className="mt-1 flex items-center justify-between text-sm text-muted-foreground">
              {priceLabel(streamPrice)}
              <span className="flex items-center gap-1">
                <Star className="size-3.5" /> New
              </span>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function FileDrop({
  icon: Icon,
  label,
  hint,
  file,
  onFile,
}: {
  icon: typeof FileVideo;
  label: string;
  hint: string;
  file: string | null;
  onFile: (name: string) => void;
}) {
  return (
    <label className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-input px-4 py-8 text-center transition-colors focus-within:border-primary hover:border-primary">
      <Icon className="size-6 text-primary" />
      <span className="mt-3 font-semibold">{label}</span>
      <span className="text-sm text-muted-foreground">{hint}</span>
      {file && (
        <span className="mt-3 flex max-w-full items-center gap-1.5 text-sm">
          <Check className="size-4 shrink-0 text-primary" />
          <span className="truncate">{file}</span>
        </span>
      )}
      <input
        type="file"
        accept="video/*"
        className="sr-only"
        onChange={(e) => {
          const name = e.target.files?.[0]?.name;
          if (name) onFile(name);
        }}
      />
    </label>
  );
}

function ScriptOption({
  title,
  note,
  selected,
  onSelect,
}: {
  title: string;
  note: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className="flex w-full items-center gap-4 border-b px-1 py-3.5 text-left -outline-offset-2 last:border-0 hover:bg-accent/50"
    >
      <span className={cn('size-4 shrink-0 rounded-full border-2', selected ? 'border-[5px] border-primary' : 'border-input')} />
      <span className="min-w-0">
        <span className="block truncate font-medium">{title}</span>
        <span className="block text-sm text-muted-foreground">{note}</span>
      </span>
    </button>
  );
}

function SettingSwitch({
  label,
  note,
  checked,
  onChange,
}: {
  label: string;
  note: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-sm text-muted-foreground">{note}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

/** Who gets what from each sale. */
export function SplitBar({ creator, writer, platform }: { creator: number; writer: number; platform: number }) {
  const parts = [
    { label: 'You (Director)', pct: creator, color: 'bg-primary' },
    ...(writer > 0 ? [{ label: 'Scriptwriter', pct: writer, color: 'bg-foreground' }] : []),
    { label: 'Platform Fee', pct: platform, color: 'bg-input' },
  ];
  return (
    <div>
      <p className="text-sm font-medium">Locked Per-Sale Payout Split</p>
      <div className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full">
        {parts.map((p) => (
          <motion.div key={p.label} className={p.color} initial={false} animate={{ width: `${p.pct}%` }} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {parts.map((p) => (
          <span key={p.label} className="flex items-center gap-2">
            <span className={cn('size-2.5 rounded-full', p.color)} />
            {p.label}: {p.pct}%
          </span>
        ))}
      </div>
    </div>
  );
}
