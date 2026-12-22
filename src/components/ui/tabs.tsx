import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

/** Underlined tab list. The marker slides between tabs. */
export function Tabs<T extends string>({
  value,
  onValueChange,
  items,
  className,
  size = 'default',
}: {
  value: T;
  onValueChange: (value: T) => void;
  items: Array<{ value: T; label: string; count?: number }>;
  className?: string;
  size?: 'default' | 'sm';
}) {
  const id = React.useId();
  return (
    <TabsPrimitive.Root value={value} onValueChange={(v) => onValueChange(v as T)} activationMode="manual">
      <TabsPrimitive.List className={cn('no-scrollbar flex gap-6 overflow-x-auto border-b sm:gap-8', className)}>
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.value}
            value={item.value}
            className={cn(
              'relative shrink-0 font-medium text-muted-foreground transition-colors -outline-offset-2 hover:text-foreground data-[state=active]:text-foreground',
              size === 'sm' ? 'pb-3 text-sm' : 'pb-4 text-base'
            )}
          >
            {item.label}
            {item.count !== undefined && <span className="ml-2 text-muted-foreground">{item.count}</span>}
            {value === item.value && (
              <motion.span
                layoutId={id}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-primary"
                transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              />
            )}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
    </TabsPrimitive.Root>
  );
}
