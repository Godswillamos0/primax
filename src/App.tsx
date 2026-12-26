import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Check } from 'lucide-react';
import {
  api,
  type DashboardData,
  type GiftOrderDto,
} from './lib/api';
import type {
  CheckoutItem,
  Creator,
  Film,
  GiftOrder,
  NotificationItem,
  ScreenId,
  ScriptItem,
  UserState,
} from './types';
import { resolveInitialSeasonTheme, SeasonTheme } from './config/season';
import { Navbar } from './components/Navbar';
import { CommandSearch } from './components/CommandSearch';
import { CheckoutModal } from './components/CheckoutModal';
import { GiftModal } from './components/GiftModal';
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

const EMPTY_USER: UserState = {
  id: '',
  signedIn: false,
  name: '',
  handle: '',
  email: '',
  avatar: '?',
  onboardingGoal: 'Watch Films',
};

function messageFrom(reason: unknown) {
  return reason instanceof Error ? reason.message : 'Something went wrong while contacting Primax.';
}

function mapGiftOrder(order: GiftOrderDto): GiftOrder {
  return {
    id: order.id,
    filmId: order.film_id,
    filmTitle: order.film_title,
    recipientEmail: order.recipient_email,
    note: order.note,
    deliveryAt: order.delivery_at,
    status: order.status,
    checkoutUrl: order.checkout_url,
    redeemCode: order.redeem_code,
    createdAt: order.created_at,
  };
}

