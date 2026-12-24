import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { SuccessMark } from '@/components/CheckoutModal';
import { canPayWith, PaymentMethod } from '@/components/PaymentMethod';
import { SolanaPayment, type PaymentResult } from '@/components/SolanaPayment';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { money, useCurrency } from '@/lib/currency';
import type { Film, GiftOrder } from '@/types';

interface GiftModalProps {
  film: Film | null;
  onClose: () => void;
  onCompleteGift: (order: GiftOrder) => void;
}

export function GiftModal({ film, onClose, onCompleteGift }: GiftModalProps) {
  const [recipientEmail, setRecipientEmail] = useState('alex@studio.film');
  const [note, setNote] = useState('Thought you would love this one — Merry Christmas!');
  const [deliveryDate, setDeliveryDate] = useState('2026-12-25T09:00');
  const { currency, solPrice } = useCurrency();
  const [scanning, setScanning] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<GiftOrder | null>(null);
  const [copied, setCopied] = useState(false);

  if (!film) return null;

  const giftPrice = film.price === 0 ? film.packPrice : film.price;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail.trim()) return;
    setScanning(true);
  };

  const issueTicket = ({ currency: method }: PaymentResult) => {
    const code = `KNT-GIFT-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;
    const formattedDate = new Date(deliveryDate).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    const order: GiftOrder = {
      id: `GF-${Math.floor(1000 + Math.random() * 9000)}`,
      filmId: film.id,
      filmTitle: film.title,
      recipientEmail: recipientEmail.trim(),
      note: note.trim(),
      deliveryDate: formattedDate,
      amount: giftPrice,
      redeemCode: code,
      method,
      createdAt: 'Just now',
    };
    setScanning(false);
    setCompletedOrder(order);
    onCompleteGift(order);
  };

  const handleCopy = () => {
    if (!completedOrder) return;
    navigator.clipboard?.writeText(completedOrder.redeemCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const resetAndClose = () => {
    setCompletedOrder(null);
    setScanning(false);
    setCopied(false);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && resetAndClose()}>
      <DialogContent title={completedOrder ? 'Digital Ticket Issued' : 'Gift This Film'} description={`${film.title} · ${film.price === 0 ? 'Gift Production Pack' : 'Full 4K Stream Unlock'} · ${film.runtime}`}>
        <div className="overflow-y-auto px-6 pb-6">
          {scanning ? (
            <SolanaPayment
              usd={giftPrice}
              message={`Gift: ${film.title}`}
              onPaid={issueTicket}
              onBack={() => setScanning(false)}
            />
          ) : !completedOrder ? (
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
              <Field label="Delivery Date & Time" hint="Default scheduled for Dec 25 at 9:00 AM">
                <Input type="datetime-local" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
              </Field>
              <PaymentMethod usd={giftPrice} />
              <Button type="submit" size="lg" className="w-full" disabled={!canPayWith(currency, solPrice)}>
                Pay {money(giftPrice)} & Send Gift
              </Button>
            </form>
          ) : (
            <div className="pt-2 text-center">
              <SuccessMark />
              <p className="mt-5 text-xl font-bold tracking-tight">Scheduled for {completedOrder.deliveryDate}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Digital screening ticket prepared for {completedOrder.recipientEmail}
              </p>
              <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left">
                <span>
                  <span className="block text-xs text-muted-foreground">One-Click Redeem Code</span>
                  <span className="font-semibold">{completedOrder.redeemCode}</span>
                </span>
                <Button variant="secondary" size="sm" onClick={handleCopy}>
                  {copied ? <Check /> : <Copy />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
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
