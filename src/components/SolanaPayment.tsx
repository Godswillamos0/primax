import { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { TokenIcon } from '@/components/PaymentMethod';
import { Button } from '@/components/ui/button';
import { DEMO_PAYMENTS, NETWORK, RECIPIENT, type Currency } from '@/config/payments';
import { formatToken, refreshSolPrice, toTokenAmount, useCurrency } from '@/lib/currency';
import { buildPaymentUrl, checkPayment, createReference } from '@/lib/solanaPay';

const POLL_MS = 3000;
const SOL_QUOTE_MS = 2 * 60_000;

export interface PaymentResult {
  currency: Currency;
  amount: number;
  /** Transaction signature. Null in demo mode. */
  signature: string | null;
}

export const explorerUrl = (signature: string) =>
  `https://explorer.solana.com/tx/${signature}${NETWORK === 'devnet' ? '?cluster=devnet' : ''}`;

/** Short plain text keeps the QR code coarse enough to scan easily. */
const walletMessage = (text: string) => text.split(' — ')[0].replace(/[^\x20-\x7e]/g, '').slice(0, 40);

interface SolanaPaymentProps {
  usd: number;
  /** Shown in the buyer's wallet */
  message: string;
  onPaid: (result: PaymentResult) => void;
  onBack: () => void;
}

/** Shows the QR code and waits for the matching payment to confirm on chain. */
export function SolanaPayment({ usd, message, onPaid, onBack }: SolanaPaymentProps) {
  const { currency: selected, solPrice } = useCurrency();
  // Currency, reference and amount are fixed when the code is shown, so later rate changes cannot alter it.
  const [currency] = useState(selected);
  const [reference] = useState(createReference);
  const [quote, setQuote] = useState(() => ({
    amount: toTokenAmount(usd, selected, solPrice),
    expiresAt: Date.now() + SOL_QUOTE_MS,
  }));
  // A buyer may still approve an earlier code after a refresh, so any amount we quoted is accepted.
  const lowestQuote = useRef(quote.amount);
  const [now, setNow] = useState(Date.now);
  const [refreshing, setRefreshing] = useState(false);
  const [short, setShort] = useState<{ received: number; signature: string } | null>(null);
  const [offline, setOffline] = useState(false);
  const paidRef = useRef(false);

  const { amount } = quote;
  const secondsLeft = Math.max(0, Math.ceil((quote.expiresAt - now) / 1000));
  const expired = currency === 'SOL' && secondsLeft === 0;

  const finish = (signature: string | null) => {
    if (paidRef.current || amount === null) return;
    paidRef.current = true;
    onPaid({ currency, amount, signature });
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  useEffect(() => {
    if (currency !== 'SOL') return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [currency]);

  useEffect(() => {
    if (!RECIPIENT) return;
    const recipient = RECIPIENT;
    let stopped = false;
    let timer = 0;
    const poll = async () => {
      try {
        const expected = lowestQuote.current;
        if (expected !== null) {
          const result = await checkPayment({ recipient, amount: expected, currency, reference });
          if (stopped) return;
          setOffline(false);
          if (result.status === 'paid') return finishRef.current(result.signature);
          setShort(result.status === 'short' ? result : null);
        }
      } catch {
        if (!stopped) setOffline(true);
      }
      if (!stopped) timer = window.setTimeout(poll, POLL_MS);
    };
    timer = window.setTimeout(poll, POLL_MS);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [currency, reference]);

  const refreshQuote = async () => {
    setRefreshing(true);
    const next = toTokenAmount(usd, currency, await refreshSolPrice());
    setRefreshing(false);
    if (next === null) return;
    lowestQuote.current = Math.min(lowestQuote.current ?? next, next);
    setNow(Date.now());
    setQuote({ amount: next, expiresAt: Date.now() + SOL_QUOTE_MS });
  };

  const url = useMemo(
    () => (RECIPIENT && amount !== null ? buildPaymentUrl({ recipient: RECIPIENT, amount, currency, reference, message: walletMessage(message) }) : null),
    [amount, currency, reference, message]
  );

  if (amount === null || (!url && !DEMO_PAYMENTS)) {
    return (
      <div className="space-y-5 text-center">
        <p className="text-sm text-muted-foreground">
          {amount === null ? 'The SOL rate is unavailable. Go back and pay with USDC or USDT.' : 'Payments are not set up yet.'}
        </p>
        <Button variant="secondary" className="w-full" onClick={onBack}>
          Back
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-center gap-3">
        <TokenIcon currency={currency} className="size-9" />
        <p className="text-3xl font-bold tracking-tight">{formatToken(amount, currency)}</p>
      </div>
      {currency === 'SOL' && (
        <p className="mt-1 text-center text-sm font-medium">= {formatToken(usd, 'USDC')} or USDT</p>
      )}
      <p className="mt-1.5 text-center text-sm text-muted-foreground">{message}</p>

      <div className="relative mx-auto mt-5 w-fit rounded-xl bg-white p-4">
        <QRCodeSVG
          value={url ?? 'Primax demo checkout. This code does not request a payment.'}
          size={272}
          level="M"
          title={`Payment QR code for ${formatToken(amount, currency)}`}
          imageSettings={{ src: '/primax-icon.svg', width: 40, height: 40, excavate: true }}
        />
        {expired && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-white/95 text-sm font-semibold text-black">
            SOL price expired
            <Button size="sm" disabled={refreshing} onClick={refreshQuote}>
              <RefreshCw className={refreshing ? 'animate-spin' : ''} /> Get new price
            </Button>
          </div>
        )}
      </div>

      <div role="status" className="mt-5 text-center text-sm">
        {short ? (
          <p>
            We received {formatToken(short.received, currency)}, which is less than the price. Nothing was unlocked.{' '}
            <a href={explorerUrl(short.signature)} target="_blank" rel="noreferrer" className="underline underline-offset-4">
              View payment
            </a>
          </p>
        ) : url ? (
          <>
            <p className="font-medium">Scan with Phantom, Solflare or any Solana Pay wallet</p>
            <p className="mt-2 flex items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              {offline ? 'Reconnecting to Solana…' : 'Waiting for payment. Keep this open.'}
            </p>
          </>
        ) : (
          <>
            <p className="font-medium">Demo mode: no payment wallet is set</p>
            <p className="mt-2 text-muted-foreground">Add VITE_SOLANA_RECIPIENT to .env to show a live code.</p>
          </>
        )}
        {currency === 'SOL' && !expired && !short && (
          <p className="mt-1 text-muted-foreground">
            Price held for {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
          </p>
        )}
        {url && NETWORK === 'devnet' && (
          <p className="mt-3 rounded-md border border-primary px-3 py-2">
            Test network. Switch your wallet to Devnet before you pay.
          </p>
        )}
      </div>

      <div className="mt-6 flex gap-3">
        <Button variant="secondary" size="lg" className="flex-1" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
        {url ? (
          !expired && (
            <Button asChild size="lg" className="flex-1 sm:hidden">
              <a href={url}>
                <ExternalLink /> Open wallet
              </a>
            </Button>
          )
        ) : (
          <Button size="lg" className="flex-1" disabled={expired} onClick={() => finish(null)}>
            Simulate payment
          </Button>
        )}
      </div>
    </div>
  );
}
