// Conservative matching for the comics that have no recorded source page yet.
// A Comic Vine volume is accepted only when the catalogue already records the
// title, the first-publication year and the original publisher and all three
// equal the volume's own record. Anything less is a candidate for a human to
// review, never a URL derived from a title.
import {normalise} from './match.mjs';
import {sourcePageEntry} from './source-pages.mjs';

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const yearOf = (value) => {
  const year = typeof value === 'string' && /^\d{4}$/.test(value) ? Number(value) : value;
  return Number.isInteger(year) && year > 1800 && year < 2200 ? year : null;
};

// Explicit aliases between a catalogue publisher name and Comic Vine's. Only
// spelling/corporate-suffix differences: two genuinely different publishers never match.
const PUBLISHER_ALIASES = [
  ['dc comics', 'dc'],
  ['marvel comics', 'marvel'],
  ['image comics', 'image'],
  ['dark horse comics', 'dark horse'],
  ['editorial bruguera', 'bruguera'],
  ['top shelf productions', 'top shelf'],
  ['raw books', 'raw books'],
];

/** Whether a catalogue publisher and a Comic Vine publisher name the same house. */
export function publishersMatch(a, b) {
  const left = normalise(a);
  const right = normalise(b);
  if (!left || !right) return false;
  if (left === right) return true;
  return PUBLISHER_ALIASES.some(([one, other]) => (left === one && right === other) || (left === other && right === one));
}

/**
 * Comic Vine search results -> the fields a match needs, including the volume's
 * own site_detail_url. Malformed rows are skipped; the parser never throws.
 */
export function parseComicVineVolumes(json) {
  if (!isObject(json) || !Array.isArray(json.results)) return [];
  return json.results
    .filter((row) => isObject(row) && Number.isInteger(row.id) && row.id > 0 && typeof row.name === 'string' && row.name)
    .map((row) => ({
      id: row.id,
      title: row.name,
      year: yearOf(row.start_year),
      publisher: isObject(row.publisher) && typeof row.publisher.name === 'string' ? row.publisher.name : null,
      issues: Number.isInteger(row.count_of_issues) ? row.count_of_issues : null,
      // A missing or foreign URL is no page at all, so it can never become a link.
      siteDetailUrl: sourcePageEntry({provider: 'comicvine', id: row.id, url: row.site_detail_url})?.url ?? null,
    }));
}

/** The catalogue title variants a volume may match (the seed title and its original title). */
function titlesOf(work) {
  return [work.title, work.originalTitle].filter((title) => typeof title === 'string' && title.trim());
}

/** Exact normalised title matches only, so a similarly named reprint or spin-off is never a match. */
export function exactTitleCandidates(work, candidates) {
  const wanted = new Set(titlesOf(work).map(normalise));
  return candidates.filter((candidate) => wanted.has(normalise(candidate.title)));
}

/** The closest candidates for a human to inspect: exact titles first, then titles that
 * start with or contain the wanted title as words, then other partial titles. */
export function reviewCandidates(work, candidates, limit = 4) {
  const wanted = new Set(titlesOf(work).map(normalise));
  const scored = candidates.map((candidate) => {
    const name = normalise(candidate.title);
    let score = -1;
    for (const title of wanted) {
      if (name === title) score = Math.max(score, 3);
      else if (name.startsWith(`${title} `)) score = Math.max(score, 2);
      else if (` ${name} `.includes(` ${title} `)) score = Math.max(score, 1);
      else if (name.includes(title)) score = Math.max(score, 0);
    }
    return {candidate, score};
  }).filter((entry) => entry.score >= 0);
  return scored
    .sort((a, b) => b.score - a.score || (b.candidate.issues ?? 0) - (a.candidate.issues ?? 0) || a.candidate.id - b.candidate.id)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

/**
 * The verdict for one work: accepted only on an exact title with a known
 * catalogue year and original publisher, each equal to the one candidate's own
 * record; otherwise review with a reason. `work` is
 * {title, originalTitle?, year?, publisher?} and candidates come from
 * parseComicVineVolumes.
 */
export function comicvineVerdict(work, candidates) {
  const exact = exactTitleCandidates(work, candidates);
  const review = (reason, rows = exact) => ({status: 'review', reason, candidates: reviewCandidates(work, rows.length ? rows : candidates)});
  if (exact.length === 0) return review('no exact title candidate');
  let rows = exact;
  if (rows.length > 1 && Number.isInteger(work.year)) rows = rows.filter((candidate) => candidate.year === work.year);
  if (rows.length > 1 && typeof work.publisher === 'string' && work.publisher.trim()) {
    rows = rows.filter((candidate) => publishersMatch(work.publisher, candidate.publisher));
  }
  if (rows.length === 0) return review('no exact title with the catalogue year and publisher');
  if (rows.length > 1) return review('ambiguous: several exact volumes remain');
  const candidate = rows[0];
  if (!Number.isInteger(work.year)) return review('the catalogue records no release year to check', [candidate]);
  if (candidate.year !== work.year) return review(`year differs: catalogue ${work.year}, Comic Vine ${candidate.year ?? 'none'}`, [candidate]);
  if (typeof work.publisher !== 'string' || !work.publisher.trim()) return review('the catalogue records no original publisher to check', [candidate]);
  if (!publishersMatch(work.publisher, candidate.publisher)) return review(`publisher differs: catalogue ${work.publisher}, Comic Vine ${candidate.publisher ?? 'none'}`, [candidate]);
  if (!candidate.siteDetailUrl) return review('the volume has no recorded public page', [candidate]);
  const entry = sourcePageEntry({provider: 'comicvine', id: candidate.id, url: candidate.siteDetailUrl});
  if (!entry) return review('the recorded page is not this Comic Vine volume', [candidate]);
  return {status: 'accepted', candidate, entry};
}
