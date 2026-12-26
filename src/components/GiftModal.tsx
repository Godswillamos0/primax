import { useState } from 'react';
import { Check, Copy, Loader2 } from 'lucide-react';
import { PaymentMethod } from '@/components/PaymentMethod';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { money } from '@/lib/utils';
import type { Film, GiftOrder } from '@/types';

interface GiftModalProps {
  film: Film | null;
  onClose: () => void;
  onCreateGift: (input: {
    film_id: string;
    recipient_email: string;
    note: string;
    delivery_at: string | null;
    provider: 'paystack' | 'primax';
  }) => Promise<GiftOrder>;
}

export function GiftModal({ film, onClose, onCreateGift }: GiftModalProps) {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [note, setNote] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [method, setMethod] = useState<'card' | 'primax'>('card');
  const [processing, setProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<GiftOrder | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!film) return null;

  const giftPrice = film.price;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setProcessing(true);
    void onCreateGift({
      film_id: film.id,
      recipient_email: recipientEmail.trim(),
      note: note.trim(),
      delivery_at: deliveryDate ? new Date(deliveryDate).toISOString() : null,
      provider: method === 'primax' ? 'primax' : 'paystack',
    }).then((order) => {
      setProcessing(false);
      setCompletedOrder(order);
    }).catch((reason: unknown) => {
      setProcessing(false);
      setError(reason instanceof Error ? reason.message : 'Unable to create gift order.');
    });
  };

  const handleCopy = () => {
    if (!completedOrder?.redeemCode) return;
    if (!navigator.clipboard) {
      setError('Clipboard access is unavailable in this browser.');
      return;
    }
    void navigator.clipboard.writeText(completedOrder.redeemCode).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : 'Could not copy the gift code.');
    });
  };

  const resetAndClose = () => {
    setCompletedOrder(null);
    setProcessing(false);
    setCopied(false);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && resetAndClose()}>
      <DialogContent title={completedOrder ? 'Gift Order' : 'Gift This Film'} description={`${film.title} · ${money(giftPrice)} · ${film.runtime}`}>
        <div className="overflow-y-auto px-6 pb-6">
          {!completedOrder ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              <img
                src={film.thumbnail}
                alt=""
                style={{ filter: film.thumbnailFilter }}
                className="aspect-[5/2] w-full rounded-lg object-cover"
              />
              <Field label="Recipient Email">
                <Input
                  type="email"
                  required
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="friend@domain.com"
                />
              </Field>
              <Field label="1-Line Personal Note">
                <Input maxLength={100} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
              <Field label="Delivery Date & Time" hint="Optional. Leave empty for immediate delivery after payment.">
                <Input type="datetime-local" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
              </Field>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <PaymentMethod usd={giftPrice} value={method} onChange={setMethod} />
              <Button type="submit" size="lg" className="w-full" disabled={processing}>
                {processing && <Loader2 className="animate-spin" />}
                {processing ? 'Creating gift order…' : `Create Gift Order · ${money(giftPrice)}`}
              </Button>
            </form>
          ) : (
            <div className="pt-2 text-center">
              <p className="mt-5 text-xl font-bold tracking-tight">
                {completedOrder.status === 'paid' ? 'Payment confirmed' : 'Payment pending'}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Gift order {completedOrder.id} for {completedOrder.recipientEmail} is {completedOrder.status}.
              </p>
              {completedOrder.redeemCode && (
                <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left">
                  <span>
                    <span className="block text-xs text-muted-foreground">Redeem Code</span>
                    <span className="font-semibold">{completedOrder.redeemCode}</span>
                  </span>
                  <Button variant="secondary" size="sm" onClick={handleCopy}>
                    {copied ? <Check /> : <Copy />}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              )}
              {completedOrder.status === 'pending' && (
                <p className="mt-4 text-sm text-muted-foreground">
                  Payment checkout is not configured yet. This order will not unlock the film until a payment webhook confirms it.
                </p>
              )}
              {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
              <Button className="mt-4 w-full" onClick={resetAndClose}>
                Done
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
