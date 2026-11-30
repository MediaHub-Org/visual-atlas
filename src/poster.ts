import {BASE} from './base';
import {posterId} from './poster-id';

export type PosterLookup = {
  ids: Set<string>;
  version: number;
  types?: Record<string, string>;
  urls?: Record<string, string>;
};

/** Use the original film's poster for re-releases: automatic title matches can resolve to a different remake. */
export function posterUrl(work: {id: string; remasterOf?: string}, posters: PosterLookup) {
  const id = posterId(work, posters.ids);
  if (!id) return null;
  return posters.urls?.[id] ?? `${BASE}posters/${id}.${posters.types?.[id] ?? 'jpg'}?v=${posters.version}`;
}
