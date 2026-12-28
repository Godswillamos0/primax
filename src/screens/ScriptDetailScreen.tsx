import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Lock } from 'lucide-react';
import { api } from '@/lib/api';
import { FadeUp } from '@/components/motion/FadeUp';
import { TextReveal } from '@/components/motion/TextReveal';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Tabs } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { CheckoutItem, ScriptItem } from '@/types';

interface ScriptDetailScreenProps {
  script: ScriptItem;
  licensed: boolean;
  onBack: () => void;
  onOpenCreator: (creatorId: string) => void;
  onOpenCheckout: (item: CheckoutItem) => void;
}

export function ScriptDetailScreen({
  script,
  licensed,
  onBack,
  onOpenCreator,
  onOpenCheckout,
}: ScriptDetailScreenProps) {
  const [licenseTier, setLicenseTier] = useState<'non-exclusive' | 'exclusive'>('non-exclusive');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setPreviewLoading(true);
    setPreviewError(null);
    setPreviewUrl(null);
    api.getScriptPreview(script.id).then((preview) => {
      if (active) setPreviewUrl(preview.preview_url);
    }).catch((reason: unknown) => {
      if (active) setPreviewError(reason instanceof Error ? reason.message : 'Script preview is unavailable.');
    }).finally(() => {
      if (active) setPreviewLoading(false);
    });
    return () => {
      active = false;
    };
  }, [script.id]);

  const tiers: Array<{
    id: 'non-exclusive' | 'exclusive';
    title: string;
    price: number;
    note: string;
    disabled?: boolean;
  }> = [
    {
      id: 'non-exclusive' as const,
      title: 'Non-Exclusive License',
      price: script.nonExclusivePrice,
      note: 'License this screenplay while it remains available to other creators.',
      disabled: script.exclusiveSold,
    },
    ...(script.exclusivePrice > 0
      ? [{
          id: 'exclusive' as const,
          title: 'Exclusive Rights',
          price: script.exclusivePrice,
          note: 'Exclusive adaptation rights. This listing is retired after payment.',
          disabled: script.exclusiveSold,
        }]
      : []),
  ];
  const selectedTier = tiers.find((tier) => tier.id === licenseTier) || tiers[0];
  const selectedPrice = selectedTier.price;
  const alreadyOwned = licensed;

  const handleCheckout = () => {
    onOpenCheckout({
      type: licenseTier === 'exclusive' ? 'script-exclusive' : 'script-non-exclusive',
      id: script.id,
      title: `${script.title} (${selectedTier.title})`,
      subtitle: `${script.format} · ${script.pageCount} pages`,
      price: selectedPrice,
    });
  };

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
                onClick={() => onOpenCreator(script.writerId)}
                className="flex items-center gap-2.5 rounded-md font-semibold text-foreground hover:text-primary"
              >
                <Avatar initials={script.writerName.slice(0, 2).toUpperCase()} className="size-8 text-xs" />
                {script.writerName}
              </button>
              <span>{script.genre} · {script.format}</span>
              <span>{script.pageCount} pages</span>
              {script.productionReady && <Badge>Production Ready</Badge>}
              {script.coRevenueShare && <Badge>Revenue Share Available</Badge>}
              {script.exclusiveSold && <Badge>Exclusive Rights Sold</Badge>}
            </div>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-foreground/85">{script.logline}</p>
          </FadeUp>

          <Tabs
            className="mt-10"
            value="preview"
            onValueChange={() => undefined}
            items={[{ value: 'preview', label: 'Watermarked Preview' }]}
          />
          <FadeUp className="pt-8">
            {previewLoading && <p className="text-muted-foreground">Loading script preview…</p>}
            {previewError && <p role="alert" className="text-sm text-destructive">{previewError}</p>}
            {previewUrl && (
              <iframe
                title={`Watermarked preview of ${script.title}`}
                src={previewUrl}
                className="h-[75vh] min-h-[520px] w-full rounded-sm border bg-white"
              />
            )}
            <div className="mt-6 flex items-start gap-3 rounded-lg border border-dashed p-5">
              <Lock className="mt-1 size-4 shrink-0 text-primary" />
              <div>
                <p className="font-semibold">Full screenplay access requires a license</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The API only provides a signed preview URL here. The licensed PDF is available through your Library after payment settlement.
                </p>
              </div>
            </div>
          </FadeUp>
        </div>

        <aside>
          <Card className="p-5 lg:sticky lg:top-28 lg:p-6">
            <CardTitle>License This Script</CardTitle>
            <div role="radiogroup" aria-label="License" className="mt-5 space-y-2">
              {tiers.map((tier) => {
                const selected = licenseTier === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={tier.disabled}
                    onClick={() => setLicenseTier(tier.id)}
                    className={cn(
                      'w-full rounded-lg border p-4 text-left transition-colors disabled:opacity-50',
                      selected ? 'border-primary' : 'hover:border-foreground/40'
                    )}
                  >
                    <span className="flex items-center gap-3 font-semibold">
                      <span className={cn('size-4 rounded-full border-2', selected ? 'border-[5px] border-primary' : 'border-input')} />
                      <span className="flex-1">{tier.title}</span>
                      ${tier.price.toFixed(2)}
                    </span>
                    <span className="mt-1 block pl-7 text-sm text-muted-foreground">{tier.note}</span>
                  </button>
                );
              })}
            </div>
            <Button
              size="lg"
              variant={alreadyOwned ? 'secondary' : 'default'}
              className="mt-5 w-full"
              disabled={alreadyOwned || Boolean(selectedTier.disabled)}
              onClick={handleCheckout}
            >
              {alreadyOwned && <Check />}
              {alreadyOwned ? 'Already Licensed' : `Create Checkout · $${selectedPrice.toFixed(2)}`}
            </Button>
            <p className="mt-4 text-sm text-muted-foreground">
              Payment remains pending until the configured provider sends a verified webhook.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
