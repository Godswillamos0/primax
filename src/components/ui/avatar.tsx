import { cn } from '@/lib/utils';

export function Avatar({ initials, className }: { initials: string; className?: string }) {
  return (
    <span
      data-slot="avatar"
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-foreground',
        className
      )}
    >
      {initials}
    </span>
  );
}
