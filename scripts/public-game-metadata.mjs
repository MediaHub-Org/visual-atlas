// Explicit allowlist for a shareable, attributed IGDB-derived cache. Only known
// game IDs and the fields consumed by the UI are included; secrets and arbitrary
// provider payloads never enter the static build.
export function publicGameMetadata(raw, gameSeed, now = Date.now()) {
  const known = new Set((Array.isArray(gameSeed?.works) ? gameSeed.works : []).filter(row => row?.format === 'video_game' && typeof row.id === 'string').map(row => row.id));
  const input = raw?.source === 'IGDB' && raw.entries && typeof raw.entries === 'object' && !Array.isArray(raw.entries) ? raw.entries : {};
  const entries = {};
  const list = value => Array.isArray(value) ? [...new Set(value.filter(item => typeof item === 'string' && item.trim() && item.length <= 200).map(item => item.trim()))].slice(0, 100) : [];
  for (const [id, row] of Object.entries(input)) {
    if (!known.has(id) || !row || !Number.isInteger(row.igdbId) || row.igdbId < 1 || typeof row.expires !== 'string' || !(Date.parse(row.expires) > now)) continue;
    const year = Number.isInteger(row.year) && row.year >= 1950 && row.year <= new Date(now).getUTCFullYear() ? row.year : null;
    const coverImageId = typeof row.coverImageId === 'string' && /^[a-zA-Z0-9_-]+$/.test(row.coverImageId) ? row.coverImageId : null;
    entries[id] = {igdbId: row.igdbId, coverImageId, year, platforms: list(row.platforms), developers: list(row.developers), publishers: list(row.publishers), review_status: 'needs_review', expires: row.expires};
  }
  return {source: 'IGDB', entries};
}
