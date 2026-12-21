import React, { useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  X,
  CheckCircle2,
  Percent,
  FileText,
  Sparkles,
  RotateCcw,
  Snowflake,
} from 'lucide-react';
import { getCreatorById } from '../data/mockData';
import { SeasonTheme } from '../config/season';
import { ScriptItem } from '../types';

interface ScriptMarketplaceScreenProps {
  seasonTheme: SeasonTheme;
  scripts: ScriptItem[];
  onSelectScript: (scriptId: string) => void;
}

const GENRES: ScriptItem['genre'][] = [
  'Sci-Fi',
  'Cyberpunk',
  'Thriller',
  'Drama',
  'Afrofuturism',
  'Horror',
];
const FORMATS: ScriptItem['format'][] = ['Feature', 'Short Film', 'Pilot Episode', 'Ad/Spec'];

export const ScriptMarketplaceScreen: React.FC<ScriptMarketplaceScreenProps> = ({
  seasonTheme,
  scripts,
  onSelectScript,
}) => {
  const isChristmas = seasonTheme === 'christmas';
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [selectedFormats, setSelectedFormats] = useState<string[]>([]);
  const [maxPages, setMaxPages] = useState(120);
  const [licenseType, setLicenseType] = useState<'all' | 'non-exclusive' | 'exclusive' | 'corev'>(
    'all'
  );
  const [maxPrice, setMaxPrice] = useState(500);
  const [onlyProductionReady, setOnlyProductionReady] = useState(false);
  const [onlyHoliday, setOnlyHoliday] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const resetFilters = () => {
    setSelectedGenres([]);
    setSelectedFormats([]);
    setMaxPages(120);
    setLicenseType('all');
    setMaxPrice(500);
    setOnlyProductionReady(false);
    setOnlyHoliday(false);
  };

  const filtered = useMemo(() => {
    return scripts.filter((s) => {
      if (onlyHoliday && !s.holiday) return false;
      if (selectedGenres.length && !selectedGenres.includes(s.genre)) return false;
      if (selectedFormats.length && !selectedFormats.includes(s.format)) return false;
      if (s.pageCount > maxPages) return false;
      if (s.nonExclusivePrice > maxPrice) return false;
      if (onlyProductionReady && !s.productionReady) return false;
      if (licenseType === 'corev' && !s.coRevenueShare) return false;
      if (licenseType === 'exclusive' && s.exclusiveSold) return false;
      return true;
    });
  }, [scripts, onlyHoliday, selectedGenres, selectedFormats, maxPages, maxPrice, onlyProductionReady, licenseType]);

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <span className="font-display text-sm font-semibold text-[#F4F4F6]">Filter Catalog</span>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 font-mono text-[10px] text-[#3B82F6] hover:underline"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Special Pinned Filter Chip: Holiday / Winter (Christmas Special) */}
      {isChristmas && (
        <button
          type="button"
          onClick={() => setOnlyHoliday((v) => !v)}
          className={`flex w-full items-center justify-center gap-1.5 rounded-full border py-2 font-mono text-[11px] font-semibold transition-all ${
            onlyHoliday
              ? 'border-[#D4AF37] bg-[#D4AF37] text-[#090B0E]'
              : 'border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#D4AF37] hover:bg-[#D4AF37]/20'
          }`}
        >
          <Snowflake className="h-3.5 w-3.5" />
          Holiday / Winter
        </button>
      )}

      {/* Genre Checkboxes */}
      <div>
        <p className="mb-2.5 font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
          Genre
        </p>
        <div className="space-y-2">
          {GENRES.map((g) => {
            const checked = selectedGenres.includes(g);
            return (
              <label key={g} className="flex cursor-pointer items-center gap-2.5 text-[13px]">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleItem(selectedGenres, g, setSelectedGenres)}
                  className="h-3.5 w-3.5 rounded border-[#27272F] bg-[#0A0A0C] accent-[#3B82F6]"
                />
                <span className={checked ? 'text-[#F4F4F6]' : 'text-[#9A9AA6]'}>{g}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Format Checkboxes */}
      <div className="border-t border-[#27272F] pt-5">
        <p className="mb-2.5 font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
          Format
        </p>
        <div className="space-y-2">
          {FORMATS.map((fmt) => {
            const checked = selectedFormats.includes(fmt);
            return (
              <label key={fmt} className="flex cursor-pointer items-center gap-2.5 text-[13px]">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleItem(selectedFormats, fmt, setSelectedFormats)}
                  className="h-3.5 w-3.5 rounded border-[#27272F] bg-[#0A0A0C] accent-[#3B82F6]"
                />
                <span className={checked ? 'text-[#F4F4F6]' : 'text-[#9A9AA6]'}>{fmt}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Page Count Slider */}
      <div className="border-t border-[#27272F] pt-5">
        <div className="mb-2 flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
            Max Page Count
          </p>
          <span className="font-mono text-[11px] text-[#3B82F6]">{maxPages} pp</span>
        </div>
        <input
          type="range"
          min={5}
          max={120}
          value={maxPages}
          onChange={(e) => setMaxPages(Number(e.target.value))}
          className="kinetik-slider w-full"
        />
      </div>

      {/* License Type */}
      <div className="border-t border-[#27272F] pt-5">
        <p className="mb-2.5 font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
          License Type
        </p>
        <div className="space-y-1.5">
          {[
            { id: 'all', label: 'All Licenses' },
            { id: 'non-exclusive', label: 'Non-Exclusive' },
            { id: 'exclusive', label: 'Exclusive Rights' },
            { id: 'corev', label: 'Co-Revenue Share ($0)' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLicenseType(opt.id as typeof licenseType)}
              className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[12px] transition-colors ${
                licenseType === opt.id
                  ? 'bg-[#3B82F6]/15 text-[#3B82F6] font-medium'
                  : 'text-[#9A9AA6] hover:bg-[#1E1E24] hover:text-[#F4F4F6]'
              }`}
            >
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="border-t border-[#27272F] pt-5">
        <div className="mb-2 flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
            Price Range
          </p>
          <span className="font-mono text-[11px] text-[#3B82F6]">Up to ${maxPrice}</span>
        </div>
        <input
          type="range"
          min={25}
          max={500}
          step={25}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="kinetik-slider w-full"
        />
      </div>

      {/* Production Ready Toggle */}
      <div className="border-t border-[#27272F] pt-5">
        <label className="flex cursor-pointer items-center justify-between gap-2">
          <span className="text-[12px] text-[#F4F4F6]">Production Ready Only</span>
          <input
            type="checkbox"
            checked={onlyProductionReady}
            onChange={(e) => setOnlyProductionReady(e.target.checked)}
            className="h-4 w-4 accent-[#10B981]"
          />
        </label>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0A0A0C] pb-24 pt-20 lg:pb-16 lg:pt-24">
      <div className="mx-auto max-w-[1440px] px-4 lg:px-8">
        {/* Christmas Special — Holiday Pitch Challenge Banner */}
        {isChristmas && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-[#38BDF8]/40 bg-gradient-to-r from-[#38BDF8]/12 via-[#12151B] to-[#D4AF37]/12 px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#D4AF37]">
                <Snowflake className="h-5 w-5" />
              </span>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#D4AF37]">
                  Holiday Pitch Challenge · Ice Blue Edition
                </p>
                <p className="text-[14px] font-medium text-[#F4F4F6]">
                  Write a 3-minute Winter Short —{' '}
                  <span className="text-[#38BDF8] font-semibold">
                    Zero platform commission through Dec 31.
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOnlyHoliday((v) => !v)}
              className="rounded-full border border-[#38BDF8]/60 bg-[#38BDF8]/15 px-4 py-1.5 font-mono text-[11px] font-semibold text-[#38BDF8] hover:bg-[#38BDF8] hover:text-[#090B0E] transition-colors"
            >
              {onlyHoliday ? 'Showing Holiday / Winter' : 'View Winter Scripts'}
            </button>
          </div>
        )}

        {/* Header shifted subtly to Script Blue #3B82F6 (or Ice Blue #38BDF8 in Christmas Special) */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#27272F] pb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3B82F6]/40 bg-[#3B82F6]/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3B82F6]">
              <FileText className="h-3 w-3" />
              Script-to-Screen Marketplace
            </span>
            <h1 className="mt-3 font-display text-3xl lg:text-4xl font-bold tracking-[-0.02em] text-[#F4F4F6]">
              Screenplays Ready for Animation
            </h1>
            <p className="mt-1.5 max-w-2xl text-[14px] text-[#9A9AA6]">
              Watermarked previews, clear adaptation rights, and optional co-revenue splits built
              for AI directors and writers.
            </p>
          </div>
          <div className="font-mono text-[12px] text-[#9A9AA6]">
            <span className="text-[#3B82F6] font-semibold">{filtered.length}</span> SCRIPTS AVAILABLE
          </div>
        </div>

        {/* Mobile horizontal chip row + Filters pill opening bottom sheet */}
        <div className="no-scrollbar mb-5 flex items-center gap-2 overflow-x-auto pb-1 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#3B82F6]/60 bg-[#3B82F6]/15 px-3.5 py-1.5 text-[12px] font-semibold text-[#3B82F6]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>
          {isChristmas && (
            <button
              type="button"
              onClick={() => setOnlyHoliday((v) => !v)}
              className={`flex shrink-0 items-center gap-1 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                onlyHoliday
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#090B0E]'
                  : 'border-[#D4AF37]/55 bg-[#D4AF37]/10 text-[#D4AF37]'
              }`}
            >
              <Snowflake className="h-3 w-3" />
              Holiday / Winter
            </button>
          )}
          {FORMATS.map((fmt) => {
            const active = selectedFormats.includes(fmt);
            return (
              <button
                key={fmt}
                type="button"
                onClick={() => toggleItem(selectedFormats, fmt, setSelectedFormats)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                  active
                    ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                    : 'border-[#27272F] bg-[#141418] text-[#9A9AA6]'
                }`}
              >
                {fmt}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setOnlyProductionReady((v) => !v)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-medium ${
              onlyProductionReady
                ? 'border-[#10B981] bg-[#10B981]/20 text-[#10B981]'
                : 'border-[#27272F] bg-[#141418] text-[#9A9AA6]'
            }`}
          >
            Production Ready
          </button>
        </div>

        <div className="flex gap-8">
          {/* Desktop Left Filter Sidebar (240px) */}
          <aside className="hidden lg:block w-[240px] shrink-0">
            <div className="sticky top-24 rounded-[8px] border border-[#27272F] bg-[#141418] p-5">
              {FilterPanel}
            </div>
          </aside>

          {/* Main Grid (3 columns desktop, single-column feed mobile) */}
          <div className="min-w-0 flex-1">
            {filtered.length === 0 ? (
              <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-14 text-center">
                <p className="text-[#9A9AA6]">No scripts match your current filters.</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 rounded-[6px] bg-[#3B82F6] px-4 py-2 text-[13px] font-semibold text-white"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filtered.map((script) => {
                  const writer = getCreatorById(script.writerId);
                  return (
                    <article
                      key={script.id}
                      onClick={() => onSelectScript(script.id)}
                      className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3B82F6]/65 hover:bg-[#1E1E24]"
                    >
                      {/* Minimalist Script Cover Header Spine */}
                      <div className="flex items-center justify-between border-b border-[#27272F]/80 bg-[#0A0A0C]/60 px-5 py-3">
                        <span className="rounded-full bg-[#3B82F6]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#3B82F6]">
                          {script.format}
                        </span>
                        <span className="font-mono text-[11px] text-[#9A9AA6]">
                          {script.pageCount} PAGES
                        </span>
                      </div>

                      {/* Script Cover Page Body */}
                      <div className="flex flex-1 flex-col p-6">
                        <p className="font-mono text-[10px] uppercase tracking-widest text-[#9A9AA6]">
                          {script.genre}
                        </p>
                        <h3 className="mt-2 font-display text-[20px] font-bold leading-snug text-[#F4F4F6] group-hover:text-[#3B82F6] transition-colors">
                          {script.title}
                        </h3>
                        <p className="mt-1 font-script text-[12px] text-[#9A9AA6]">
                          written by <span className="text-[#F4F4F6]">{writer.name}</span>
                        </p>

                        {/* Minimal script cover page rule */}
                        <div className="my-4 h-[1px] w-12 bg-[#3B82F6]/50" />

                        <p className="line-clamp-3 text-[13px] leading-relaxed text-[#C4C4CE]">
                          {script.logline}
                        </p>

                        {/* Badges */}
                        <div className="mt-5 flex flex-wrap gap-1.5">
                          {script.productionReady && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/40 bg-[#10B981]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#10B981]">
                              <CheckCircle2 className="h-3 w-3" />
                              Production Ready
                            </span>
                          )}
                          {script.coRevenueShare && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#3B82F6]/40 bg-[#3B82F6]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#3B82F6]">
                              <Percent className="h-3 w-3" />
                              Co-Rev {script.coRevenuePercent}%
                            </span>
                          )}
                          {script.exclusiveSold && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#27272F] bg-[#0A0A0C] px-2.5 py-0.5 font-mono text-[10px] text-[#9A9AA6]">
                              Exclusive Sold
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Cover Footer Pricing */}
                      <div className="flex items-center justify-between border-t border-[#27272F]/80 bg-[#0A0A0C]/40 px-5 py-3.5">
                        <span className="font-mono text-[10px] text-[#9A9AA6]">
                          {script.licenseCount} ADAPTATIONS
                        </span>
                        <div className="text-right">
                          <span className="font-mono text-[14px] font-semibold text-[#F4F4F6]">
                            ${script.nonExclusivePrice}
                          </span>
                          <span className="ml-1.5 font-mono text-[10px] text-[#9A9AA6]">
                            / ${script.exclusivePrice} excl.
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Production Ready callout */}
            <div className="mt-8 flex flex-wrap items-center gap-3 rounded-[8px] border border-[#10B981]/25 bg-[#10B981]/[0.05] px-5 py-4 text-[13px] text-[#D4D4DC]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#10B981]" />
              <span>
                Scripts tagged <strong className="text-[#10B981]">Production Ready</strong> include
                character reference sheets, worldbuilding bibles, or starter storyboards attached.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Slide-Up Filter Bottom Sheet */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-end bg-black/75 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="animate-sheet max-h-[85vh] w-full overflow-y-auto rounded-t-[16px] border-t border-[#27272F] bg-[#141418] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-base font-bold text-[#F4F4F6]">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#9A9AA6] hover:bg-[#1E1E24]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {FilterPanel}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 h-11 w-full rounded-[6px] bg-[#3B82F6] font-display text-[14px] font-semibold text-white"
            >
              Show {filtered.length} Scripts
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
