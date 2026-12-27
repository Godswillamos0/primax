import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Loader2, Play } from 'lucide-react';
import { PaymentMethod } from '@/components/PaymentMethod';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { money } from '@/lib/utils';
import type { CheckoutItem } from '@/types';
import type { CheckoutSessionDto } from '@/lib/api';

interface CheckoutModalProps {
  item: CheckoutItem | null;
  onClose: () => void;
  onCreateSession: (item: CheckoutItem, method: 'card' | 'primax') => Promise<CheckoutSessionDto>;
  onCheckStatus: (purchaseId: string) => Promise<CheckoutSessionDto>;
  onPaid: () => void;
  onAfterWatch?: (id: string) => void;
  onAfterDownloadScript?: (id: string) => void;
}

export function CheckoutModal({
  item,
  onClose,
  onCreateSession,
  onCheckStatus,
  onPaid,
  onAfterWatch,
  onAfterDownloadScript,
}: CheckoutModalProps) {
  const [method, setMethod] = useState<'card' | 'primax'>('card');
  const [processing, setProcessing] = useState(false);
  const [paid, setPaid] = useState(false);
  const [session, setSession] = useState<CheckoutSessionDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!item) return null;

  const isScript = item.type === 'script-non-exclusive' || item.type === 'script-exclusive';

  const handlePay = async () => {
    setError(null);
    setProcessing(true);
    try {
      const created = await onCreateSession(item, method);
      setSession(created);
      if (created.status === 'paid') {
        setPaid(true);
        onPaid();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to create checkout session.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCheckStatus = async () => {
    if (!session) return;
    setError(null);
    setProcessing(true);
    try {
      const updated = await onCheckStatus(session.purchase_id);
      setSession(updated);
      if (updated.status === 'paid') {
        setPaid(true);
        onPaid();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to check payment status.');
    } finally {
      setProcessing(false);
    }
  };

  const resetAndClose = () => {
    setPaid(false);
    setProcessing(false);
    setSession(null);
    setError(null);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && resetAndClose()}>
      <DialogContent title={paid ? 'Payment Confirmed' : session ? 'Checkout Status' : 'Checkout'}>
        <div className="overflow-y-auto px-6 pb-6">
          {!paid ? (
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
                <div className="flex items-baseline justify-between pt-2 text-base font-semibold">
                  <dt>Total Due</dt>
                  <dd className="text-2xl font-bold">{money(item.price)}</dd>
                </div>
              </dl>

              {!session && item.price > 0 && (
                <PaymentMethod usd={item.price} value={method} onChange={setMethod} />
              )}
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

              {!session ? (
                <Button size="lg" className="w-full" disabled={processing} onClick={handlePay}>
                  {processing && <Loader2 className="animate-spin" />}
                  {processing ? 'Creating checkout…' : `Create Checkout · ${money(item.price)}`}
                </Button>
              ) : (
                <div className="space-y-3 rounded-lg border p-4">
                  <p className="font-semibold">Order status: {session.status}</p>
                  {session.payment_url ? (
                    <a className="block text-sm text-primary underline" href={session.payment_url} target="_blank" rel="noreferrer">
                      Continue to secure payment
                    </a>
                  ) : session.status === 'pending' ? (
                    <p className="text-sm text-muted-foreground">
                      The order is recorded, but no payment provider checkout is configured. It will remain pending until a verified payment webhook settles it.
                    </p>
                  ) : null}
                  {session.status === 'pending' && (
                    <Button variant="secondary" className="w-full" disabled={processing} onClick={handleCheckStatus}>
                      {processing && <Loader2 className="animate-spin" />} Check Payment Status
                    </Button>
                  )}
                  {session.status !== 'pending' && session.status !== 'paid' && (
                    <p role="alert" className="text-sm text-destructive">This order is {session.status}.</p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="pt-2 text-center">
              <SuccessMark />
              <p className="mt-5 text-xl font-bold tracking-tight">{isScript ? 'License Granted!' : 'Unlocked & Ready'}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                <strong className="text-foreground">{item.title}</strong> is now permanently added to your Primax Library.
                {method === 'primax' && ' Settled via $PRIMAX.'}
              </p>
              {session && <p className="mt-3 text-xs text-muted-foreground">ORDER ID: {session.purchase_id}</p>}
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
                      onAfterWatch?.(item.id);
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
