import { CreditCard, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';

type Method = 'card' | 'primax';

const METHODS = [
  { id: 'card' as const, label: 'Card / Paystack / Stripe', note: 'VISA •••• 4242', icon: CreditCard },
  { id: 'primax' as const, label: '$PRIMAX Token', note: 'Balance: 428.50 $PRIMAX', icon: Wallet },
];

export function PaymentMethod({ value, onChange }: { value: Method; onChange: (method: Method) => void }) {
  return (
    <div role="radiogroup" aria-label="Payment method" className="grid grid-cols-2 gap-3">
      {METHODS.map(({ id, label, note, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={value === id}
          onClick={() => onChange(id)}
          className={cn(
            'rounded-lg border p-3.5 text-left transition-colors',
            value === id ? 'border-primary' : 'hover:border-foreground/40'
          )}
        >
          <Icon className={cn('size-5', value === id ? 'text-primary' : 'text-muted-foreground')} />
          <span className="mt-2 block text-sm font-semibold">{label}</span>
          <span className="block text-xs text-muted-foreground">{note}</span>
        </button>
      ))}
    </div>
  );
}
