import { useMemo, useState } from 'react';
import {
  BarChart3,
  FileText,
  Film as FilmIcon,
  LayoutDashboard,
  Menu,
  Rocket,
  Wallet,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FadeUp } from '@/components/motion/FadeUp';
import { PosterImage } from '@/components/PosterCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { cn, money, priceLabel } from '@/lib/utils';
import type { DashboardData } from '@/lib/api';
import type { Film, GiftOrder, ScriptItem, UserState } from '@/types';

interface DashboardScreenProps {
  films: Film[];
  scripts: ScriptItem[];
  dashboard: DashboardData;
  gifts: GiftOrder[];
  user: UserState;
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
  { id: 'payouts', label: 'Payouts', icon: Wallet },
];

export function DashboardScreen({
  films,
  scripts,
  dashboard,
  gifts,
  user,
  onLaunchWizard,
  onSelectFilm,
  onSelectScript,
}: DashboardScreenProps) {
  const [section, setSection] = useState<DashSection>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const chartData = useMemo(
    () =>
      dashboard.transactions
        .slice()
        .reverse()
        .map((transaction) => ({ day: transaction.date || 'Settled', revenue: transaction.net })),
    [dashboard.transactions]
  );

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
              {section === 'overview' ? 'Creator Overview' : NAV.find((item) => item.id === section)?.label}
            </h1>
          </div>
          <Button className="hidden sm:inline-flex" onClick={onLaunchWizard}>
            <Rocket /> Launch Film
          </Button>
        </div>
        <p className="mt-2 text-muted-foreground">Account data from the Primax API · {user.handle}</p>

        <FadeUp key={section} className="mt-8 space-y-6">
          {section === 'overview' && (
            <>
              <Card className="p-0">
                <dl className="grid grid-cols-2 lg:grid-cols-4">
                  {[
                    ['Revenue', money(dashboard.totalRevenue)],
                    ['Film Unlocks', String(dashboard.filmUnlocks)],
                    ['Script Licenses', String(dashboard.scriptLicenses)],
                    ['Available Balance', money(dashboard.availableBalance)],
                  ].map(([label, value], index) => (
                    <div
                      key={label}
                      className={cn(
                        'p-5 lg:p-6',
                        index % 2 === 1 && 'border-l',
                        index > 1 && 'border-t lg:border-t-0',
                        index === 2 && 'lg:border-l'
                      )}
                    >
                      <dt className="text-sm text-muted-foreground">{label}</dt>
                      <dd className="mt-1.5 text-xl font-bold tracking-tight sm:text-3xl">{value}</dd>
                    </div>
                  ))}
                </dl>
              </Card>

              <Card>
                <CardTitle>Recent Settled Revenue</CardTitle>
                <CardDescription>Based on the latest transactions returned for your account.</CardDescription>
                <div className="mt-6 h-72 w-full">
                  {chartData.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
                        <CartesianGrid stroke="var(--border)" vertical={false} />
                        <XAxis dataKey="day" tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} />
                        <Tooltip formatter={(value) => [money(Number(value)), 'net revenue']} />
                        <Area type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2} fill="var(--primary)" fillOpacity={0.08} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                      No settled revenue transactions yet.
                    </div>
                  )}
                </div>
              </Card>

              <Card className="overflow-hidden p-0">
                <div className="px-6 pt-6 pb-4"><CardTitle>Recent Transactions</CardTitle></div>
                {dashboard.transactions.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-sm tabular-nums">
                      <thead className="border-y text-left text-muted-foreground">
                        <tr className="[&>th]:px-6 [&>th]:py-3 [&>th]:font-medium">
                          <th>Item</th><th>Date</th><th className="text-right">Gross</th>
                          <th className="text-right">Platform Fee</th><th className="text-right">Your Net</th><th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboard.transactions.map((transaction) => (
                          <tr key={transaction.id} className="border-b [&>td]:px-6 [&>td]:py-4">
                            <td className="capitalize">{transaction.item}</td>
                            <td>{transaction.date || '—'}</td>
                            <td className="text-right">{money(transaction.gross)}</td>
                            <td className="text-right">{money(transaction.platformFee)}</td>
                            <td className="text-right font-semibold">{money(transaction.net)}</td>
                            <td><Badge variant={transaction.status === 'Completed' ? 'secondary' : 'outline'}>{transaction.status}</Badge></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="border-t px-6 py-8 text-sm text-muted-foreground">No settled transactions yet.</p>
                )}
              </Card>

              {gifts.length > 0 && (
                <Card>
                  <CardTitle>Gift Orders</CardTitle>
                  <ul className="mt-4 divide-y">
                    {gifts.map((gift) => (
                      <li key={gift.id} className="flex flex-wrap justify-between gap-3 py-3 text-sm">
                        <span>{gift.filmTitle} → {gift.recipientEmail}</span>
                        <Badge variant={gift.status === 'paid' || gift.status === 'redeemed' ? 'secondary' : 'outline'}>
                          {gift.status}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </>
          )}

          {section === 'films' && (
            films.length ? (
              <ul className="border-t">
                {films.map((film) => (
                  <li key={film.id} className="border-b">
                    <button type="button" onClick={() => onSelectFilm(film.id)} className="flex w-full items-center gap-5 py-4 text-left">
                      <span className="h-20 w-14 shrink-0 overflow-hidden rounded-md"><PosterImage film={film} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-lg font-semibold">{film.title}</span>
                        <span className="text-sm text-muted-foreground">{film.genre} · {film.runtime}</span>
                      </span>
                      <span className="font-semibold">{priceLabel(film.price)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-muted-foreground">No published films are linked to this account.</p>
          )}

          {section === 'scripts' && (
            scripts.length ? (
              <ul className="border-t">
                {scripts.map((script) => (
                  <li key={script.id} className="border-b">
                    <button type="button" onClick={() => onSelectScript(script.id)} className="flex w-full items-center justify-between gap-6 py-5 text-left">
                      <span className="min-w-0">
                        <span className="block text-lg font-semibold">{script.title}</span>
                        <span className="line-clamp-1 text-sm text-muted-foreground">{script.logline}</span>
                      </span>
                      <span className="shrink-0 text-sm">${script.nonExclusivePrice.toFixed(2)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-muted-foreground">No published scripts are linked to this account.</p>
          )}

          {section === 'analytics' && (
            <Card>
              <CardTitle>Analytics</CardTitle>
              <CardDescription className="mt-2">
                Audience retention and conversion metrics are not exposed by the backend API yet.
              </CardDescription>
            </Card>
          )}

          {section === 'payouts' && (
            <Card>
              <CardTitle>Payout balance</CardTitle>
              <p className="mt-3 text-4xl font-bold">{money(dashboard.availableBalance)}</p>
              <CardDescription className="mt-2">
                Payout requests are not available through the backend API yet.
              </CardDescription>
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
