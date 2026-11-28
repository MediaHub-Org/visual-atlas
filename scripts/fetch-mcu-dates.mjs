#!/usr/bin/env node
// Fetches the in-world dates of the seed's Marvel Cinematic Universe works from the MCU Wiki's
// "Chronological Order/Viewing Timeline" table (public MediaWiki API, one request) and writes the
// committed data file public/data/chronology/mcu.json. Fan-wiki text is CC BY-SA 3.0: every entry keeps
// the source page, its revision, the retrieval date and the raw Dates cells it was read from.
//
//   node scripts/fetch-mcu-dates.mjs
//
// A work whose Dates cells name no year (Loki: "Outside of Space-Time") is kept with its raw text and no
// periods; a work missing from the table is reported, not invented. If the fetch fails, nothing is written.
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {calendar, SOURCE_PAGE, works} from './chronology/mcu-pages.mjs';
import {parseRows, periodOf, plain} from './chronology/mcu-timeline.mjs';

const WIKI = 'https://marvelcinematicuniverse.fandom.com';
const USER_AGENT = 'visual-atlas-pilot/0.1 (local research tool)';
const pageUrl = title => `${WIKI}/wiki/${encodeURI(title.replace(/ /g, '_'))}`;

/** The entry of one work from the table rows, or {error} when no row names it. */
export function buildEntry(workId, rows, revision, now = new Date()) {
  const target = works[workId];
  if (!target) return {error: `${workId}: not mapped`};
  const matched = target.episodes
    ? rows.filter(row => new RegExp(target.episodes).test(row.label))
    : rows.filter(row => row.page === target.page);
  if (matched.length === 0) return {error: `${workId}: no row for "${target.page}"`};
  const {parsed, periods} = periodOf(matched);
  const cells = matched.map(row => plain(row.dates));
  return {
    page: SOURCE_PAGE,
    url: pageUrl(SOURCE_PAGE),
    work_page: pageUrl(target.page),
    revision,
    retrievedAt: now.toISOString(),
    field: 'Dates',
    rows: matched.length,
    raw: matched.length === 1 ? cells[0] : `${cells[0]} … ${cells[cells.length - 1]}`,
    parsed,
    periods,
  };
}

async function main() {
  const params = new URLSearchParams({action: 'query', prop: 'revisions', rvprop: 'ids|content', rvslots: 'main', redirects: '1', format: 'json', titles: SOURCE_PAGE});
  const response = await fetch(`${WIKI}/api.php?${params}`, {headers: {'User-Agent': USER_AGENT}, signal: AbortSignal.timeout(30000)});
  if (!response.ok) throw new Error(`MCU Wiki ${response.status}`);
  const page = Object.values((await response.json()).query?.pages ?? {})[0];
  const wikitext = page?.revisions?.[0]?.slots?.main?.['*'];
  if (typeof wikitext !== 'string') throw new Error(`"${SOURCE_PAGE}" has no content`);
  const revision = page.revisions[0].revid ?? null;
  const rows = parseRows(wikitext);
  const now = new Date();
  const entries = {};
  let dated = 0, undated = 0;
  for (const workId of Object.keys(works)) {
    const entry = buildEntry(workId, rows, revision, now);
    if (entry.error) { console.error(entry.error); continue; }
    entries[workId] = entry;
    if (entry.parsed) dated += 1; else { undated += 1; console.log(`${workId}: no year in "${entry.raw}"`); }
  }
  const out = {
    source: {
      name: 'Marvel Cinematic Universe Wiki',
      licence: 'CC BY-SA 3.0',
      licence_url: 'https://creativecommons.org/licenses/by-sa/3.0/',
      note: 'In-world dates as stated by the MCU Wiki (a fan wiki) in its Viewing Timeline; not independently verified.',
    },
    calendar,
    generatedAt: now.toISOString(),
    entries,
  };
  const outPath = join(process.cwd(), 'public', 'data', 'chronology', 'mcu.json');
  await mkdir(dirname(outPath), {recursive: true});
  await writeFile(outPath, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`${rows.length} table rows · ${dated} dated · ${undated} without a year · revision ${revision} -> ${outPath}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
