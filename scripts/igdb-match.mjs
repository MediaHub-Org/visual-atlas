// Conservative IGDB game matching: one exact title, supported game type, and
// matching release year whenever the seed or a parenthesized title states one.
export const normaliseGameTitle = value => String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[®™]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export function queryOf(work) {
  const suffix = String(work?.title ?? '').match(/\s*\((\d{4})\)\s*$/);
  return {title: suffix ? work.title.slice(0, suffix.index).trim() : String(work?.title ?? ''), year: Number.isInteger(work?.release_year) ? work.release_year : suffix ? Number(suffix[1]) : null};
}
export function chooseIgdbGame(work, rows) {
  const {title, year} = queryOf(work);
  // The query is capped at 50; a full page cannot establish uniqueness.
  if (!title || !Array.isArray(rows) || rows.length >= 50) return null;
  const matches = rows.filter(row => {
    const type = normaliseGameTitle(row?.game_type?.type);
    const image = row?.cover?.image_id;
    const candidateYear = Number.isFinite(row?.first_release_date) ? new Date(row.first_release_date * 1000).getUTCFullYear() : null;
    return Number.isInteger(row?.id) && normaliseGameTitle(row?.name) === normaliseGameTitle(title)
      && ['main game', 'standalone expansion'].includes(type)
      && typeof image === 'string' && /^[a-zA-Z0-9_-]+$/.test(image)
      && (year === null || candidateYear === year);
  });
  return matches.length === 1 ? matches[0] : null;
}
