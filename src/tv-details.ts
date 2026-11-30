export type TvDetail = {seasons?: number; episodes?: number; expires?: string};
/** Missing, stale, zero and malformed counts should not be presented as facts. */
export function tvCounts(entry: TvDetail | undefined, now = Date.now()) {
  if (!entry?.expires || !(Date.parse(entry.expires) > now)) return {seasons: undefined, episodes: undefined};
  const valid = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : undefined;
  return {seasons: valid(entry.seasons), episodes: valid(entry.episodes)};
}
