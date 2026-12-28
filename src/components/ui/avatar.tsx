import { cn } from '@/lib/utils';

/** Shows a picture when `initials` is an image link, and the letters otherwise. */
export function Avatar({ initials, className }: { initials: string; className?: string }) {
  const isImage = /^(https?:|blob:|\/)/.test(initials);
  return (
    <span
      data-slot="avatar"
      className={cn(
        'flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-sm font-semibold text-foreground',
        className
      )}
    >
      {isImage ? <img src={initials} alt="" className="size-full object-cover" /> : initials}
    </span>
  );
}
