import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Check, CircleAlert } from 'lucide-react';
import { useLocation, useNavigate as useRouterNavigate } from 'react-router-dom';
import {
  api,
  ApiError,
  catalogs,
  type DashboardData,
  type GiftOrderDto,
} from './lib/api';
import type {
  CheckoutItem,
  Creator,
  Film,
  GiftOrder,
  MyProfile,
  NotificationItem,
  ScreenId,
  ScriptItem,
  UserState,
} from './types';
import { resolveInitialSeasonTheme, SeasonTheme } from './config/season';
import { Navbar } from './components/Navbar';
import { PageSkeleton } from './components/PageSkeleton';
import { useCurrency, useSolPriceUpdates } from './lib/currency';
import { Footer } from './components/Footer';
import { HomeScreen } from './screens/HomeScreen';
import { pathForScreen, resolveRoute } from './lib/routes';

// Each screen is its own download, so the first visit only fetches what it shows.
const loadWatch = () => import('./screens/WatchScreen');
const loadScripts = () => import('./screens/ScriptMarketplaceScreen');
const loadScriptDetail = () => import('./screens/ScriptDetailScreen');
const loadCreators = () => import('./screens/CreatorsDirectoryScreen');
const loadCreatorProfile = () => import('./screens/CreatorProfileScreen');
const loadSearch = () => import('./components/CommandSearch');
const WatchScreen = lazy(() => loadWatch().then((m) => ({ default: m.WatchScreen })));
const ScriptMarketplaceScreen = lazy(() => loadScripts().then((m) => ({ default: m.ScriptMarketplaceScreen })));
const ScriptDetailScreen = lazy(() => loadScriptDetail().then((m) => ({ default: m.ScriptDetailScreen })));
const CreatorsDirectoryScreen = lazy(() => loadCreators().then((m) => ({ default: m.CreatorsDirectoryScreen })));
const CreatorProfileScreen = lazy(() => loadCreatorProfile().then((m) => ({ default: m.CreatorProfileScreen })));
const CommandSearch = lazy(() => loadSearch().then((m) => ({ default: m.CommandSearch })));
const DashboardScreen = lazy(() => import('./screens/DashboardScreen').then((m) => ({ default: m.DashboardScreen })));
const UploadWizardScreen = lazy(() => import('./screens/UploadWizardScreen').then((m) => ({ default: m.UploadWizardScreen })));
const ScriptUploadScreen = lazy(() => import('./screens/ScriptUploadScreen').then((m) => ({ default: m.ScriptUploadScreen })));
const ProfileEditScreen = lazy(() => import('./screens/ProfileEditScreen').then((m) => ({ default: m.ProfileEditScreen })));
const LibraryScreen = lazy(() => import('./screens/LibraryScreen').then((m) => ({ default: m.LibraryScreen })));
const AuthScreen = lazy(() => import('./screens/AuthScreen').then((m) => ({ default: m.AuthScreen })));
const CheckoutModal = lazy(() => import('./components/CheckoutModal').then((m) => ({ default: m.CheckoutModal })));
const GiftModal = lazy(() => import('./components/GiftModal').then((m) => ({ default: m.GiftModal })));

const whenIdle = (task: () => void) =>
  'requestIdleCallback' in window ? window.requestIdleCallback(task) : setTimeout(task, 1500);

/** Adds items the visitor owns or bought that the public list does not include. */
function mergeById<T extends { id: string }>(list: T[], extra: T[]): T[] {
  const known = new Set(list.map((item) => item.id));
  return [...list, ...extra.filter((item) => !known.has(item.id) && known.add(item.id))];
}
import { pathForScreen, resolveRoute } from './lib/routes';

const HomeScreen = lazy(() => import('./screens/HomeScreen').then(({ HomeScreen: screen }) => ({ default: screen })));
const WatchScreen = lazy(() => import('./screens/WatchScreen').then(({ WatchScreen: screen }) => ({ default: screen })));
const ScriptMarketplaceScreen = lazy(() => import('./screens/ScriptMarketplaceScreen')
  .then(({ ScriptMarketplaceScreen: screen }) => ({ default: screen })));
const ScriptDetailScreen = lazy(() => import('./screens/ScriptDetailScreen')
  .then(({ ScriptDetailScreen: screen }) => ({ default: screen })));
