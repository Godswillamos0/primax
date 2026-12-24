import { useEffect, useSyncExternalStore } from 'react';
import { CURRENCIES, type Currency } from '@/config/payments';

/**
 * Prices are stored in US dollars. USDC and USDT are charged one to one, SOL at the live rate.
 * App subscribes with useCurrency(), so every price on the page follows the selected currency.
 */
interface CurrencyState {
  currency: Currency;
  /** US dollars per SOL. Null until the first successful fetch. */
  solPrice: number | null;
  solPriceFailed: boolean;
}

const STORAGE_KEY = 'primax.currency';
/** Tried in order. Some networks block one or the other. */
const PRICE_SOURCES: Array<{ url: string; read: (body: any) => unknown }> = [
  {
    url: 'https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd',
    read: (body) => body?.solana?.usd,
  },
  { url: 'https://api.coinbase.com/v2/prices/SOL-USD/spot', read: (body) => body?.data?.amount },
];
const PRICE_TIMEOUT_MS = 6000;
/** A missed refresh keeps the last rate this long, then SOL is switched off. */
const PRICE_MAX_AGE_MS = 5 * 60_000;
const PRICE_REFRESH_MS = 60_000;

function savedCurrency(): Currency {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as Currency | null;
    return saved && CURRENCIES.includes(saved) ? saved : 'USDC';
  } catch {
    return 'USDC';
  }
}

let state: CurrencyState = { currency: savedCurrency(), solPrice: null, solPriceFailed: false };
let priceFetchedAt = 0;
const listeners = new Set<() => void>();

function update(next: Partial<CurrencyState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export function setCurrency(currency: Currency) {
  try {
    localStorage.setItem(STORAGE_KEY, currency);
  } catch {
    // Private mode: the choice lasts until the page is closed.
  }
  update({ currency });
}

/** Resolves to the latest rate, or null if it could not be fetched. */
export async function refreshSolPrice(): Promise<number | null> {
  for (const { url, read } of PRICE_SOURCES) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(PRICE_TIMEOUT_MS) });
      const price = Number(read(await res.json()));
      if (!res.ok || !Number.isFinite(price) || price <= 0) continue;
      priceFetchedAt = Date.now();
      update({ solPrice: price, solPriceFailed: false });
      return price;
    } catch {
      // Blocked, offline or timed out: try the next source.
    }
  }
  if (state.solPrice !== null && Date.now() - priceFetchedAt < PRICE_MAX_AGE_MS) return state.solPrice;
  update({ solPrice: null, solPriceFailed: true });
  return null;
}

export function useCurrency() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state
  );
}

/** Mount once, near the root. */
export function useSolPriceUpdates() {
  useEffect(() => {
    void refreshSolPrice();
    const id = window.setInterval(refreshSolPrice, PRICE_REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);
}

const solDecimals = (sol: number) => (sol < 1 ? 5 : 3);

/** Amount to charge for a dollar price. SOL is rounded up so a payment is never short. */
export function toTokenAmount(usd: number, currency: Currency, solPrice: number | null): number | null {
  if (currency !== 'SOL') return Number(usd.toFixed(2));
  if (!solPrice) return null;
  const sol = usd / solPrice;
  const scale = 10 ** solDecimals(sol);
  return Math.ceil(Number((sol * scale).toFixed(6))) / scale;
}

export function formatToken(amount: number, currency: Currency, trim = false): string {
  const digits = currency === 'SOL' ? solDecimals(amount) : trim && Number.isInteger(amount) ? 0 : 2;
  const number = amount.toLocaleString('en-US', {
    minimumFractionDigits: currency === 'SOL' ? 0 : digits,
    maximumFractionDigits: digits,
  });
  return `${number} ${currency}`;
}

function format(usd: number, trim: boolean) {
  const amount = toTokenAmount(usd, state.currency, state.solPrice);
  // No SOL rate yet: show the dollar-pegged price instead of a blank.
  return amount === null ? formatToken(usd, 'USDC', trim) : formatToken(amount, state.currency, trim);
}

/** 3.99 USDC */
export const money = (usd: number) => format(usd, false);
/** 120 USDC, for whole-number prices */
export const moneyShort = (usd: number) => format(usd, true);
export const priceLabel = (usd: number) => (usd === 0 ? 'FREE' : money(usd));
