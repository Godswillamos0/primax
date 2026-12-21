import React, { useState } from 'react';
import {
  UploadCloud,
  Check,
  Search,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  FileText,
  Film as FilmIcon,
  Image as ImageIcon,
  Rocket,
  X,
  Snowflake,
  Percent,
} from 'lucide-react';
import { ALL_TOOLS, getCreatorById } from '../data/mockData';
import { SeasonTheme } from '../config/season';
import { Film, ScriptItem } from '../types';

interface UploadWizardScreenProps {
  seasonTheme: SeasonTheme;
  scripts: ScriptItem[];
  onPublishFilm: (film: Film) => void;
  onCancel: () => void;
}

const STEPS = [
  '1. Media',
  '2. Details',
  '3. Rights & Split',
  '4. Pricing',
  '5. Publish',
];

export const UploadWizardScreen: React.FC<UploadWizardScreenProps> = ({
  seasonTheme,
  scripts,
  onPublishFilm,
  onCancel,
}) => {
  const isChristmas = seasonTheme === 'christmas';
  const [step, setStep] = useState(0);
  const [videoFile, setVideoFile] = useState<string | null>('glass_horizon_master_4k.mov');
  const [trailerFile, setTrailerFile] = useState<string | null>('trailer_42s_prores.mp4');
  const [thumbFile, setThumbFile] = useState<string>('/images/zero-g-archive.jpg');
  const [posterFile, setPosterFile] = useState<string>('/images/glass-horizon.jpg');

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

  return (
    <div className="min-h-screen bg-[#0A0A0C] pb-28 pt-16 lg:pb-16">
      {/* Mobile thin progress bar along top edge */}
      <div className="fixed top-16 left-0 right-0 z-40 h-1 bg-[#141418] lg:hidden">
        <div
          className="h-full bg-[#FF4D00] transition-all duration-300"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      <div className="mx-auto max-w-[1320px] px-4 py-6 lg:px-8 lg:py-10">
        {/* Top Progress Stepper (Desktop) */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#FF4D00]">
              Upload & Launch Wizard
            </p>
            <h1 className="mt-1 font-display text-2xl lg:text-3xl font-bold text-[#F4F4F6]">
              Launch Your Release
            </h1>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-9 items-center gap-1.5 rounded-[6px] border border-[#27272F] bg-[#141418] px-3 text-[12px] text-[#9A9AA6] hover:text-[#F4F4F6]"
          >
            <X className="h-3.5 w-3.5" />
            Exit Wizard
          </button>
        </div>

        {/* Desktop Stepper Row */}
        <div className="mb-8 hidden lg:flex items-center justify-between rounded-[8px] border border-[#27272F] bg-[#141418] p-2">
          {STEPS.map((label, idx) => {
            const active = step === idx;
            const done = step > idx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => idx <= step + 1 && setStep(idx)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-[6px] py-2.5 text-[12px] font-medium transition-all ${
                  active
                    ? 'bg-[#FF4D00] text-white shadow'
                    : done
                      ? 'text-[#10B981]'
                      : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
                }`}
              >
                {done && <Check className="h-3.5 w-3.5" />}
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Layout: Centered 720px form + Right Live Card Preview panel */}
        <div className="flex flex-col xl:flex-row items-start justify-center gap-8">
          <div className="w-full max-w-[720px] flex-1 rounded-[8px] border border-[#27272F] bg-[#141418] p-5 sm:p-7 space-y-6">
            {published ? (
              <div className="py-12 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#10B981]/15">
                  <Rocket className="h-8 w-8 text-[#10B981]" />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#F4F4F6]">
                  Premiere Published Live!
                </h2>
                <p className="text-[14px] text-[#9A9AA6]">
                  <strong className="text-[#F4F4F6]">{title}</strong> is now streaming on the Primax Cinema storefront.
                </p>
              </div>
            ) : (
              <>
                {/* STEP 1: MEDIA */}
                {step === 0 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#F4F4F6]">
                        1. Upload Media Assets
                      </h2>
                      <p className="mt-1 text-[13px] text-[#9A9AA6]">
                        Drop your cinema master, trailer cut, widescreen thumbnail, and vertical poster.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Main Video */}
                      <label className="group flex cursor-pointer flex-col items-center justify-center rounded-[8px] border border-dashed border-[#27272F] bg-[#0A0A0C] p-6 text-center transition-colors hover:border-[#FF4D00]/70">
                        <FilmIcon className="h-7 w-7 text-[#FF4D00] mb-2" />
                        <p className="text-[13px] font-semibold text-[#F4F4F6]">Main Video File</p>
                        <p className="mt-1 font-mono text-[10px] text-[#9A9AA6]">
                          MP4 / MOV ProRes up to 4K
                        </p>
                        {videoFile && (
                          <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#10B981]">
                            <Check className="h-3 w-3" /> {videoFile}
                          </span>
                        )}
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => setVideoFile(e.target.files?.[0]?.name ?? videoFile)}
                        />
                      </label>

                      {/* Trailer */}
                      <label className="group flex cursor-pointer flex-col items-center justify-center rounded-[8px] border border-dashed border-[#27272F] bg-[#0A0A0C] p-6 text-center transition-colors hover:border-[#FF4D00]/70">
                        <UploadCloud className="h-7 w-7 text-[#3B82F6] mb-2" />
                        <p className="text-[13px] font-semibold text-[#F4F4F6]">Trailer Preview</p>
                        <p className="mt-1 font-mono text-[10px] text-[#9A9AA6]">
                          30–60s hero auto-play loop
                        </p>
                        {trailerFile && (
                          <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#10B981]">
                            <Check className="h-3 w-3" /> {trailerFile}
                          </span>
                        )}
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => setTrailerFile(e.target.files?.[0]?.name ?? trailerFile)}
                        />
                      </label>

                      {/* 16:9 Thumbnail */}
                      <div className="rounded-[8px] border border-dashed border-[#27272F] bg-[#0A0A0C] p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[#F4F4F6]">
                            <ImageIcon className="h-4 w-4 text-[#FF4D00]" />
                            16:9 Thumbnail
                          </span>
                          <span className="font-mono text-[10px] text-[#9A9AA6]">1920×1080</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            '/images/zero-g-archive.jpg',
                            '/images/obelisk-sun.jpg',
                            '/images/vermilion-dome.jpg',
                          ].map((img) => (
                            <button
                              key={img}
                              type="button"
                              onClick={() => setThumbFile(img)}
                              className={`overflow-hidden rounded-[4px] border-2 ${
                                thumbFile === img ? 'border-[#FF4D00]' : 'border-transparent opacity-60 hover:opacity-100'
                              }`}
                            >
                              <img src={img} alt="preset" className="aspect-video w-full object-cover" />
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 2:3 Poster */}
                      <div className="rounded-[8px] border border-dashed border-[#27272F] bg-[#0A0A0C] p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[#F4F4F6]">
                            <ImageIcon className="h-4 w-4 text-[#3B82F6]" />
                            2:3 Vertical Poster
                          </span>
                          <span className="font-mono text-[10px] text-[#9A9AA6]">1000×1500</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            '/images/glass-horizon.jpg',
                            '/images/iron-requiem.jpg',
                            '/images/sunken-choir.jpg',
                          ].map((img) => (
                            <button
                              key={img}
                              type="button"
                              onClick={() => setPosterFile(img)}
                              className={`overflow-hidden rounded-[4px] border-2 ${
                                posterFile === img ? 'border-[#3B82F6]' : 'border-transparent opacity-60 hover:opacity-100'
                              }`}
                            >
                              <img src={img} alt="poster preset" className="aspect-[2/3] w-full object-cover" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: DETAILS */}
                {step === 1 && (
                  <div className="space-y-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#F4F4F6]">
                        2. Film Details & AI Production Stack
                      </h2>
                      <p className="mt-1 text-[13px] text-[#9A9AA6]">
                        Watch the live storefront preview card update as you type.
                      </p>
                    </div>

                    <label className="block space-y-1.5">
                      <span className="text-[12px] font-medium text-[#9A9AA6]">Film Title</span>
                      <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="h-12 w-full rounded-[8px] border border-[#27272F] bg-[#0A0A0C] px-3.5 text-[14px] text-[#F4F4F6] focus:border-[#FF4D00] focus:outline-none"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-[12px] font-medium text-[#9A9AA6]">Logline (2 lines)</span>
                      <textarea
                        rows={3}
                        value={logline}
                        onChange={(e) => setLogline(e.target.value)}
                        className="w-full rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-3.5 text-[14px] text-[#F4F4F6] focus:border-[#FF4D00] focus:outline-none"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-4">
                      <label className="block space-y-1.5">
                        <span className="text-[12px] font-medium text-[#9A9AA6]">Genre</span>
                        <select
                          value={genre}
                          onChange={(e) => setGenre(e.target.value)}
                          className="h-11 w-full rounded-[8px] border border-[#27272F] bg-[#0A0A0C] px-3 text-[13px] text-[#F4F4F6] focus:border-[#FF4D00] focus:outline-none"
                        >
                          <option>Sci-Fi</option>
                          <option>Cyberpunk</option>
                          <option>Afrofuturism</option>
                          <option>Thriller</option>
                          <option>Drama</option>
                        </select>
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-[12px] font-medium text-[#9A9AA6]">Runtime</span>
                        <input
                          value={runtime}
                          onChange={(e) => setRuntime(e.target.value)}
                          className="h-11 w-full rounded-[8px] border border-[#27272F] bg-[#0A0A0C] px-3 font-mono text-[13px] text-[#F4F4F6] focus:border-[#FF4D00] focus:outline-none"
                        />
                      </label>
                    </div>

                    <div className="space-y-2 pt-1">
                      <span className="text-[12px] font-medium text-[#9A9AA6]">
                        AI Models & Tools Used
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {ALL_TOOLS.map((tool) => {
                          const active = selectedTools.includes(tool);
                          return (
                            <button
                              key={tool}
                              type="button"
                              onClick={() => toggleTool(tool)}
                              className={`rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                                active
                                  ? 'border-[#FF4D00] bg-[#FF4D00]/15 text-[#FF4D00]'
                                  : 'border-[#27272F] bg-[#0A0A0C] text-[#9A9AA6] hover:text-[#F4F4F6]'
                              }`}
                            >
                              {tool}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3: RIGHTS & SPLIT (Attach Kinetik Script!) */}
                {step === 2 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#F4F4F6]">
                        3. Rights & Automated Revenue Split
                      </h2>
                      <p className="mt-1 text-[13px] text-[#9A9AA6]">
                        Search and attach a licensed Primax screenplay to automatically lock in the
                        agreed revenue-share split on every sale.
                      </p>
                    </div>

                    <div className="relative">
                      <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#9A9AA6]" />
                      <input
                        value={scriptSearch}
                        onChange={(e) => setScriptSearch(e.target.value)}
                        placeholder="Search licensed Primax scripts to attach..."
                        className="h-11 w-full rounded-[8px] border border-[#27272F] bg-[#0A0A0C] pl-10 pr-4 text-[13px] text-[#F4F4F6] focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>

                    <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                      <button
                        type="button"
                        onClick={() => setAttachedScriptId(null)}
                        className={`flex w-full items-center justify-between rounded-[8px] border p-3 text-left text-[13px] ${
                          attachedScriptId === null
                            ? 'border-[#FF4D00] bg-[#FF4D00]/10 text-[#F4F4F6]'
                            : 'border-[#27272F] bg-[#0A0A0C] text-[#9A9AA6]'
                        }`}
                      >
                        <span>Original Screenplay (No external split)</span>
                        <span className="font-mono text-[11px]">0% split</span>
                      </button>

                      {filteredScripts.map((s) => {
                        const selected = attachedScriptId === s.id;
                        const writer = getCreatorById(s.writerId);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setAttachedScriptId(s.id)}
                            className={`flex w-full items-center justify-between gap-3 rounded-[8px] border p-3 text-left transition-colors ${
                              selected
                                ? 'border-[#3B82F6] bg-[#3B82F6]/12'
                                : 'border-[#27272F] bg-[#0A0A0C] hover:border-[#3A3A46]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileText className="h-4 w-4 shrink-0 text-[#3B82F6]" />
                              <div className="min-w-0">
                                <p className="truncate font-display text-[14px] font-semibold text-[#F4F4F6]">
                                  {s.title}
                                </p>
                                <p className="font-mono text-[10px] text-[#9A9AA6]">
                                  {writer.name} · {s.format} · {s.pageCount} pp
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-full bg-[#3B82F6]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#3B82F6]">
                              {s.coRevenuePercent ?? 20}% locked
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Locked Split Breakdown Preview */}
                    <div className="rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-4 space-y-2.5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
                        Locked Per-Sale Payout Split
                      </p>
                      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#1E1E24]">
                        <div className="h-full bg-[#10B981]" style={{ width: `${creatorPct}%` }} />
                        {writerSplitPct > 0 && (
                          <div className="h-full bg-[#3B82F6]" style={{ width: `${writerSplitPct}%` }} />
                        )}
                        <div className="h-full bg-[#9A9AA6]/50" style={{ width: `${platformPct}%` }} />
                      </div>
                      <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px]">
                        <span className="text-[#10B981]">You (Director): {creatorPct}%</span>
                        {writerSplitPct > 0 && (
                          <span className="text-[#3B82F6]">Scriptwriter: {writerSplitPct}%</span>
                        )}
                        <span className="text-[#9A9AA6]">Platform Fee: {platformPct}%</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: PRICING */}
                {step === 3 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#F4F4F6]">
                        4. Monetization & Pricing Tiers
                      </h2>
                      <p className="mt-1 text-[13px] text-[#9A9AA6]">
                        Set stream unlock, DRM-free 4K download, and Production Pack pricing.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {[
                        { label: 'Stream Unlock ($)', val: streamPrice, set: setStreamPrice, hint: '0 = Free screening' },
                        { label: '4K Download ($)', val: downloadPrice, set: setDownloadPrice, hint: 'ProRes + MP4' },
                        { label: 'Production Pack ($)', val: packPrice, set: setPackPrice, hint: 'Prompts + LUTs' },
                      ].map((field) => (
                        <label
                          key={field.label}
                          className="rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-4 space-y-2"
                        >
                          <span className="block text-[12px] font-medium text-[#F4F4F6]">
                            {field.label}
                          </span>
                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            value={field.val}
                            onChange={(e) => field.set(Number(e.target.value))}
                            className="h-11 w-full rounded-[6px] border border-[#27272F] bg-[#141418] px-3 font-mono text-base font-semibold text-[#F4F4F6] focus:border-[#FF4D00] focus:outline-none"
                          />
                          <span className="block font-mono text-[10px] text-[#9A9AA6]">
                            {field.hint}
                          </span>
                        </label>
                      ))}
                    </div>

                    {/* Christmas Special Festive Promo Toggles */}
                    <div className="rounded-[8px] border border-[#D4AF37]/40 bg-[#D4AF37]/[0.06] p-4 space-y-4">
                      <div className="flex items-center gap-2">
                        <Snowflake className="h-4 w-4 text-[#D4AF37]" />
                        <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                          Christmas Special Promo Tools
                        </p>
                      </div>

                      <label className="flex cursor-pointer items-center justify-between gap-3">
                        <div>
                          <p className="text-[13px] font-semibold text-[#F4F4F6]">
                            Include in Christmas Special Bundles
                          </p>
                          <p className="text-[11px] text-[#9A9AA6]">
                            Eligible for curated 30%-off Festive Bundle anthologies on the storefront.
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={includeInChristmasBundle}
                          onChange={(e) => setIncludeInChristmasBundle(e.target.checked)}
                          className="h-4 w-4 accent-[#D4AF37]"
                        />
                      </label>

                      <div className="border-t border-[#252A34] pt-3 space-y-3">
                        <label className="flex cursor-pointer items-center justify-between gap-3">
                          <div>
                            <p className="text-[13px] font-semibold text-[#F4F4F6]">
                              Offer Holiday Discount (%)
                            </p>
                            <p className="text-[11px] text-[#9A9AA6]">
                              Applies automatically through December 27.
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={offerHolidayDiscount}
                            onChange={(e) => setOfferHolidayDiscount(e.target.checked)}
                            className="h-4 w-4 accent-[#E11D48]"
                          />
                        </label>

                        {offerHolidayDiscount && (
                          <div className="flex items-center justify-between gap-4 rounded-[6px] border border-[#252A34] bg-[#090B0E] px-3.5 py-2.5">
                            <div className="flex items-center gap-2">
                              <Percent className="h-3.5 w-3.5 text-[#E11D48]" />
                              <input
                                type="range"
                                min={5}
                                max={60}
                                step={5}
                                value={holidayDiscountPct}
                                onChange={(e) => setHolidayDiscountPct(Number(e.target.value))}
                                className="kinetik-slider w-32 sm:w-44"
                              />
                              <span className="font-mono text-[12px] font-semibold text-[#E11D48]">
                                {holidayDiscountPct}% off
                              </span>
                            </div>
                            <span className="font-mono text-[12px] text-[#10B981]">
                              Now ${effectiveStreamPrice.toFixed(2)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 5: PUBLISH */}
                {step === 4 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#F4F4F6]">
                        5. Ready to Premiere
                      </h2>
                      <p className="mt-1 text-[13px] text-[#9A9AA6]">
                        Confirm your release metadata and revenue splits before going live.
                      </p>
                    </div>
                    <div className="rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-4 space-y-2.5 text-[13px]">
                      <div className="flex justify-between">
                        <span className="text-[#9A9AA6]">Release Title</span>
                        <span className="font-display font-semibold text-[#F4F4F6]">{title}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#9A9AA6]">Stream Price</span>
                        <span className="font-mono text-[#FF4D00]">
                          {streamPrice === 0 ? 'FREE' : `$${streamPrice.toFixed(2)}`}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#9A9AA6]">Attached Script</span>
                        <span className="font-mono text-[#3B82F6]">
                          {attachedScript ? `${attachedScript.title} (${writerSplitPct}%)` : 'Original'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#9A9AA6]">Your Net Share</span>
                        <span className="font-mono text-[#10B981]">{creatorPct}%</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Desktop Footer Controls */}
                <div className="hidden lg:flex items-center justify-between border-t border-[#27272F] pt-5">
                  <button
                    type="button"
                    disabled={step === 0}
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                    className="flex h-10 items-center gap-1.5 rounded-[6px] border border-[#27272F] px-4 text-[13px] font-medium text-[#F4F4F6] disabled:opacity-40 hover:bg-[#1E1E24]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Back
                  </button>
                  {step < STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                      className="flex h-10 items-center gap-1.5 rounded-[6px] bg-[#FF4D00] px-5 font-display text-[13px] font-semibold text-white hover:brightness-110"
                    >
                      Next Step
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePublish}
                      className="flex h-10 items-center gap-2 rounded-[6px] bg-[#10B981] px-6 font-display text-[13px] font-semibold text-[#0A0A0C] hover:brightness-110"
                    >
                      <Sparkles className="h-4 w-4" />
                      Publish Premiere Live
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* RIGHT LIVE CARD PREVIEW PANEL */}
          <aside className="w-full xl:w-[320px] shrink-0 xl:sticky xl:top-24">
            <p className="mb-3 font-mono text-[10px] uppercase tracking-widest text-[#9A9AA6]">
              Live Storefront Card Preview
            </p>
            <div className="overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418] shadow-2xl">
              <div className="relative aspect-video bg-[#0A0A0C]">
                <img src={thumbFile} alt={title} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/85 via-transparent to-transparent" />
                <span className="absolute right-2.5 top-2.5 rounded-full bg-black/75 border border-[#27272F] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#F4F4F6]">
                  {streamPrice === 0 ? 'FREE' : `$${streamPrice.toFixed(2)}`}
                </span>
                <span className="absolute bottom-2 right-2.5 font-mono text-[11px] text-[#F4F4F6]">
                  {runtime}
                </span>
              </div>
              <div className="p-4 space-y-1.5">
                <h3 className="truncate font-display text-[16px] font-bold text-[#F4F4F6]">
                  {title || 'Untitled Release'}
                </h3>
                <p className="line-clamp-2 text-[12px] text-[#9A9AA6]">{logline}</p>
                <div className="flex flex-wrap gap-1.5 pt-2">
                  <span className="rounded-full bg-[#FF4D00]/15 px-2 py-0.5 font-mono text-[10px] text-[#FF4D00]">
                    {genre}
                  </span>
                  {selectedTools.slice(0, 2).map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-[#27272F] bg-[#0A0A0C] px-2 py-0.5 font-mono text-[10px] text-[#9A9AA6]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Fixed Back / Next Buttons Pinned to Bottom */}
      {!published && (
        <div className="fixed bottom-0 left-0 right-0 z-50 flex items-center gap-3 border-t border-[#27272F] bg-[#0A0A0C]/95 p-3.5 backdrop-blur-xl lg:hidden">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="flex h-12 flex-1 items-center justify-center rounded-[6px] border border-[#27272F] bg-[#141418] text-[14px] font-medium text-[#F4F4F6] disabled:opacity-40"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() =>
              step < STEPS.length - 1 ? setStep((s) => s + 1) : handlePublish()
            }
            className={`flex h-12 flex-[1.5] items-center justify-center rounded-[6px] font-display text-[14px] font-semibold ${
              step < STEPS.length - 1
                ? 'bg-[#FF4D00] text-white'
                : 'bg-[#10B981] text-[#0A0A0C]'
            }`}
          >
            {step < STEPS.length - 1 ? 'Next' : 'Publish Premiere'}
          </button>
        </div>
      )}
    </div>
  );
};