const CreatorsDirectoryScreen = lazy(() => import('./screens/CreatorsDirectoryScreen')
  .then(({ CreatorsDirectoryScreen: screen }) => ({ default: screen })));
const CreatorProfileScreen = lazy(() => import('./screens/CreatorProfileScreen')
  .then(({ CreatorProfileScreen: screen }) => ({ default: screen })));
const DashboardScreen = lazy(() => import('./screens/DashboardScreen')
  .then(({ DashboardScreen: screen }) => ({ default: screen })));
const UploadWizardScreen = lazy(() => import('./screens/UploadWizardScreen')
  .then(({ UploadWizardScreen: screen }) => ({ default: screen })));
const LibraryScreen = lazy(() => import('./screens/LibraryScreen').then(({ LibraryScreen: screen }) => ({ default: screen })));
const AuthScreen = lazy(() => import('./screens/AuthScreen').then(({ AuthScreen: screen }) => ({ default: screen })));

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
  const location = useLocation();
  const routerNavigate = useRouterNavigate();
  const [seasonTheme, setSeasonTheme] = useState<SeasonTheme>(() => resolveInitialSeasonTheme());
  // Null until the first copy arrives, from this browser or from the API.
  const [filmList, setFilmList] = useState<Film[] | null>(catalogs.films.cached);
  const [scriptList, setScriptList] = useState<ScriptItem[] | null>(catalogs.scripts.cached);
  const [creatorList, setCreatorList] = useState<Creator[] | null>(catalogs.creators.cached);
  const [libraryFilms, setLibraryFilms] = useState<Film[]>([]);
  const [libraryScripts, setLibraryScripts] = useState<ScriptItem[]>([]);
  const [myFilms, setMyFilms] = useState<Film[] | null>(null);
  const [myScripts, setMyScripts] = useState<ScriptItem[] | null>(null);
  const films = filmList ?? [];
  const scripts = scriptList ?? [];
  const creators = creatorList ?? [];
  const setFilms = useCallback((change: (current: Film[]) => Film[]) => setFilmList((list) => change(list ?? [])), []);
  const setScripts = useCallback(
    (change: (current: ScriptItem[]) => ScriptItem[]) => setScriptList((list) => change(list ?? [])),
    []
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchUsed, setSearchUsed] = useState(false);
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
  const [toast, setToast] = useState<{ message: string; failed?: boolean } | null>(null);
  const toastTimer = useRef(0);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [studioError, setStudioError] = useState<string | null>(null);
  /** Signed in on an earlier visit, still waiting for the API to confirm it. */
  const [sessionPending, setSessionPending] = useState(() => api.hasSession());
  const [loadAttempt, setLoadAttempt] = useState(0);
  const lastCatalogRefresh = useRef(0);
  const catalogRefreshInFlight = useRef(false);

  const allFilms = useMemo(
    () => mergeById(filmList ?? [], [...libraryFilms, ...(myFilms ?? [])]),
    [filmList, libraryFilms, myFilms]
  );
  const allScripts = useMemo(
    () => mergeById(scriptList ?? [], [...libraryScripts, ...(myScripts ?? [])]),
    [scriptList, libraryScripts, myScripts]
  );
  const route = resolveRoute(location.pathname, location.search, allFilms, allScripts, creators);
  const { screen, filmId: activeFilmId = '', scriptId: activeScriptId = '', creatorId: activeCreatorId = '' } = route;
  const toolFilter = route.toolFilter ?? null;
  const section = location.pathname.split('/')[1];

  const showToast = useCallback((message: string, failed = false) => {
    window.clearTimeout(toastTimer.current);
    setToast({ message, failed });
    toastTimer.current = window.setTimeout(() => setToast(null), failed ? 6000 : 3200);
  }, []);
  const showError = useCallback((reason: unknown) => showToast(messageFrom(reason), true), [showToast]);

  const signOutLocally = useCallback(() => {
    api.logout();
    setUser(EMPTY_USER);
    setSavedFilmIds([]);
    setUnlockedFilmIds([]);
    setOwnedPackIds([]);
    setLicensedScriptIds([]);
    setFollowedCreatorIds([]);
    setLibraryFilms([]);
    setLibraryScripts([]);
    setMyFilms(null);
    setMyScripts(null);
    setGiftOrders([]);
    setDashboard(null);
    setNotifications([]);
  }, []);

  /** Each list appears as soon as it arrives, instead of all waiting for the slowest. */
  const refreshCatalogData = useCallback(async () => {
    lastCatalogRefresh.current = Date.now();
    try {
      await Promise.all([
        catalogs.films.load().then((loaded) =>
          setFilmList((current) => loaded.map((film) => ({
            ...film,
            comments: current?.find((existing) => existing.id === film.id)?.comments ?? film.comments,
          })))
        ),
        catalogs.scripts.load().then(setScriptList),
        catalogs.creators.load().then(setCreatorList),
      ]);
      setCatalogError(null);
    } catch (reason) {
      lastCatalogRefresh.current = 0;
      throw reason;
    }
  }, []);

  /** One part failing does not hold back the others. */
  const refreshAccountData = useCallback(async () => {
    const results = await Promise.allSettled([
      api.getBookmarks().then(setSavedFilmIds),
      api.getFollows().then(setFollowedCreatorIds),
      api.getNotifications().then(setNotifications),
      api.getLibrary().then((library) => {
        setUnlockedFilmIds(library.unlockedFilmIds);
        setLicensedScriptIds(library.licensedScriptIds);
        setOwnedPackIds(library.productionPackIds);
        setLibraryFilms(library.films);
        setLibraryScripts(library.scripts);
      }),
    ]);
    const failed = results.find((result) => result.status === 'rejected');
    if (failed?.status === 'rejected') throw failed.reason;
  }, []);

  /** Sales figures and own work, only needed in the studio. */
  const refreshStudioData = useCallback(async () => {
    setStudioError(null);
    try {
      await Promise.all([
        api.getDashboard().then(setDashboard),
        api.getGiftOrders().then(setGiftOrders),
        api.getMyFilms().then(setMyFilms),
        api.getMyScripts().then(setMyScripts),
      ]);
    } catch (reason) {
      setStudioError(messageFrom(reason));
    }
  }, []);

  useEffect(() => {
    refreshCatalogData().catch((reason: unknown) => setCatalogError(messageFrom(reason)));
  }, [loadAttempt, refreshCatalogData]);

  useEffect(() => {
    if (!api.hasSession()) return;
    let active = true;
    api.getCurrentUser().then((currentUser) => {
      if (!active) return;
      setUser(currentUser);
      setSessionPending(false);
      // Extras such as bookmarks fill in on their own and are retried on the next refresh.
      refreshAccountData().catch(() => undefined);
    }).catch((reason: unknown) => {
      if (!active) return;
      setSessionPending(false);
      // Only an expired sign-in ends the session. A network problem does not.
      if (reason instanceof ApiError && reason.status === 401) signOutLocally();
      else showError(new Error('Could not reach your account. Check your connection and reload the page.'));
    });
    const load = async () => {
      try {
        await refreshCatalogData();
        if (!active) return;

        if (api.hasSession()) {
          const currentUser = await api.getCurrentUser();
          if (!active) return;
          setUser(currentUser);
          await refreshAccountData();
        }
      } catch (reason) {
        if (!active) return;
        if (!(reason instanceof ApiError) || reason.status !== 401) {
          void api.logout();
        }
        setUser(EMPTY_USER);
        if (!(reason instanceof ApiError) || reason.status !== 401) {
          setError(messageFrom(reason));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [refreshAccountData, showError, signOutLocally]);

  useEffect(() => {
    if (user.signedIn && ['dashboard', 'script-wizard'].includes(screen)) void refreshStudioData();
  }, [user.signedIn, screen, refreshStudioData]);

  // Once the first page is up, quietly fetch the pages people open next.
  const catalogReady = filmList !== null;
  useEffect(() => {
    if (!catalogReady) return;
    whenIdle(() => {
      [loadWatch, loadScripts, loadScriptDetail, loadCreators, loadCreatorProfile, loadSearch].forEach((load) =>
        load().catch(() => undefined)
      );
    });
  }, [catalogReady]);

  const refreshIfStale = useCallback(() => {
    if (
      document.visibilityState !== 'visible'
      || Date.now() - lastCatalogRefresh.current < 30_000
      || catalogRefreshInFlight.current
    ) {
      return;
    }
    catalogRefreshInFlight.current = true;
    // Runs in the background over content that is already on screen, so a failure stays quiet.
    void Promise.allSettled([refreshCatalogData(), user.signedIn ? refreshAccountData() : undefined])
      .finally(() => {
        catalogRefreshInFlight.current = false;
      });
  }, [refreshAccountData, refreshCatalogData, user.signedIn]);

  useEffect(() => {
    window.addEventListener('focus', refreshIfStale);
    document.addEventListener('visibilitychange', refreshIfStale);
    return () => {
      window.removeEventListener('focus', refreshIfStale);
      document.removeEventListener('visibilitychange', refreshIfStale);
    };
  }, [refreshIfStale]);

  useEffect(() => {
    if (['cinema', 'scripts', 'creators', 'creator-profile'].includes(screen)) refreshIfStale();
  }, [location.pathname, refreshIfStale, screen]);

  const toggleSeasonTheme = () => {
    setSeasonTheme((previous) => (previous === 'christmas' ? 'standard' : 'christmas'));
  };

  useEffect(() => {
    if (searchOpen) setSearchUsed(true);
  }, [searchOpen]);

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
    }).catch(() => undefined);
    return () => {
      active = false;
    };
  }, [screen, activeFilmId, setFilms]);

  const draftId = new URLSearchParams(location.search).get('draft') ?? undefined;

  const navigate = (
    next: ScreenId,
    options?: { creatorId?: string; filmId?: string; scriptId?: string; toolFilter?: string | null }
  ) => {
    routerNavigate(pathForScreen(next, options, allFilms, allScripts, creators));
  };

  const requireUser = () => {
    if (user.signedIn) return true;
    if (sessionPending) {
      showToast('Still signing you in. Try again in a moment.');
      return false;
    }
    navigate('auth');
    showToast('Sign in to continue.');
    return false;
  };

  const toggleSaveFilm = async (filmId: string, event?: React.MouseEvent) => {
    event?.stopPropagation();
    if (!requireUser()) return;
    const shouldSave = !savedFilmIds.includes(filmId);
    // Show the result at once, and undo it if the API says no.
    const apply = (saved: boolean) =>
      setSavedFilmIds((current) => (saved ? [...new Set([...current, filmId])] : current.filter((id) => id !== filmId)));
    apply(shouldSave);
    try {
      await api.setBookmarked(filmId, shouldSave);
    } catch (reason) {
      apply(!shouldSave);
      showError(reason);
    }
  };

  const toggleFollowCreator = async (creatorId: string, event?: React.MouseEvent) => {
    event?.stopPropagation();
    if (!requireUser()) return;
    const shouldFollow = !followedCreatorIds.includes(creatorId);
    const apply = (following: boolean) =>
      setFollowedCreatorIds((current) =>
        following ? [...new Set([...current, creatorId])] : current.filter((id) => id !== creatorId)
      );
    apply(shouldFollow);
    try {
      await api.setFollowing(creatorId, shouldFollow);
      const name = creators.find((creator) => creator.id === creatorId)?.name || 'Creator';
      showToast(shouldFollow ? `Following ${name}` : `Unfollowed ${name}`);
    } catch (reason) {
      apply(!shouldFollow);
      showError(reason);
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
      showError(reason);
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
    refreshAccountData().catch(() => undefined);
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
    refreshAccountData().catch(() => undefined);
    showToast(`Welcome, ${nextUser.name}.`);
    navigate(data.goal === 'Sell Scripts' ? 'scripts' : data.goal === 'Launch AI Movies' ? 'dashboard' : 'cinema');
  };

  const signOut = () => {
    signOutLocally();
    void api.logout();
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

  /** Puts an edited or newly launched item everywhere it is shown. */
  const applyFilm = (film: Film) => {
    const place = (list: Film[]) =>
      list.some((item) => item.id === film.id)
        ? list.map((item) => (item.id === film.id ? { ...film, comments: item.comments } : item))
        : [film, ...list];
    setFilms((current) => (film.status === 'live' ? place(current) : current.filter((item) => item.id !== film.id)));
    setMyFilms((current) => current && place(current));
  };
  const applyScript = (script: ScriptItem) => {
    const place = (list: ScriptItem[]) =>
      list.some((item) => item.id === script.id)
        ? list.map((item) => (item.id === script.id ? script : item))
        : [script, ...list];
    setScripts((current) => (script.status === 'live' ? place(current) : current.filter((item) => item.id !== script.id)));
    setMyScripts((current) => current && place(current));
  };

  const handleProfileSaved = (profile: MyProfile) => {
    setUser((current) => ({ ...current, name: profile.name, handle: profile.handle, avatar: profile.avatar, role: profile.role }));
    const { email: _email, role, ...creator } = profile;
    if (role === 'creator') {
      setCreatorList((current) => {
        const list = current ?? [];
        return list.some((item) => item.id === creator.id)
          ? list.map((item) => (item.id === creator.id ? creator : item))
          : [...list, creator];
      });
    }
    const rename = <T extends { creatorId?: string; writerId?: string }>(items: T[], id: 'creatorId' | 'writerId', name: string) =>
      items.map((item) => (item[id] === creator.id ? { ...item, [name]: creator.name } : item));
    setFilms((current) => rename(current, 'creatorId', 'creatorName'));
    setScripts((current) => rename(current, 'writerId', 'writerName'));
    showToast('Profile saved.');
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.markNotificationsRead();
      setNotifications((current) => current.map((notification) => ({ ...notification, read: true })));
    } catch (reason) {
      showError(reason);
    }
  };

  const handleRedeemGift = async (code: string) => {
    await api.redeemGift(code);
    await refreshAccountData();
  };

  const activeFilm = allFilms.find((film) => film.id === activeFilmId);
  const activeScript = allScripts.find((script) => script.id === activeScriptId);
  const activeCreator = creators.find((creator) => creator.id === activeCreatorId);
  const availableTools = Array.from(new Set(films.flatMap((film) => film.tools)));

  // What this address needs before it can be drawn. Pages that need nothing open immediately.
  const missingCatalog =
    (screen === 'cinema' && !filmList)
    || (screen === 'scripts' && !scriptList)
    || (screen === 'creators' && !creatorList)
    || (screen === 'not-found'
      && ((section === 'films' && !filmList)
        || (section === 'scripts' && !scriptList)
        || (section === 'creators' && !creatorList)));
  const needsAccount = ['dashboard', 'wizard', 'script-wizard', 'profile-edit', 'library'].includes(screen);
  const missingAccount = (needsAccount || screen === 'not-found') && sessionPending;
  const loading = (missingCatalog && !catalogError) || missingAccount;

  const signInPrompt = (message: string) => (
    <div className="container-page py-40 text-center">
      <p className="text-lg font-semibold">{message}</p>
      <button className="mt-4 text-primary underline" onClick={() => navigate('auth')}>Sign in</button>
    </div>
  );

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
            <PageSkeleton hero={screen === 'cinema'} />
          ) : missingCatalog ? (
            <div className="container-page py-40 text-center">
              <p role="alert" className="text-lg font-semibold">Could not load Primax data.</p>
              <p className="mt-2 text-muted-foreground">{catalogError}</p>
              <button
                className="mt-5 text-primary underline"
                onClick={() => {
                  setCatalogError(null);
                  setLoadAttempt((attempt) => attempt + 1);
                }}
              >
                Retry
              </button>
            </div>
          ) : (
            <motion.div
              key={`${screen}-${activeFilmId}-${activeScriptId}-${activeCreatorId}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              <Suspense fallback={<PageSkeleton />}>
            <Suspense fallback={<p className="container-page py-40 text-center text-muted-foreground">Loading page…</p>}>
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
                  onClearToolFilter={() => navigate('cinema')}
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
                  isOwner={activeCreator.id === user.id}
                  onEdit={() => navigate('profile-edit')}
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
                  films={myFilms ?? []}
                  scripts={myScripts ?? []}
                  dashboard={dashboard}
                  gifts={giftOrders}
                  user={user}
                  onLaunchFilm={() => navigate('wizard')}
                  onLaunchScript={(draftId) => navigate('script-wizard', { scriptId: draftId })}
                  onEditProfile={() => navigate('profile-edit')}
                  onSelectFilm={(id) => navigate('watch', { filmId: id })}
                  onSelectScript={(id) => navigate('script-detail', { scriptId: id })}
                  onFilmChanged={applyFilm}
                  onScriptChanged={applyScript}
                  onNotify={showToast}
                />
              )}
              {screen === 'dashboard' && user.signedIn && !dashboard && (
                studioError ? (
                  <div className="container-page py-40 text-center">
                    <p role="alert" className="text-lg font-semibold">Could not load your dashboard.</p>
                    <p className="mt-2 text-muted-foreground">{studioError}</p>
                    <button className="mt-5 text-primary underline" onClick={() => void refreshStudioData()}>Retry</button>
                  </div>
                ) : <PageSkeleton />
              )}
              {screen === 'dashboard' && !user.signedIn && signInPrompt('Sign in to view your creator dashboard.')}
              {screen === 'wizard' && user.signedIn && (
                <UploadWizardScreen
                  scripts={scripts}
                  availableTools={availableTools}
                  onPublishFilm={(film) => {
                    applyFilm(film);
                    navigate('watch', { filmId: film.id });
                  }}
                  onCancel={() => navigate('cinema')}
                />
              )}
              {screen === 'wizard' && !user.signedIn && signInPrompt('Sign in to publish a film.')}
              {screen === 'script-wizard' && user.signedIn && (
                draftId && !myScripts && !studioError ? <PageSkeleton /> : (
                  <ScriptUploadScreen
                    key={draftId ?? 'new'}
                    draft={myScripts?.find((script) => script.id === draftId && script.status === 'draft')}
                    genres={Array.from(new Set(scripts.map((script) => script.genre)))}
                    user={user}
                    onLaunched={(script) => {
                      applyScript(script);
                      showToast(`${script.title} is live in the Script Marketplace.`);
                      routerNavigate(`/scripts/${encodeURIComponent(script.slug)}`);
                    }}
                    onCancel={() => navigate('dashboard')}
                  />
                )
              )}
              {screen === 'script-wizard' && !user.signedIn && signInPrompt('Sign in to launch a script.')}
              {screen === 'profile-edit' && user.signedIn && (
                <ProfileEditScreen
                  onSaved={handleProfileSaved}
                  onViewProfile={() => navigate('creator-profile', { creatorId: user.id })}
                />
              )}
              {screen === 'profile-edit' && !user.signedIn && signInPrompt('Sign in to edit your profile.')}
              {screen === 'library' && user.signedIn && (
                <LibraryScreen
                  films={allFilms.filter((film) => film.status !== 'draft')}
                  scripts={allScripts}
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
              {screen === 'library' && !user.signedIn && signInPrompt('Sign in to view your library.')}
              {screen === 'auth' && (
                <AuthScreen
                  films={films}
                  onAuthComplete={handleAuthentication}
                  onCancel={() => navigate('cinema')}
                />
              )}
              {screen === 'not-found' && (
                <div className="container-page py-40 text-center">
                  <p className="text-lg font-semibold">Page not found.</p>
                  <button className="mt-4 text-primary underline" onClick={() => navigate('cinema')}>
                    Return to cinema
                  </button>
                </div>
              )}
              </Suspense>
            </motion.div>
              </motion.div>
            </Suspense>
          )}
        </main>

        {!['auth', 'wizard', 'script-wizard', 'profile-edit', 'dashboard'].includes(screen) && <Footer onNavigate={navigate} />}
        <Suspense fallback={null}>
          {(searchOpen || searchUsed) && (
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
          )}
          {checkoutItem && (
            <CheckoutModal
              item={checkoutItem}
              onClose={() => setCheckoutItem(null)}
              onCreateSession={createCheckout}
              onCheckStatus={api.getCheckout}
              onPaid={() => {
                refreshAccountData()
                  .then(() => showToast('Payment confirmed.'))
                  .catch(showError);
              }}
              onAfterWatch={(id) => navigate('watch', { filmId: id })}
              onAfterDownloadScript={() => navigate('library')}
            />
          )}
          {giftFilm && <GiftModal film={giftFilm} onClose={() => setGiftFilm(null)} onCreateGift={createGift} />}
        </Suspense>
        <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-[150] flex justify-center px-4 lg:bottom-8">
          <AnimatePresence>
            {toast && (
              <motion.div
                key={toast.message}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="flex items-center gap-2.5 rounded-lg border bg-popover px-4 py-3 text-sm font-medium shadow-xl shadow-black/50"
              >
                {toast.failed
                  ? <CircleAlert className="size-4 shrink-0 text-destructive" />
                  : <Check className="size-4 shrink-0 text-primary" />}
                {toast.message}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}

export default App;
