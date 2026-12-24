import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Check } from 'lucide-react';
import {
  CREATORS,
  DEFAULT_USER,
  FILMS as INITIAL_FILMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TRANSACTIONS,
  SCRIPTS as INITIAL_SCRIPTS,
  getCreatorById,
} from './data/mockData';
import {
  CheckoutItem,
  Film,
  GiftOrder,
  NotificationItem,
  ScreenId,
  ScriptItem,
  TransactionRecord,
  UserState,
} from './types';
import { resolveInitialSeasonTheme, SeasonTheme } from './config/season';
import { Navbar } from './components/Navbar';
import { CommandSearch } from './components/CommandSearch';
import { CheckoutModal } from './components/CheckoutModal';
import { GiftModal } from './components/GiftModal';
import type { PaymentResult } from './components/SolanaPayment';
import { useCurrency, useSolPriceUpdates } from './lib/currency';
import { Footer } from './components/Footer';
import { HomeScreen } from './screens/HomeScreen';
import { WatchScreen } from './screens/WatchScreen';
import { ScriptMarketplaceScreen } from './screens/ScriptMarketplaceScreen';
import { ScriptDetailScreen } from './screens/ScriptDetailScreen';
import { CreatorsDirectoryScreen } from './screens/CreatorsDirectoryScreen';
import { CreatorProfileScreen } from './screens/CreatorProfileScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { UploadWizardScreen } from './screens/UploadWizardScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { AuthScreen } from './screens/AuthScreen';

