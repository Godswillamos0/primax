import React, { useState } from 'react';
import {
  X,
  Gift,
  Calendar,
  Mail,
  CreditCard,
  Wallet,
  CheckCircle2,
  Copy,
  Check,
  Ticket,
} from 'lucide-react';
import { Film, GiftOrder } from '../types';

interface GiftModalProps {
  film: Film | null;
  onClose: () => void;
  onCompleteGift: (order: GiftOrder) => void;
}

export const GiftModal: React.FC<GiftModalProps> = ({ film, onClose, onCompleteGift }) => {
  const [recipientEmail, setRecipientEmail] = useState('alex@studio.film');
  const [note, setNote] = useState('Thought you would love this one — Merry Christmas!');
  const [deliveryDate, setDeliveryDate] = useState('2026-12-25T09:00');
  const [method, setMethod] = useState<'card' | 'primax'>('card');
  const [processing, setProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<GiftOrder | null>(null);
  const [copied, setCopied] = useState(false);

  if (!film) return null;

  const giftPrice = film.price === 0 ? film.packPrice : film.price;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail.trim()) return;
    setProcessing(true);

    window.setTimeout(() => {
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
      setProcessing(false);
      setCompletedOrder(order);
      onCompleteGift(order);
    }, 600);
  };

  const handleCopy = () => {
    if (!completedOrder) return;
    navigator.clipboard?.writeText(completedOrder.redeemCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const resetAndClose = () => {
    setCompletedOrder(null);
    setProcessing(false);
    setCopied(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end md:items-center justify-center bg-black/80 backdrop-blur-md animate-fade md:p-4"
      onClick={resetAndClose}
    >
      <div
        className="w-full md:w-[460px] max-h-[92vh] overflow-y-auto rounded-t-[16px] md:rounded-[8px] border border-[#D4AF37]/40 bg-[#12151B] shadow-[0_24px_80px_rgba(0,0,0,0.92)] animate-sheet md:animate-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-2.5 md:hidden">
          <span className="h-1 w-10 rounded-full bg-[#252A34]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#252A34] px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D4AF37]/15 text-[#D4AF37]">
              <Gift className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-display text-[15px] font-semibold text-[#F4F4F6]">
                {completedOrder ? 'Digital Ticket Issued' : 'Gift This Film'}
              </h3>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#D4AF37]">
                Christmas Special · Gift Mode
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#9A9AA6] hover:bg-[#1A1F28] hover:text-[#F4F4F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!completedOrder ? (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {/* Film Preview */}
            <div className="flex items-center gap-3.5 rounded-[8px] border border-[#252A34] bg-[#090B0E] p-3">
              <img
                src={film.thumbnail}
                alt={film.title}
                style={{ filter: film.thumbnailFilter }}
                className="h-14 w-24 shrink-0 rounded-[4px] object-cover border border-[#252A34]"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[14px] font-semibold text-[#F4F4F6]">
                  {film.title}
                </p>
                <p className="text-[11px] text-[#9A9AA6]">
                  {film.price === 0 ? 'Gift Production Pack' : 'Full 4K Stream Unlock'} · {film.runtime}
                </p>
                <p className="mt-0.5 font-mono text-[12px] font-semibold text-[#D4AF37]">
                  ${giftPrice.toFixed(2)}
                </p>
              </div>
            </div>

            {/* Recipient Email */}
            <label className="block space-y-1.5">
              <span className="flex items-center gap-1.5 text-[12px] font-medium text-[#9A9AA6]">
                <Mail className="h-3.5 w-3.5 text-[#D4AF37]" />
                Recipient Email
              </span>
              <input
                type="email"
                required
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="friend@domain.com"
                className="h-11 w-full rounded-[8px] border border-[#252A34] bg-[#090B0E] px-3.5 text-[13px] text-[#F4F4F6] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>

            {/* 1-Line Note */}
            <label className="block space-y-1.5">
              <span className="text-[12px] font-medium text-[#9A9AA6]">1-Line Personal Note</span>
              <input
                type="text"
                maxLength={100}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="A short note printed on the ticket…"
                className="h-11 w-full rounded-[8px] border border-[#252A34] bg-[#090B0E] px-3.5 text-[13px] text-[#F4F4F6] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>

            {/* Delivery Date */}
            <label className="block space-y-1.5">
              <span className="flex items-center gap-1.5 text-[12px] font-medium text-[#9A9AA6]">
                <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" />
                Delivery Date & Time
              </span>
              <input
                type="datetime-local"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="h-11 w-full rounded-[8px] border border-[#252A34] bg-[#090B0E] px-3.5 font-mono text-[12px] text-[#F4F4F6] focus:border-[#D4AF37] focus:outline-none [color-scheme:dark]"
              />
              <span className="block font-mono text-[10px] text-[#9A9AA6]">
                Default scheduled for Dec 25 at 9:00 AM
              </span>
            </label>

            {/* Payment Selector */}
            <div className="grid grid-cols-2 gap-2 rounded-[8px] border border-[#252A34] bg-[#090B0E] p-1">
              <button
                type="button"
                onClick={() => setMethod('card')}
                className={`flex items-center justify-center gap-1.5 rounded-[6px] py-2 text-[11px] font-medium transition-all ${
                  method === 'card'
                    ? 'bg-[#1A1F28] text-[#F4F4F6]'
                    : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" />
                Card / Paystack / Stripe
              </button>
              <button
                type="button"
                onClick={() => setMethod('primax')}
                className={`flex items-center justify-center gap-1.5 rounded-[6px] py-2 text-[11px] font-medium transition-all ${
                  method === 'primax'
                    ? 'bg-[#1A1F28] text-[#F4F4F6]'
                    : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
                }`}
              >
                <Wallet className="h-3.5 w-3.5" />
                $PRIMAX Token
              </button>
            </div>

            <button
              type="submit"
              disabled={processing}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[6px] bg-[#D4AF37] font-display text-[14px] font-bold text-[#090B0E] shadow-[0_8px_24px_rgba(212,175,55,0.3)] transition-all hover:brightness-110 disabled:opacity-70"
            >
              {processing ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#090B0E]/30 border-t-[#090B0E]" />
                  Minting Gift Ticket…
                </span>
              ) : (
                <>
                  <Gift className="h-4 w-4" />
                  Pay ${giftPrice.toFixed(2)} & Send Gift
                </>
              )}
            </button>
          </form>
        ) : (
          /* Clean Dark-Mode Digital Ticket Email Preview with 1-Click Redeem Code */
          <div className="p-5 space-y-5">
            <div className="text-center space-y-1.5">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#10B981]/15">
                <CheckCircle2 className="h-6 w-6 text-[#10B981]" />
              </div>
              <h4 className="font-display text-lg font-bold text-[#F4F4F6]">
                Scheduled for {completedOrder.deliveryDate}
              </h4>
              <p className="text-[12px] text-[#9A9AA6]">
                Digital screening ticket prepared for{' '}
                <span className="text-[#F4F4F6]">{completedOrder.recipientEmail}</span>
              </p>
            </div>

            {/* Dark-Mode Digital Ticket Card */}
            <div className="relative overflow-hidden rounded-[8px] border border-[#D4AF37]/50 bg-[#090B0E]">
              <div className="flex items-center justify-between border-b border-dashed border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-2.5">
                <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#D4AF37]">
                  <Ticket className="h-3.5 w-3.5" />
                  Primax Digital Ticket
                </span>
                <span className="font-mono text-[10px] text-[#E11D48]">CHRISTMAS SPECIAL</span>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={film.thumbnail}
                    alt={film.title}
                    className="h-12 w-20 rounded-[4px] object-cover border border-[#252A34]"
                  />
                  <div>
                    <p className="font-display text-[15px] font-bold text-[#F4F4F6]">{film.title}</p>
                    <p className="font-mono text-[10px] text-[#9A9AA6]">
                      ADMIT ONE · {film.resolution} · {film.runtime}
                    </p>
                  </div>
                </div>
                {completedOrder.note && (
                  <p className="rounded-[6px] border border-[#252A34] bg-[#12151B] px-3 py-2 font-script text-[12px] italic text-[#D4D4DC]">
                    “{completedOrder.note}”
                  </p>
                )}
                <div className="flex items-center justify-between gap-2 rounded-[6px] border border-[#D4AF37]/35 bg-[#D4AF37]/[0.07] px-3 py-2.5">
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-wider text-[#9A9AA6]">
                      One-Click Redeem Code
                    </p>
                    <p className="font-mono text-[13px] font-bold tracking-wider text-[#D4AF37]">
                      {completedOrder.redeemCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex h-8 items-center gap-1 rounded-[6px] bg-[#D4AF37] px-2.5 font-mono text-[11px] font-bold text-[#090B0E] hover:brightness-110"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={resetAndClose}
              className="h-10 w-full rounded-[6px] border border-[#252A34] bg-[#12151B] text-[13px] font-medium text-[#F4F4F6] hover:bg-[#1A1F28]"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
