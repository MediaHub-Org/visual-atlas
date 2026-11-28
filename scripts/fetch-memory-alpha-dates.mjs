#!/usr/bin/env node
// Fetches the in-world years of the seed's Star Trek works from Memory Alpha (public MediaWiki API, batched)
// and writes the committed data file public/data/chronology/star-trek.json. Memory Alpha text is
// CC BY-NC 4.0: every entry keeps the pages read, their revisions, the retrieval date and the raw date fields.
//
//   node scripts/fetch-memory-alpha-dates.mjs
//
// Only years the `date` field links count (never stardates). A work with no linked year is kept with no
// periods. If the fetch fails, nothing is written.
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {allPages, calendar, works} from './chronology/star-trek-pages.mjs';
import {extractDate, linkedYears} from './chronology/memory-alpha.mjs';

const WIKI = 'https://memory-alpha.fandom.com';
const USER_AGENT = 'visual-atlas-pilot/0.1 (local research tool)';
const pageUrl = title => `${WIKI}/wiki/${encodeURI(title.replace(/ /g, '_'))}`;

/** First candidate whose date links a year: {title, raw, years}, or null. */
function firstDated(candidates, pages) {
  for (const title of candidates) {
    const raw = extractDate(pages.get(title)?.text ?? '');
    const years = linkedYears(raw);
    if (years) return {title, raw, years};
  }
  return null;
}

/** The entry of one work from the fetched pages (title -> {text, revision}), or {error} when unmapped. */
export function buildEntry(workId, pages, now = new Date()) {
  const target = works[workId];
  if (!target) return {error: `${workId}: not mapped`};
  const ends = target.page ? [firstDated([target.page], pages)] : [firstDated(target.first, pages), firstDated(target.last, pages)];
  const used = ends.filter(Boolean);
  const parsed = used.length === ends.length;
  const page = target.page ?? target.first[0];
  const start = parsed ? Math.min(...used.map(end => end.years.start)) : null;
  const end = parsed ? Math.max(...used.map(end => end.years.end)) : null;
  return {
    page: used[0]?.title ?? page,
    url: pageUrl(used[0]?.title ?? page),
    revision: pages.get(used[0]?.title ?? page)?.revision ?? null,
    revisions: Object.fromEntries(used.map(end => [end.title, pages.get(end.title)?.revision ?? null])),
    retrievedAt: now.toISOString(),
    field: 'date',
    raw: used.map(end => `${end.title}: ${end.raw}`).join(' | ') || 'no linked year',
    parsed,
    periods: parsed ? [{
      label: target.label ?? null,
      start,
      end,
      qualifier: used.some(item => item.years.circa) ? 'circa' : 'exact',
      primary: true,
    }] : [],
  };
}

async function fetchPages(titles) {
  const pages = new Map();
  for (let index = 0; index < titles.length; index += 25) {
    const params = new URLSearchParams({action: 'query', prop: 'revisions', rvprop: 'ids|content', rvslots: 'main', format: 'json', titles: titles.slice(index, index + 25).join('|')});
    const response = await fetch(`${WIKI}/api.php?${params}`, {headers: {'User-Agent': USER_AGENT}, signal: AbortSignal.timeout(30000)});
    if (!response.ok) throw new Error(`Memory Alpha ${response.status}`);
    for (const page of Object.values((await response.json()).query?.pages ?? {})) {
      const text = page.revisions?.[0]?.slots?.main?.['*'];
      if (typeof text === 'string') pages.set(page.title, {text, revision: page.revisions[0].revid ?? null});
    }
  }
  return pages;
}

async function main() {
  const pages = await fetchPages(allPages());
  const now = new Date();
  const entries = {};
  let dated = 0;
  for (const workId of Object.keys(works)) {
    const entry = buildEntry(workId, pages, now);
    if (entry.error) { console.error(entry.error); continue; }
    entries[workId] = entry;
    if (entry.parsed) dated += 1; else console.log(`${workId}: ${entry.raw}`);
  }
  const out = {
    source: {
      name: 'Memory Alpha',
      licence: 'CC BY-NC 4.0',
      licence_url: 'https://creativecommons.org/licenses/by-nc/4.0/',
      note: 'In-world years linked in the date field of Memory Alpha (a fan wiki) film and episode pages; not independently verified.',
    },
    calendar,
    generatedAt: now.toISOString(),
    entries,
  };
  const outPath = join(process.cwd(), 'public', 'data', 'chronology', 'star-trek.json');
  await mkdir(dirname(outPath), {recursive: true});
  await writeFile(outPath, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`${pages.size} pages · ${dated} of ${Object.keys(works).length} works dated -> ${outPath}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
