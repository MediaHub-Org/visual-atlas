#!/usr/bin/env node
// Fetches the in-world years of the Jurassic Park / Jurassic World films from the Jurassic Park Wiki's "Timeline"
// page (CC BY-SA 3.0; one MediaWiki request) and writes public/data/chronology/jurassic.json, with the page
// revision, the retrieval date and how each year was found.
//
//   node scripts/fetch-jurassic-dates.mjs
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {calendar, works} from './chronology/jurassic-pages.mjs';
import {eventYears, sections} from './chronology/jurassic.mjs';

const WIKI = 'https://jurassicpark.fandom.com';
const PAGE = 'Timeline';
const USER_AGENT = 'visual-atlas-pilot/0.1 (local research tool)';

/** The entry of one film from the parsed Timeline sections, or {error} when unmapped. */
export function buildEntry(workId, list, revision, now = new Date()) {
  const target = works[workId];
  if (!target) return {error: `${workId}: not mapped`};
  const said = eventYears(list, target);
  let years = said;
  let raw = said.length ? `"events of" film ${target.number} in ${said.join(', ')}` : `the Timeline never says "events of" film ${target.number}`;
  let field = 'events of';
  if (!said.length && target.fallback) {
    const section = list.find(entry => entry.year === target.fallback.year && entry.text.includes(target.fallback.clue));
    years = section ? [target.fallback.year] : [];
    raw = section ? `editorial year ${target.fallback.year}; its section mentions "${target.fallback.clue}"` : `${raw}; the ${target.fallback.year} section no longer mentions "${target.fallback.clue}"`;
    field = 'editorial year';
  }
  return {
    page: PAGE,
    url: `${WIKI}/wiki/${PAGE}`,
    work_page: `${WIKI}/wiki/${encodeURI(target.page.replace(/ /g, '_'))}`,
    revision,
    retrievedAt: now.toISOString(),
    field,
    raw,
    parsed: years.length > 0,
    periods: years.length ? [{label: null, start: Math.min(...years), end: Math.max(...years), qualifier: 'exact', primary: true}] : [],
  };
}

async function main() {
  const params = new URLSearchParams({action: 'query', prop: 'revisions', rvprop: 'ids|content', rvslots: 'main', format: 'json', titles: PAGE});
  const response = await fetch(`${WIKI}/api.php?${params}`, {headers: {'User-Agent': USER_AGENT}, signal: AbortSignal.timeout(30000)});
  if (!response.ok) throw new Error(`Jurassic Park Wiki ${response.status}`);
  const page = Object.values((await response.json()).query?.pages ?? {})[0];
  const text = page?.revisions?.[0]?.slots?.main?.['*'];
  if (typeof text !== 'string') throw new Error(`"${PAGE}" has no content`);
  const list = sections(text);
  const now = new Date();
  const entries = {};
  let dated = 0;
  for (const workId of Object.keys(works)) {
    const entry = buildEntry(workId, list, page.revisions[0].revid ?? null, now);
    if (entry.error) { console.error(entry.error); continue; }
    entries[workId] = entry;
    if (entry.parsed) dated += 1; else console.log(`${workId}: ${entry.raw}`);
  }
  const out = {
    source: {
      name: 'Jurassic Park Wiki',
      licence: 'CC BY-SA 3.0',
      licence_url: 'https://creativecommons.org/licenses/by-sa/3.0/',
      note: 'Years of the Timeline sections that say the events of each film happen; two films by an editorial year their section must still mention. Not independently verified.',
    },
    calendar,
    generatedAt: now.toISOString(),
    entries,
  };
  const outPath = join(process.cwd(), 'public', 'data', 'chronology', 'jurassic.json');
  await mkdir(dirname(outPath), {recursive: true});
  await writeFile(outPath, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`${list.length} sections · ${dated} of ${Object.keys(works).length} films dated -> ${outPath}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
