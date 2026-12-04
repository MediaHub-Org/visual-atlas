// Public origin pages for a work, built only from identifiers the catalogue already
// has (seed external_ids, sources.url, imported_metadata, poster sidecars). A missing
// or ambiguous identifier yields no link: nothing is guessed from a title.

export type OriginKind = 'film' | 'series' | 'manga' | 'comic' | 'novel' | 'game' | 'unknown';
export type OriginLink = {provider: string; label: string; url: string};
/** One row of public/data/source_pages.json: a provider id's own public page. */
export type PublicSourcePage = {provider?: unknown; id?: unknown; slug?: unknown; url?: unknown};

const digits = (value: string) => /^\d+$/.test(value);

/**
 * A provider's public page for one identifier, or null when the provider or the
 * identifier is unknown, malformed or insufficient (IGDB and Comic Vine need a
 * slug, which those numeric cache ids do not carry).
 */
export function sourceUrl(provider: string, externalId: string | number | null | undefined, kind: OriginKind = 'unknown'): string | null {
  if (typeof externalId === 'number' && !Number.isInteger(externalId)) return null;
  const raw = String(externalId ?? '').trim();
  if (!raw) return null;
  const key = provider.toLowerCase().replace(/[^a-z0-9]/g, '');
  switch (key) {
    case 'tmdb':
    case 'themoviedb': {
      if (!digits(raw)) return null;
      if (kind !== 'film' && kind !== 'series') return null;
      return `https://www.themoviedb.org/${kind === 'film' ? 'movie' : 'tv'}/${raw}`;
    }
    case 'tmdbmovie':
    case 'tmdbmovies':
    case 'tmdbfilm': {
      if (!digits(raw)) return null;
      return `https://www.themoviedb.org/movie/${raw}`;
    }
    case 'tmdbtv':
    case 'tmdbv':
    case 'tmdbvshow':
    case 'tmdbseries': {
      if (!digits(raw)) return null;
      return `https://www.themoviedb.org/tv/${raw}`;
    }
    case 'imdb':
      return /^tt\d{7,10}$/i.test(raw) ? `https://www.imdb.com/title/${raw.toLowerCase()}/` : null;
    case 'wikidata':
      return /^Q\d+$/i.test(raw) ? `https://www.wikidata.org/wiki/Q${raw.slice(1)}` : null;
    case 'anilist': {
      if (!digits(raw)) return null;
      if (kind === 'manga' || kind === 'comic') return `https://anilist.co/manga/${raw}`;
      if (kind === 'film' || kind === 'series') return `https://anilist.co/anime/${raw}`;
      return null;
    }
    case 'anilistmanga':
      return digits(raw) ? `https://anilist.co/manga/${raw}` : null;
    case 'anilistanime':
      return digits(raw) ? `https://anilist.co/anime/${raw}` : null;
    case 'openlibrary': {
      const isbn = raw.replace(/[^0-9x]/gi, '');
      if (/^(?:97[89]\d{10}|\d{9}[\dx])$/i.test(isbn)) return `https://openlibrary.org/isbn/${isbn}`;
      const olKey = raw.match(/^\/?(works|books)\/(OL\d+[WM])$/i);
      return olKey ? `https://openlibrary.org/${olKey[1].toLowerCase()}/${olKey[2].toUpperCase()}` : null;
    }
    case 'steam':
      return digits(raw) ? `https://store.steampowered.com/app/${raw}/` : null;
    case 'igdb':
      // IGDB pages are keyed by slug; a numeric IGDB id has no public page of its own.
      return /^[a-z0-9][a-z0-9-]{1,}$/i.test(raw) && !digits(raw) ? `https://www.igdb.com/games/${raw.toLowerCase()}` : null;
    default:
      return null;
  }
}

/**
 * The public page recorded for a provider id that cannot form a URL alone:
 * an IGDB slug-derived page or a Comic Vine volume's own `site_detail_url`.
 * The page must agree with the recorded id; nothing is inferred from a title.
 */
export function publicSourcePageUrl(page: PublicSourcePage | null | undefined): string | null {
  if (!page) return null;
  const rawId = typeof page.id === 'number' ? page.id
    : typeof page.id === 'string' && /^\d{1,12}$/.test(page.id.trim()) ? Number(page.id.trim()) : null;
  if (rawId === null || !Number.isInteger(rawId) || rawId < 1) return null;
  const id = rawId;
  const key = String(page.provider ?? '').trim().toLowerCase();
  if (key === 'igdb') {
    const slug = typeof page.slug === 'string' ? page.slug.trim().toLowerCase() : '';
    if (!/^[a-z0-9][a-z0-9-]{0,200}$/.test(slug) || /^\d+$/.test(slug)) return null;
    const url = `https://www.igdb.com/games/${slug}`;
    // A stored URL is only accepted while it is the page the slug names.
    if (typeof page.url === 'string' && page.url.trim() && page.url.trim() !== url) return null;
    return url;
  }
  if (key === 'comicvine') {
    if (typeof page.url !== 'string') return null;
    try {
      const parsed = new URL(page.url.trim());
      if (parsed.protocol !== 'https:' || parsed.hostname !== 'comicvine.gamespot.com') return null;
      const match = parsed.pathname.match(/(?:^|\/)4050-(\d+)\/?$/);
      return match && Number(match[1]) === id ? parsed.href : null;
    } catch {
      return null;
    }
  }
  return null;
}

