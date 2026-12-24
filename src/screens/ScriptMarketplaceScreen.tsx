import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SlidersHorizontal } from 'lucide-react';
import { FadeUp } from '@/components/motion/FadeUp';
import { TextReveal } from '@/components/motion/TextReveal';
import { ScriptRow } from '@/components/ScriptRow';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Chip } from '@/components/ui/chip';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { NativeSelect } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { moneyShort } from '@/lib/currency';
import type { SeasonTheme } from '@/config/season';
import type { ScriptItem } from '@/types';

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

export function ScriptMarketplaceScreen({
  seasonTheme,
  scripts,
  onSelectScript,
}: ScriptMarketplaceScreenProps) {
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

  const activeCount =
    selectedFormats.length +
    Number(maxPages < 120) +
    Number(maxPrice < 500) +
    Number(licenseType !== 'all') +
    Number(onlyProductionReady);

  const filters = (
    <div className="space-y-7">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Format</legend>
        <div className="space-y-3">
          {FORMATS.map((fmt) => (
            <label key={fmt} className="flex cursor-pointer items-center gap-3 text-sm">
              <Checkbox
                checked={selectedFormats.includes(fmt)}
                onCheckedChange={() => toggleItem(selectedFormats, fmt, setSelectedFormats)}
              />
              {fmt}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="mb-3 block text-sm font-semibold">License Type</span>
        <NativeSelect value={licenseType} onChange={(e) => setLicenseType(e.target.value as typeof licenseType)}>
          <option value="all">All Licenses</option>
          <option value="non-exclusive">Non-Exclusive</option>
          <option value="exclusive">Exclusive Rights</option>
          <option value="corev">Co-Revenue Share (0 upfront)</option>
        </NativeSelect>
      </label>

      <div>
        <p className="mb-2 flex justify-between text-sm">
          <span className="font-semibold">Max Page Count</span>
          <span className="text-muted-foreground">{maxPages} pp</span>
        </p>
        <Slider aria-label="Maximum pages" min={5} max={120} value={[maxPages]} onValueChange={([v]) => setMaxPages(v)} />
      </div>

      <div>
        <p className="mb-2 flex justify-between text-sm">
          <span className="font-semibold">Price Range</span>
          <span className="text-muted-foreground">Up to {moneyShort(maxPrice)}</span>
        </p>
        <Slider
          aria-label="Maximum price"
          min={25}
          max={500}
          step={25}
          value={[maxPrice]}
          onValueChange={([v]) => setMaxPrice(v)}
        />
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <Checkbox
          className="mt-0.5"
          checked={onlyProductionReady}
          onCheckedChange={(v) => setOnlyProductionReady(v === true)}
        />
        <span>
          Production Ready Only
          <span className="block text-muted-foreground">Character reference sheets, worldbuilding bibles, or starter storyboards attached.</span>
        </span>
      </label>

      <Button variant="secondary" className="w-full" onClick={resetFilters}>
        Reset Filters
      </Button>
    </div>
  );

  return (
    <div className="container-page pt-28 lg:pt-36">
      <p className="mb-4 text-sm font-semibold text-primary">Script-to-Screen Marketplace</p>
      <TextReveal
        as="h1"
        text="Screenplays Ready for Animation"
        className="max-w-4xl text-5xl leading-[1.02] font-bold tracking-[-0.035em] sm:text-7xl"
      />
      <FadeUp delay={0.25}>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Watermarked previews, clear adaptation rights, and optional co-revenue splits built for AI directors and writers.
        </p>
      </FadeUp>

      {isChristmas && (
        <FadeUp
          delay={0.35}
          className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-primary px-6 py-5 text-primary-foreground"
        >
          <p>
            <span className="block text-sm font-semibold">Holiday Pitch Challenge</span>
            <span className="block text-lg font-bold">Write a 3-minute Winter Short — Zero platform commission through Dec 31.</span>
          </p>
          <Button
            className="bg-primary-foreground text-foreground hover:bg-primary-foreground/85"
            onClick={() => setOnlyHoliday((v) => !v)}
          >
            {onlyHoliday ? 'Showing Holiday / Winter' : 'View Winter Scripts'}
          </Button>
        </FadeUp>
      )}

      <div className="mt-12 flex items-center gap-3 border-b pb-5">
        <Button variant="outline" className="lg:hidden" onClick={() => setMobileFiltersOpen(true)}>
          <SlidersHorizontal /> Filters{activeCount > 0 && ` (${activeCount})`}
        </Button>
        <div className="no-scrollbar flex gap-2 overflow-x-auto sm:gap-3">
          {GENRES.filter((g) => scripts.some((s) => s.genre === g)).map((g) => (
            <Chip
              key={g}
              selected={selectedGenres.includes(g)}
              onClick={() => toggleItem(selectedGenres, g, setSelectedGenres)}
            >
              {g}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid gap-14 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="hidden pt-8 lg:block">
          <div className="sticky top-28">{filters}</div>
        </aside>
        <div>
          <p aria-live="polite" className="py-4 text-sm text-muted-foreground lg:pt-8">
            {filtered.length} SCRIPTS AVAILABLE
          </p>
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed px-6 py-16 text-center">
              <p className="text-lg font-semibold">No scripts match your current filters.</p>
              <Button variant="secondary" className="mt-5" onClick={resetFilters}>
                Reset Filters
              </Button>
            </div>
          ) : (
            <ul className="border-t">
              <AnimatePresence initial={false} mode="popLayout">
                {filtered.map((s) => (
                  <motion.div
                    key={s.id}
                    layout="position"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <ScriptRow script={s} onSelect={onSelectScript} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>

      <Dialog open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <DialogContent title="Filters">
          <div className="overflow-y-auto px-6 pb-6">
            {filters}
            <Button className="mt-3 w-full" onClick={() => setMobileFiltersOpen(false)}>
              Show {filtered.length} Scripts
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
