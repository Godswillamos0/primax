import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buttonVariants } from './button';

export const Dialog = DialogPrimitive.Root;

/** Centred dialog on desktop, bottom sheet on phones. `side="left"` gives a drawer. */
export function DialogContent({
  className,
  children,
  side = 'center',
  title,
  description,
  hideHeader = false,
  ...props
}: Omit<React.ComponentProps<typeof DialogPrimitive.Content>, 'title'> & {
  side?: 'center' | 'left';
  title: string;
  description?: string;
  hideHeader?: boolean;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="anim-overlay fixed inset-0 z-[100] bg-black/80" />
      <div
        className={cn(
          'pointer-events-none fixed inset-0 z-[110] flex',
          side === 'center' ? 'items-end justify-center sm:items-center sm:p-4' : 'items-stretch justify-start'
        )}
      >
        <DialogPrimitive.Content
          data-slot="dialog"
          className={cn(
            'pointer-events-auto relative flex flex-col overflow-hidden border bg-popover text-popover-foreground outline-none',
            side === 'center'
              ? 'anim-panel max-h-[92vh] w-full rounded-t-xl sm:max-w-md sm:rounded-xl'
              : 'anim-drawer h-full w-72 border-y-0 border-l-0',
            className
          )}
          {...props}
        >
          <div className={cn('flex items-start justify-between gap-4 px-6 pt-6 pb-4', hideHeader && 'sr-only')}>
            <div>
              <DialogPrimitive.Title className="text-lg font-semibold tracking-tight">{title}</DialogPrimitive.Title>
              <DialogPrimitive.Description className={cn('mt-1 text-sm text-muted-foreground', !description && 'sr-only')}>
                {description ?? title}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="Close"
              className={cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), '-mt-1.5 -mr-2')}
            >
              <X />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </div>
    </DialogPrimitive.Portal>
  );
}