export function App() {
  // Re-renders the app when the currency or SOL rate changes, so every price updates.
  useCurrency();
  useSolPriceUpdates();
  const [seasonTheme, setSeasonTheme] = useState<SeasonTheme>(() => resolveInitialSeasonTheme());
  const [screen, setScreen] = useState<ScreenId>('cinema');
  const [films, setFilms] = useState<Film[]>(INITIAL_FILMS);
  const [scripts, setScripts] = useState<ScriptItem[]>(INITIAL_SCRIPTS);
  const [activeFilmId, setActiveFilmId] = useState<string>(INITIAL_FILMS[0].id);
  const [activeScriptId, setActiveScriptId] = useState<string>(INITIAL_SCRIPTS[0].id);
  const [activeCreatorId, setActiveCreatorId] = useState<string>(CREATORS[0].id);
  const [toolFilter, setToolFilter] = useState<string | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null);
  const [giftFilm, setGiftFilm] = useState<Film | null>(null);
  const [giftOrders, setGiftOrders] = useState<GiftOrder[]>([]);
  const [bundleEarnings, setBundleEarnings] = useState<number>(0);
  const [user, setUser] = useState<UserState>(DEFAULT_USER);

  const toggleSeasonTheme = () => {
    setSeasonTheme((prev) => {
      const next = prev === 'christmas' ? 'standard' : 'christmas';
      showToast(
        next === 'christmas' ? 'Christmas Special Overlay Active' : 'Reverted to Standard Theme'
      );
      return next;
    });
  };

  // Interactive user ownership & social state
  const [savedFilmIds, setSavedFilmIds] = useState<string[]>(['neon-courier', 'zero-g-archive']);
  const [unlockedFilmIds, setUnlockedFilmIds] = useState<string[]>(['sunken-choir', 'vermilion-dome']);
  const [owned4kIds, setOwned4kIds] = useState<string[]>([]);
  const [ownedPackIds, setOwnedPackIds] = useState<string[]>(['sunken-choir']);
  const [licensedScriptIds, setLicensedScriptIds] = useState<string[]>(['halo-nine-script']);
  const [followedCreatorIds, setFollowedCreatorIds] = useState<string[]>(['elena-rostova']);

  const [transactions, setTransactions] = useState<TransactionRecord[]>(INITIAL_TRANSACTIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  // Global Cmd+K / Ctrl+K shortcut for Command Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Scroll to top when screen changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [screen, activeFilmId, activeScriptId, activeCreatorId]);

  const navigate = (
    next: ScreenId,
    opts?: { creatorId?: string; filmId?: string; scriptId?: string; toolFilter?: string | null }
  ) => {
    if (opts?.creatorId) setActiveCreatorId(opts.creatorId);
    if (opts?.filmId) setActiveFilmId(opts.filmId);
    if (opts?.scriptId) setActiveScriptId(opts.scriptId);
    if (opts && 'toolFilter' in opts) setToolFilter(opts.toolFilter ?? null);
    setScreen(next);
  };

  const toggleSaveFilm = (filmId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSavedFilmIds((prev) => {
      const exists = prev.includes(filmId);
      showToast(exists ? 'Removed from Watchlist' : 'Saved to Watchlist');
      return exists ? prev.filter((id) => id !== filmId) : [...prev, filmId];
    });
  };

  const toggleFollowCreator = (creatorId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setFollowedCreatorIds((prev) => {
      const exists = prev.includes(creatorId);
      const name = getCreatorById(creatorId).name;
      showToast(exists ? `Unfollowed ${name}` : `Following ${name}`);
      return exists ? prev.filter((id) => id !== creatorId) : [...prev, creatorId];
    });
  };

  const handleCheckoutComplete = (item: CheckoutItem, payment: PaymentResult | null) => {
    if (item.type === 'film-rent') {
      setUnlockedFilmIds((prev) => Array.from(new Set([...prev, item.id])));
    } else if (item.type === 'film-4k') {
      setUnlockedFilmIds((prev) => Array.from(new Set([...prev, item.id])));
      setOwned4kIds((prev) => Array.from(new Set([...prev, item.id])));
    } else if (item.type === 'film-pack') {
      setOwnedPackIds((prev) => Array.from(new Set([...prev, item.id])));
    } else if (item.type === 'festive-bundle') {
      if (item.bundleFilmIds?.length) {
        setUnlockedFilmIds((prev) => Array.from(new Set([...prev, ...item.bundleFilmIds!])));
      }
      setBundleEarnings((prev) => prev + item.creatorNet);
    } else if (item.type === 'script-non-exclusive' || item.type === 'script-exclusive') {
      setLicensedScriptIds((prev) => Array.from(new Set([...prev, item.id])));
      if (item.type === 'script-exclusive') {
        setScripts((prev) =>
          prev.map((s) => (s.id === item.id ? { ...s, exclusiveSold: true } : s))
        );
      }
    }

    const newTx: TransactionRecord = {
      id: `TX-${Math.floor(9050 + Math.random() * 900)}`,
      date: 'Just now',
      item: item.title,
      type:
        item.type === 'film-rent'
          ? 'Film Unlock'
          : item.type === 'film-4k'
            ? '4K Download'
            : item.type === 'film-pack'
              ? 'Production Pack'
              : 'Script License',
      buyer: user.handle,
      gross: item.price,
      platformFee: item.platformFee,
      scriptwriterSplit: item.writerSplit ?? 0,
      scriptwriterName: item.writerName,
      net: item.creatorNet,
      status: 'Completed',
    };
    setTransactions((prev) => [newTx, ...prev]);

    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        title: payment ? `Order Complete (${payment.currency})` : 'Order Complete',
        body: `${item.title} added to your Library.`,
        time: 'now',
        read: false,
        kind: item.type.startsWith('script') ? 'script' : 'sale',
      },
      ...prev,
    ]);
  };

  const handleAddComment = (filmId: string, text: string) => {
    setFilms((prev) =>
      prev.map((f) =>
        f.id === filmId
          ? {
              ...f,
              comments: [
                {
                  id: `c-${Date.now()}`,
                  author: user.name,
                  handle: user.handle,
                  avatar: user.avatar,
                  timeAgo: 'Just now',
                  text,
                  likes: 1,
                },
                ...f.comments,
              ],
            }
          : f
      )
    );
    showToast('Screening note posted');
  };

  const handlePublishFilm = (newFilm: Film) => {
    setFilms((prev) => [newFilm, ...prev]);
    setUnlockedFilmIds((prev) => [...prev, newFilm.id]);
    showToast(`${newFilm.title} is now live on Primax Cinema!`);
    navigate('watch', { filmId: newFilm.id });
  };

  const handleCompleteGift = (order: GiftOrder) => {
    setGiftOrders((prev) => [order, ...prev]);
    const platformFee = +(order.amount * 0.15).toFixed(2);
    const creatorNet = +(order.amount - platformFee).toFixed(2);
    setTransactions((prev) => [
      {
        id: order.id,
        date: 'Just now',
        item: `${order.filmTitle} — Gift Ticket`,
        type: 'Film Unlock',
        buyer: order.recipientEmail,
        gross: order.amount,
        platformFee,
        scriptwriterSplit: 0,
        net: creatorNet,
        status: 'Completed',
      },
      ...prev,
    ]);
    setNotifications((prev) => [
      {
        id: `n-gift-${Date.now()}`,
        title: `Gift Ticket Scheduled (${order.deliveryDate})`,
        body: `${order.filmTitle} gifted to ${order.recipientEmail} · Code: ${order.redeemCode}`,
        time: 'now',
        read: false,
        kind: 'sale',
      },
      ...prev,
    ]);
    showToast(`Gift ticket created for ${order.recipientEmail}`);
  };

  const activeFilm = films.find((f) => f.id === activeFilmId) ?? films[0];
  const activeScript = scripts.find((s) => s.id === activeScriptId) ?? scripts[0];
  const activeCreator = CREATORS.find((c) => c.id === activeCreatorId) ?? CREATORS[0];

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-background text-foreground">
      {screen !== 'auth' && (
        <Navbar
          seasonTheme={seasonTheme}
          onToggleSeasonTheme={toggleSeasonTheme}
          activeScreen={screen}
          onNavigate={navigate}
          onOpenSearch={() => setSearchOpen(true)}
          user={user}
          onSignOut={() => setUser((u) => ({ ...u, signedIn: false }))}
          notifications={notifications}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
        />
      )}

      <main>
        <motion.div
          key={`${screen}-${screen === 'watch' ? activeFilmId : screen === 'script-detail' ? activeScriptId : screen === 'creator-profile' ? activeCreatorId : ''}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
        >
        {screen === 'cinema' && (
          <HomeScreen
            seasonTheme={seasonTheme}
            films={films}
            scripts={scripts}
            savedFilmIds={savedFilmIds}
            unlockedFilmIds={unlockedFilmIds}
            toolFilter={toolFilter}
            onClearToolFilter={() => setToolFilter(null)}
            onSelectFilm={(id) => navigate('watch', { filmId: id })}
            onSelectScript={(id) => navigate('script-detail', { scriptId: id })}
            onToggleSave={toggleSaveFilm}
            onOpenScriptsMarketplace={() => navigate('scripts')}
            onOpenGiftModal={setGiftFilm}
            onOpenCheckout={setCheckoutItem}
          />
        )}

        {screen === 'watch' && (
          <WatchScreen
            seasonTheme={seasonTheme}
            film={activeFilm}
            unlocked={unlockedFilmIds.includes(activeFilm.id)}
            owned4k={owned4kIds.includes(activeFilm.id)}
            ownedPack={ownedPackIds.includes(activeFilm.id)}
            saved={savedFilmIds.includes(activeFilm.id)}
            followedCreator={followedCreatorIds.includes(activeFilm.creatorId)}
            onToggleSave={(id) => toggleSaveFilm(id)}
            onToggleFollow={(id) => toggleFollowCreator(id)}
            onOpenCheckout={setCheckoutItem}
            onOpenGiftModal={setGiftFilm}
            onClickTool={(tool) => navigate('cinema', { toolFilter: tool })}
            onOpenCreator={(id) => navigate('creator-profile', { creatorId: id })}
            onOpenScript={(id) => navigate('script-detail', { scriptId: id })}
            onAddComment={handleAddComment}
          />
        )}

        {screen === 'scripts' && (
          <ScriptMarketplaceScreen
            seasonTheme={seasonTheme}
            scripts={scripts}
            onSelectScript={(id) => navigate('script-detail', { scriptId: id })}
          />
        )}

        {screen === 'script-detail' && (
          <ScriptDetailScreen
            script={activeScript}
            user={user}
            licensed={licensedScriptIds.includes(activeScript.id)}
            onBack={() => navigate('scripts')}
            onOpenCreator={(id) => navigate('creator-profile', { creatorId: id })}
            onOpenCheckout={setCheckoutItem}
          />
        )}

        {screen === 'creators' && (
          <CreatorsDirectoryScreen
            creators={CREATORS}
            films={films}
            scripts={scripts}
            followedCreatorIds={followedCreatorIds}
            onSelectCreator={(id) => navigate('creator-profile', { creatorId: id })}
            onToggleFollow={toggleFollowCreator}
          />
        )}

        {screen === 'creator-profile' && (
          <CreatorProfileScreen
            creator={activeCreator}
            films={films}
            scripts={scripts}
            savedFilmIds={savedFilmIds}
            unlockedFilmIds={unlockedFilmIds}
            followed={followedCreatorIds.includes(activeCreator.id)}
            onToggleFollow={(id) => toggleFollowCreator(id)}
            onToggleSave={toggleSaveFilm}
            onSelectFilm={(id) => navigate('watch', { filmId: id })}
            onSelectScript={(id) => navigate('script-detail', { scriptId: id })}
          />
        )}

        {screen === 'dashboard' && (
          <DashboardScreen
            seasonTheme={seasonTheme}
            onToggleSeasonTheme={toggleSeasonTheme}
            films={films}
            scripts={scripts}
            transactions={transactions}
            giftOrders={giftOrders}
            bundleEarnings={bundleEarnings}
            onLaunchWizard={() => navigate('wizard')}
            onSelectFilm={(id) => navigate('watch', { filmId: id })}
            onSelectScript={(id) => navigate('script-detail', { scriptId: id })}
          />
        )}

        {screen === 'wizard' && (
          <UploadWizardScreen
            seasonTheme={seasonTheme}
            scripts={scripts}
            onPublishFilm={handlePublishFilm}
            onCancel={() => navigate('cinema')}
          />
        )}

        {screen === 'library' && (
          <LibraryScreen
            films={films}
            scripts={scripts}
            user={user}
            unlockedFilmIds={unlockedFilmIds}
            ownedPackIds={ownedPackIds}
            licensedScriptIds={licensedScriptIds}
            savedFilmIds={savedFilmIds}
            onSelectFilm={(id) => navigate('watch', { filmId: id })}
            onSelectScript={(id) => navigate('script-detail', { scriptId: id })}
            onToggleSave={(id) => toggleSaveFilm(id)}
          />
        )}

        {screen === 'auth' && (
          <AuthScreen
            onAuthComplete={(goal, email) => {
              setUser((u) => ({ ...u, signedIn: true, onboardingGoal: goal, email }));
              showToast(`Welcome to Primax · Mode: ${goal}`);
              if (goal === 'Sell Scripts') navigate('scripts');
              else if (goal === 'Launch AI Movies') navigate('dashboard');
              else navigate('cinema');
            }}
            onCancel={() => {
              setUser((u) => ({ ...u, signedIn: true }));
              navigate('cinema');
            }}
          />
        )}
        </motion.div>
      </main>

      {!['auth', 'wizard', 'dashboard'].includes(screen) && <Footer onNavigate={navigate} />}

      {/* Global Command Search (Cmd+K) */}
      <CommandSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        films={films}
        scripts={scripts}
        creators={CREATORS}
        onSelectFilm={(id) => navigate('watch', { filmId: id })}
        onSelectScript={(id) => navigate('script-detail', { scriptId: id })}
        onSelectCreator={(id) => navigate('creator-profile', { creatorId: id })}
        onSelectTool={(tool) => navigate('cinema', { toolFilter: tool })}
      />

      {/* Global Checkout Modal / Mobile Bottom Sheet */}
      <CheckoutModal
        item={checkoutItem}
        onClose={() => setCheckoutItem(null)}
        onComplete={handleCheckoutComplete}
        onAfterWatch={(id) => navigate('watch', { filmId: id })}
        onAfterDownloadScript={() => navigate('library')}
      />

      {/* Christmas Special Gift Modal / Sheet */}
      <GiftModal
        film={giftFilm}
        onClose={() => setGiftFilm(null)}
        onCompleteGift={handleCompleteGift}
      />

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-[150] flex justify-center px-4 lg:bottom-8">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="flex items-center gap-2.5 rounded-lg border bg-popover px-4 py-3 text-sm font-medium shadow-xl shadow-black/50"
            >
              <Check className="size-4 text-primary" />
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
    </MotionConfig>
  );
}

export default App;
