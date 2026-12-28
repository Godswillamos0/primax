/**
 * Keeps the last catalog in the browser, so a returning visitor sees films straight away
 * while the API answers in the background.
 */
const KEY = 'primax.catalog.v1';
const MAX_AGE_MS = 7 * 24 * 3600_000;
/** Do not hand out a signed link that is about to expire. */
const EXPIRY_MARGIN_MS = 5 * 60_000;

export type CatalogKey = 'films' | 'scripts' | 'creators';
type Stored = Partial<Record<CatalogKey, { at: number; rows: unknown[] }>>;

function read(): Stored {
  try {
    return (JSON.parse(localStorage.getItem(KEY) || '{}') as Stored) ?? {};
  } catch {
    return {};
  }
}

export function readCatalog<T>(key: CatalogKey): T[] | null {
  const entry = read()[key];
  if (!entry || !Array.isArray(entry.rows) || Date.now() - entry.at > MAX_AGE_MS) return null;
  return entry.rows as T[];
}

export function writeCatalog(key: CatalogKey, rows: unknown[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), [key]: { at: Date.now(), rows } }));
  } catch {
    // Storage full or blocked: the site works without it.
  }
}

/** When a signed storage link stops working. Infinity for ordinary links. */
function expiresAt(url: string): number {
  const date = /[?&]X-Amz-Date=(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z/.exec(url);
  const seconds = /[?&]X-Amz-Expires=(\d+)/.exec(url);
  if (!date || !seconds) return Infinity;
  const [, y, mo, d, h, mi, s] = date.map(Number);
  return Date.UTC(y, mo - 1, d, h, mi, s) + Number(seconds[1]) * 1000;
}

const usable = (url: string) => expiresAt(url) - EXPIRY_MARGIN_MS > Date.now();
const links = new Map<string, string>();

/**
 * The API signs image links again on each request. Keeping the first link that still works
 * stops the browser downloading the same picture under a new address.
 */
export function stableImage<T extends string | null>(url: T): T | string {
  if (!url) return url;
  const path = url.split('?')[0];
  const known = links.get(path);
  if (known && usable(known)) return known;
  if (!usable(url)) return '';
  links.set(path, url);
  return url;
}
