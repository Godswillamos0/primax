import { CURRENCIES, DEMO_PAYMENTS, TOKENS, type Currency } from '@/config/payments';
import { formatToken, setCurrency, toTokenAmount, useCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';

/** Pick the token to pay with. Shows what this purchase costs in each one. */
export function PaymentMethod({ usd }: { usd: number }) {
  const { currency, solPrice, solPriceFailed } = useCurrency();

  const note = (id: Currency) => {
    if (!DEMO_PAYMENTS && TOKENS[id].mint === undefined) return 'Not on Devnet';
    const amount = toTokenAmount(usd, id, solPrice);
    if (amount !== null) return formatToken(amount, id);
    return solPriceFailed ? 'Rate unavailable' : 'Getting rate…';
  };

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
