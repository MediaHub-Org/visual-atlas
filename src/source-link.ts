// Public origin pages for a work, built only from identifiers the catalogue already
// has (seed external_ids, sources.url, imported_metadata, poster sidecars). A missing
// or ambiguous identifier yields no link: nothing is guessed from a title.

export type OriginKind = 'film' | 'series' | 'manga' | 'comic' | 'novel' | 'game' | 'unknown';
export type OriginLink = {provider: string; label: string; url: string};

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

const LABELS: Record<string, string> = {
  tmdb: 'TMDB', themoviedb: 'TMDB', tmdbmovie: 'TMDB', tmdbmovies: 'TMDB', tmdbfilm: 'TMDB',
  tmdbtv: 'TMDB', tmdbv: 'TMDB', tmdbvshow: 'TMDB', tmdbseries: 'TMDB',
  imdb: 'IMDb', wikidata: 'Wikidata', anilist: 'AniList', anilistmanga: 'AniList', anilistanime: 'AniList',
  openlibrary: 'Open Library', steam: 'Steam', igdb: 'IGDB',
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