export function App() {
  useCurrency();
  useSolPriceUpdates();
  const [seasonTheme, setSeasonTheme] = useState<SeasonTheme>(() => resolveInitialSeasonTheme());
  const [screen, setScreen] = useState<ScreenId>('cinema');
  const [films, setFilms] = useState<Film[]>([]);
  const [scripts, setScripts] = useState<ScriptItem[]>([]);
  const [creators, setCreators] = useState<Creator[]>([]);
  const [activeFilmId, setActiveFilmId] = useState('');
  const [activeScriptId, setActiveScriptId] = useState('');
  const [activeCreatorId, setActiveCreatorId] = useState('');
  const [toolFilter, setToolFilter] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null);
  const [giftFilm, setGiftFilm] = useState<Film | null>(null);
  const [user, setUser] = useState<UserState>(EMPTY_USER);
  const [savedFilmIds, setSavedFilmIds] = useState<string[]>([]);
  const [unlockedFilmIds, setUnlockedFilmIds] = useState<string[]>([]);
  const [ownedPackIds, setOwnedPackIds] = useState<string[]>([]);
  const [licensedScriptIds, setLicensedScriptIds] = useState<string[]>([]);
  const [followedCreatorIds, setFollowedCreatorIds] = useState<string[]>([]);
  const [giftOrders, setGiftOrders] = useState<GiftOrder[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAccountData = useCallback(async () => {
    const [bookmarks, follows, library, userNotifications, userDashboard, gifts] = await Promise.all([
      api.getBookmarks(),
      api.getFollows(),
      api.getLibrary(),
      api.getNotifications(),
      api.getDashboard(),
      api.getGiftOrders(),
    ]);
    setSavedFilmIds(bookmarks);
    setFollowedCreatorIds(follows);
    setUnlockedFilmIds(library.unlockedFilmIds);
    setLicensedScriptIds(library.licensedScriptIds);
    setOwnedPackIds(library.productionPackIds);
    setNotifications(userNotifications);
    setDashboard(userDashboard);
    setGiftOrders(gifts);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [loadedFilms, loadedScripts, loadedCreators] = await Promise.all([
          api.getFilms(),
          api.getScripts(),
          api.getCreators(),
        ]);
        if (!active) return;
        setFilms(loadedFilms);
        setScripts(loadedScripts);
        setCreators(loadedCreators);
        setActiveFilmId(loadedFilms[0]?.id || '');
        setActiveScriptId(loadedScripts[0]?.id || '');
        setActiveCreatorId(loadedCreators[0]?.id || '');

        if (api.hasSession()) {
          const currentUser = await api.getCurrentUser();
          if (!active) return;
          setUser(currentUser);
          await refreshAccountData();
        }
      } catch (reason) {
        if (!active) return;
        if (api.hasSession()) api.logout();
        setUser(EMPTY_USER);
        setError(messageFrom(reason));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [refreshAccountData]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3200);
  };

  const toggleSeasonTheme = () => {
    setSeasonTheme((previous) => (previous === 'christmas' ? 'standard' : 'christmas'));
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((open) => !open);
      } else if (event.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [screen, activeFilmId, activeScriptId, activeCreatorId]);

  useEffect(() => {
    if (screen !== 'watch' || !activeFilmId) return;
    let active = true;
    api.getComments(activeFilmId).then((comments) => {
      if (active) {
        setFilms((current) =>
          current.map((film) => (film.id === activeFilmId ? { ...film, comments } : film))
        );
      }
    }).catch((reason: unknown) => {
      if (active) setError(messageFrom(reason));
    });
    return () => {
      active = false;
    };
  }, [screen, activeFilmId]);

  const navigate = (
    next: ScreenId,
    options?: { creatorId?: string; filmId?: string; scriptId?: string; toolFilter?: string | null }
  ) => {
    if (options?.creatorId) setActiveCreatorId(options.creatorId);
    if (options?.filmId) setActiveFilmId(options.filmId);
    if (options?.scriptId) setActiveScriptId(options.scriptId);
    if (options && 'toolFilter' in options) setToolFilter(options.toolFilter ?? null);
    setScreen(next);
  };

  const requireUser = () => {
    if (user.signedIn) return true;
    setScreen('auth');
    showToast('Sign in to continue.');
    return false;
  };

  const toggleSaveFilm = async (filmId: string, event?: React.MouseEvent) => {
    event?.stopPropagation();
    if (!requireUser()) return;
    const shouldSave = !savedFilmIds.includes(filmId);
    try {
      await api.setBookmarked(filmId, shouldSave);
      setSavedFilmIds((current) =>
        shouldSave ? [...new Set([...current, filmId])] : current.filter((id) => id !== filmId)
      );
    } catch (reason) {
      setError(messageFrom(reason));
    }
  };

  const toggleFollowCreator = async (creatorId: string, event?: React.MouseEvent) => {
    event?.stopPropagation();
    if (!requireUser()) return;
    const shouldFollow = !followedCreatorIds.includes(creatorId);
    try {
      await api.setFollowing(creatorId, shouldFollow);
      setFollowedCreatorIds((current) =>
        shouldFollow ? [...new Set([...current, creatorId])] : current.filter((id) => id !== creatorId)
      );
      const name = creators.find((creator) => creator.id === creatorId)?.name || 'Creator';
      showToast(shouldFollow ? `Following ${name}` : `Unfollowed ${name}`);
    } catch (reason) {
      setError(messageFrom(reason));
    }
  };

  const addComment = async (filmId: string, text: string) => {
    if (!requireUser()) return;
    try {
      const comment = await api.addComment(filmId, text);
      setFilms((current) =>
        current.map((film) =>
          film.id === filmId ? { ...film, comments: [comment, ...film.comments] } : film
        )
      );
      showToast('Screening note posted.');
    } catch (reason) {
      setError(messageFrom(reason));
    }
  };

  const createCheckout = async (item: CheckoutItem, method: 'card' | 'primax') => {
    if (!user.signedIn) throw new Error('Sign in before starting checkout.');
    const input = {
      item_type:
        item.type === 'film-pack'
          ? 'pack'
          : item.type === 'script-exclusive'
            ? 'script_exclusive'
            : item.type === 'script-non-exclusive'
              ? 'script_non_exclusive'
              : 'film',
      ...(item.type.startsWith('script') ? { script_id: item.id } : { film_id: item.id }),
      provider: method === 'primax' ? 'primax' : 'paystack',
      idempotency_key: crypto.randomUUID(),
    } as const;
    return api.createCheckout(input);
  };

  const createGift = async (input: {
    film_id: string;
    recipient_email: string;
    note: string;
    delivery_at: string | null;
    provider: 'paystack' | 'primax';
  }) => {
    if (!user.signedIn) throw new Error('Sign in before creating a gift order.');
    const order = mapGiftOrder(await api.createGift(input));
    setGiftOrders((current) => [order, ...current]);
    await refreshAccountData();
    return order;
  };

  const handleAuthentication = async (data: {
    mode: 'signup' | 'signin';
    goal: UserState['onboardingGoal'];
    email: string;
    password: string;
    username: string;
    displayName: string;
  }) => {
    const authenticated =
      data.mode === 'signup'
        ? await api.register({
            email: data.email,
            username: data.username,
            display_name: data.displayName,
            password: data.password,
            role: data.goal === 'Watch Films' ? 'viewer' : 'creator',
          })
        : await api.login(data.email, data.password);
    const nextUser = { ...authenticated, onboardingGoal: data.goal };
    setUser(nextUser);
    await refreshAccountData();
    showToast(`Welcome, ${nextUser.name}.`);
    navigate(data.goal === 'Sell Scripts' ? 'scripts' : data.goal === 'Launch AI Movies' ? 'dashboard' : 'cinema');
  };

  const signOut = () => {
    api.logout();
    setUser(EMPTY_USER);
    setSavedFilmIds([]);
    setUnlockedFilmIds([]);
    setOwnedPackIds([]);
    setLicensedScriptIds([]);
    setFollowedCreatorIds([]);
    setGiftOrders([]);
    setDashboard(null);
    setNotifications([]);
    navigate('cinema');
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.markNotificationsRead();
      setNotifications((current) => current.map((notification) => ({ ...notification, read: true })));
    } catch (reason) {
      setError(messageFrom(reason));
    }
  };

  const handleRedeemGift = async (code: string) => {
    await api.redeemGift(code);
    await refreshAccountData();
  };

  const activeFilm = films.find((film) => film.id === activeFilmId);
  const activeScript = scripts.find((script) => script.id === activeScriptId);
  const activeCreator = creators.find((creator) => creator.id === activeCreatorId);
  const availableTools = Array.from(new Set(films.flatMap((film) => film.tools)));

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
            onSignOut={signOut}
            notifications={notifications}
            onMarkAllRead={markAllNotificationsRead}
          />
        )}

        <main>
          {loading ? (
            <p className="container-page py-40 text-center text-muted-foreground">Loading Primax catalog…</p>
          ) : error && films.length === 0 && scripts.length === 0 && creators.length === 0 ? (
            <div className="container-page py-40 text-center">
              <p role="alert" className="text-lg font-semibold">Could not load Primax data.</p>
              <p className="mt-2 text-muted-foreground">{error}</p>
              <button className="mt-5 text-primary underline" onClick={() => window.location.reload()}>Retry</button>
            </div>
          ) : (
            <motion.div
              key={`${screen}-${activeFilmId}-${activeScriptId}-${activeCreatorId}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35 }}
            >
              {error && <p role="alert" className="fixed top-20 right-4 z-[100] max-w-md rounded-lg border bg-background p-3 text-sm text-destructive">{error}</p>}
              {screen === 'cinema' && (
                <HomeScreen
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
                  onOpenGiftModal={(film) => requireUser() && setGiftFilm(film)}
                />
              )}
              {screen === 'watch' && activeFilm && (
                <WatchScreen
                  film={activeFilm}
                  scripts={scripts}
                  unlocked={unlockedFilmIds.includes(activeFilm.id) || activeFilm.price === 0}
                  ownedPack={ownedPackIds.includes(activeFilm.id)}
                  saved={savedFilmIds.includes(activeFilm.id)}
                  followedCreator={followedCreatorIds.includes(activeFilm.creatorId)}
                  signedIn={user.signedIn}
                  onToggleSave={(id) => toggleSaveFilm(id)}
                  onToggleFollow={(id) => toggleFollowCreator(id)}
                  onOpenCheckout={(item) => requireUser() && setCheckoutItem(item)}
                  onOpenGiftModal={(film) => requireUser() && setGiftFilm(film)}
                  onClickTool={(tool) => navigate('cinema', { toolFilter: tool })}
                  onOpenCreator={(id) => navigate('creator-profile', { creatorId: id })}
                  onOpenScript={(id) => navigate('script-detail', { scriptId: id })}
                  onAddComment={addComment}
                />
              )}
              {screen === 'scripts' && (
                <ScriptMarketplaceScreen
                  scripts={scripts}
                  onSelectScript={(id) => navigate('script-detail', { scriptId: id })}
                />
              )}
              {screen === 'script-detail' && activeScript && (
                <ScriptDetailScreen
                  script={activeScript}
                  licensed={licensedScriptIds.includes(activeScript.id)}
                  onBack={() => navigate('scripts')}
                  onOpenCreator={(id) => navigate('creator-profile', { creatorId: id })}
                  onOpenCheckout={(item) => requireUser() && setCheckoutItem(item)}
                />
              )}
              {screen === 'creators' && (
                <CreatorsDirectoryScreen
                  creators={creators}
                  films={films}
                  scripts={scripts}
                  followedCreatorIds={followedCreatorIds}
                  onSelectCreator={(id) => navigate('creator-profile', { creatorId: id })}
                  onToggleFollow={toggleFollowCreator}
                />
              )}
              {screen === 'creator-profile' && activeCreator && (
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
              {screen === 'dashboard' && user.signedIn && dashboard && (
                <DashboardScreen
                  films={films.filter((film) => film.creatorId === user.id)}
                  scripts={scripts.filter((script) => script.writerId === user.id)}
                  dashboard={dashboard}
                  gifts={giftOrders}
                  user={user}
                  onLaunchWizard={() => navigate('wizard')}
                  onSelectFilm={(id) => navigate('watch', { filmId: id })}
                  onSelectScript={(id) => navigate('script-detail', { scriptId: id })}
                />
              )}
              {screen === 'wizard' && user.signedIn && (
                <UploadWizardScreen
                  scripts={scripts}
                  availableTools={availableTools}
                  onPublishFilm={(film) => {
                    setFilms((current) => [film, ...current]);
                    navigate('watch', { filmId: film.id });
                  }}
                  onCancel={() => navigate('cinema')}
                />
              )}
              {screen === 'library' && user.signedIn && (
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
                  onRedeemGift={handleRedeemGift}
                />
              )}
              {screen === 'library' && !user.signedIn && (
                <div className="container-page py-40 text-center">
                  <p className="text-lg font-semibold">Sign in to view your library.</p>
                  <button className="mt-4 text-primary underline" onClick={() => navigate('auth')}>Sign in</button>
                </div>
              )}
              {screen === 'auth' && (
                <AuthScreen
                  films={films}
                  onAuthComplete={handleAuthentication}
                  onCancel={() => navigate('cinema')}
                />
              )}
            </motion.div>
          )}
        </main>

        {!['auth', 'wizard', 'dashboard'].includes(screen) && <Footer onNavigate={navigate} />}
        <CommandSearch
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          films={films}
          scripts={scripts}
          creators={creators}
          onSelectFilm={(id) => navigate('watch', { filmId: id })}
          onSelectScript={(id) => navigate('script-detail', { scriptId: id })}
          onSelectCreator={(id) => navigate('creator-profile', { creatorId: id })}
          onSelectTool={(tool) => navigate('cinema', { toolFilter: tool })}
        />
        <CheckoutModal
          item={checkoutItem}
          onClose={() => setCheckoutItem(null)}
          onCreateSession={createCheckout}
          onCheckStatus={api.getCheckout}
          onPaid={() => {
            void refreshAccountData().then(() => showToast('Payment confirmed.'));
          }}
          onAfterWatch={(id) => navigate('watch', { filmId: id })}
          onAfterDownloadScript={() => navigate('library')}
        />
        <GiftModal
          film={giftFilm}
          onClose={() => setGiftFilm(null)}
          onCreateGift={createGift}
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
