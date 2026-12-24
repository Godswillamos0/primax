import { useState } from 'react';
import { ArrowLeft, Check, Lock } from 'lucide-react';
import { FadeUp } from '@/components/motion/FadeUp';
import { TextReveal } from '@/components/motion/TextReveal';
import { PriceInTokens } from '@/components/PaymentMethod';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Tabs } from '@/components/ui/tabs';
import { getCreatorById } from '@/data/mockData';
import { moneyShort } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { CheckoutItem, ScriptItem, ScriptPreviewPage, UserState } from '@/types';

interface ScriptDetailScreenProps {
  script: ScriptItem;
  user: UserState;
  licensed: boolean;
  onBack: () => void;
  onOpenCreator: (creatorId: string) => void;
  onOpenCheckout: (item: CheckoutItem) => void;
}

export function ScriptDetailScreen({
  script,
  user,
  licensed,
  onBack,
  onOpenCreator,
  onOpenCheckout,
}: ScriptDetailScreenProps) {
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

  const tiers = [
    {
      id: 'non-exclusive' as const,
      title: 'Non-Exclusive License',
      price: moneyShort(script.nonExclusivePrice),
      note: 'Lower cost. Multiple AI animators can adapt this screenplay independently.',
    },
    {
      id: 'exclusive' as const,
      title: 'Exclusive Rights',
      price: script.exclusiveSold ? 'Sold' : moneyShort(script.exclusivePrice),
      note: 'Full adaptation rights transferred to you. Immediately removes listing from marketplace.',
      disabled: script.exclusiveSold,
    },
    ...(script.coRevenueShare
      ? [
          {
            id: 'corev' as const,
            title: 'Co-Revenue Share',
            price: '0 upfront',
            note: `Launch with zero upfront fee. Automatic ${script.coRevenuePercent}% revenue split sent to ${writer.name} on Primax sales.`,
          },
        ]
      : []),
  ];

  const alreadyOwned = licensed && licenseTier !== 'exclusive';
  const ctaLabel = alreadyOwned
    ? 'Already Licensed'
    : licenseTier === 'corev'
      ? `Claim Co-Rev License (${script.coRevenuePercent}% split)`
      : `License Script — ${moneyShort(selectedPrice)}`;

  return (
    <div className="container-page pt-24 pb-24 lg:pt-32 lg:pb-0">
      <Button variant="ghost" size="sm" className="-ml-3 text-muted-foreground" onClick={onBack}>
        <ArrowLeft /> Back to Script Marketplace
      </Button>

      <div className="mt-5 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
        <div className="min-w-0">
          <TextReveal
            as="h1"
            text={script.title}
            className="text-4xl leading-[1.05] font-bold tracking-[-0.03em] sm:text-6xl"
          />
          <FadeUp delay={0.2}>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-muted-foreground">
              <button
                type="button"
                onClick={() => onOpenCreator(writer.id)}
                className="flex items-center gap-2.5 rounded-md font-semibold text-foreground hover:text-primary"
              >
                <Avatar initials={writer.avatar} className="size-8 text-xs" />
                {writer.name}
              </button>
              <span>
                {script.genre} · {script.format}
              </span>
              <span>{script.pageCount} pages</span>
              <span>Updated {script.updatedAt}</span>
              <span>{script.licenseCount} adaptations</span>
              {script.productionReady && <Badge>Production Ready</Badge>}
              {script.coRevenueShare && <Badge>Co-Revenue Share ({script.coRevenuePercent}%)</Badge>}
            </div>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-foreground/85">{script.logline}</p>
          </FadeUp>

          <Tabs
            className="mt-10"
            value={readerTab}
            onValueChange={setReaderTab}
            items={[
              { value: 'pages', label: `Act I Preview (pp. 1–${script.previewPages.length})` },
              { value: 'characters', label: 'Character Bios' },
              { value: 'world', label: 'World-Building' },
            ]}
          />

          <FadeUp key={readerTab} className="pt-8">
            {readerTab === 'pages' && (
              <div className="space-y-6">
                {script.previewPages.map((page) => (
                  <ScreenplayPage key={page.pageNumber} page={page} watermark={watermarkText} />
                ))}
                <div className="flex flex-col items-center rounded-lg border border-dashed px-6 py-12 text-center">
                  <Lock className="size-5 text-primary" />
                  <p className="mt-3 text-lg font-semibold">
                    Remaining {script.pageCount - script.previewPages.length} Pages Locked
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    License this script to download the clean unwatermarked PDF, Fountain file, and signed rights certificate.
                  </p>
                </div>
              </div>
            )}

            {readerTab === 'characters' && (
              <dl className="border-t">
                {script.characterBios.map((c) => (
                  <div key={c.name} className="grid gap-2 border-b py-6 sm:grid-cols-[200px_1fr]">
                    <dt>
                      <span className="block text-lg font-semibold">{c.name}</span>
                      <span className="text-sm text-muted-foreground">{c.role}</span>
                    </dt>
                    <dd className="leading-relaxed text-foreground/85">{c.desc}</dd>
                  </div>
                ))}
              </dl>
            )}

            {readerTab === 'world' && (
              <div className="max-w-2xl">
                <h2 className="mb-2 font-semibold">World-Building & Visual Direction</h2>
                <p className="text-lg leading-relaxed text-foreground/85">{script.worldBuilding}</p>
                <h2 className="mt-9 font-semibold">Attached Production Assets</h2>
                <ul className="mt-3 space-y-2.5">
                  {script.attachments.map((a) => (
                    <li key={a} className="flex gap-3">
                      <Check className="mt-1 size-4 shrink-0 text-primary" />
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </FadeUp>
        </div>

        <aside>
          <Card className="p-5 lg:sticky lg:top-28 lg:p-6">
            <CardTitle>License This Script</CardTitle>
            <div role="radiogroup" aria-label="License" className="mt-5 space-y-2">
              {tiers.map((t) => {
                const selected = licenseTier === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={t.disabled}
                    onClick={() => setLicenseTier(t.id)}
                    className={cn(
                      'w-full rounded-lg border p-4 text-left transition-colors disabled:opacity-50',
                      selected ? 'border-primary' : 'hover:border-foreground/40'
                    )}
                  >
                    <span className="flex items-center gap-3 font-semibold">
                      <span
                        className={cn(
                          'size-4 rounded-full border-2',
                          selected ? 'border-[5px] border-primary' : 'border-input'
                        )}
                      />
                      <span className="flex-1">{t.title}</span>
                      {t.price}
                    </span>
                    <span className="mt-1 block pl-7 text-sm text-muted-foreground">{t.note}</span>
                  </button>
                );
              })}
            </div>
            {selectedPrice > 0 && !alreadyOwned && <PriceInTokens usd={selectedPrice} className="mt-5" />}
            <Button size="lg" variant={alreadyOwned ? 'secondary' : 'default'} className="mt-5 w-full" disabled={alreadyOwned} onClick={handleCheckout}>
              {alreadyOwned && <Check />}
              {ctaLabel}
            </Button>
            <h3 className="mt-6 text-sm font-semibold">Plain-English Rights Summary</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
              {[
                'Full unwatermarked PDF + Fountain screenplay download',
                'Commercial streaming & festival submission rights',
                'Signed License Certificate stored in your Library',
                ...(licenseTier === 'exclusive' ? ['Listing permanently retired from Primax Marketplace'] : []),
              ].map((line) => (
                <li key={line} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-foreground" />
                  {line}
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-16 z-40 flex items-center justify-between gap-4 border-t bg-background px-4 py-3 lg:hidden">
        <span>
          <span className="block text-sm text-muted-foreground">
            {tiers.find((t) => t.id === licenseTier)?.title}
          </span>
          <span className="block font-bold">{tiers.find((t) => t.id === licenseTier)?.price}</span>
        </span>
        <Button variant={alreadyOwned ? 'secondary' : 'default'} disabled={alreadyOwned} onClick={handleCheckout}>{ctaLabel}</Button>
      </div>
    </div>
  );
}

/** Screenplay pages are printed on white paper, so they are white here too. */
function ScreenplayPage({ page, watermark }: { page: ScriptPreviewPage; watermark: string }) {
  return (
    <div className="relative overflow-hidden rounded-sm bg-white px-6 py-10 font-script text-sm leading-relaxed text-neutral-900 select-none sm:px-16 sm:py-14 sm:text-base">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-around overflow-hidden">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="-rotate-12 text-center text-lg whitespace-pre text-neutral-900/[0.09] sm:text-2xl"
          >
            {watermark}
          </span>
        ))}
      </div>
      <p className="text-right text-neutral-500">{page.pageNumber}.</p>
      <div className="mt-4 space-y-4">
        {page.elements.map((el, i) => (
          <p
            key={i}
            className={cn(
              el.type === 'heading' && 'pt-2 font-bold uppercase',
              el.type === 'character' && 'pt-2 pl-[36%] uppercase',
              el.type === 'parenthetical' && '-mt-4! pl-[28%]',
              el.type === 'dialogue' && '-mt-4! mx-auto max-w-[80%] sm:max-w-[62%]',
              el.type === 'transition' && 'text-right uppercase'
            )}
          >
            {el.text}
          </p>
        ))}
      </div>
    </div>
  );
}
