import { getCreatorById } from '@/data/mockData';
import { moneyShort } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { ScriptItem } from '@/types';

const MUTED = 'text-sm text-muted-foreground transition-colors group-hover:text-primary-foreground/75';

/** One line in a script list. Inverts to brand yellow on hover. */
export function ScriptRow({ script, onSelect }: { script: ScriptItem; onSelect: (id: string) => void }) {
  const tags = [
    script.productionReady && 'Production Ready',
    script.coRevenueShare && `Co-Rev ${script.coRevenuePercent}%`,
    script.exclusiveSold && 'Exclusive Sold',
  ].filter(Boolean);
  return (
    <li className="border-b">
      <button
        type="button"
        onClick={() => onSelect(script.id)}
        className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 px-1 py-6 text-left transition-[background-color,color,padding] duration-200 hover:bg-primary hover:px-5 hover:text-primary-foreground focus-visible:-outline-offset-2 md:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)_9rem]"
      >
        <span className="min-w-0">
          <span className="block text-xl font-semibold tracking-tight sm:text-2xl">{script.title}</span>
          <span className={cn(MUTED, 'mt-0.5 block')}>written by {getCreatorById(script.writerId).name}</span>
          <span className="mt-2 line-clamp-2 max-w-xl text-sm leading-relaxed text-foreground/85 transition-colors group-hover:text-primary-foreground">
            {script.logline}
          </span>
        </span>
        <span className={cn(MUTED, 'hidden md:block')}>
          <span className="block">
            {script.genre} / {script.format}
          </span>
          <span className="block">
            {script.pageCount} pages · {script.licenseCount} adaptations
          </span>
          {tags.length > 0 && (
            <span className="mt-1 block font-medium text-foreground transition-colors group-hover:text-primary-foreground">
              {tags.join(' · ')}
            </span>
          )}
        </span>
        <span className="text-right">
          <span className="block text-lg font-semibold">{moneyShort(script.nonExclusivePrice)}</span>
          <span className={cn(MUTED, 'block')}>/ {moneyShort(script.exclusivePrice)} excl.</span>
        </span>
      </button>
    </li>
  );
}
