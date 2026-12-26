import { CURRENCIES, DEMO_PAYMENTS, TOKENS, type Currency } from '@/config/payments';
import { formatToken, setCurrency, toTokenAmount, useCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';

type BackendPaymentProvider = 'card' | 'primax';

interface PaymentMethodProps {
  usd: number;
  value?: BackendPaymentProvider;
  onChange?: (provider: BackendPaymentProvider) => void;
}

/** Selects a backend checkout provider, or a display currency when used without a provider value. */
export function PaymentMethod({ usd, value, onChange }: PaymentMethodProps) {
  const { currency, solPrice, solPriceFailed } = useCurrency();

  const note = (id: Currency) => {
    if (!DEMO_PAYMENTS && TOKENS[id].mint === undefined) return 'Not on Devnet';
    const amount = toTokenAmount(usd, id, solPrice);
    if (amount !== null) return formatToken(amount, id);
    return solPriceFailed ? 'Rate unavailable' : 'Getting rate…';
  };

  if (value !== undefined && onChange) {
    const providers: Array<{ id: BackendPaymentProvider; label: string }> = [
      { id: 'card', label: 'Card (Paystack)' },
      { id: 'primax', label: '$PRIMAX' },
    ];
    return (
      <div className="space-y-3">
        <div role="radiogroup" aria-label="Payment provider" className="grid grid-cols-2 gap-2">
          {providers.map((provider) => (
            <button
              key={provider.id}
              type="button"
              role="radio"
              aria-checked={value === provider.id}
              onClick={() => onChange(provider.id)}
              className={cn(
                'rounded-lg border p-3 text-left transition-colors',
                value === provider.id ? 'border-primary' : 'hover:border-foreground/40'
              )}
            >
              <span className="block text-sm font-semibold">{provider.label}</span>
            </button>
          ))}
        </div>
        <PriceInTokens usd={usd} />
        <p className="text-xs text-muted-foreground">
          Token amounts are estimates. Orders are completed only after the backend confirms payment.
        </p>
      </div>
    );
  }

  return (
    <div role="radiogroup" aria-label="Pay with" className="grid grid-cols-3 gap-2">
      {CURRENCIES.map((id) => {
        const selected = currency === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={!canPayWith(id, solPrice)}
            onClick={() => setCurrency(id)}
            className={cn(
              'rounded-lg border p-3 text-left transition-colors disabled:opacity-50',
              selected ? 'border-primary' : 'enabled:hover:border-foreground/40'
            )}
          >
            <TokenIcon currency={id} className="size-7" />
            <span className="mt-2 block text-sm font-semibold">{id}</span>
            <span className="block text-xs text-muted-foreground">{note(id)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** On a live devnet setup USDT cannot be paid with, but its prices still show. */
export const canPayWith = (currency: Currency, solPrice: number | null) =>
  (DEMO_PAYMENTS || TOKENS[currency].mint !== undefined) && (currency !== 'SOL' || solPrice !== null);

export function TokenIcon({ currency, className }: { currency: Currency; className?: string }) {
  return <img src={TOKENS[currency].icon} alt="" className={cn('size-5 shrink-0', className)} />;
}

/** The same price in every token, for product pages. */
export function PriceInTokens({ usd, className }: { usd: number; className?: string }) {
  const { solPrice } = useCurrency();
  return (
    <ul aria-label="Price in each currency" className={cn('flex flex-wrap gap-x-4 gap-y-2 text-sm', className)}>
      {CURRENCIES.map((id) => {
        const amount = toTokenAmount(usd, id, solPrice);
        return (
          amount !== null && (
            <li key={id} className="flex items-center gap-1.5 whitespace-nowrap">
              <TokenIcon currency={id} className="size-4" />
              {formatToken(amount, id)}
            </li>
          )
        );
      })}
    </ul>
  );
}
