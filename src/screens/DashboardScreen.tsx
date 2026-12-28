import { lazy, Suspense, useMemo, useState } from 'react';
import {
  BarChart3,
  FileText,
  Film as FilmIcon,
  LayoutDashboard,
  Menu,
  Rocket,
  UserPen,
  Wallet,
} from 'lucide-react';
import { FadeUp } from '@/components/motion/FadeUp';
import { PosterImage } from '@/components/PosterCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { EditWorkDialog, type Work } from '@/components/studio/EditWorkDialog';
import { cn, money, priceLabel } from '@/lib/utils';
import { api, type DashboardData } from '@/lib/api';
import type { Film, GiftOrder, PublishStatus, ScriptItem, UserState } from '@/types';

const RevenueChart = lazy(() => import('@/components/RevenueChart'));

interface DashboardScreenProps {
  films: Film[];
  scripts: ScriptItem[];
  dashboard: DashboardData;
  gifts: GiftOrder[];
  user: UserState;
  onLaunchFilm: () => void;
  onLaunchScript: (draftId?: string) => void;
  onEditProfile: () => void;
  onSelectFilm: (filmId: string) => void;
  onSelectScript: (scriptId: string) => void;
  onFilmChanged: (film: Film) => void;
  onScriptChanged: (script: ScriptItem) => void;
  onNotify: (message: string, failed?: boolean) => void;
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
  onLaunchFilm,
  onLaunchScript,
  onEditProfile,
  onSelectFilm,
  onSelectScript,
  onFilmChanged,
  onScriptChanged,
  onNotify,
}: DashboardScreenProps) {
  const [section, setSection] = useState<DashSection>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Work | null>(null);
  const [changing, setChanging] = useState<string | null>(null);

  const setVisible = async (work: Work, visible: boolean) => {
    setChanging(work.item.id);
    const change = { status: visible ? 'published' : 'archived' } as const;
    try {
      if (work.kind === 'film') onFilmChanged(await api.updateFilm(work.item.id, change));
      else onScriptChanged(await api.updateScript(work.item.id, change));
      onNotify(visible ? `${work.item.title} is live again.` : `${work.item.title} is hidden. Buyers keep their access.`);
    } catch (reason) {
      onNotify(reason instanceof Error ? reason.message : 'That change could not be saved.', true);
    } finally {
      setChanging(null);
    }
  };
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
      <button
        type="button"
        onClick={onEditProfile}
        className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <UserPen className="size-4" />
        Edit Profile
      </button>
    </nav>
  );

  return (
    <div className="container-page grid gap-12 pt-24 pb-28 lg:grid-cols-[200px_minmax(0,1fr)] lg:pt-32 lg:pb-20">
      <aside className="hidden lg:block">
        <div className="sticky top-28">
          <p className="px-3 text-sm font-semibold text-primary">Creator Launchpad</p>
          <p className="mb-5 px-3 text-xl font-bold tracking-tight">Studio Console</p>
          {nav}
          <Button variant="secondary" className="mt-6 w-full" onClick={section === 'scripts' ? () => onLaunchScript() : onLaunchFilm}>
            <Rocket /> {section === 'scripts' ? 'Launch Script' : 'New Release'}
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
          <Button onClick={section === 'scripts' ? () => onLaunchScript() : onLaunchFilm}>
            <Rocket /> {section === 'scripts' ? 'Launch Script' : 'Launch Film'}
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
                    <Suspense fallback={<Skeleton className="size-full" />}>
                      <RevenueChart data={chartData} />
                    </Suspense>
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
                  <WorkRow
                    key={film.id}
                    work={{ kind: 'film', item: film }}
                    note={`${film.genre} · ${film.runtime}`}
                    price={priceLabel(film.price)}
                    busy={changing === film.id}
                    media={<span className="h-20 w-14 shrink-0 overflow-hidden rounded-md bg-secondary"><PosterImage film={film} /></span>}
                    onOpen={() => onSelectFilm(film.id)}
                    onEdit={setEditing}
                    onSetVisible={setVisible}
                  />
                ))}
              </ul>
            ) : <p className="text-muted-foreground">You have not launched a film yet.</p>
          )}

          {section === 'scripts' && (
            scripts.length ? (
              <ul className="border-t">
                {scripts.map((script) => (
                  <WorkRow
                    key={script.id}
                    work={{ kind: 'script', item: script }}
                    note={`${script.genre} · ${script.format} · ${script.pageCount} pages`}
                    price={priceLabel(script.nonExclusivePrice)}
                    busy={changing === script.id}
                    onOpen={() => onSelectScript(script.id)}
                    onEdit={setEditing}
                    onSetVisible={setVisible}
                    onFinish={() => onLaunchScript(script.id)}
                  />
                ))}
              </ul>
            ) : <p className="text-muted-foreground">You have not launched a script yet.</p>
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

      {editing && (
        <EditWorkDialog
          key={editing.item.id}
          work={editing}
          onClose={() => setEditing(null)}
          onFilmSaved={(film) => {
            onFilmChanged(film);
            onNotify('Changes saved.');
          }}
          onScriptSaved={(script) => {
            onScriptChanged(script);
            onNotify('Changes saved.');
          }}
        />
      )}

      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogContent side="left" title="Launchpad">
          <div className="px-4">{nav}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const STATUS: Record<PublishStatus, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  live: { label: 'Live', variant: 'secondary' },
  hidden: { label: 'Hidden', variant: 'outline' },
  draft: { label: 'Draft', variant: 'outline' },
};

function WorkRow({
  work,
  note,
  price,
  media,
  busy,
  onOpen,
  onEdit,
  onSetVisible,
  onFinish,
}: {
  work: Work;
  note: string;
  price: string;
  media?: React.ReactNode;
  busy: boolean;
  onOpen: () => void;
  onEdit: (work: Work) => void;
  onSetVisible: (work: Work, visible: boolean) => void;
  onFinish?: () => void;
}) {
  const status = work.item.status ?? 'live';
  const { title } = work.item;
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b py-4">
      {media}
      <div className="min-w-0 flex-1 basis-52">
        <div className="flex items-center gap-3">
          {status === 'live' ? (
            <button type="button" onClick={onOpen} className="min-w-0 truncate text-left text-lg font-semibold hover:text-primary">{title}</button>
          ) : (
            <span className="min-w-0 truncate text-lg font-semibold">{title}</span>
          )}
          <Badge variant={STATUS[status].variant}>{STATUS[status].label}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">{note}</p>
      </div>
      <span className="font-semibold">{price}</span>
      <div className="flex gap-2">
        {status === 'draft' && onFinish ? (
          <Button size="sm" onClick={onFinish}>Finish Launch</Button>
        ) : (
          <Button size="sm" variant="outline" aria-label={`Edit ${title}`} onClick={() => onEdit(work)}>Edit</Button>
        )}
        {status !== 'draft' && (
          <Button
            size="sm"
            variant="ghost"
            className="w-16"
            disabled={busy}
            aria-label={status === 'live' ? `Hide ${title}` : `Show ${title}`}
            onClick={() => onSetVisible(work, status !== 'live')}
          >
            {status === 'live' ? 'Hide' : 'Show'}
          </Button>
        )}
      </div>
    </li>
  );
}
