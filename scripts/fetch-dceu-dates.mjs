#!/usr/bin/env node
// Fetches the in-world years of the seed's DCEU films from the DC Extended Universe Wiki's event timeline
// (Template:TimelineNavigation lists the year and decade pages; a few batched MediaWiki API requests) and
// writes the committed data file public/data/chronology/dceu.json. Fan-wiki text is CC BY-SA 3.0: every entry
// keeps the pages read, their revisions, the retrieval date and the event counts that decided its year.
//
//   node scripts/fetch-dceu-dates.mjs
//
// A film's year is the year with the most events tagged with its Media button. A film with no tagged event,
// or with two years tied, is kept with no periods. If the fetch fails, nothing is written.
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {calendar, works} from './chronology/dceu-pages.mjs';
import {mainYear, navigationPages, taggedEvents} from './chronology/dceu-timeline.mjs';

const WIKI = 'https://dcextendeduniverse.fandom.com';
const USER_AGENT = 'visual-atlas-pilot/0.1 (local research tool)';
const pageUrl = title => `${WIKI}/wiki/${encodeURI(title.replace(/ /g, '_'))}`;
const yearText = year => (year < 0 ? `${-year} BC` : String(year));

/** The entry of one film from all tagged events, or {error} when the film is not mapped. */
export function buildEntry(workId, events, revisions, now = new Date()) {
  const target = works[workId];
  if (!target) return {error: `${workId}: not mapped`};
  const found = mainYear(events, target.codes);
  const raw = found
    ? `${found.count} of ${found.total} events tagged ${target.codes.join('/')} fall in ${yearText(found.year)}`
      + (found.others.length ? ` (next: ${found.others.map(([year, count]) => `${yearText(year)} ×${count}`).join(', ')})` : '')
    : `no single year: events tagged ${target.codes.join('/')} are missing or tied`;
  return {
    page: 'Timeline',
    url: pageUrl('Timeline'),
    work_page: pageUrl(target.page),
    // Many pages decide one year: their revisions are kept per page, not as one number.
    revision: null,
    revisions,
    retrievedAt: now.toISOString(),
    field: 'Media button',
    raw,
    parsed: found !== null,
    periods: found ? [{label: null, start: found.year, end: found.year, qualifier: 'exact', primary: true}] : [],
  };
}

async function fetchPages(titles) {
  const out = [];
  for (let index = 0; index < titles.length; index += 25) {
    const params = new URLSearchParams({action: 'query', prop: 'revisions', rvprop: 'ids|content', rvslots: 'main', redirects: '1', format: 'json', titles: titles.slice(index, index + 25).join('|')});
    const response = await fetch(`${WIKI}/api.php?${params}`, {headers: {'User-Agent': USER_AGENT}, signal: AbortSignal.timeout(30000)});
    if (!response.ok) throw new Error(`DCEU Wiki ${response.status}`);
    for (const page of Object.values((await response.json()).query?.pages ?? {})) {
      const text = page.revisions?.[0]?.slots?.main?.['*'];
      if (typeof text === 'string') out.push({title: page.title, revision: page.revisions[0].revid ?? null, text});
    }
  }
  return out;
}

async function main() {
  const [template] = await fetchPages(['Template:TimelineNavigation']);
  if (!template) throw new Error('Template:TimelineNavigation has no content');
  const pages = await fetchPages(navigationPages(template.text));
  const events = pages.flatMap(page => taggedEvents(page.title, page.text));
  const revisions = Object.fromEntries(pages.map(page => [page.title, page.revision]));
  const now = new Date();
  const entries = {};
  let dated = 0;
  for (const workId of Object.keys(works)) {
    const entry = buildEntry(workId, events, revisions, now);
    if (entry.error) { console.error(entry.error); continue; }
    entries[workId] = entry;
    if (entry.parsed) dated += 1; else console.log(`${workId}: ${entry.raw}`);
  }
  const out = {
    source: {
      name: 'DC Extended Universe Wiki',
      licence: 'CC BY-SA 3.0',
      licence_url: 'https://creativecommons.org/licenses/by-sa/3.0/',
      note: 'In-world years derived from the DC Extended Universe Wiki (a fan wiki) event timeline: the year with the most events tagged with the film. Not independently verified.',
    },
    calendar,
    generatedAt: now.toISOString(),
    entries,
  };
  const outPath = join(process.cwd(), 'public', 'data', 'chronology', 'dceu.json');
  await mkdir(dirname(outPath), {recursive: true});
  await writeFile(outPath, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`${pages.length} timeline pages · ${events.length} tagged events · ${dated} of ${Object.keys(works).length} films dated -> ${outPath}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
