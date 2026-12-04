#!/usr/bin/env node
// Find Comic Vine volumes for the comics that still have no recorded source page.
// A work is linked only when the catalogue already records its title AND release
// year AND original publisher, and all three equal one volume's own record; every
// other result goes to docs/comicvine-review.md for a human. The Comic Vine key is
// read in this process (.env or the environment) and is never written anywhere.
//
// Usage (call node directly: npm swallows flags after `npm run … --`):
//   node --env-file-if-exists=.env scripts/fetch-comicvine-sources.mjs --dry-run
//   node --env-file-if-exists=.env scripts/fetch-comicvine-sources.mjs --limit 10
//   node --env-file-if-exists=.env scripts/fetch-comicvine-sources.mjs --only text--maus
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {comicvineVerdict, parseComicVineVolumes} from './comicvine-sources.mjs';
import {publicSourcePages} from './source-pages.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name) => { const at = args.indexOf(`--${name}`); return at >= 0 ? args[at + 1] : undefined; };
const dryRun = flag('dry-run');
const only = value('only');
const limit = Number.isFinite(Number(value('limit'))) && Number(value('limit')) >= 0 ? Number(value('limit')) : Infinity;
const DELAY = 1100;
const USER_AGENT = 'visual-atlas-local/0.1 (source review)';
const root = process.cwd();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const readJson = (path, fallback) => readFile(path, 'utf8').then(JSON.parse).catch(() => fallback);
const FIELD_LIST = 'id,name,start_year,publisher,count_of_issues,site_detail_url';

const key = process.env.COMICVINE_API_KEY?.trim();
if (!key) {
  console.error('COMICVINE_API_KEY is required (read from .env or the environment; never printed).');
  process.exit(1);
}

const seedPath = join(root, 'public', 'data', 'media_text_seed.json');
const sourcePath = join(root, 'public', 'data', 'source_pages.json');
const reviewPath = join(root, 'docs', 'comicvine-review.md');
const NOTES_MARKER = '<!-- curator notes: kept across runs -->';
const cachePath = join(root, 'out', 'audit', 'comicvine-candidates.json');
const seed = await readJson(seedPath, {works: [], companies: [], work_company_credits: []});
const previous = await readJson(sourcePath, {entries: {}});
const cached = flag('refresh') ? {works: {}} : await readJson(cachePath, {works: {}});
if (typeof cached.works !== 'object' || cached.works === null) cached.works = {};
const entries = {...publicSourcePages(previous).entries};

// The text seed reuses some company rows of the video seed (DC, Shueisha), so both are read.
const videoSeed = await readJson(join(root, 'public', 'data', 'media_atlas_seed.json'), {companies: []});
const companies = new Map([videoSeed.companies, seed.companies].flatMap((rows) => (Array.isArray(rows) ? rows : []))
  .filter((row) => row && typeof row.id === 'string').map((row) => [row.id, row.name]));
const originalPublisher = new Map();
for (const credit of Array.isArray(seed.work_company_credits) ? seed.work_company_credits : []) {
  if (credit?.role !== 'original_publisher' || typeof credit.work_id !== 'string') continue;
  const name = companies.get(credit.company_id);
  if (typeof name === 'string' && name.trim()) originalPublisher.set(credit.work_id, name);
}

const comics = (Array.isArray(seed.works) ? seed.works : [])
  .filter((work) => (work?.format === 'comic_series' || work?.format === 'graphic_novel') && typeof work.id === 'string')
  .filter((work) => !entries[work.id]);
const queue = comics.filter((work) => !only || work.id === only);
if (!queue.length) {
  console.log(only ? `No missing Comic Vine page for ${only}.` : 'Every comic already has a source page.');
  process.exit(0);
}

