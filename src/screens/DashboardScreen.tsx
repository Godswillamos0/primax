import { Fragment, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  FileText,
  Film as FilmIcon,
  LayoutDashboard,
  Menu,
  Rocket,
  Settings,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FadeUp } from '@/components/motion/FadeUp';
import { PosterImage } from '@/components/PosterCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Input, NativeSelect } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import type { SeasonTheme } from '@/config/season';
import { REVENUE_DATA_30D, REVENUE_DATA_90D } from '@/data/mockData';
import { cn, money, priceLabel } from '@/lib/utils';
import type { Film, GiftOrder, ScriptItem, TransactionRecord } from '@/types';

interface DashboardScreenProps {
  seasonTheme: SeasonTheme;
  onToggleSeasonTheme: () => void;
  films: Film[];
  scripts: ScriptItem[];
  transactions: TransactionRecord[];
  giftOrders: GiftOrder[];
  bundleEarnings: number;
  onLaunchWizard: () => void;
  onSelectFilm: (filmId: string) => void;
  onSelectScript: (scriptId: string) => void;
}

type DashSection = 'overview' | 'films' | 'scripts' | 'analytics' | 'payouts' | 'settings';

const NAV: Array<{ id: DashSection; label: string; icon: typeof Wallet }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'films', label: 'My Films', icon: FilmIcon },
  { id: 'scripts', label: 'My Scripts', icon: FileText },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'payouts', label: 'Payouts & Wallet', icon: Wallet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function DashboardScreen({
  seasonTheme,
  onToggleSeasonTheme,
  films,
  scripts,
  transactions,
  giftOrders,
  bundleEarnings,
  onLaunchWizard,
  onSelectFilm,
  onSelectScript,
}: DashboardScreenProps) {
  const isChristmas = seasonTheme === 'christmas';
  const [section, setSection] = useState<DashSection>('overview');
  const [range, setRange] = useState<'30d' | '90d'>('30d');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);
  const [withdrawn, setWithdrawn] = useState(false);

  const giftedRevenue = 418 + giftOrders.reduce((s, g) => s + g.amount, 0);
  const bundleRevenue = 682.4 + bundleEarnings;
  const totalRevenue = transactions.reduce((sum, t) => sum + t.net, 0) + 12480;
  const chartData = range === '30d' ? REVENUE_DATA_30D : REVENUE_DATA_90D;

  const nav = (
    <nav aria-label="Dashboard" className="space-y-1">
      {NAV.map(({ id, label, icon: Icon }) => {
        const active = section === id;
        return (
          <button
            key={id}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => {
              setSection(id);
              setDrawerOpen(false);
            }}
            className={cn(
              'flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
              active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            <Icon className="size-4" />
            {label}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="container-page grid gap-12 pt-24 pb-28 lg:grid-cols-[200px_minmax(0,1fr)] lg:pt-32 lg:pb-20">
      <aside className="hidden lg:block">
        <div className="sticky top-28">
          <p className="px-3 text-sm font-semibold text-primary">Creator Launchpad</p>
          <p className="mb-5 px-3 text-xl font-bold tracking-tight">Studio Console</p>
          {nav}
          <Button variant="secondary" className="mt-6 w-full" onClick={onLaunchWizard}>
            <Rocket /> New Release
          </Button>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              aria-label="Open dashboard menu"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu />
            </Button>
            <h1 className="text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
              {section === 'overview' ? 'Creator Overview' : NAV.find((n) => n.id === section)!.label}
            </h1>
          </div>
          <Button className="hidden sm:inline-flex" onClick={onLaunchWizard}>
            <Rocket /> Launch Film / Script
          </Button>
        </div>

        <p className="mt-2 text-muted-foreground">Live sales, split breakdowns, and launch management</p>

        <FadeUp key={section} className="mt-8 space-y-6">
          {section === 'overview' && (
            <>
              <Card className="p-0">
                <dl className="grid grid-cols-2 lg:grid-cols-4">
                  {[
                    ['Total Revenue', `$${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, '+24.6%'],
                    ['Film Unlocks', '1,842', '+18.2%'],
                    ['Script Licenses', '41', '+31.0%'],
                    ['Available Balance', '$2,418.90', 'Instant Payout'],
                  ].map(([label, value, note], i) => (
                    <div
                      key={label}
                      className={cn('p-5 lg:p-6', i % 2 === 1 && 'border-l', i > 1 && 'border-t lg:border-t-0', i === 2 && 'lg:border-l')}
                    >
                      <dt className="text-sm text-muted-foreground">{label}</dt>
                      <dd className="mt-1.5 text-xl font-bold tracking-tight sm:text-3xl">{value}</dd>
                      <dd className="mt-1 text-xs text-muted-foreground sm:text-sm">{note}</dd>
                    </div>
                  ))}
                </dl>
              </Card>

              <Card>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <CardTitle>Net Revenue Performance</CardTitle>
                    <CardDescription>After platform fees and automated scriptwriter splits</CardDescription>
                  </div>
                  <div className="flex rounded-md bg-secondary p-1">
                    {(['30d', '90d'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        aria-pressed={range === r}
                        onClick={() => setRange(r)}
                        className={cn(
                          'relative h-8 rounded-sm px-3 text-sm font-medium transition-colors',
                          range === r ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {range === r && (
                          <motion.span layoutId="range" className="absolute inset-0 rounded-sm bg-input" transition={{ duration: 0.2 }} />
                        )}
                        <span className="relative">{r === '30d' ? '30 Days' : '90 Days'}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-6 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis
                        dataKey="day"
                        tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        tickMargin={10}
                        minTickGap={24}
                      />
                      <YAxis
                        tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `$${v}`}
                      />
                      <Tooltip
                        cursor={{ stroke: 'var(--muted-foreground)' }}
                        formatter={(v) => [`$${v}`, 'revenue']}
                        contentStyle={{
                          background: 'var(--popover)',
                          border: '1px solid var(--border)',
                          borderRadius: 8,
                          fontSize: 14,
                        }}
                        labelStyle={{ color: 'var(--muted-foreground)' }}
                        itemStyle={{ color: 'var(--foreground)' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="var(--primary)"
                        strokeWidth={2}
                        fill="var(--primary)"
                        fillOpacity={0.08}
                        activeDot={{ r: 5, fill: 'var(--primary)', stroke: 'var(--card)', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                {isChristmas && (
                  <div className="mt-6 border-t pt-5">
                  <p className="font-semibold">Christmas Special · Live Festive Earnings</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Real-time revenue from gifted film tickets and 30%-off holiday bundles.
                  </p>
                  <dl className="mt-4 grid grid-cols-2 gap-6 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Gifted Unlocks ({42 + giftOrders.length})</dt>
                      <dd className="mt-1 text-lg font-semibold">{money(giftedRevenue)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Holiday Bundles</dt>
                      <dd className="mt-1 text-lg font-semibold">{money(bundleRevenue)}</dd>
                    </div>
                  </dl>
                  </div>
                )}
              </Card>

              <Card>
                <CardTitle>Transparent Revenue Split Breakdown (Live Example)</CardTitle>
                <dl className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-4">
                  {[
                    ['Gross Sale', '$10.00'],
                    ['Platform Fee', '$1.50'],
                    ['Scriptwriter Split', '$2.00'],
                    ['Your Net', '$6.50'],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-sm text-muted-foreground">{k}</dt>
                      <dd className={cn('mt-1 text-2xl font-bold tracking-tight', k === 'Your Net' && 'text-primary')}>{v}</dd>
                    </div>
                  ))}
                </dl>
                <div aria-hidden="true" className="mt-5 flex h-2 gap-0.5 overflow-hidden rounded-full">
                  <span className="w-[15%] bg-input" />
                  <span className="w-[20%] bg-foreground" />
                  <span className="flex-1 bg-primary" />
                </div>
              </Card>

              <Card className="overflow-hidden p-0">
                <div className="flex items-center justify-between px-6 pt-6 pb-4">
                  <CardTitle>Recent Transactions</CardTitle>
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="size-2 rounded-full bg-primary" /> LIVE LEDGER
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-sm tabular-nums">
                    <thead className="border-y text-left text-muted-foreground">
                      <tr className="[&>th]:px-6 [&>th]:py-3 [&>th]:font-medium">
                        <th>Item</th>
                        <th>Buyer</th>
                        <th className="text-right">Gross</th>
                        <th className="text-right">Fee / Split</th>
                        <th className="text-right">Your Net</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((tx) => {
                        const open = expandedTxId === tx.id;
                        return (
                          <Fragment key={tx.id}>
                            <tr className="border-b transition-colors hover:bg-accent/50 [&>td]:px-6 [&>td]:py-4 [&>td]:whitespace-nowrap">
                              <td>
                                <button
                                  type="button"
                                  aria-expanded={open}
                                  onClick={() => setExpandedTxId(open ? null : tx.id)}
                                  className="flex items-center gap-2.5 rounded-sm text-left"
                                >
                                  <ChevronDown
                                    className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
                                  />
                                  <span>
                                    <span className="block font-medium">{tx.item}</span>
                                    <span className="block text-muted-foreground">
                                      {tx.id} · {tx.date}
                                    </span>
                                  </span>
                                </button>
                              </td>
                              <td className="text-muted-foreground">{tx.buyer}</td>
                              <td className="text-right">{money(tx.gross)}</td>
                              <td className="text-right text-muted-foreground">
                                -{money(tx.platformFee + tx.scriptwriterSplit)}
                              </td>
                              <td className="text-right font-semibold">{money(tx.net)}</td>
                              <td>
                                <Badge variant={tx.status === 'Completed' ? 'secondary' : 'outline'}>{tx.status}</Badge>
                              </td>
                            </tr>
                            {open && (
                              <tr className="border-b bg-background">
                                <td colSpan={6} className="px-6 py-4 pl-13 text-muted-foreground">
                                  <div className="flex flex-wrap gap-x-6 gap-y-1">
                                    <span>Gross: {money(tx.gross)}</span>
                                    <span>Platform Fee (15%): {money(tx.platformFee)}</span>
                                    <span>
                                      Scriptwriter Split {tx.scriptwriterName ? `(${tx.scriptwriterName})` : ''}:{' '}
                                      {money(tx.scriptwriterSplit)}
                                    </span>
                                    <span>
                                      Your Net Payout: <span className="font-semibold text-primary">{money(tx.net)}</span>
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}

          {section === 'films' && (
            <ul className="border-t">
              {films.slice(0, 6).map((f) => (
                <li key={f.id} className="border-b">
                  <button
                    type="button"
                    onClick={() => onSelectFilm(f.id)}
                    className="group flex w-full items-center gap-5 py-4 text-left -outline-offset-2"
                  >
                    <span className="h-20 w-14 shrink-0 overflow-hidden rounded-md">
                      <PosterImage film={f} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-semibold group-hover:text-primary">{f.title}</span>
                      <span className="text-sm text-muted-foreground">
                        {f.genre} · {f.runtime}
                      </span>
                    </span>
                    <span className="hidden text-sm text-muted-foreground sm:block">
                      {f.views.toLocaleString('en-US')} views
                    </span>
                    <span className="w-16 text-right font-semibold">{priceLabel(f.price)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {section === 'scripts' && (
            <ul className="border-t">
              {scripts.slice(0, 4).map((s) => (
                <li key={s.id} className="border-b">
                  <button
                    type="button"
                    onClick={() => onSelectScript(s.id)}
                    className="group flex w-full items-center justify-between gap-6 py-5 text-left -outline-offset-2"
                  >
                    <span className="min-w-0">
                      <span className="block text-lg font-semibold group-hover:text-primary">{s.title}</span>
                      <span className="line-clamp-1 text-sm text-muted-foreground">{s.logline}</span>
                    </span>
                    <span className="shrink-0 text-sm">{s.licenseCount} LICENSES</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {section === 'analytics' && (
            <Card className="p-0">
              <CardTitle className="border-b p-6">Audience Retention & Conversion</CardTitle>
              <dl className="divide-y sm:grid sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {[
                  ['Trailer → Unlock Rate', '11.4%', '+2.3% vs category'],
                  ['Avg. Watch Completion', '82.1%', 'Glass Horizon top'],
                  ['Pack Attach Rate', '28.5%', 'Strong creator ROI'],
                ].map(([label, value, note]) => (
                  <div key={label} className="p-6">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="mt-2 text-4xl font-bold tracking-tight">{value}</dd>
                    <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}

          {section === 'payouts' && (
            <Card>
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                  <p className="text-sm text-muted-foreground">Available for Withdrawal</p>
                  <p className="mt-1 text-5xl font-bold tracking-[-0.03em]">$2,418.90</p>
                </div>
                <Button size="lg" disabled={withdrawn} onClick={() => setWithdrawn(true)}>
                  {withdrawn ? <Check /> : <ArrowUpRight />}
                  {withdrawn ? 'Payout request queued' : 'Withdraw to Bank / $PRIMAX'}
                </Button>
              </div>
              {withdrawn && (
                <FadeUp>
                  <p role="status" className="mt-5 text-sm text-muted-foreground">
                    Payout request queued — funds settle in &lt; 2 minutes via $PRIMAX or 1–2 business days via Stripe.
                  </p>
                </FadeUp>
              )}
              <dl className="mt-8 border-t text-sm">
                {[
                  ['Primary Payout Rail', 'Stripe Connect · USD Bank •••• 8821'],
                  ['Instant Token Rail', '$PRIMAX Token · 7xKp...9vRm'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-6 border-b py-4 last:border-0 last:pb-0">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}

          {section === 'settings' && (
            <Card className="max-w-2xl space-y-6">
              <CardTitle>Studio Settings</CardTitle>
              <Field label="Studio Display Name">
                <Input defaultValue="Elena Rostova Studio" />
              </Field>
              <Field label="Default Revenue Split Visibility">
                <NativeSelect>
                  <option>Show transparent splits on watch page</option>
                  <option>Show splits in dashboard ledger only</option>
                </NativeSelect>
              </Field>
              <label className="flex cursor-pointer items-center justify-between gap-4 border-t pt-6">
                <span>
                  <span className="block text-sm font-medium">Seasonal Theme Overlay Flag</span>
                  <span className="block text-sm text-muted-foreground">
                    NEXT_PUBLIC_SEASON_THEME={seasonTheme}
                  </span>
                </span>
                <Switch checked={isChristmas} onCheckedChange={onToggleSeasonTheme} />
              </label>
            </Card>
          )}
        </FadeUp>
      </div>

      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogContent side="left" title="Launchpad">
          <div className="px-4">{nav}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
