import React, { useState } from 'react';
import {
  LayoutDashboard,
  Film as FilmIcon,
  FileText,
  BarChart3,
  Wallet,
  Settings,
  Menu,
  X,
  Plus,
  TrendingUp,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
  Gift,
  Layers,
  Snowflake,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { REVENUE_DATA_30D, REVENUE_DATA_90D } from '../data/mockData';
import { SeasonTheme } from '../config/season';
import { Film, GiftOrder, ScriptItem, TransactionRecord } from '../types';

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

const NAV_ITEMS: Array<{ id: DashSection; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'films', label: 'My Films', icon: <FilmIcon className="h-4 w-4" /> },
  { id: 'scripts', label: 'My Scripts', icon: <FileText className="h-4 w-4" /> },
  { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'payouts', label: 'Payouts & Wallet', icon: <Wallet className="h-4 w-4" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
];

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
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
}) => {
  const isChristmas = seasonTheme === 'christmas';
  const [section, setSection] = useState<DashSection>('overview');
  const [range, setRange] = useState<'30d' | '90d'>('30d');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedTxId, setExpandedTxId] = useState<string | null>(transactions[0]?.id ?? null);
  const [withdrawnToast, setWithdrawnToast] = useState(false);

  const giftedRevenue = 418.0 + giftOrders.reduce((s, g) => s + g.amount, 0);
  const totalBundleRevenue = 682.4 + bundleEarnings;
  const totalRevenue = transactions.reduce((sum, t) => sum + t.net, 0) + 12480;
  const chartData = range === '30d' ? REVENUE_DATA_30D : REVENUE_DATA_90D;

  const SidebarNav = (
    <nav className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const active = section === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setSection(item.id);
              setDrawerOpen(false);
            }}
            className={`flex w-full items-center gap-3 rounded-[6px] px-3 py-2.5 text-[13px] font-medium transition-colors ${
              active
                ? 'bg-[#1E1E24] text-[#F4F4F6] border-l-2 border-[#FF4D00]'
                : 'text-[#9A9AA6] hover:bg-[#1E1E24]/60 hover:text-[#F4F4F6]'
            }`}
          >
            <span className={active ? 'text-[#FF4D00]' : ''}>{item.icon}</span>
            {item.label}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#0A0A0C] pb-24 pt-16 lg:pb-16">
      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop Left Sidebar Navigation */}
        <aside className="hidden lg:flex w-[240px] shrink-0 flex-col border-r border-[#27272F] bg-[#0A0A0C] px-4 py-8 min-h-[calc(100vh-64px)] sticky top-16 self-start">
          <div className="mb-6 px-3">
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#FF4D00]">
              Creator Launchpad
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-[#F4F4F6]">Studio Console</h2>
          </div>
          {SidebarNav}
          <button
            type="button"
            onClick={onLaunchWizard}
            className="mt-8 flex h-10 w-full items-center justify-center gap-2 rounded-[6px] bg-[#FF4D00] font-display text-[13px] font-semibold text-white hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            New Release
          </button>
        </aside>

        {/* Main Workspace */}
        <div className="min-w-0 flex-1 px-4 py-6 lg:px-8 lg:py-8 space-y-7">
          {/* Mobile Header with Hamburger Drawer Toggle */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#27272F] bg-[#141418] text-[#F4F4F6] lg:hidden"
                aria-label="Open dashboard menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <h1 className="font-display text-2xl lg:text-3xl font-bold text-[#F4F4F6] capitalize">
                  {section === 'payouts' ? 'Payouts & Wallet' : section === 'overview' ? 'Creator Overview' : section.replace('-', ' ')}
                </h1>
                <p className="text-[12px] lg:text-[13px] text-[#9A9AA6]">
                  Live sales, split breakdowns, and launch management
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLaunchWizard}
              className="hidden sm:flex h-10 items-center gap-2 rounded-[6px] bg-[#FF4D00] px-4 font-display text-[13px] font-semibold text-white hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              Launch Film / Script
            </button>
          </div>

          {/* 4 Crisp KPI Cards — Desktop 4-col, Mobile 2x2 grid */}
          {section === 'overview' && (
            <>
              {/* Christmas Special Festive Promo Banner */}
              {isChristmas && (
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-[8px] border border-[#D4AF37]/40 bg-gradient-to-r from-[#D4AF37]/12 via-[#12151B] to-[#E11D48]/10 p-4 lg:p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/20 text-[#D4AF37]">
                      <Snowflake className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#D4AF37]">
                        Christmas Special · Live Festive Earnings
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#D4D4DC]">
                        Real-time revenue from gifted film tickets and 30%-off holiday bundles.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="rounded-[6px] border border-[#D4AF37]/35 bg-[#090B0E] px-3.5 py-2">
                      <span className="flex items-center gap-1.5 font-mono text-[10px] text-[#9A9AA6]">
                        <Gift className="h-3 w-3 text-[#D4AF37]" />
                        Gifted Unlocks ({42 + giftOrders.length})
                      </span>
                      <p className="font-mono text-base font-bold text-[#D4AF37]">
                        ${giftedRevenue.toFixed(2)}
                      </p>
                    </div>
                    <div className="rounded-[6px] border border-[#E11D48]/35 bg-[#090B0E] px-3.5 py-2">
                      <span className="flex items-center gap-1.5 font-mono text-[10px] text-[#9A9AA6]">
                        <Layers className="h-3 w-3 text-[#E11D48]" />
                        Holiday Bundles
                      </span>
                      <p className="font-mono text-base font-bold text-[#E11D48]">
                        ${totalBundleRevenue.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-4">
                {[
                  {
                    label: 'Total Revenue',
                    value: `$${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                    delta: '+24.6%',
                    accent: '#10B981',
                  },
                  {
                    label: 'Film Unlocks',
                    value: '1,842',
                    delta: '+18.2%',
                    accent: '#FF4D00',
                  },
                  {
                    label: 'Script Licenses',
                    value: '41',
                    delta: '+31.0%',
                    accent: '#3B82F6',
                  },
                  {
                    label: 'Available Balance',
                    value: '$2,418.90',
                    delta: 'Instant Payout',
                    accent: '#10B981',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-[8px] border border-[#27272F] bg-[#141418] p-4 lg:p-5"
                  >
                    <p className="text-[11px] lg:text-[12px] font-medium text-[#9A9AA6]">
                      {kpi.label}
                    </p>
                    <p className="mt-2 font-mono text-xl lg:text-2xl font-semibold text-[#F4F4F6]">
                      {kpi.value}
                    </p>
                    <p
                      className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] lg:text-[11px]"
                      style={{ color: kpi.accent }}
                    >
                      <TrendingUp className="h-3 w-3" />
                      {kpi.delta}
                    </p>
                  </div>
                ))}
              </div>

              {/* Clean Line Chart (30 / 90 days toggle) */}
              <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-4 lg:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base lg:text-lg font-bold text-[#F4F4F6]">
                      Net Revenue Performance
                    </h2>
                    <p className="text-[12px] text-[#9A9AA6]">
                      After platform fees and automated scriptwriter splits
                    </p>
                  </div>
                  <div className="flex rounded-[6px] border border-[#27272F] bg-[#0A0A0C] p-1">
                    {(['30d', '90d'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRange(r)}
                        className={`rounded-[4px] px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                          range === r
                            ? 'bg-[#1E1E24] text-[#F4F4F6]'
                            : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
                        }`}
                      >
                        {r === '30d' ? '30 Days' : '90 Days'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid stroke="#27272F" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="day"
                        stroke="#9A9AA6"
                        tick={{ fill: '#9A9AA6', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="#9A9AA6"
                        tick={{ fill: '#9A9AA6', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `$${v}`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0A0A0C',
                          borderColor: '#27272F',
                          borderRadius: '8px',
                          fontFamily: 'JetBrains Mono',
                          fontSize: '12px',
                        }}
                        labelStyle={{ color: '#9A9AA6' }}
                        itemStyle={{ color: '#FF4D00' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke={isChristmas ? '#E11D48' : '#FF4D00'}
                        strokeWidth={2.5}
                        dot={{ r: 3.5, fill: '#0A0A0C', stroke: isChristmas ? '#E11D48' : '#FF4D00', strokeWidth: 2 }}
                        activeDot={{ r: 6, fill: isChristmas ? '#E11D48' : '#FF4D00' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Example Highlighted Split Breakdown Callout */}
              <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-4 lg:p-5">
                <p className="mb-3 font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
                  Transparent Revenue Split Breakdown (Live Example)
                </p>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono text-[12px] sm:text-[13px]">
                  <span className="rounded-[6px] border border-[#27272F] bg-[#0A0A0C] px-3 py-1.5 text-[#F4F4F6]">
                    Gross Sale: <strong>$10.00</strong>
                  </span>
                  <span className="text-[#9A9AA6]">→</span>
                  <span className="rounded-[6px] border border-[#27272F] bg-[#0A0A0C] px-3 py-1.5 text-[#9A9AA6]">
                    Platform Fee: <strong className="text-[#F4F4F6]">$1.50</strong>
                  </span>
                  <span className="text-[#9A9AA6]">→</span>
                  <span className="rounded-[6px] border border-[#3B82F6]/35 bg-[#3B82F6]/10 px-3 py-1.5 text-[#3B82F6]">
                    Scriptwriter Split: <strong>$2.00</strong>
                  </span>
                  <span className="text-[#9A9AA6]">→</span>
                  <span className="rounded-[6px] border border-[#10B981]/40 bg-[#10B981]/10 px-3 py-1.5 text-[#10B981]">
                    Your Net: <strong>$6.50</strong>
                  </span>
                </div>
              </div>

              {/* Live Recent Transactions Table */}
              <div className="overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418]">
                <div className="flex items-center justify-between border-b border-[#27272F] px-5 py-4">
                  <h2 className="font-display text-base font-bold text-[#F4F4F6]">
                    Recent Transactions
                  </h2>
                  <span className="font-mono text-[11px] text-[#10B981]">● LIVE LEDGER</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-[13px]">
                    <thead className="border-b border-[#27272F] bg-[#0A0A0C]/60 font-mono text-[10px] uppercase tracking-wider text-[#9A9AA6]">
                      <tr>
                        <th className="px-5 py-3">Item</th>
                        <th className="px-4 py-3">Buyer</th>
                        <th className="px-4 py-3 text-right">Gross</th>
                        <th className="px-4 py-3 text-right">Fee / Split</th>
                        <th className="px-4 py-3 text-right">Your Net</th>
                        <th className="px-5 py-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272F]/70">
                      {transactions.map((tx) => {
                        const isExpanded = expandedTxId === tx.id;
                        return (
                          <React.Fragment key={tx.id}>
                            <tr
                              onClick={() => setExpandedTxId(isExpanded ? null : tx.id)}
                              className="cursor-pointer transition-colors hover:bg-[#1E1E24]"
                            >
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-2">
                                  {isExpanded ? (
                                    <ChevronUp className="h-3.5 w-3.5 text-[#9A9AA6]" />
                                  ) : (
                                    <ChevronDown className="h-3.5 w-3.5 text-[#9A9AA6]" />
                                  )}
                                  <div>
                                    <p className="font-medium text-[#F4F4F6]">{tx.item}</p>
                                    <p className="font-mono text-[10px] text-[#9A9AA6]">
                                      {tx.id} · {tx.date}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 font-mono text-[12px] text-[#9A9AA6]">
                                {tx.buyer}
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono text-[#F4F4F6]">
                                ${tx.gross.toFixed(2)}
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono text-[#9A9AA6]">
                                -${(tx.platformFee + tx.scriptwriterSplit).toFixed(2)}
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#10B981]">
                                ${tx.net.toFixed(2)}
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] ${
                                    tx.status === 'Completed'
                                      ? 'bg-[#10B981]/15 text-[#10B981]'
                                      : 'bg-[#FF4D00]/15 text-[#FF4D00]'
                                  }`}
                                >
                                  {tx.status === 'Completed' ? (
                                    <CheckCircle2 className="h-3 w-3" />
                                  ) : (
                                    <Clock className="h-3 w-3" />
                                  )}
                                  {tx.status}
                                </span>
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr className="bg-[#0A0A0C]/70">
                                <td colSpan={6} className="px-8 py-3 font-mono text-[11px] text-[#9A9AA6]">
                                  <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                                    <span>
                                      Gross: <strong className="text-[#F4F4F6]">${tx.gross.toFixed(2)}</strong>
                                    </span>
                                    <span>
                                      Platform Fee (15%): <strong className="text-[#F4F4F6]">${tx.platformFee.toFixed(2)}</strong>
                                    </span>
                                    <span>
                                      Scriptwriter Split{' '}
                                      {tx.scriptwriterName ? `(${tx.scriptwriterName})` : ''}:{' '}
                                      <strong className="text-[#3B82F6]">
                                        ${tx.scriptwriterSplit.toFixed(2)}
                                      </strong>
                                    </span>
                                    <span>
                                      Your Net Payout:{' '}
                                      <strong className="text-[#10B981]">${tx.net.toFixed(2)}</strong>
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {section === 'films' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {films.slice(0, 6).map((f) => (
                <div
                  key={f.id}
                  onClick={() => onSelectFilm(f.id)}
                  className="cursor-pointer overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418] hover:border-[#FF4D00]/60 transition-colors"
                >
                  <img src={f.thumbnail} alt={f.title} className="aspect-video w-full object-cover" />
                  <div className="p-4 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-[15px] font-bold text-[#F4F4F6]">
                        {f.title}
                      </h3>
                      <p className="font-mono text-[11px] text-[#9A9AA6]">
                        {f.views.toLocaleString()} views · {f.price === 0 ? 'FREE' : `$${f.price.toFixed(2)}`}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#10B981]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#10B981]">
                      LIVE
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === 'scripts' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {scripts.slice(0, 4).map((s) => (
                <div
                  key={s.id}
                  onClick={() => onSelectScript(s.id)}
                  className="cursor-pointer rounded-[8px] border border-[#27272F] bg-[#141418] p-5 hover:border-[#3B82F6]/60 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#3B82F6]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#3B82F6]">
                      {s.format} · {s.pageCount} pp
                    </span>
                    <span className="font-mono text-[11px] text-[#10B981]">
                      {s.licenseCount} LICENSES
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-[#F4F4F6]">{s.title}</h3>
                  <p className="mt-1.5 text-[13px] text-[#9A9AA6] line-clamp-2">{s.logline}</p>
                </div>
              ))}
            </div>
          )}

          {section === 'analytics' && (
            <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#F4F4F6]">Audience Retention & Conversion</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Trailer → Unlock Rate', val: '11.4%', sub: '+2.3% vs category' },
                  { label: 'Avg. Watch Completion', val: '82.1%', sub: 'Glass Horizon top' },
                  { label: 'Pack Attach Rate', val: '28.5%', sub: 'Strong creator ROI' },
                ].map((m) => (
                  <div key={m.label} className="rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-4">
                    <p className="text-[12px] text-[#9A9AA6]">{m.label}</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-[#F4F4F6]">{m.val}</p>
                    <p className="mt-1 font-mono text-[10px] text-[#10B981]">{m.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'payouts' && (
            <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] uppercase text-[#9A9AA6]">Available for Withdrawal</p>
                  <p className="mt-1 font-mono text-4xl font-bold text-[#10B981]">$2,418.90</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawnToast(true);
                    setTimeout(() => setWithdrawnToast(false), 3000);
                  }}
                  className="flex h-11 items-center gap-2 rounded-[6px] bg-[#10B981] px-5 font-display text-[14px] font-semibold text-[#0A0A0C] hover:brightness-110"
                >
                  <ArrowUpRight className="h-4 w-4" />
                  Withdraw to Bank / $PRIMAX
                </button>
              </div>
              {withdrawnToast && (
                <div className="rounded-[6px] border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-3 text-[13px] text-[#10B981]">
                  Payout request queued — funds settle in &lt; 2 minutes via $PRIMAX or 1–2 business days via Stripe.
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div className="rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-4">
                  <p className="font-mono text-[10px] uppercase text-[#9A9AA6]">Primary Payout Rail</p>
                  <p className="mt-1 text-[14px] font-semibold text-[#F4F4F6]">Stripe Connect · USD Bank •••• 8821</p>
                </div>
                <div className="rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-4">
                  <p className="font-mono text-[10px] uppercase text-[#9A9AA6]">Instant Token Rail</p>
                  <p className="mt-1 font-mono text-[13px] text-[#F4F4F6]">$PRIMAX Token · 7xKp...9vRm</p>
                </div>
              </div>
            </div>
          )}

          {section === 'settings' && (
            <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-6 space-y-4 max-w-2xl">
              <h2 className="font-display text-lg font-bold text-[#F4F4F6]">Studio Settings</h2>
              <div className="space-y-3">
                <label className="block space-y-1.5">
                  <span className="text-[12px] text-[#9A9AA6]">Studio Display Name</span>
                  <input
                    defaultValue="Elena Rostova Studio"
                    className="h-11 w-full rounded-[8px] border border-[#27272F] bg-[#0A0A0C] px-3.5 text-[14px] text-[#F4F4F6] focus:border-[#FF4D00] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-[12px] text-[#9A9AA6]">Default Revenue Split Visibility</span>
                  <select className="h-11 w-full rounded-[8px] border border-[#27272F] bg-[#0A0A0C] px-3.5 text-[14px] text-[#F4F4F6] focus:border-[#FF4D00] focus:outline-none">
                    <option>Show transparent splits on watch page</option>
                    <option>Show splits in dashboard ledger only</option>
                  </select>
                </label>

                <div className="mt-4 flex items-center justify-between gap-4 rounded-[8px] border border-[#27272F] bg-[#0A0A0C] p-4">
                  <div>
                    <p className="font-display text-[14px] font-semibold text-[#F4F4F6]">
                      Seasonal Theme Overlay Flag
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[#9A9AA6]">
                      NEXT_PUBLIC_SEASON_THEME={seasonTheme}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleSeasonTheme}
                    className={`rounded-[6px] px-3.5 py-2 font-mono text-[11px] font-semibold transition-colors ${
                      isChristmas
                        ? 'bg-[#D4AF37] text-[#090B0E]'
                        : 'bg-[#FF4D00] text-white'
                    }`}
                  >
                    {isChristmas ? 'Revert to Standard' : 'Enable Christmas'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-Out Hamburger Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[90] flex bg-black/75 backdrop-blur-sm lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="h-full w-64 border-r border-[#27272F] bg-[#0A0A0C] p-5 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-base font-bold text-[#F4F4F6]">Launchpad</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#9A9AA6] hover:bg-[#141418]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {SidebarNav}
          </div>
        </div>
      )}
    </div>
  );
};
