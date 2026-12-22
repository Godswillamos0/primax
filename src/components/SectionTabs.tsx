import { useId } from 'react';
import { motion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Section heading where the active tab is the title. */
export function SectionTabs<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: Array<{ value: T; label: string; icon: LucideIcon }>;
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  const id = useId();
  return (
    <div
      role="group"
      aria-label={label}
      className="no-scrollbar flex items-center gap-8 overflow-x-auto border-b sm:justify-between"
    >
      {items.map(({ value: v, label: text, icon: Icon }) => {
        const active = v === value;
        return (
          <button
            key={v}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(v)}
            className={cn(
              'relative flex h-16 shrink-0 items-center gap-3 font-semibold tracking-tight transition-colors -outline-offset-2',
              active ? 'text-2xl text-foreground' : 'text-base text-muted-foreground hover:text-foreground'
            )}
          >
            <Icon className={active ? 'size-6' : 'size-4'} />
            {text}
            {active && (
              <motion.span
                layoutId={id}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-primary"
                transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
