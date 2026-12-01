// The published site shows covers by linking to the source's own image CDN (hotlinking); it never
// hosts an image file. This turns the local cover cache (public/posters/*.json sidecars, plus the
// AniList / Comic Vine cover URLs in public/data/text_metadata.json) into one map,
// work id -> remote image URL, written to site/data/poster_links.json by publish-site.mjs.
//
// Pure, so `node --test` can run it (tests/poster-links.test.mjs).

/** TMDB image size for cards and the detail panel. */
export const TMDB_SIZE = 'w342';

/** The only hosts the published site may load a cover from. */
export const ALLOWED_HOSTS = [
  'image.tmdb.org',
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  's4.anilist.co',
  'comicvine.gamespot.com',
  'images.igdb.com',
  'covers.openlibrary.org',
];

const live = (expires, now) => !expires || Date.parse(expires) > now;

/** An https URL on an allowed host, without tracking parameters; otherwise null. */
export function cleanUrl(raw) {
  let url;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== 'https:' || !ALLOWED_HOSTS.includes(url.hostname)) return null;
  for (const key of [...url.searchParams.keys()]) if (key.startsWith('utm_')) url.searchParams.delete(key);
  return url.toString();
}

/**
 * @param sidecars   [{id, meta}] — one per cached cover, `meta` being its `.json` sidecar
 * @param textCovers the `entries` of text_metadata.json (work id -> {coverUrl, expires})
 * @param now        ms timestamp; expired cache entries are left out, as the app does locally
 * @returns {Record<string, string>} work id -> remote image URL, sorted by id
 */
export function posterLinks(sidecars, textCovers = {}, now = Date.now(), gameMetadata = {}) {
  const links = {};
  const protectedIds = new Set(sidecars.filter(({meta}) => !meta || meta.suppressed || (meta.source && !['IGDB', 'Steam', 'TMDB', 'Wikipedia lead image', 'AniList', 'Comic Vine', 'Open Library'].includes(meta.source))).map(({id}) => id));
  for (const {id, meta} of sidecars) {
    if (!meta || meta.suppressed || !live(meta.expires, now)) continue;
    let raw = null;
    if (meta.source === 'TMDB' && typeof meta.poster === 'string' && /^\/[\w.-]+$/.test(meta.poster)) {
      raw = `https://image.tmdb.org/t/p/${TMDB_SIZE}${meta.poster}`;
    } else if (meta.source === 'Wikipedia lead image') {
      raw = meta.imageUrl;
    } else if (meta.source === 'IGDB' && /^game--[a-z0-9-]+$/.test(id) && typeof meta.imageUrl === 'string' && /^https:\/\/images\.igdb\.com\/igdb\/image\/upload\/t_cover_big\/[A-Za-z0-9_-]+\.jpg$/.test(meta.imageUrl)) {
      raw = meta.imageUrl;
    } else if (meta.source === 'Open Library' && /^(novel|text)--[a-z0-9-]+$/.test(id) && typeof meta.imageUrl === 'string' && /^https:\/\/covers\.openlibrary\.org\/b\/id\/\d+-L\.jpg\?default=false$/.test(meta.imageUrl)) {
      raw = meta.imageUrl;
    } else if (meta.source === 'AniList' || meta.source === 'Comic Vine') {
      const entry = textCovers[id];
      if (entry && live(entry.expires, now)) raw = entry.coverUrl;
    }
    const url = raw && cleanUrl(raw);
    if (url) links[id] = url;
  }
  for (const [id, entry] of Object.entries(gameMetadata)) {
    if (links[id] || protectedIds.has(id) || !/^game--[a-z0-9-]+$/.test(id) || !entry || !live(entry.expires, now) || typeof entry.coverImageId !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(entry.coverImageId)) continue;
    links[id] = `https://images.igdb.com/igdb/image/upload/t_cover_big/${entry.coverImageId}.jpg`;
  }
  return Object.fromEntries(Object.entries(links).sort(([a], [b]) => a.localeCompare(b)));
}
