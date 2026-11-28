#!/usr/bin/env node
// Checks the editorial year map of the Wizarding World films (scripts/chronology/harry-potter-pages.mjs) against
// the Harry Potter Wiki (public MediaWiki API, one batched request) and writes public/data/chronology/
// harry-potter.json. The wiki is CC BY-SA 3.0; every entry keeps the page, its revision, the retrieval date and
// which clues were found. A film whose page is missing or lacks a clue is kept with no periods.
//
//   node scripts/fetch-harry-potter-dates.mjs
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {calendar, works} from './chronology/harry-potter-pages.mjs';

const WIKI = 'https://harrypotter.fandom.com';
const USER_AGENT = 'visual-atlas-pilot/0.1 (local research tool)';
const pageUrl = title => `${WIKI}/wiki/${encodeURI(title.replace(/ /g, '_'))}`;

/** The entry of one film from the fetched pages (title -> {text, revision}), or {error} when unmapped. */
export function buildEntry(workId, pages, now = new Date()) {
  const target = works[workId];
  if (!target) return {error: `${workId}: not mapped`};
  const page = pages.get(target.page);
  const missing = page ? target.clues.filter(clue => !page.text.includes(clue)) : target.clues;
  const parsed = page !== undefined && missing.length === 0;
  return {
    page: target.page,
    url: pageUrl(target.page),
    revision: page?.revision ?? null,
    retrievedAt: now.toISOString(),
    field: 'editorial map',
    raw: !page ? `page "${target.page}" not found`
      : parsed ? `editorial map to "${target.page}", which mentions ${target.clues.map(clue => `"${clue}"`).join(' and ')}`
        : `"${target.page}" no longer mentions ${missing.map(clue => `"${clue}"`).join(', ')}`,
    parsed,
    periods: parsed ? [{label: null, start: target.start, end: target.end, qualifier: 'exact', primary: true}] : [],
  };
}

async function main() {
  const titles = [...new Set(Object.values(works).map(target => target.page))];
  const params = new URLSearchParams({action: 'query', prop: 'revisions', rvprop: 'ids|content', rvslots: 'main', redirects: '1', format: 'json', titles: titles.join('|')});
  const response = await fetch(`${WIKI}/api.php?${params}`, {headers: {'User-Agent': USER_AGENT}, signal: AbortSignal.timeout(30000)});
  if (!response.ok) throw new Error(`Harry Potter Wiki ${response.status}`);
  const pages = new Map();
  for (const page of Object.values((await response.json()).query?.pages ?? {})) {
    const text = page.revisions?.[0]?.slots?.main?.['*'];
    if (typeof text === 'string') pages.set(page.title, {text, revision: page.revisions[0].revid ?? null});
  }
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
      name: 'Harry Potter Wiki',
      // Not read from a date field: the app says so instead of calling the years the wiki's claim.
      method: 'editorial-map',
      licence: 'CC BY-SA 3.0',
      licence_url: 'https://creativecommons.org/licenses/by-sa/3.0/',
      note: 'The wiki has no in-world date field: years come from an editorial map of each film to the wiki page of its school year or year, kept only while that page mentions the listed clues. Not independently verified.',
    },
    calendar,
    generatedAt: now.toISOString(),
    entries,
  };
  const outPath = join(process.cwd(), 'public', 'data', 'chronology', 'harry-potter.json');
  await mkdir(dirname(outPath), {recursive: true});
  await writeFile(outPath, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`${pages.size} pages · ${dated} of ${Object.keys(works).length} films dated -> ${outPath}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
