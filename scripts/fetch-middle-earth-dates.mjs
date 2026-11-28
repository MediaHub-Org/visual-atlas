#!/usr/bin/env node
// Fetches the in-world years of the seed's Middle-earth works from The One Wiki to Rule Them All
// (lotr.fandom.com, CC BY-SA; one batched MediaWiki request) and writes public/data/chronology/middle-earth.json.
// Every entry keeps the pages read, their revisions, the retrieval date and the raw date fields or clues.
//
//   node scripts/fetch-middle-earth-dates.mjs
//
// A page with a `date` field must link an age year; a year page must mention its clues. Otherwise the work is
// kept with no periods. If the fetch fails, nothing is written. (Tolkien Gateway answers automated clients with
// a browser challenge, so it is not used.)
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {calendar, works} from './chronology/middle-earth-pages.mjs';
import {extractDate, linkedAgeYears, titleYear} from './chronology/middle-earth.mjs';

const WIKI = 'https://lotr.fandom.com';
const USER_AGENT = 'visual-atlas-pilot/0.1 (local research tool)';
const pageUrl = title => `${WIKI}/wiki/${encodeURI(title.replace(/ /g, '_'))}`;

/** Years one page gives: from its date field, else from a year-page title whose text mentions every clue. */
export function readPage(target, page) {
  if (!page) return {years: [], how: `"${target.page}" not found`};
  const date = extractDate(page.text);
  if (date) {
    const years = linkedAgeYears(date);
    return {years, how: years.length ? `${target.page}: date ${date}` : `${target.page}: date "${date}" links no age year`, editorial: false};
  }
  const year = titleYear(target.page);
  const missing = (target.clues ?? []).filter(clue => !page.text.includes(clue));
  if (year === null || !target.clues?.length) return {years: [], how: `${target.page}: no date field`};
  if (missing.length) return {years: [], how: `${target.page} no longer mentions ${missing.join(', ')}`};
  return {years: [year], how: `${target.page} (year page, mentions ${target.clues.join(', ')})`, editorial: true};
}

/** The entry of one work from the fetched pages (title -> {text, revision}), or {error} when unmapped. */
export function buildEntry(workId, pages, now = new Date()) {
  const targets = works[workId];
  if (!targets) return {error: `${workId}: not mapped`};
  const reads = targets.map(target => readPage(target, pages.get(target.page)));
  const parsed = reads.every(read => read.years.length > 0);
  const years = reads.flatMap(read => read.years);
  return {
    page: targets[0].page,
    url: pageUrl(targets[0].page),
    revision: pages.get(targets[0].page)?.revision ?? null,
    revisions: Object.fromEntries(targets.map(target => [target.page, pages.get(target.page)?.revision ?? null])),
    retrievedAt: now.toISOString(),
    field: reads.some(read => read.editorial) ? 'date / editorial year page' : 'date',
    raw: reads.map(read => read.how).join(' | '),
    parsed,
    periods: parsed ? [{label: null, start: Math.min(...years), end: Math.max(...years), qualifier: 'exact', primary: true}] : [],
  };
}

async function main() {
  const titles = [...new Set(Object.values(works).flat().map(target => target.page))];
  const params = new URLSearchParams({action: 'query', prop: 'revisions', rvprop: 'ids|content', rvslots: 'main', redirects: '1', format: 'json', titles: titles.join('|')});
  const response = await fetch(`${WIKI}/api.php?${params}`, {headers: {'User-Agent': USER_AGENT}, signal: AbortSignal.timeout(30000)});
  if (!response.ok) throw new Error(`LOTR Wiki ${response.status}`);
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
      name: 'The One Wiki to Rule Them All',
      licence: 'CC BY-SA 3.0',
      licence_url: 'https://creativecommons.org/licenses/by-sa/3.0/',
      note: 'Middle-earth years linked in the date field of event pages, or the year of a year page that mentions the film (an editorial choice). Not independently verified.',
    },
    calendar,
    generatedAt: now.toISOString(),
    entries,
  };
  const outPath = join(process.cwd(), 'public', 'data', 'chronology', 'middle-earth.json');
  await mkdir(dirname(outPath), {recursive: true});
  await writeFile(outPath, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`${pages.size} pages · ${dated} of ${Object.keys(works).length} works dated -> ${outPath}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
