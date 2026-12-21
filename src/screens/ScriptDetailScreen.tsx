import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Percent,
  ShieldAlert,
  FileText,
  Check,
  Lock,
  Sparkles,
  Paperclip,
} from 'lucide-react';
import { getCreatorById } from '../data/mockData';
import { CheckoutItem, ScriptItem, UserState } from '../types';

interface ScriptDetailScreenProps {
  script: ScriptItem;
  user: UserState;
  licensed: boolean;
  onBack: () => void;
  onOpenCreator: (creatorId: string) => void;
  onOpenCheckout: (item: CheckoutItem) => void;
}

export const ScriptDetailScreen: React.FC<ScriptDetailScreenProps> = ({
  script,
  user,
  licensed,
  onBack,
  onOpenCreator,
  onOpenCheckout,
}) => {
  const writer = getCreatorById(script.writerId);
  const [licenseTier, setLicenseTier] = useState<'non-exclusive' | 'exclusive' | 'corev'>(
    'non-exclusive'
  );
  const [readerTab, setReaderTab] = useState<'pages' | 'characters' | 'world'>('pages');

  const watermarkText = `${user.handle} · ${user.ip} · PRIMAX PREVIEW`;

  const selectedPrice =
    licenseTier === 'non-exclusive'
      ? script.nonExclusivePrice
      : licenseTier === 'exclusive'
        ? script.exclusivePrice
        : 0;

  const handleCheckout = () => {
    const platformFee = +(selectedPrice * 0.15).toFixed(2);
    const creatorNet = +(selectedPrice - platformFee).toFixed(2);
    onOpenCheckout({
      type: licenseTier === 'exclusive' ? 'script-exclusive' : 'script-non-exclusive',
      id: script.id,
      title: `${script.title} (${
        licenseTier === 'exclusive'
          ? 'Exclusive Rights'
          : licenseTier === 'corev'
            ? `Co-Revenue Share ${script.coRevenuePercent}%`
            : 'Non-Exclusive License'
      })`,
      subtitle: `${script.format} · ${script.pageCount} pages · Signed certificate included`,
      price: selectedPrice,
      platformFee,
      creatorNet,
      isCoRevenue: licenseTier === 'corev',
      coRevenuePercent: script.coRevenuePercent,
    });
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] pb-32 pt-20 lg:pb-16 lg:pt-24">
      <div className="mx-auto max-w-[1440px] px-4 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="mb-5 inline-flex items-center gap-1.5 text-[13px] text-[#9A9AA6] hover:text-[#F4F4F6]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Script Marketplace
        </button>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* LEFT COLUMN (65%): Header + Watermarked Screenplay Preview Reader */}
          <div className="min-w-0 flex-1 lg:w-[65%] space-y-6">
            {/* Header */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#3B82F6]/15 px-3 py-0.5 font-mono text-[10px] font-semibold text-[#3B82F6]">
                  {script.genre} · {script.format}
                </span>
                <span className="rounded-full border border-[#27272F] bg-[#141418] px-3 py-0.5 font-mono text-[10px] text-[#F4F4F6]">
                  {script.pageCount} PAGES
                </span>
                {script.productionReady && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/40 bg-[#10B981]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#10B981]">
                    <CheckCircle2 className="h-3 w-3" />
                    Production Ready
                  </span>
                )}
                {script.coRevenueShare && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#3B82F6]/40 bg-[#3B82F6]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#3B82F6]">
                    <Percent className="h-3 w-3" />
                    Co-Revenue Share ({script.coRevenuePercent}%)
                  </span>
                )}
              </div>

              <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-[-0.02em] text-[#F4F4F6]">
                {script.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#9A9AA6]">
                <button
                  type="button"
                  onClick={() => onOpenCreator(writer.id)}
                  className="flex items-center gap-2 hover:text-[#F4F4F6]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#3B82F6]/20 font-mono text-[10px] font-bold text-[#3B82F6]">
                    {writer.avatar}
                  </span>
                  <span className="font-medium text-[#F4F4F6]">{writer.name}</span>
                </button>
                <span>·</span>
                <span>Updated {script.updatedAt}</span>
                <span>·</span>
                <span className="font-mono">{script.licenseCount} adaptations</span>
              </div>

              <p className="text-[15px] leading-relaxed text-[#C4C4CE]">{script.logline}</p>
            </div>

            {/* Mobile License Summary Banner */}
            <div className="rounded-[8px] border border-[#3B82F6]/40 bg-[#3B82F6]/10 p-4 lg:hidden">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-[10px] uppercase text-[#3B82F6]">
                    Starting License
                  </p>
                  <p className="font-display text-lg font-bold text-[#F4F4F6]">
                    ${script.nonExclusivePrice} Non-Excl.
                    {script.coRevenueShare && (
                      <span className="ml-2 font-mono text-[11px] font-normal text-[#3B82F6]">
                        or $0 Co-Rev
                      </span>
                    )}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[#9A9AA6]">
                  ${script.exclusivePrice} excl.
                </span>
              </div>
            </div>

            {/* Watermarked Reader Tabs */}
            <div className="overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272F] bg-[#0A0A0C]/70 px-4 py-2.5">
                <div className="flex items-center gap-1">
                  {[
                    { id: 'pages', label: `Act I Preview (pp. 1–${script.previewPages.length})` },
                    { id: 'characters', label: 'Character Bios' },
                    { id: 'world', label: 'World-Building' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setReaderTab(tab.id as typeof readerTab)}
                      className={`rounded-[6px] px-3 py-1.5 text-[12px] font-medium transition-colors ${
                        readerTab === tab.id
                          ? 'bg-[#3B82F6]/20 text-[#3B82F6]'
                          : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#9A9AA6]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#3B82F6]" />
                  Watermarked Deterrent Active
                </span>
              </div>

              {/* Watermarked Courier Reader Surface */}
              <div className="relative overflow-hidden bg-[#101014] p-5 sm:p-10 script-watermark">
                {/* Diagonal faint repeating watermark overlay */}
                <div
                  className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.065]"
                  aria-hidden="true"
                >
                  <div className="grid h-[180%] w-[180%] -translate-x-[20%] -translate-y-[20%] -rotate-24 grid-cols-3 gap-14">
                    {Array.from({ length: 18 }).map((_, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-center whitespace-nowrap font-mono text-[13px] font-bold tracking-widest text-[#F4F4F6]"
                      >
                        {watermarkText}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reader Content */}
                <div className="relative z-10 mx-auto max-w-[680px]">
                  {readerTab === 'pages' && (
                    <div className="space-y-8 font-script text-[13px] sm:text-[14px] leading-[1.7] text-[#E4E4EA]">
                      {script.previewPages.map((page) => (
                        <div
                          key={page.pageNumber}
                          className="rounded-[6px] border border-[#27272F]/70 bg-[#141418]/75 p-5 sm:p-8 shadow-inner"
                        >
                          <div className="mb-5 flex items-center justify-between border-b border-[#27272F]/60 pb-2 text-[11px] text-[#9A9AA6]">
                            <span>{script.title.toUpperCase()}</span>
                            <span>{page.pageNumber}.</span>
                          </div>
                          <div className="space-y-3.5">
                            {page.elements.map((el, idx) => {
                              if (el.type === 'heading') {
                                return (
                                  <p key={idx} className="font-bold uppercase tracking-wide text-[#F4F4F6] pt-2">
                                    {el.text}
                                  </p>
                                );
                              }
                              if (el.type === 'character') {
                                return (
                                  <p key={idx} className="pl-[28%] sm:pl-[34%] pt-2 font-bold uppercase text-[#F4F4F6]">
                                    {el.text}
                                  </p>
                                );
                              }
                              if (el.type === 'parenthetical') {
                                return (
                                  <p key={idx} className="pl-[22%] sm:pl-[28%] text-[#9A9AA6] italic">
                                    {el.text}
                                  </p>
                                );
                              }
                              if (el.type === 'dialogue') {
                                return (
                                  <p key={idx} className="mx-auto max-w-[80%] sm:max-w-[66%] text-[#E4E4EA]">
                                    {el.text}
                                  </p>
                                );
                              }
                              if (el.type === 'transition') {
                                return (
                                  <p key={idx} className="pt-3 text-right text-[12px] font-bold uppercase text-[#3B82F6]">
                                    {el.text}
                                  </p>
                                );
                              }
                              return <p key={idx}>{el.text}</p>;
                            })}
                          </div>
                        </div>
                      ))}

                      {/* Hard Preview Cutoff Banner */}
                      <div className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-[#3B82F6]/45 bg-[#3B82F6]/[0.07] p-8 text-center font-sans">
                        <Lock className="mb-2 h-6 w-6 text-[#3B82F6]" />
                        <p className="font-display text-base font-bold text-[#F4F4F6]">
                          Remaining {script.pageCount - script.previewPages.length} Pages Locked
                        </p>
                        <p className="mt-1 max-w-sm text-[12px] text-[#9A9AA6]">
                          License this script to download the clean unwatermarked PDF, Fountain
                          file, and signed rights certificate.
                        </p>
                      </div>
                    </div>
                  )}

                  {readerTab === 'characters' && (
                    <div className="space-y-4">
                      {script.characterBios.map((char) => (
                        <div
                          key={char.name}
                          className="rounded-[8px] border border-[#27272F] bg-[#141418] p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-script text-base font-bold text-[#F4F4F6]">
                              {char.name}
                            </h3>
                            <span className="rounded-full bg-[#3B82F6]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#3B82F6]">
                              {char.role}
                            </span>
                          </div>
                          <p className="mt-2 text-[13px] leading-relaxed text-[#C4C4CE]">
                            {char.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {readerTab === 'world' && (
                    <div className="space-y-5">
                      <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-5">
                        <h3 className="font-display text-base font-bold text-[#F4F4F6]">
                          World-Building & Visual Direction
                        </h3>
                        <p className="mt-2.5 text-[14px] leading-relaxed text-[#C4C4CE]">
                          {script.worldBuilding}
                        </p>
                      </div>
                      <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-5">
                        <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-[#F4F4F6]">
                          <Paperclip className="h-4 w-4 text-[#10B981]" />
                          Attached Production Assets
                        </h3>
                        <ul className="mt-3 space-y-2">
                          {script.attachments.map((att) => (
                            <li
                              key={att}
                              className="flex items-center gap-2 text-[13px] text-[#C4C4CE]"
                            >
                              <Check className="h-3.5 w-3.5 text-[#10B981]" />
                              {att}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (35% Sticky License Box) */}
          <aside className="lg:w-[35%] lg:min-w-[350px]">
            <div className="lg:sticky lg:top-24 space-y-4">
              <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-5 shadow-xl space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[#F4F4F6]">
                    License This Script
                  </h2>
                  <FileText className="h-5 w-5 text-[#3B82F6]" />
                </div>

                {/* Toggle Options */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setLicenseTier('non-exclusive')}
                    className={`w-full rounded-[8px] border p-4 text-left transition-all ${
                      licenseTier === 'non-exclusive'
                        ? 'border-[#3B82F6] bg-[#3B82F6]/10'
                        : 'border-[#27272F] bg-[#0A0A0C] hover:border-[#3A3A46]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-[14px] font-semibold text-[#F4F4F6]">
                        Non-Exclusive License
                      </span>
                      <span className="font-mono text-[15px] font-bold text-[#F4F4F6]">
                        ${script.nonExclusivePrice}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[#9A9AA6]">
                      Lower cost. Multiple AI animators can adapt this screenplay independently.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => !script.exclusiveSold && setLicenseTier('exclusive')}
                    disabled={script.exclusiveSold}
                    className={`w-full rounded-[8px] border p-4 text-left transition-all disabled:opacity-50 ${
                      licenseTier === 'exclusive'
                        ? 'border-[#3B82F6] bg-[#3B82F6]/10'
                        : 'border-[#27272F] bg-[#0A0A0C] hover:border-[#3A3A46]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-[14px] font-semibold text-[#F4F4F6]">
                        Exclusive Rights
                      </span>
                      <span className="font-mono text-[15px] font-bold text-[#3B82F6]">
                        ${script.exclusivePrice}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[#9A9AA6]">
                      Full adaptation rights transferred to you. Immediately removes listing from
                      marketplace.
                    </p>
                  </button>

                  {script.coRevenueShare && (
                    <button
                      type="button"
                      onClick={() => setLicenseTier('corev')}
                      className={`w-full rounded-[8px] border p-4 text-left transition-all ${
                        licenseTier === 'corev'
                          ? 'border-[#10B981] bg-[#10B981]/10'
                          : 'border-[#27272F] bg-[#0A0A0C] hover:border-[#3A3A46]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-display text-[14px] font-semibold text-[#10B981]">
                          <Sparkles className="h-3.5 w-3.5" />
                          Co-Revenue Share
                        </span>
                        <span className="font-mono text-[15px] font-bold text-[#10B981]">
                          $0 upfront
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] text-[#9A9AA6]">
                        Launch with zero upfront fee. Automatic{' '}
                        <span className="font-mono text-[#F4F4F6]">
                          {script.coRevenuePercent}%
                        </span>{' '}
                        revenue split sent to {writer.name} on Primax sales.
                      </p>
                    </button>
                  )}
                </div>

                {/* Plain-English Summary */}
                <div className="rounded-[8px] border border-[#27272F] bg-[#0A0A0C]/70 p-4 space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
                    Plain-English Rights Summary
                  </p>
                  <ul className="space-y-1.5 text-[12px] text-[#C4C4CE]">
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                      Full unwatermarked PDF + Fountain screenplay download
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                      Commercial streaming & festival submission rights
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                      Signed License Certificate stored in your Library
                    </li>
                    {licenseTier === 'exclusive' && (
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
                        Listing permanently retired from Primax Marketplace
                      </li>
                    )}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className={`flex h-12 w-full items-center justify-center gap-2 rounded-[6px] font-display text-[14px] font-semibold text-white transition-all hover:brightness-110 ${
                    licensed ? 'bg-[#10B981]' : 'bg-[#3B82F6] shadow-[0_6px_22px_rgba(59,130,246,0.35)]'
                  }`}
                >
                  {licensed
                    ? 'Already Licensed · Download PDF'
                    : licenseTier === 'corev'
                      ? `Claim Co-Rev License (${script.coRevenuePercent}% split)`
                      : `License Script — $${selectedPrice}`}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar displaying Price + License Script */}
      <div className="fixed bottom-[60px] left-0 right-0 z-40 flex items-center justify-between gap-4 border-t border-[#27272F] bg-[#0A0A0C]/95 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div>
          <p className="font-mono text-[10px] uppercase text-[#9A9AA6]">
            {licenseTier === 'exclusive'
              ? 'Exclusive Rights'
              : licenseTier === 'corev'
                ? 'Co-Revenue Share'
                : 'Non-Exclusive'}
          </p>
          <p className="font-mono text-lg font-bold text-[#F4F4F6]">
            {licenseTier === 'corev' ? '$0 upfront' : `$${selectedPrice}`}
          </p>
        </div>
        <button
          type="button"
          onClick={handleCheckout}
          className="flex h-11 flex-1 max-w-[200px] items-center justify-center rounded-[6px] bg-[#3B82F6] font-display text-[14px] font-semibold text-white"
        >
          {licensed ? 'Licensed ✓' : 'License Script'}
        </button>
      </div>
    </div>
  );
};
