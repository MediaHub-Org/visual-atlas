import {BASE} from './base';
import {posterId} from './poster-id';

export type PosterLookup = {
  ids: Set<string>;
  version: number;
  types?: Record<string, string>;
  urls?: Record<string, string>;
  sources?: Record<string, {name: string; url?: string}>;
};

/** Use the original film's poster for re-releases: automatic title matches can resolve to a different remake. */
export function posterUrl(work: {id: string; remasterOf?: string}, posters: PosterLookup) {
  const id = posterId(work, posters.ids);
  if (!id) return null;
  return posters.urls?.[id] ?? `${BASE}posters/${id}.${posters.types?.[id] ?? 'jpg'}?v=${posters.version}`;
}

/** A provider identifies where the image came from, not its licence or owner. */
export function posterSource(work: {id: string; remasterOf?: string}, posters: PosterLookup) {
  const id = posterId(work, posters.ids);
  if (!id) return null;
  if (posters.sources?.[id]) return posters.sources[id];
  const url = posters.urls?.[id];
  if (!url) return null;
  try {
    const names: Record<string, string> = {'image.tmdb.org': 'TMDB', 'upload.wikimedia.org': 'Wikimedia', 'thumb.wikimedia.org': 'Wikimedia', 's4.anilist.co': 'AniList', 'comicvine.gamespot.com': 'Comic Vine', 'images.igdb.com': 'IGDB', 'covers.openlibrary.org': 'Open Library'};
    const name = names[new URL(url).hostname];
    return name ? {name} : null;
  } catch { return null; }
}
