import React, { useState } from 'react';
import {
  X,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Play,
  Download,
  Wallet,
  Lock,
} from 'lucide-react';
import { CheckoutItem } from '../types';

interface CheckoutModalProps {
  item: CheckoutItem | null;
  onClose: () => void;
  onComplete: (item: CheckoutItem, method: 'card' | 'primax') => void;
  onAfterWatch?: (id: string) => void;
  onAfterDownloadScript?: (id: string) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  item,
  onClose,
  onComplete,
  onAfterWatch,
  onAfterDownloadScript,
}) => {
  const [method, setMethod] = useState<'card' | 'primax'>('card');
  const [processing, setProcessing] = useState(false);
  const [paid, setPaid] = useState(false);

  if (!item) return null;

  const isScript = item.type === 'script-non-exclusive' || item.type === 'script-exclusive';
  const isBundle = item.type === 'festive-bundle';
  const accentHex = isScript ? 'var(--k-script, #3B82F6)' : isBundle ? '#D4AF37' : 'var(--k-accent, #FF4D00)';

  const handlePay = () => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setPaid(true);
      onComplete(item, method);
    }, 650);
  };

  const resetAndClose = () => {
    setPaid(false);
    setProcessing(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end md:items-center justify-center bg-black/75 backdrop-blur-md animate-fade md:p-4"
      onClick={resetAndClose}
    >
      <div
        className="w-full md:w-[440px] max-h-[92vh] overflow-y-auto rounded-t-[16px] md:rounded-[8px] border border-[#27272F] bg-[#141418] shadow-[0_24px_80px_rgba(0,0,0,0.9)] animate-sheet md:animate-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-2.5 md:hidden">
          <span className="h-1 w-10 rounded-full bg-[#27272F]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#27272F] px-5 py-4">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#9A9AA6]" />
            <h3 className="font-display text-[15px] font-semibold text-[#F4F4F6]">
              {paid ? 'Order Confirmed' : 'Instant Unlock Checkout'}
            </h3>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#9A9AA6] hover:bg-[#1E1E24] hover:text-[#F4F4F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!paid ? (
          <div className="p-5 space-y-5">
            {/* Item Summary */}
            <div className="flex items-center gap-3.5 rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-3">
              {item.thumbnail ? (
                <img
                  src={item.thumbnail}
                  alt={item.title}
                  className="h-14 w-24 shrink-0 rounded-[4px] object-cover border border-[#27272F]"
                />
              ) : (
                <div className="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-[4px] border border-[#3B82F6]/40 bg-[#3B82F6]/10 font-script text-[8px] text-[#3B82F6]">
                  SCRIPT
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[14px] font-semibold text-[#F4F4F6]">
                  {item.title}
                </p>
                <p className="mt-0.5 text-[12px] text-[#9A9AA6]">{item.subtitle}</p>
                {item.isCoRevenue && (
                  <span className="mt-1 inline-flex rounded-full bg-[#3B82F6]/15 px-2 py-0.5 font-mono text-[10px] text-[#3B82F6]">
                    Co-Revenue Share · {item.coRevenuePercent}% Split
                  </span>
                )}
              </div>
            </div>

            {/* Itemized Price Breakdown */}
            <div className="space-y-2 rounded-[8px] border border-[#27272F] bg-[#0A0A0C]/60 p-3.5 text-[13px]">
              <div className="flex justify-between text-[#9A9AA6]">
                <span>Item Subtotal</span>
                <span className="font-mono text-[#F4F4F6]">${item.price.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#9A9AA6]">
                <span>Primax Platform Fee (15%)</span>
                <span className="font-mono">${item.platformFee.toFixed(2)}</span>
              </div>
              {item.writerSplit !== undefined && item.writerSplit > 0 && (
                <div className="flex justify-between text-[#3B82F6]">
                  <span>Scriptwriter Split ({item.writerName})</span>
                  <span className="font-mono">${item.writerSplit.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#10B981]">
                <span>Creator Net Earnings</span>
                <span className="font-mono">${item.creatorNet.toFixed(2)}</span>
              </div>
              <div className="my-1 border-t border-[#27272F]" />
              <div className="flex justify-between font-semibold text-[#F4F4F6]">
                <span>Total Due</span>
                <span className="font-mono text-[15px]">
                  {item.price === 0 ? '$0.00' : `$${item.price.toFixed(2)}`}
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2.5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#9A9AA6]">
                Payment Method
              </p>
              <div className="grid grid-cols-2 gap-2 rounded-[8px] bg-[#0A0A0C] p-1 border border-[#27272F]">
                <button
                  type="button"
                  onClick={() => setMethod('card')}
                  className={`flex items-center justify-center gap-1.5 rounded-[6px] py-2 text-[12px] font-medium transition-all ${
                    method === 'card'
                      ? 'bg-[#1E1E24] text-[#F4F4F6] shadow-sm'
                      : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Card / Paystack / Stripe
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('primax')}
                  className={`flex items-center justify-center gap-1.5 rounded-[6px] py-2 text-[12px] font-medium transition-all ${
                    method === 'primax'
                      ? 'bg-[#1E1E24] text-[#F4F4F6] shadow-sm'
                      : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
                  }`}
                >
                  <Wallet className="h-3.5 w-3.5" />
                  $PRIMAX Token
                </button>
              </div>

              {method === 'card' ? (
                <div className="rounded-[8px] border border-[#27272F] bg-[#0A0A0C] px-3.5 py-3 flex items-center justify-between text-[12px]">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded bg-[#1E1E24] px-2 py-0.5 font-mono text-[10px] text-[#F4F4F6]">
                      VISA
                    </span>
                    <span className="font-mono text-[#F4F4F6]">•••• •••• •••• 4242</span>
                  </div>
                  <span className="text-[11px] text-[#10B981]">Stripe · Paystack</span>
                </div>
              ) : (
                <div className="rounded-[8px] border border-[#27272F] bg-[#0A0A0C] px-3.5 py-3 space-y-1 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#9A9AA6]">$PRIMAX Wallet</span>
                    <span className="font-mono text-[#10B981]">Connected · Phantom</span>
                  </div>
                  <p className="font-mono text-[11px] text-[#F4F4F6]">7xKp...9vRm · Balance: 428.50 $PRIMAX</p>
                </div>
              )}
            </div>

            {/* Pay Button */}
            <button
              type="button"
              disabled={processing}
              onClick={handlePay}
              style={{ backgroundColor: accentHex }}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[6px] font-display text-[14px] font-semibold text-white transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-70"
            >
              {processing ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Confirming Instant License…
                </span>
              ) : (
                <>
                  {item.price === 0
                    ? 'Confirm $0 Co-Rev Agreement'
                    : `Pay $${item.price.toFixed(2)} & Unlock`}
                </>
              )}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#9A9AA6]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
              256-bit encrypted · Instant digital certificate included
            </p>
          </div>
        ) : (
          <div className="p-7 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#10B981]/15 ring-4 ring-[#10B981]/10">
              <CheckCircle2 className="h-9 w-9 text-[#10B981]" />
            </div>
            <div>
              <h4 className="font-display text-xl font-bold text-[#F4F4F6]">
                {isScript ? 'License Granted!' : 'Unlocked & Ready'}
              </h4>
              <p className="mt-1.5 text-[13px] text-[#9A9AA6]">
                <strong className="text-[#F4F4F6]">{item.title}</strong> is now permanently added
                to your Primax Library.
                {method === 'primax' && ' Settled via $PRIMAX.'}
              </p>
            </div>
            <div className="rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-3 font-mono text-[11px] text-[#9A9AA6]">
              RECEIPT ID: KNT-{Math.floor(100000 + Math.random() * 900000)} · PAID{' '}
              <span className="text-[#10B981]">${item.price.toFixed(2)}</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              {isScript ? (
                <button
                  type="button"
                  onClick={() => {
                    onAfterDownloadScript?.(item.id);
                    resetAndClose();
                  }}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[6px] bg-[#3B82F6] font-display text-[14px] font-semibold text-white hover:brightness-110"
                >
                  <Download className="h-4 w-4" />
                  Download Script
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onAfterWatch?.(item.id);
                    resetAndClose();
                  }}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[6px] bg-[#FF4D00] font-display text-[14px] font-semibold text-white hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-white" />
                  Watch Now
                </button>
              )}
              <button
                type="button"
                onClick={resetAndClose}
                className="flex h-11 items-center justify-center rounded-[6px] border border-[#27272F] px-5 text-[13px] font-medium text-[#F4F4F6] hover:bg-[#1E1E24]"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
