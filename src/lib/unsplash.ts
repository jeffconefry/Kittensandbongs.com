import type { Kind, Photo } from './db';

// Photo source: the Unsplash API (https://unsplash.com/documentation).
// Replaced Pexels in Dec 2026, when Pexels paused new API keys.
//
// Unsplash API guidelines this file follows:
//   - hotlink: images load from the URLs the API returns (images.unsplash.com)
//   - attribution: photographer + Unsplash, linked, with utm_source/utm_medium
//   - trackDownload(): ping the photo's download_location when a photo is used
//   - the Access Key stays server-side (this only runs in the Worker)

// Must match the application name registered at unsplash.com/oauth/applications.
const APP_NAME = 'kittensandbongs';

// Search terms per kind. Tried in random order each day for variety.
const QUERIES: Record<Kind, string[]> = {
  cat: ['kitten', 'cute kitten', 'cute cat', 'kitten playing', 'sleepy kitten', 'fluffy kitten'],
  bong: ['bong', 'glass bong', 'water pipe smoking'],
};

// Stock search is fuzzy ("bong" can match other things). Prefer results whose
// description actually mentions the subject. Cats fall back to any result
// (it's always a cat); bongs never do, so an off-topic photo can't slip in.
const MUST_MATCH: Record<Kind, RegExp> = {
  cat: /\b(cat|cats|kitten|kittens|kitty)\b/i,
  bong: /\b(bong|bongs|water ?pipe)\b/i,
};

const STRICT: Record<Kind, boolean> = { cat: false, bong: true };

const PER_PAGE = 30; // Unsplash maximum
const MAX_PAGE = 10; // stay in the more relevant early pages

interface UnsplashPhoto {
  id: string;
  slug?: string;
  width: number;
  height: number;
  color: string | null;
  description: string | null;
  alt_description: string | null;
  urls: { raw: string };
  links: { html: string; download_location: string };
  user: { name: string; links: { html: string } };
  tags?: { title?: string }[];
}

interface SearchResult {
  total: number;
  total_pages: number;
  results: UnsplashPhoto[];
}

/** A picked photo plus the link Unsplash wants pinged when it's used. */
export type PickedPhoto = Photo & { download_location: string };

const headers = (key: string) => ({ Authorization: `Client-ID ${key}`, 'Accept-Version': 'v1' });

async function search(key: string, query: string, page: number): Promise<SearchResult> {
  const url = new URL('https://api.unsplash.com/search/photos');
  url.searchParams.set('query', query);
  url.searchParams.set('per_page', String(PER_PAGE));
  url.searchParams.set('page', String(page));
  const res = await fetch(url, { headers: headers(key), signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Unsplash search "${query}" p${page}: HTTP ${res.status}`);
  return res.json();
}

function withUtm(link: string): string {
  const url = new URL(link);
  url.searchParams.set('utm_source', APP_NAME);
  url.searchParams.set('utm_medium', 'referral');
  return url.toString();
}

/** Unsplash resizes on the fly from the raw URL (imgix parameters). */
function sized(raw: string, width: number): string {
  const url = new URL(raw);
  url.searchParams.set('w', String(width));
  url.searchParams.set('fit', 'max');
  url.searchParams.set('q', '80');
  url.searchParams.set('auto', 'format');
  return url.toString();
}

/** All the text we can match the subject against. */
function describe(p: UnsplashPhoto): string {
  return [p.alt_description, p.description, p.slug?.replace(/-/g, ' '), ...(p.tags ?? []).map((t) => t.title)]
    .filter(Boolean)
    .join(' ');
}

function toPhoto(kind: Kind, p: UnsplashPhoto): PickedPhoto {
  const alt = (p.alt_description ?? p.description ?? '').trim();
  return {
    id: p.id,
    source: 'unsplash',
    kind,
    alt: alt || (kind === 'cat' ? 'A cute cat' : 'A bong'),
    width: p.width,
    height: p.height,
    avg_color: p.color,
    photographer: p.user.name,
    photographer_url: withUtm(p.user.links.html),
    page_url: withUtm(p.links.html),
    src_medium: sized(p.urls.raw, 600),
    src_large: sized(p.urls.raw, 940),
    src_large2x: sized(p.urls.raw, 1880),
    download_location: p.links.download_location,
  };
}

const pick = <T>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
const shuffle = <T>(xs: T[]): T[] => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

/**
 * Find a photo of `kind` that hasn't been used before.
 * `isUsed` gets a batch of candidate ids and returns the ones already in the database.
 */
export async function findFreshPhoto(
  key: string,
  kind: Kind,
  isUsed: (ids: string[]) => Promise<Set<string>>,
): Promise<PickedPhoto> {
  for (const query of shuffle(QUERIES[kind])) {
    const first = await search(key, query, 1);
    const pages = Math.min(MAX_PAGE, first.total_pages);
    if (pages === 0) continue;

    // Try a random page first, then walk the rest in order.
    const start = 1 + Math.floor(Math.random() * pages);
    const order = [start, ...Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p !== start)];

    for (const page of order.slice(0, 4)) {
      const result = page === 1 ? first : await search(key, query, page);
      const used = await isUsed(result.results.map((p) => p.id));
      const fresh = result.results.filter((p) => !used.has(p.id));
      if (fresh.length === 0) continue;
      const relevant = fresh.filter((p) => MUST_MATCH[kind].test(describe(p)));
      if (relevant.length) return toPhoto(kind, pick(relevant));
      if (!STRICT[kind]) return toPhoto(kind, pick(fresh));
    }
  }
  throw new Error(`No unused ${kind} photo found on Unsplash`);
}

/** Tell Unsplash a photo was used (required by the API guidelines). Never throws. */
export async function trackDownload(key: string, photo: PickedPhoto): Promise<void> {
  try {
    const res = await fetch(photo.download_location, { headers: headers(key), signal: AbortSignal.timeout(10_000) });
    if (!res.ok) console.warn(`[unsplash] download ping for ${photo.id}: HTTP ${res.status}`);
  } catch (err) {
    console.warn(`[unsplash] download ping for ${photo.id} failed`, err);
  }
}
