import React, { useState } from 'react';
import {
  Search,
  Bell,
  Home,
  FileText,
  Plus,
  Bookmark,
  User,
  LayoutDashboard,
  LogOut,
  LogIn,
  ChevronDown,
  Sparkles,
  Check,
  Film as FilmIcon,
  Snowflake,
} from 'lucide-react';
import { SeasonTheme } from '../config/season';
import { NotificationItem, ScreenId, UserState } from '../types';

interface NavbarProps {
  seasonTheme: SeasonTheme;
  onToggleSeasonTheme: () => void;
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId, opts?: { creatorId?: string; toolFilter?: string | null }) => void;
  onOpenSearch: () => void;
  user: UserState;
  onSignOut: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
}

export const KinetikWordmark: React.FC<{ onClick?: () => void; className?: string }> = ({
  onClick,
  className = '',
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`group flex items-center gap-2.5 text-left focus:outline-none ${className}`}
    aria-label="Primax Home"
  >
    <span className="relative flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#FF4D00] shadow-[0_0_18px_rgba(255,77,0,0.45)] transition-transform duration-200 group-hover:scale-105">
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-[#0A0A0C]">
        <path d="M6 4h7.2c3.2 0 5.3 1.9 5.3 5s-2.1 5-5.3 5H9.4V20H6V4zm3.4 7h3.5c1.4 0 2.3-.7 2.3-2s-.9-2-2.3-2H9.4v4z" />
      </svg>
    </span>
    <span className="font-display text-[19px] font-bold tracking-[-0.03em] text-[#F4F4F6]">
      primax<span className="text-[#FF4D00]">.</span>
    </span>
  </button>
);

export const Navbar: React.FC<NavbarProps> = ({
  seasonTheme,
  onToggleSeasonTheme,
  activeScreen,
  onNavigate,
  onOpenSearch,
  user,
  onSignOut,
  notifications,
  onMarkAllRead,
}) => {
  const isChristmas = seasonTheme === 'christmas';
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const isCinema = activeScreen === 'cinema' || activeScreen === 'watch';
  const isScripts = activeScreen === 'scripts' || activeScreen === 'script-detail';
  const isCreators = activeScreen === 'creators' || activeScreen === 'creator-profile';

  return (
    <>
      {/* Desktop Header (>= 1024px) & Tablet Top Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 h-16 border-b border-[#27272F]/80 bg-[#0A0A0C]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 lg:px-8">
          {/* Left: Wordmark */}
          <KinetikWordmark onClick={() => onNavigate('cinema', { toolFilter: null })} />

          {/* Center: 3 primary tabs + inline Cmd+K search bar (Desktop) */}
          <div className="hidden lg:flex items-center gap-6">
            <nav className="flex items-center gap-1 rounded-[8px] border border-[#27272F]/70 bg-[#141418]/70 p-1">
              <button
                type="button"
                onClick={() => onNavigate('cinema', { toolFilter: null })}
                className={`relative rounded-[6px] px-4 py-1.5 text-[13px] font-medium transition-all ${
                  isCinema
                    ? 'bg-[#1E1E24] text-[#F4F4F6] shadow-sm'
                    : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
                }`}
              >
                Cinema
                {isCinema && (
                  <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-[#FF4D00]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('scripts')}
                className={`relative rounded-[6px] px-4 py-1.5 text-[13px] font-medium transition-all ${
                  isScripts
                    ? 'bg-[#1E1E24] text-[#F4F4F6] shadow-sm'
                    : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
                }`}
              >
                Scripts
                {isScripts && (
                  <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-[#3B82F6]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('creators')}
                className={`relative rounded-[6px] px-4 py-1.5 text-[13px] font-medium transition-all ${
                  isCreators
                    ? 'bg-[#1E1E24] text-[#F4F4F6] shadow-sm'
                    : 'text-[#9A9AA6] hover:text-[#F4F4F6]'
                }`}
              >
                Creators
                {isCreators && (
                  <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-[#FF4D00]" />
                )}
              </button>
            </nav>

            <button
              type="button"
              onClick={onOpenSearch}
              className="flex h-9 w-[240px] xl:w-[290px] items-center justify-between rounded-[8px] border border-[#27272F] bg-[#141418] px-3 text-[13px] text-[#9A9AA6] transition-colors hover:border-[#3A3A46] hover:bg-[#1E1E24]"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span>Search films, scripts, AI tools…</span>
              </span>
              <kbd className="rounded bg-[#0A0A0C] border border-[#27272F] px-1.5 py-0.5 font-mono text-[10px] text-[#9A9AA6]">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right: Desktop controls */}
          <div className="hidden lg:flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleSeasonTheme}
              title="Toggle Christmas Special overlay (NEXT_PUBLIC_SEASON_THEME)"
              className={`flex h-9 items-center gap-1.5 rounded-full border px-3 font-mono text-[11px] font-semibold transition-all ${
                isChristmas
                  ? 'border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#D4AF37] hover:bg-[#D4AF37]/20'
                  : 'border-[#27272F] bg-[#141418] text-[#9A9AA6] hover:text-[#F4F4F6]'
              }`}
            >
              <Snowflake className="h-3.5 w-3.5" />
              <span>{isChristmas ? 'Christmas Special' : 'Standard Theme'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('wizard')}
              className="flex h-9 items-center gap-1.5 rounded-[6px] border border-[#27272F] bg-transparent px-3.5 text-[13px] font-medium text-[#F4F4F6] transition-all hover:border-[#FF4D00]/70 hover:bg-[#FF4D00]/10 hover:text-[#FF4D00]"
            >
              <Plus className="h-3.5 w-3.5" />
              Launch a Project
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setMenuOpen(false);
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-[6px] border border-transparent text-[#9A9AA6] transition-colors hover:border-[#27272F] hover:bg-[#141418] hover:text-[#F4F4F6]"
                aria-label="Notifications"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#FF4D00] ring-2 ring-[#0A0A0C]" />
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="animate-modal absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418] shadow-2xl">
                    <div className="flex items-center justify-between border-b border-[#27272F] px-4 py-3">
                      <span className="font-display text-sm font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllRead}
                          className="text-[11px] font-medium text-[#FF4D00] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#27272F]/70">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`px-4 py-3 transition-colors hover:bg-[#1E1E24] ${
                            !n.read ? 'bg-[#FF4D00]/[0.04]' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[13px] font-medium text-[#F4F4F6] flex items-center gap-1.5">
                              {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D00]" />}
                              {n.title}
                            </p>
                            <span className="shrink-0 font-mono text-[10px] text-[#9A9AA6]">
                              {n.time}
                            </span>
                          </div>
                          <p className="mt-1 text-[12px] leading-relaxed text-[#9A9AA6]">
                            {n.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User Avatar Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-[6px] border border-[#27272F] bg-[#141418] p-1 pr-2 transition-colors hover:bg-[#1E1E24]"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#FF4D00] to-[#3B82F6] font-mono text-[11px] font-semibold text-white">
                  {user.signedIn ? user.avatar : '?'}
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-[#9A9AA6]" />
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="animate-modal absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-[8px] border border-[#27272F] bg-[#141418] p-1.5 shadow-2xl">
                    {user.signedIn ? (
                      <>
                        <div className="border-b border-[#27272F] px-3 py-2.5 mb-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-[13px] font-semibold text-[#F4F4F6]">{user.name}</p>
                            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#10B981]/20 text-[#10B981]">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          </div>
                          <p className="font-mono text-[11px] text-[#9A9AA6]">{user.handle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onNavigate('library');
                            setMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] text-[#F4F4F6] hover:bg-[#1E1E24]"
                        >
                          <Bookmark className="h-4 w-4 text-[#9A9AA6]" />
                          Library & Purchases
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onNavigate('dashboard');
                            setMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] text-[#F4F4F6] hover:bg-[#1E1E24]"
                        >
                          <LayoutDashboard className="h-4 w-4 text-[#FF4D00]" />
                          Creator Launchpad
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onNavigate('creator-profile', { creatorId: 'elena-rostova' });
                            setMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] text-[#F4F4F6] hover:bg-[#1E1E24]"
                        >
                          <User className="h-4 w-4 text-[#9A9AA6]" />
                          Studio Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onNavigate('wizard');
                            setMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] text-[#F4F4F6] hover:bg-[#1E1E24]"
                        >
                          <Sparkles className="h-4 w-4 text-[#3B82F6]" />
                          Upload & Launch
                        </button>
                        <div className="my-1 border-t border-[#27272F]" />
                        <button
                          type="button"
                          onClick={() => {
                            onSignOut();
                            onNavigate('auth');
                            setMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] text-[#9A9AA6] hover:bg-[#1E1E24] hover:text-[#F4F4F6]"
                        >
                          <LogOut className="h-4 w-4" />
                          Auth / Onboarding View
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('auth');
                          setMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] text-[#FF4D00] hover:bg-[#1E1E24]"
                      >
                        <LogIn className="h-4 w-4" />
                        Sign In / Sign Up
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Mobile / Tablet Minimal Right Controls */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={onOpenSearch}
              className="flex h-9 w-9 items-center justify-center rounded-[6px] text-[#F4F4F6] hover:bg-[#141418]"
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate(user.signedIn ? 'dashboard' : 'auth')}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#FF4D00] to-[#3B82F6] font-mono text-[11px] font-semibold text-white"
              aria-label="Profile & Dashboard"
            >
              {user.signedIn ? user.avatar : 'IN'}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (60px height, 5 icons) */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-[60px] items-center justify-around border-t border-[#27272F] bg-[#0A0A0C]/95 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => onNavigate('cinema', { toolFilter: null })}
          className={`flex flex-1 flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium transition-colors ${
            isCinema ? 'text-[#FF4D00]' : 'text-[#9A9AA6]'
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('scripts')}
          className={`flex flex-1 flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium transition-colors ${
            isScripts ? 'text-[#3B82F6]' : 'text-[#9A9AA6]'
          }`}
        >
          <FileText className="h-5 w-5" />
          <span>Scripts</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('wizard')}
          className="flex flex-1 flex-col items-center justify-center"
          aria-label="Launch a Project"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FF4D00] text-white shadow-[0_0_16px_rgba(255,77,0,0.45)] active:scale-95 transition-transform">
            <Plus className="h-5 w-5 stroke-[2.5]" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('library')}
          className={`flex flex-1 flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium transition-colors ${
            activeScreen === 'library' ? 'text-[#FF4D00]' : 'text-[#9A9AA6]'
          }`}
        >
          <FilmIcon className="h-5 w-5" />
          <span>Library</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('creator-profile', { creatorId: 'elena-rostova' })}
          className={`flex flex-1 flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium transition-colors ${
            activeScreen === 'creator-profile' || activeScreen === 'creators' || activeScreen === 'dashboard'
              ? 'text-[#FF4D00]'
              : 'text-[#9A9AA6]'
          }`}
        >
          <User className="h-5 w-5" />
          <span>Profile</span>
        </button>
      </nav>
    </>
  );
};
