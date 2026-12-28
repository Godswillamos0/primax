export type ScreenId =
  | 'cinema'
  | 'watch'
  | 'scripts'
  | 'script-detail'
  | 'creators'
  | 'creator-profile'
  | 'dashboard'
  | 'wizard'
  | 'script-wizard'
  | 'profile-edit'
  | 'library'
  | 'auth'
  | 'not-found';

export type RailCategory =
  | 'Trending Shorts'
  | 'Episodic Series'
  | 'Cyberpunk & Sci-Fi'
  | 'New Releases';

export type PublishStatus = 'live' | 'hidden' | 'draft';

export interface ChapterMarker {
  time: number; // seconds
  label: string;
}

export interface FilmComment {
  id: string;
  author: string;
  username: string;
  text: string;
  createdAt: string;
}

export interface Film {
  id: string;
  slug: string;
  title: string;
  logline: string;
  synopsis: string;
  creatorId: string;
  creatorName: string;
  genre: string;
  rails: RailCategory[];
  runtime: string;
  runtimeSeconds: number;
  trailerSeconds: number;
  year: number;
  price: number; // 0 = FREE
  packPrice: number;
  thumbnail: string;
  thumbnailFilter?: string;
  /** Horizontal focus of the 2:3 poster crop, e.g. '34%' */
  posterFocus?: string;
  featured?: boolean;
  status?: PublishStatus;
  badge?: string;
  scriptId?: string;
  tools: string[];
  chapters: ChapterMarker[];
  packContents: string[];
  views?: number;
  rating?: string;
  comments: FilmComment[];
  holiday?: boolean;
  inChristmasBundle?: boolean;
  holidayDiscount?: number;
}

export interface AdventNight {
  night: number; // 1..24
  title: string;
  filmId: string;
  thumbnail: string;
  runtime: string;
  unlockDateLabel: string;
  unlockTimestamp: number; // epoch ms
}

export interface FestiveBundle {
  id: string;
  title: string;
  subtitle: string;
  filmIds: string[];
  originalPrice: number;
  bundlePrice: number;
  savingsPercent: number;
  coverImage: string;
  badge: string;
}

export interface GiftOrder {
  id: string;
  filmId: string;
  filmTitle: string;
  recipientEmail: string;
  note: string;
  deliveryAt: string | null;
  status: 'pending' | 'paid' | 'redeemed' | 'cancelled';
  checkoutUrl: string | null;
  redeemCode: string | null;
  createdAt: string;
}

export interface ScriptPreviewPage {
  pageNumber: number;
  sceneHeading?: string;
  elements: Array<{
    type: 'heading' | 'action' | 'character' | 'parenthetical' | 'dialogue' | 'transition';
    text: string;
  }>;
}

export interface ScriptItem {
  id: string;
  slug: string;
  title: string;
  writerId: string;
  writerName: string;
  genre: string;
  format: string;
  formatId?: 'short' | 'feature' | 'pilot' | 'spec';
  status?: PublishStatus;
  pageCount: number;
  logline: string;
  nonExclusivePrice: number;
  exclusivePrice: number;
  coRevenueShare: boolean;
  coRevenuePercent?: number;
  productionReady: boolean;
  exclusiveSold?: boolean;
  characterBios: Array<{ name: string; role: string; desc: string }>;
  worldBuilding: string;
  previewPages: ScriptPreviewPage[];
  attachments: string[];
  tags: string[];
  licenseCount: number;
  updatedAt: string;
  holiday?: boolean;
}

export interface Creator {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  banner?: string;
  verified: boolean;
  roles: string[];
  bio: string;
  location?: string;
  followers?: number;
  totalViews?: string;
  spotlightFilmId?: string;
  socials?: { x?: string; instagram?: string; website?: string };
  joined?: string;
  tools: string[];
}

/** The signed-in person's own profile. */
export interface MyProfile extends Creator {
  email: string;
  role: string;
}

export interface CheckoutItem {
  type: 'film-rent' | 'film-pack' | 'script-non-exclusive' | 'script-exclusive';
  id: string;
  title: string;
  subtitle: string;
  thumbnail?: string;
  price: number;
}

export interface TransactionRecord {
  id: string;
  date: string;
  item: string;
  type: 'Film Unlock' | '4K Download' | 'Production Pack' | 'Script License';
  buyer: string;
  gross: number;
  platformFee: number;
  scriptwriterSplit: number;
  scriptwriterName?: string;
  net: number;
  status: 'Completed' | 'Processing';
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  kind: 'sale' | 'script' | 'follow' | 'release';
}

export interface UserState {
  id: string;
  signedIn: boolean;
  name: string;
  handle: string;
  email: string;
  ip?: string;
  avatar: string;
  role?: string;
  onboardingGoal: 'Watch Films' | 'Launch AI Movies' | 'Sell Scripts';
}
