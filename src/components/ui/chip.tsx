import * as React from 'react';
import { cn } from '@/lib/utils';

/** Filter toggle. Yellow when selected. */
export function Chip({
  selected,
  className,
  ...props
}: React.ComponentProps<'button'> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'h-9 shrink-0 rounded-full px-5 text-sm font-medium whitespace-nowrap transition-colors',
        selected
          ? 'bg-primary text-primary-foreground hover:bg-primary/85'
          : 'bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground',
        className
      )}
      {...props}
    />
  );
}
