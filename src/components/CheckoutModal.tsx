import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Play } from 'lucide-react';
import { canPayWith, PaymentMethod } from '@/components/PaymentMethod';
import { explorerUrl, SolanaPayment, type PaymentResult } from '@/components/SolanaPayment';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { formatToken, money, useCurrency } from '@/lib/currency';
import type { CheckoutItem } from '@/types';

interface CheckoutModalProps {
  item: CheckoutItem | null;
  onClose: () => void;
  onComplete: (item: CheckoutItem, payment: PaymentResult | null) => void;
  onAfterWatch?: (id: string) => void;
  onAfterDownloadScript?: (id: string) => void;
}

export function CheckoutModal({
  item,
  onClose,
  onComplete,
  onAfterWatch,
  onAfterDownloadScript,
}: CheckoutModalProps) {
  const { currency, solPrice } = useCurrency();
  const [scanning, setScanning] = useState(false);
  const [paid, setPaid] = useState(false);
  const [payment, setPayment] = useState<PaymentResult | null>(null);
  const [receiptId] = useState(() => `KNT-${Math.floor(100000 + Math.random() * 900000)}`);

  if (!item) return null;

  const isScript = item.type === 'script-non-exclusive' || item.type === 'script-exclusive';

  const complete = (result: PaymentResult | null) => {
    setPayment(result);
    setPaid(true);
    setScanning(false);
    onComplete(item, result);
  };

  const resetAndClose = () => {
    setPaid(false);
    setScanning(false);
    setPayment(null);
    onClose();
  };

  const lines: Array<[string, number]> = [
    ['Creator Net Earnings', item.creatorNet],
    ...(item.writerSplit ? [[`Scriptwriter Split (${item.writerName})`, item.writerSplit] as [string, number]] : []),
    ['Primax Platform Fee (15%)', item.platformFee],
  ];

  return (
    <Dialog open onOpenChange={(open) => !open && resetAndClose()}>
      <DialogContent title={paid ? 'Order Confirmed' : scanning ? 'Scan to Pay' : 'Instant Unlock Checkout'}>
        <div className="overflow-y-auto px-6 pb-6">
          {scanning ? (
            <SolanaPayment usd={item.price} message={item.title} onPaid={complete} onBack={() => setScanning(false)} />
          ) : !paid ? (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                {item.thumbnail && (
                  <img src={item.thumbnail} alt="" className="aspect-video w-28 shrink-0 rounded-md object-cover" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{item.subtitle}</p>
                </div>
              </div>

              <dl className="space-y-2 border-y py-4 text-sm">
                {lines.map(([label, amount]) => (
                  <div key={label} className="flex justify-between text-muted-foreground">
                    <dt>{label}</dt>
                    <dd>{money(amount)}</dd>
                  </div>
                ))}
                <div className="flex items-baseline justify-between pt-2 text-base font-semibold">
                  <dt>Total Due</dt>
                  <dd className="text-2xl font-bold">{money(item.price)}</dd>
                </div>
              </dl>

              {item.price > 0 && <PaymentMethod usd={item.price} />}

              <Button
                size="lg"
                className="w-full"
                disabled={item.price > 0 && !canPayWith(currency, solPrice)}
                onClick={() => (item.price === 0 ? complete(null) : setScanning(true))}
              >
                {item.price === 0 ? 'Confirm Co-Rev Agreement' : `Pay ${money(item.price)} & Unlock`}
              </Button>
              <p className="-mt-3 text-center text-xs text-muted-foreground">
                Paid on Solana · Instant digital certificate included
              </p>
            </div>
          ) : (
            <div className="pt-2 text-center">
              <SuccessMark />
              <p className="mt-5 text-xl font-bold tracking-tight">{isScript ? 'License Granted!' : 'Unlocked & Ready'}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                <strong className="text-foreground">{item.title}</strong> is now permanently added to your Primax Library.
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                RECEIPT ID: {receiptId} · PAID {payment ? formatToken(payment.amount, payment.currency) : money(item.price)}
              </p>
              {payment?.signature && (
                <a
                  href={explorerUrl(payment.signature)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-xs underline underline-offset-4"
                >
                  View transaction
                </a>
              )}
              <div className="mt-6 flex gap-3">
                <Button variant="secondary" className="flex-1" onClick={resetAndClose}>
                  Done
                </Button>
                {isScript ? (
                  <Button
                    className="flex-1"
                    onClick={() => {
                      onAfterDownloadScript?.(item.id);
                      resetAndClose();
                    }}
                  >
                    Download Script
                  </Button>
                ) : (
                  <Button
                    className="flex-1"
                    onClick={() => {
                      onAfterWatch?.(item.bundleFilmIds?.[0] ?? item.id);
                      resetAndClose();
                    }}
                  >
                    <Play className="fill-current" /> Watch Now
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function SuccessMark() {
  return (
    <motion.span
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 18 }}
      className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground"
    >
      <Check className="size-7" strokeWidth={3} />
    </motion.span>
  );
}