const LABELS: Record<string, string> = {
  tmdb: 'TMDB', themoviedb: 'TMDB', tmdbmovie: 'TMDB', tmdbmovies: 'TMDB', tmdbfilm: 'TMDB',
  tmdbtv: 'TMDB', tmdbv: 'TMDB', tmdbvshow: 'TMDB', tmdbseries: 'TMDB',
  imdb: 'IMDb', wikidata: 'Wikidata', anilist: 'AniList', anilistmanga: 'AniList', anilistanime: 'AniList',
  openlibrary: 'Open Library', steam: 'Steam', igdb: 'IGDB', comicvine: 'Comic Vine',
};

/** The label to show for a provider key; unknown providers keep their own name. */
export function sourceLabel(provider: string): string {
  return LABELS[provider.toLowerCase().replace(/[^a-z0-9]/g, '')] ?? provider;
}

const isHttps = (value: unknown): value is string => typeof value === 'string' && /^https:\/\//i.test(value);

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** A link for an already-public https page; the label is the source's own name or its host. */
export function linkFromSource(source: {name?: string; title?: string; url?: string} | null | undefined): OriginLink | null {
  if (!source || !isHttps(source.url)) return null;
  const label = (source.name ?? source.title ?? '').trim() || hostLabel(source.url);
  return {provider: label, label, url: source.url};
}

/**
 * Every origin link a work can prove, in a stable order: explicit provider ids,
 * then the poster's own source page, then a curated source_url, then the seed's
 * source rows. Duplicate URLs are kept once.
 */
export function originLinks(input: {
  externalIds?: Record<string, unknown>;
  kind?: OriginKind;
  sourceUrl?: unknown;
  sources?: {title?: unknown; url?: unknown}[];
  poster?: {name?: string; url?: string} | null;
  /** A public page recorded for a numeric provider id (public/data/source_pages.json). */
  sourcePage?: PublicSourcePage | null;
}): OriginLink[] {
  const links: OriginLink[] = [];
  const add = (link: OriginLink | null) => {
    if (link && !links.some(existing => existing.url === link.url)) links.push(link);
  };
  for (const [provider, value] of Object.entries(input.externalIds ?? {})) {
    if (typeof value !== 'string' && typeof value !== 'number') continue;
    const url = sourceUrl(provider, value, input.kind ?? 'unknown');
    if (url) add({provider: sourceLabel(provider), label: sourceLabel(provider), url});
  }
  const pageUrl = publicSourcePageUrl(input.sourcePage);
  if (pageUrl) {
    const label = sourceLabel(String(input.sourcePage?.provider ?? ''));
    add({provider: label, label, url: pageUrl});
  }
  add(linkFromSource(input.poster));
  if (isHttps(input.sourceUrl)) add({provider: hostLabel(input.sourceUrl), label: hostLabel(input.sourceUrl), url: input.sourceUrl});
  for (const source of input.sources ?? []) {
    add(linkFromSource({title: typeof source.title === 'string' ? source.title : undefined, url: typeof source.url === 'string' ? source.url : undefined}));
  }
  return links;
}

/** Merge computed links (for example poster and credits) without repeating a URL. */
export function mergeOriginLinks(...groups: (OriginLink | null | undefined | OriginLink[])[]): OriginLink[] {
  const links: OriginLink[] = [];
  for (const group of groups.flat()) {
    if (group && !links.some(existing => existing.url === group.url)) links.push(group);
  }
  return links;
}

/** The kind of page to look for, from a seed or display format. */
export function originKind(format: string): OriginKind {
  switch (format.toLowerCase()) {
    case 'film': case 'short film': case 'short_film': case 'motion comic': case 'motion_comic': return 'film';
    case 'series': return 'series';
    case 'comic': case 'comic series': case 'comic_series': case 'graphic novel': case 'graphic_novel': return 'comic';
    case 'manga': case 'manga series': case 'manga_series': return 'manga';
    case 'novel': case 'story collection': case 'story_collection': return 'novel';
    case 'video game': case 'video_game': return 'game';
    default: return 'unknown';
  }
}
