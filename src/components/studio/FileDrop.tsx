import { useId, useState, type ReactNode } from 'react';
import { UploadCloud } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Click, tab to, or drop a file on. */
export function FileDrop({
  accept,
  label,
  hint,
  onFile,
  disabled,
  children,
}: {
  accept: string;
  label: string;
  hint?: string;
  onFile: (file: File) => void;
  disabled?: boolean;
  children?: ReactNode;
}) {
  const id = useId();
  const [over, setOver] = useState(false);
  return (
    <label
      htmlFor={id}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const file = event.dataTransfer.files[0];
        if (file && !disabled) onFile(file);
      }}
      className={cn(
        'flex cursor-pointer items-center gap-4 rounded-lg border border-dashed p-5 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 hover:border-foreground/40',
        over && 'border-primary bg-primary/5',
        disabled && 'pointer-events-none opacity-50'
      )}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        aria-label={label}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = '';
        }}
      />
      {children ?? (
        <>
          <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-secondary">
            <UploadCloud className="size-5" />
          </span>
          <span>
            <span className="block text-sm font-semibold">{label}</span>
            {hint && <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span>}
          </span>
        </>
      )}
    </label>
  );
}