const headers = {'User-Agent': USER_AGENT};
const request = async (url) => {
  const response = await fetch(url, {headers, signal: AbortSignal.timeout(20000)});
  if (response.status === 401 || response.status === 403) throw new Error(`Comic Vine authentication failed (HTTP ${response.status})`);
  if (response.status === 420 || response.status === 429) {
    const error = new Error('Comic Vine rate limit reached');
    error.rateLimited = true;
    throw error;
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

/**
 * Two views of the same title: the ranked search (20 rows) always, and, only when
 * the catalogue can actually verify a volume, the name-filtered volume list. The
 * ranked list misses the original run behind translations and collected editions;
 * the filter list is larger but not ranked, so both are merged by volume id.
 */
async function candidatesFor(work, deep) {
  const search = new URL('https://comicvine.gamespot.com/api/search/');
  search.search = new URLSearchParams({api_key: key, format: 'json', resources: 'volume', query: work.title, limit: '20', field_list: FIELD_LIST});
  const rows = parseComicVineVolumes(await request(search));
  if (!deep) return rows;
  const name = work.title.replaceAll(',', ' ').trim();
  for (let offset = 0; offset < 300; offset += 100) {
    const page = new URL('https://comicvine.gamespot.com/api/volumes/');
    page.search = new URLSearchParams({api_key: key, format: 'json', filter: `name:${name}`, limit: '100', offset: String(offset), field_list: FIELD_LIST});
    await sleep(DELAY);
    const json = await request(page);
    const found = parseComicVineVolumes(json);
    rows.push(...found);
    if (found.length < 100 || offset + 100 >= Number(json?.number_of_total_results ?? 0)) break;
  }
  return [...new Map(rows.map((row) => [row.id, row])).values()];
}

const review = [];
let accepted = 0;
let checked = 0;
let rateLimited = false;

for (const work of queue) {
  if (checked >= limit) break;
  const catalogue = {
    title: work.title,
    originalTitle: typeof work.original_title === 'string' ? work.original_title : null,
    year: Number.isInteger(work.release_year) ? work.release_year : null,
    publisher: originalPublisher.get(work.id) ?? (typeof work.publisher === 'string' ? work.publisher : null),
  };
  let fromCache = false;
  try {
    let candidates = cached?.works?.[work.id]?.candidates;
    if (!Array.isArray(candidates)) {
      candidates = await candidatesFor(work, catalogue.year !== null && catalogue.publisher !== null);
    } else {
      fromCache = true;
      console.log(`${work.id}: using cached candidates`);
    }
    if (candidates.length || !cached?.works?.[work.id]) cached.works = {...cached.works, [work.id]: {candidates}};
    const verdict = comicvineVerdict(catalogue, candidates);
    if (verdict.status === 'accepted') {
      entries[work.id] = verdict.entry;
      accepted += 1;
      console.log(`${work.id}: linked volume ${verdict.entry.id} (${verdict.candidate.title}, ${verdict.candidate.year ?? 'no year'}, ${verdict.candidate.publisher ?? 'no publisher'})`);
    } else {
      review.push({work, catalogue, reason: verdict.reason, candidates: verdict.candidates});
      console.log(`${work.id}: review — ${verdict.reason}`);
    }
  } catch (error) {
    if (error?.rateLimited) {
      console.error('Comic Vine rate limit reached; stopping with the results gathered so far.');
      rateLimited = true;
      break;
    }
    const message = error instanceof Error ? error.message : String(error);
    if (/authentication failed/.test(message)) throw error;
    review.push({work, catalogue, reason: `request failed: ${message}`, candidates: []});
    console.error(`${work.id}: ${message}`);
  } finally {
    checked += 1;
    if (!fromCache) await sleep(DELAY);
  }
}

const stamp = new Date().toISOString();
const partial = Boolean(only) || limit !== Infinity || rateLimited;
if (!dryRun) {
  await mkdir(join(root, 'out', 'audit'), {recursive: true});
  await writeFile(cachePath, `${JSON.stringify({generatedAt: stamp, works: cached.works}, null, 2)}\n`);
  // A run that links nothing leaves source_pages.json untouched: the review list
  // is the only output, so the committed data does not churn on every run.
  if (accepted > 0) {
    const next = publicSourcePages({generatedAt: stamp, entries});
    await writeFile(sourcePath, `${JSON.stringify(next, null, 2)}\n`);
  }
  const cell = (text) => String(text ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
  const link = (candidate) => `${candidate.siteDetailUrl ? `[${cell(candidate.title)}](${candidate.siteDetailUrl})` : cell(candidate.title)} (${candidate.year ?? 'year unknown'} · ${cell(candidate.publisher ?? 'publisher unknown')}, Comic Vine #${candidate.id})`;
  const withoutYear = review.filter((row) => row.catalogue.year === null).length;
  const withoutPublisher = review.filter((row) => row.catalogue.publisher === null).length;
  const lines = [
    '# Comic Vine source review',
    '',
    `Generated by \`scripts/fetch-comicvine-sources.mjs\` on ${stamp}. Do not hand-edit the candidate columns; re-run the script instead.`,
    '',
    'A volume is linked only where the catalogue already records the title, the first-publication year **and** the original publisher, and all three equal the volume\'s own record. Every row below is a candidate, not a claim: check the title, year and publisher before adding it to `public/data/source_pages.json`.',
    '',
    `- Linked in this run: **${accepted}**`,
    `- Waiting for review: **${review.length}**`,
    `- Of those, **${withoutYear}** have no first-publication year and **${withoutPublisher}** no original publisher in the catalogue, so a title alone cannot verify them.`,
    ...(rateLimited ? ['- The run stopped at Comic Vine\'s rate limit; re-run later to finish the queue.'] : []),
    '',
    '| Work | Catalogue title | Year | Original publisher | Why it needs review | Closest Comic Vine candidates |',
    '|------|-----------------|------|--------------------|---------------------|-------------------------------|',
    ...review.map((row) => `| \`${row.work.id}\` | ${cell(row.work.title)} | ${row.catalogue.year ?? '—'} | ${cell(row.catalogue.publisher ?? '—')} | ${cell(row.reason)} | ${row.candidates.length ? row.candidates.map(link).join('<br>') : '—'} |`),
    '',
    'To accept one after checking it, add the row to `public/data/source_pages.json`:',
    '',
    '```json',
    '"<work id>": {"provider": "comicvine", "id": <volume id>, "url": "<the volume\'s own site_detail_url>"}',
    '```',
    '',
  ];
  if (partial) {
    // A --only/--limit spot check (or a rate-limited run) must not replace the
    // committed review with an incomplete one; keep the data here instead.
    await writeFile(join(root, 'out', 'audit', 'comicvine-review-partial.md'), `${lines.join('\n')}\n`);
    console.log('Partial run: docs/comicvine-review.md was left unchanged (see out/audit/comicvine-review-partial.md).');
  } else {
    await mkdir(join(root, 'docs'), {recursive: true});
    // The curator's notes after NOTES_MARKER are hand-written and survive every run.
    const previousReview = await readFile(reviewPath, 'utf8').catch(() => '');
    const notes = previousReview.includes(NOTES_MARKER) ? previousReview.slice(previousReview.indexOf(NOTES_MARKER)) : '';
    await writeFile(reviewPath, `${lines.join('\n')}\n${notes}`);
  }
}

console.log(`${dryRun ? 'Dry run: ' : ''}${accepted} linked, ${review.length} for review, ${checked} searched${rateLimited ? ' (rate limited)' : ''}.`);
