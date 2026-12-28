import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Clapperboard,
  FileText,
  LayoutDashboard,
  Library,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Rocket,
  Search,
  Snowflake,
  User,
  Users,
} from 'lucide-react';
import { CurrencySelect } from '@/components/CurrencySelect';
import { Logo } from '@/components/Logo';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { SeasonTheme } from '@/config/season';
import { cn } from '@/lib/utils';
import type { NotificationItem, ScreenId, UserState } from '@/types';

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

const LINKS: Array<{ label: string; screen: ScreenId; match: ScreenId[]; icon: typeof User }> = [
  { label: 'Cinema', screen: 'cinema', match: ['cinema', 'watch'], icon: Clapperboard },
  { label: 'Scripts', screen: 'scripts', match: ['scripts', 'script-detail'], icon: FileText },
  { label: 'Creators', screen: 'creators', match: ['creators', 'creator-profile'], icon: Users },
  { label: 'Library', screen: 'library', match: ['library'], icon: Library },
];

export function Navbar({
  seasonTheme,
  onToggleSeasonTheme,
  activeScreen,
  onNavigate,
  onOpenSearch,
  user,
  onSignOut,
  notifications,
  onMarkAllRead,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;
  const go = (screen: ScreenId) => onNavigate(screen, screen === 'cinema' ? { toolFilter: null } : undefined);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const launchMenu = (
    <DropdownMenuContent className="w-56">
      <DropdownMenuItem onSelect={() => go('wizard')}>
        <Clapperboard /> Launch a Film
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => go('script-wizard')}>
        <FileText /> Launch a Script
      </DropdownMenuItem>
    </DropdownMenuContent>
  );

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300',
          scrolled || activeScreen !== 'cinema' ? 'border-border bg-background' : 'border-transparent bg-transparent'
        )}
      >
        <div className="container-page flex h-16 items-center justify-between gap-6 lg:h-20">
          <Logo onClick={() => go('cinema')} />

          <nav aria-label="Main" className="hidden items-center gap-10 lg:flex">
            {LINKS.map((link) => {
              const active = link.match.includes(activeScreen);
              return (
                <button
                  key={link.screen}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => go(link.screen)}
                  className={cn(
                    'relative flex h-10 items-center text-sm font-medium transition-colors hover:text-foreground',
                    active ? 'text-foreground' : 'text-foreground/65'
                  )}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId="nav-dot"
                      className="absolute -bottom-0.5 left-1/2 -ml-[3px] size-1.5 rounded-full bg-primary"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <Button variant="ghost" size="icon" aria-label="Search" title="Search (Ctrl K)" onClick={onOpenSearch}>
              <Search className="size-5" />
            </Button>

            <CurrencySelect />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={`Notifications, ${unread} unread`} className="relative">
                  <Bell className="size-5" />
                  {unread > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-primary" />}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-80">
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-sm font-semibold">Notifications</span>
                  {unread > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <DropdownMenuSeparator />
                <ul className="max-h-80 overflow-y-auto">
                  {notifications.map((n) => (
                    <li key={n.id} className="flex gap-3 px-3 py-3">
                      <span className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', n.read ? 'bg-input' : 'bg-primary')} />
                      <div>
                        <p className="text-sm font-medium">{n.title}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{n.time}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="mx-2 hidden lg:inline-flex">
                  <Plus />
                  Launch a Project
                </Button>
              </DropdownMenuTrigger>
              {launchMenu}
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger aria-label="Account menu" className="rounded-full">
                <Avatar initials={user.signedIn ? user.avatar : '?'} className="size-9 text-xs" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                {user.signedIn ? (
                  <>
                    <DropdownMenuLabel>
                      <span className="block text-sm font-semibold text-foreground">{user.name}</span>
                      {user.handle}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => go('dashboard')}>
                      <LayoutDashboard /> Creator Launchpad
                    </DropdownMenuItem>
                    {user.role !== 'viewer' && (
                      <DropdownMenuItem onSelect={() => onNavigate('creator-profile', { creatorId: user.id })}>
                        <User /> Studio Profile
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onSelect={() => go('profile-edit')}>
                      <Pencil /> Edit Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => go('library')}>
                      <Library /> Library & Purchases
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => go('wizard')}>
                      <Rocket /> Launch a Film
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => go('script-wizard')}>
                      <FileText /> Launch a Script
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={onToggleSeasonTheme}>
                      <Snowflake /> {seasonTheme === 'christmas' ? 'Christmas Special' : 'Standard Theme'}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={() => {
                        onSignOut();
                        go('auth');
                      }}
                    >
                      <LogOut /> Auth / Onboarding View
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem onSelect={() => go('auth')}>
                    <LogIn /> Sign In / Sign Up
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {!['wizard', 'script-wizard'].includes(activeScreen) && (
        <nav
          aria-label="Mobile"
          className="fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-5 items-center border-t bg-background lg:hidden"
        >
          {[LINKS[0], LINKS[1], null, LINKS[2], LINKS[3]].map((link) => {
            if (!link) {
              return (
                <DropdownMenu key="upload">
                  <DropdownMenuTrigger asChild>
                    <Button size="icon" aria-label="Launch a Project" className="mx-auto">
                      <Plus className="size-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  {launchMenu}
                </DropdownMenu>
              );
            }
            const active = link.match.includes(activeScreen);
            return (
              <button
                key={link.screen}
                type="button"
                onClick={() => go(link.screen)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-full flex-col items-center justify-center gap-1 text-xs font-medium',
                  active ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                <link.icon className="size-5" />
                {link.label === 'Cinema' ? 'Home' : link.label}
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
}
