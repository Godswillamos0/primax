import { ChevronDown } from 'lucide-react';
import { TokenIcon } from '@/components/PaymentMethod';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CURRENCIES, TOKENS, type Currency } from '@/config/payments';
import { setCurrency, useCurrency } from '@/lib/currency';

/** Sets the currency that every price is shown in. */
export function CurrencySelect() {
  const { currency, solPrice, solPriceFailed } = useCurrency();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="gap-1.5 px-2" aria-label={`Prices in ${currency}`}>
          <TokenIcon currency={currency} />
          {currency}
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60">
        <DropdownMenuLabel>Show prices in</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={currency} onValueChange={(v) => setCurrency(v as Currency)}>
          {CURRENCIES.map((id) => (
            <DropdownMenuRadioItem
              key={id}
              value={id}
              disabled={id === 'SOL' && solPrice === null}
            >
              <TokenIcon currency={id} />
              {id}
              <span className="text-muted-foreground">{TOKENS[id].label}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <p className="border-t px-3 py-2.5 text-xs text-muted-foreground">
          {solPrice ? `1 SOL = ${solPrice.toFixed(2)} USDC` : solPriceFailed ? 'SOL rate unavailable' : 'Getting SOL rate…'}
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
