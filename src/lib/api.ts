import { readCatalog, stableImage, writeCatalog } from '@/lib/catalogCache';
import type {
  Creator,
  Film,
  FilmComment,
  MyProfile,
  NotificationItem,
  PublishStatus,
  ScriptItem,
  TransactionRecord,
  UserState,
} from '@/types';

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL
  || (import.meta.env.DEV ? '/api/v1' : 'https://primax.onrender.com/api/v1')
).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ApiValidationIssue {
  loc?: Array<string | number>;
  msg?: string;
}

/** Public reads go out without the sign-in header, which saves the browser a permission request each time. */
async function request<T>(path: string, init: RequestInit = {}, signed = true): Promise<T> {
  const headers = new Headers(init.headers);
  const token = signed ? localStorage.getItem(TOKEN_KEY) : null;
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  let response = await fetch(`${API_BASE}${path}`, { ...init, headers, credentials: 'include' });
  if (
    response.status === 401
    && path !== '/auth/login'
    && path !== '/auth/register'
    && path !== '/auth/refresh'
  ) {
    const refreshed = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (refreshed.ok) {
      response = await fetch(`${API_BASE}${path}`, { ...init, headers, credentials: 'include' });
    }
  }
  if (!response.ok) {
    const body = await response.text();
    let message = body || response.statusText;
    if (body && response.headers.get('content-type')?.includes('application/json')) {
      const payload = JSON.parse(body) as { detail?: string | ApiValidationIssue[] };
      if (typeof payload.detail === 'string') {
        message = payload.detail;
      } else if (Array.isArray(payload.detail)) {
        message = payload.detail
          .map((issue) => {
            const field = issue.loc?.slice(1).join('.');
            return field ? `${field}: ${issue.msg || 'Invalid value'}` : issue.msg || 'Invalid request';
          })
          .join('; ');
      }
    }
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  if (response.headers.get('content-type')?.includes('application/json')) return response.json() as Promise<T>;
  return response.text() as Promise<T>;
}

interface CreatorDto {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  is_verified: boolean;
  location?: string;
  website?: string;
  x_handle?: string;
  instagram_handle?: string;
  specialties?: string[];
}

interface ProfileDto extends CreatorDto {
  email: string;
  role: string;
}

interface FilmDto {
  id: string;
  creator_id: string;
  source_script_id: string | null;
  title: string;
  slug: string;
  synopsis: string;
  genre: string;
  runtime_seconds: number;
  tools_used: string[];
  thumbnail_url: string;
  poster_url: string | null;
  price_cents: number;
  pack_price_cents: number | null;
  is_featured: boolean;
  status?: string;
  published_at: string | null;
  creator: CreatorDto | null;
}

interface ScriptDto {
  id: string;
  writer_id: string;
  title: string;
  slug: string;
  logline: string;
  genre: string;
  format: 'short' | 'feature' | 'pilot' | 'spec';
  page_count: number;
  production_ready: boolean;
  price_cents: number;
  exclusive_price_cents: number | null;
  allow_rev_share: boolean;
  default_rev_share_pct: number;
  is_exclusively_sold: boolean;
  status: string;
  created_at: string;
  writer: CreatorDto | null;
}

interface AuthUserDto {
  id: string;
  email: string;
  username: string;
  display_name: string;
  role: string;
  avatar_url: string | null;
}

interface FilmCommentDto {
  id: string;
  author: string;
  username: string;
  text: string;
  created_at: string;
}

interface AuthSessionDto {
  access_token: string;
  user: AuthUserDto;
}

interface LibraryDto {
  unlocked_films: FilmDto[];
  licensed_scripts: ScriptDto[];
  production_packs: FilmDto[];
}

interface DashboardDto {
  total_revenue_cents: number;
  film_unlocks: number;
  script_licenses: number;
  available_balance_cents: number;
  recent_transactions: Array<{
    purchase_id: string;
    item_type: string;
    currency: string;
    gross_amount_cents: number;
    provider: string;
    status: string;
    paid_at: string | null;
    splits: Array<{
      recipient_type: string;
      recipient_id: string | null;
      amount_cents: number;
      percentage: number;
      status: string;
    }>;
  }>;
}

export interface DashboardData {
  totalRevenue: number;
  filmUnlocks: number;
  scriptLicenses: number;
  availableBalance: number;
  transactions: TransactionRecord[];
}

export interface CheckoutSessionDto {
  purchase_id: string;
  provider: string;
  provider_ref: string;
  currency: string;
  gross_amount_cents: number;
  payment_url: string | null;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
}

export interface GiftOrderDto {
  id: string;
  film_id: string;
  film_title: string;
  recipient_email: string;
  note: string;
  delivery_at: string | null;
  status: 'pending' | 'paid' | 'redeemed' | 'cancelled';
  checkout_url: string | null;
  redeem_code: string | null;
  created_at: string;
}

interface ScriptUploadUrlsDto {
  script: ScriptDto;
  upload_urls: Record<'preview' | 'full_pdf', string>;
}

export interface ScriptInput {
  title: string;
  logline: string;
  genre: string;
  format: ScriptDto['format'];
  page_count: number;
  production_ready: boolean;
  price_cents: number;
  exclusive_price_cents: number | null;
  allow_rev_share: boolean;
  default_rev_share_pct: number;
}

/** Fields left out are not changed. */
export type ScriptChanges = Partial<ScriptInput> & { status?: 'published' | 'archived' };
export interface FilmChanges {
  title?: string;
  synopsis?: string;
  genre?: string;
  tools_used?: string[];
  price_cents?: number;
  status?: 'published' | 'archived';
}
export interface ProfileChanges {
  display_name?: string;
  username?: string;
  bio?: string;
  location?: string;
  website?: string;
  x_handle?: string;
  instagram_handle?: string;
  specialties?: string[];
  avatar_key?: string;
  banner_key?: string;
  role?: 'creator';
}

export interface FilmUploadUrlsDto {
  film: FilmDto;
  upload_urls: Record<string, string>;
}

interface PlaybackDto {
  film_id: string;
  unlocked: boolean;
  hls_url: string;
  token: string;
  stream_type?: 'hls' | 'mp4';
  expires_in_seconds: number;
}

interface StreamStatusDto {
  ready_to_stream: boolean;
  state: string;
  error: string | null;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function mapCreator(dto: CreatorDto): Creator {
  return {
    id: dto.id,
    name: dto.display_name,
    handle: `@${dto.username}`,
    avatar: stableImage(dto.avatar_url) || initials(dto.display_name),
    banner: stableImage(dto.banner_url) || '',
    verified: dto.is_verified,
    roles: dto.specialties || [],
    bio: dto.bio || '',
    location: dto.location || '',
    followers: 0,
    totalViews: '',
    socials: {
      website: dto.website || undefined,
      x: dto.x_handle || undefined,
      instagram: dto.instagram_handle || undefined,
    },
    joined: '',
    tools: [],
  };
}

function formatRuntime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

export function mapFilm(dto: FilmDto, comments: FilmComment[] = []): Film {
  return {
    id: dto.id,
    slug: dto.slug,
    title: dto.title,
    logline: dto.synopsis,
    synopsis: dto.synopsis,
    creatorId: dto.creator_id,
    creatorName: dto.creator?.display_name || '',
    genre: dto.genre,
    rails: [],
    runtime: formatRuntime(dto.runtime_seconds),
    runtimeSeconds: dto.runtime_seconds,
    trailerSeconds: 0,
    year: dto.published_at ? new Date(dto.published_at).getFullYear() : 0,
    price: dto.price_cents / 100,
    packPrice: dto.pack_price_cents === null ? 0 : dto.pack_price_cents / 100,
    thumbnail: stableImage(dto.poster_url || dto.thumbnail_url),
    status: mapStatus(dto.status),
    featured: dto.is_featured,
    scriptId: dto.source_script_id || undefined,
    tools: dto.tools_used || [],
    chapters: [],
    packContents: [],
    views: 0,
    rating: '',
    comments,
  };
}

function mapStatus(status: string | undefined): PublishStatus {
  return status === 'archived' ? 'hidden' : !status || status === 'published' ? 'live' : 'draft';
}

function mapScriptFormat(format: ScriptDto['format']) {
  return { short: 'Short Film', feature: 'Feature', pilot: 'Pilot Episode', spec: 'Ad/Spec' }[format];
}

function mapScript(dto: ScriptDto): ScriptItem {
  return {
    id: dto.id,
    slug: dto.slug,
    title: dto.title,
    writerId: dto.writer_id,
    writerName: dto.writer?.display_name || '',
    genre: dto.genre,
    format: mapScriptFormat(dto.format),
    pageCount: dto.page_count,
    logline: dto.logline,
    nonExclusivePrice: dto.price_cents / 100,
    exclusivePrice: (dto.exclusive_price_cents || 0) / 100,
    coRevenueShare: dto.allow_rev_share,
    coRevenuePercent: Number(dto.default_rev_share_pct),
    formatId: dto.format,
    status: mapStatus(dto.status),
    productionReady: dto.production_ready,
    exclusiveSold: dto.is_exclusively_sold,
    characterBios: [],
    worldBuilding: '',
    previewPages: [],
    attachments: [],
    tags: [],
    licenseCount: 0,
    updatedAt: dto.created_at,
  };
}

function mapUser(dto: AuthUserDto): UserState {
  return {
    id: dto.id,
    signedIn: true,
    name: dto.display_name,
    handle: `@${dto.username}`,
    email: dto.email,
    ip: '',
    avatar: stableImage(dto.avatar_url) || initials(dto.display_name),
    role: dto.role,
    onboardingGoal: dto.role === 'creator' ? 'Launch AI Movies' : 'Watch Films',
  };
}

function mapProfile(dto: ProfileDto): MyProfile {
  return { ...mapCreator(dto), email: dto.email, role: dto.role };
}

/** One of the public lists: `cached` is instant and may be old, `load` asks the API and refreshes the copy. */
function catalog<Dto, Item>(key: 'films' | 'scripts' | 'creators', map: (dto: Dto) => Item) {
  return {
    cached: (): Item[] | null => readCatalog<Dto>(key)?.map(map) ?? null,
    load: async (): Promise<Item[]> => {
      const rows = await request<Dto[]>(`/${key}`, {}, false);
      const items = rows.map(map);
      writeCatalog(key, rows);
      return items;
    },
  };
}

export const catalogs = {
  films: catalog<FilmDto, Film>('films', (film) => mapFilm(film)),
  scripts: catalog<ScriptDto, ScriptItem>('scripts', mapScript),
  creators: catalog<CreatorDto, Creator>('creators', mapCreator),
};

export const api = {
  hasSession() {
    return true;
  },
  async getCurrentUser() {
    return mapUser(await request<AuthUserDto>('/auth/me'));
  },
  async register(input: {
    email: string;
    username: string;
    display_name: string;
    password: string;
    role: 'viewer' | 'creator';
  }) {
    const session = await request<AuthSessionDto>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return mapUser(session.user);
  },
  async login(email: string, password: string) {
    const session = await request<AuthSessionDto>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return mapUser(session.user);
  },
  async logout() {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    }).catch(() => undefined);
  },
  async getBookmarks() {
    return request<string[]>('/me/bookmarks');
  },
  async setBookmarked(filmId: string, bookmarked: boolean) {
    return request<void>(`/films/${filmId}/bookmark`, { method: bookmarked ? 'PUT' : 'DELETE' });
  },
  async getFollows() {
    return request<string[]>('/me/follows');
  },
  async setFollowing(creatorId: string, following: boolean) {
    return request<void>(`/creators/${creatorId}/follow`, { method: following ? 'PUT' : 'DELETE' });
  },
  async getComments(filmId: string) {
    const rows = await request<FilmCommentDto[]>(`/films/${filmId}/comments`, {}, false);
    return rows.map((row): FilmComment => ({
      id: row.id,
      author: row.author,
      username: row.username,
      text: row.text,
      createdAt: row.created_at,
    }));
  },
  async addComment(filmId: string, text: string) {
    const row = await request<FilmCommentDto>(`/films/${filmId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    return {
      id: row.id,
      author: row.author,
      username: row.username,
      text: row.text,
      createdAt: row.created_at,
    } satisfies FilmComment;
  },
  async getNotifications() {
    const rows = await request<Array<{
      id: string;
      title: string;
      body: string;
      kind: NotificationItem['kind'];
      is_read: boolean;
      created_at: string;
    }>>('/notifications');
    return rows.map((row): NotificationItem => ({
      id: row.id,
      title: row.title,
      body: row.body,
      kind: row.kind,
      read: row.is_read,
      time: new Date(row.created_at).toLocaleString(),
    }));
  },
  markNotificationsRead() {
    return request<void>('/notifications/read-all', { method: 'POST' });
  },
  async getLibrary() {
    const data = await request<LibraryDto>('/library');
    return {
      unlockedFilmIds: data.unlocked_films.map((film) => film.id),
      licensedScriptIds: data.licensed_scripts.map((script) => script.id),
      productionPackIds: data.production_packs.map((film) => film.id),
      // Bought items stay available to the buyer after the creator hides them from the catalog.
      films: [...data.unlocked_films, ...data.production_packs].map((film) => mapFilm(film)),
      scripts: data.licensed_scripts.map(mapScript),
    };
  },
  async getDashboard(): Promise<DashboardData> {
    const data = await request<DashboardDto>('/dashboard/overview');
    return {
      totalRevenue: data.total_revenue_cents / 100,
      filmUnlocks: data.film_unlocks,
      scriptLicenses: data.script_licenses,
      availableBalance: data.available_balance_cents / 100,
      transactions: data.recent_transactions.map((row): TransactionRecord => {
        const platform = row.splits.find((split) => split.recipient_type === 'platform');
        const writer = row.splits.find((split) => split.recipient_type === 'writer');
        const creator = row.splits.find((split) => split.recipient_type === 'creator');
        return {
          id: row.purchase_id,
          date: row.paid_at ? new Date(row.paid_at).toLocaleDateString() : '',
          item: row.item_type.replace(/_/g, ' '),
          type: row.item_type.startsWith('script') ? 'Script License' : 'Film Unlock',
          buyer: '',
          gross: row.gross_amount_cents / 100,
          platformFee: (platform?.amount_cents || 0) / 100,
          scriptwriterSplit: (writer?.amount_cents || 0) / 100,
          net: ((creator?.amount_cents || writer?.amount_cents) || 0) / 100,
          status: row.status === 'paid' ? 'Completed' : 'Processing',
        };
      }),
    };
  },
  async getGiftOrders() {
    const orders = await request<GiftOrderDto[]>('/gifts');
    return orders.map((order) => ({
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
    }));
  },
  createCheckout(input: {
    item_type: 'film' | 'pack' | 'script_non_exclusive' | 'script_exclusive';
    film_id?: string;
    script_id?: string;
    provider: 'paystack' | 'primax';
    idempotency_key: string;
  }) {
    return request<CheckoutSessionDto>('/checkout/session', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  getCheckout(purchaseId: string) {
    return request<CheckoutSessionDto>(`/checkout/session/${purchaseId}`);
  },
  getPlayback(filmId: string) {
    return request<PlaybackDto>(`/films/${filmId}/playback`);
  },
  async createGift(input: {
    film_id: string;
    recipient_email: string;
    note: string;
    delivery_at: string | null;
    provider: 'paystack' | 'primax';
  }) {
    return request<GiftOrderDto>('/gifts', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  getGifts() {
    return request<GiftOrderDto[]>('/gifts');
  },
  redeemGift(code: string) {
    return request<GiftOrderDto>(`/gifts/redeem/${encodeURIComponent(code)}`, { method: 'POST' });
  },
  createFilm(payload: {
    title: string;
    synopsis: string;
    genre: string;
    runtime_seconds: number;
    tools_used: string[];
    source_script_id?: string;
    price_cents: number;
    pack_price_cents: number | null;
  }) {
    return request<FilmUploadUrlsDto>('/films', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async publishFilm(filmId: string) {
    const film = await request<FilmDto>(`/films/${filmId}/publish`, { method: 'POST' });
    return mapFilm(film);
  },
  getStreamStatus(filmId: string) {
    return request<StreamStatusDto>(`/films/${filmId}/stream-status`);
  },
  uploadStreamVideo(
    filmId: string,
    asset: 'main_video' | 'trailer',
    file: File,
    onProgress: (loaded: number, total: number) => void,
  ) {
    return import('tus-js-client').then(({ Upload }) => new Promise<void>((resolve, reject) => {
      const endpoint = `${API_BASE}/films/${filmId}/stream-upload/${asset}`;
      const upload = new Upload(file, {
        endpoint,
        uploadSize: file.size,
        chunkSize: 50 * 1024 * 1024,
        retryDelays: [0, 3000, 5000, 10000, 20000],
        metadata: {
          filename: file.name,
          filetype: file.type || 'application/octet-stream',
        },
        onProgress,
        onError: (error) => reject(new Error(`Cloudflare Stream upload failed: ${error.message}`)),
        onSuccess: () => resolve(),
      });
      upload.start();
    }));
  },
  async getMyFilms() {
    return (await request<FilmDto[]>('/me/films')).map((film) => mapFilm(film));
  },
  async getMyScripts() {
    return (await request<ScriptDto[]>('/me/scripts')).map(mapScript);
  },
  async updateFilm(filmId: string, changes: FilmChanges) {
    return mapFilm(await request<FilmDto>(`/films/${filmId}`, { method: 'PATCH', body: JSON.stringify(changes) }));
  },
  async updateScript(scriptId: string, changes: ScriptChanges) {
    return mapScript(await request<ScriptDto>(`/scripts/${scriptId}`, { method: 'PATCH', body: JSON.stringify(changes) }));
  },
  createScript(input: ScriptInput) {
    return request<ScriptUploadUrlsDto>('/scripts', { method: 'POST', body: JSON.stringify(input) });
  },
  renewScriptUploads(scriptId: string) {
    return request<ScriptUploadUrlsDto>(`/scripts/${scriptId}/upload-urls`, { method: 'POST' });
  },
  async publishScript(scriptId: string) {
    return mapScript(await request<ScriptDto>(`/scripts/${scriptId}/publish`, { method: 'POST' }));
  },
  async getProfile() {
    return mapProfile(await request<ProfileDto>('/me/profile'));
  },
  async updateProfile(changes: ProfileChanges) {
    return mapProfile(await request<ProfileDto>('/me/profile', { method: 'PATCH', body: JSON.stringify(changes) }));
  },
  createProfileImageUpload(kind: 'avatar' | 'banner', contentType: string) {
    return request<{ key: string; upload_url: string }>('/me/profile/image-upload', {
      method: 'POST',
      body: JSON.stringify({ kind, content_type: contentType }),
    });
  },
  getScriptPreview(scriptId: string) {
    return request<{ preview_url: string; expires_in_seconds: number }>(
      `/scripts/${scriptId}/preview`,
      {},
      false,
    );
  },
  downloadScript(scriptId: string) {
    return request<{ download_url: string; expires_in_seconds: number; certificate_url: string | null }>(
      `/scripts/${scriptId}/download`
    );
  },
  downloadFilmPack(filmId: string) {
    return request<{ download_url: string; expires_in_seconds: number }>(
      `/films/${filmId}/pack-download`
    );
  },
};

export function mapFilmComments(film: Film, comments: FilmComment[]): Film {
  return { ...film, comments };
}
