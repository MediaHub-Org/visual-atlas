#!/usr/bin/env node
// Public origin pages for the works whose source is recorded only as a numeric
// provider id: IGDB games (a page needs the slug) and Comic Vine volumes (the
// API's own site_detail_url). It writes public/data/source_pages.json, mapping
// the work id to {provider, id, slug?, url} — never a provider payload, a title
// or a credential. src/source-link.ts turns those pages into links.
//
// IDs come from the existing local caches, never from a title search:
//   public/data/igdb_game_metadata.json   (igdbId, matched by fetch-igdb-covers.mjs)
//   public/data/text_metadata.json        (Comic Vine sourceId, every entry
//                                          already checked against title + year)
//
// Usage (call node directly: npm swallows flags after `npm run … --`):
//   node --env-file-if-exists=.env scripts/fetch-source-slugs.mjs --dry-run
//   node --env-file-if-exists=.env scripts/fetch-source-slugs.mjs --only game--portal--1
// IGDB_CLIENT_ID/IGDB_CLIENT_SECRET and COMICVINE_API_KEY live in the ignored .env.
// Existing valid rows are reused, so the script is resumable; --force refetches.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {parseComicVineVolume, parseIgdbSlugRows, publicSourcePages} from './source-pages.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const dryRun = flag('dry-run');
const force = flag('force');
const only = value('only');
const limit = Number.isFinite(Number(value('limit'))) ? Math.max(0, Number(value('limit'))) : Infinity;
const IGDB_DELAY = 350;
const COMICVINE_DELAY = 1100;
const USER_AGENT = 'visual-atlas-local';
const root = process.cwd();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const readJson = (path, fallback) => readFile(path, 'utf8').then(JSON.parse).catch(() => fallback);

const gamesSeed = await readJson(join(root, 'public', 'data', 'media_games_seed.json'), {works: []});
const textSeed = await readJson(join(root, 'public', 'data', 'media_text_seed.json'), {works: []});
const gameMetadata = await readJson(join(root, 'public', 'data', 'igdb_game_metadata.json'), {entries: {}});
const textMetadata = await readJson(join(root, 'public', 'data', 'text_metadata.json'), {entries: {}});
const sourcePath = join(root, 'public', 'data', 'source_pages.json');
const previous = await readJson(sourcePath, {entries: {}});

const gameIds = new Set((Array.isArray(gamesSeed.works) ? gamesSeed.works : [])
  .filter((work) => work?.format === 'video_game' && typeof work.id === 'string').map((work) => work.id));
const comicIds = new Set((Array.isArray(textSeed.works) ? textSeed.works : [])
  .filter((work) => work?.format === 'comic_series' || work?.format === 'graphic_novel').map((work) => work.id));

// Desired id per work, only where the local cache already recorded one.
const desired = new Map();
for (const [workId, row] of Object.entries(gameMetadata?.entries ?? {})) {
  if (gameIds.has(workId) && Number.isInteger(row?.igdbId) && row.igdbId > 0) desired.set(workId, {provider: 'igdb', id: row.igdbId});
}
for (const [workId, row] of Object.entries(textMetadata?.entries ?? {})) {
  if (comicIds.has(workId) && row?.source === 'comicvine' && Number.isInteger(row.sourceId) && row.sourceId > 0) desired.set(workId, {provider: 'comicvine', id: row.sourceId});
}
if (!desired.size) throw new Error('No numeric provider ids in the local caches; refresh public/data/igdb_game_metadata.json and public/data/text_metadata.json first. source_pages.json was left untouched.');
if (only && !desired.has(only)) throw new Error(`No numeric provider id recorded for ${only}`);

// Keep every valid previous row (a transient cache reset must not erase links);
// refresh a row only when its provider id changed or --force is used.
const entries = {...publicSourcePages(previous).entries};
const pending = [];
for (const [workId, wanted] of desired) {
  if (only && workId !== only) continue;
  const prior = entries[workId];
  if (!force && prior && prior.provider === wanted.provider && prior.id === wanted.id) continue;
  // A changed provider id must not leave the old page attached if the fetch fails.
  if (prior && (prior.provider !== wanted.provider || prior.id !== wanted.id)) delete entries[workId];
  pending.push({workId, ...wanted});
}

const igdbPending = pending.filter((item) => item.provider === 'igdb');
const comicVinePending = pending.filter((item) => item.provider === 'comicvine');
if (dryRun) {
  const recorded = [...desired.keys()].filter((workId) => entries[workId]).length;
  console.log(`Dry run: ${igdbPending.length} IGDB and ${comicVinePending.length} Comic Vine pages to fetch; ${recorded} already recorded.`);
  process.exit(0);
}

let lookups = 0;
const take = (items) => items.slice(0, Math.max(0, limit - lookups));

if (igdbPending.length) {
  const clientId = process.env.IGDB_CLIENT_ID?.trim();
  const clientSecret = process.env.IGDB_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) throw new Error('IGDB_CLIENT_ID and IGDB_CLIENT_SECRET are required to fetch IGDB slugs');
  const authResponse = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    headers: {'Content-Type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials'}),
    signal: AbortSignal.timeout(15000),
  });
  if (!authResponse.ok) throw new Error(`Twitch authentication failed (HTTP ${authResponse.status})`);
  const auth = await authResponse.json();
  if (!auth.access_token) throw new Error('Twitch returned no access token');
  const headers = {'Client-ID': clientId, Authorization: `Bearer ${auth.access_token}`, Accept: 'application/json'};
  const queue = take(igdbPending);
  let found = 0;
  for (let offset = 0; offset < queue.length; offset += 50) {
    const chunk = queue.slice(offset, offset + 50);
    const ids = chunk.map((item) => item.id);
    const response = await fetch('https://api.igdb.com/v4/games', {
      method: 'POST',
      headers,
      body: `fields id,slug,url; where id = (${ids.join(',')}); limit 50;`,
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`IGDB HTTP ${response.status}; source_pages.json was left untouched`);
    const pages = parseIgdbSlugRows(await response.json());
    for (const item of chunk) {
      const page = pages.get(item.id);
      if (!page) continue;
      entries[item.workId] = {provider: 'igdb', id: page.id, slug: page.slug, url: page.url};
      found += 1;
    }
    lookups += chunk.length;
    if (offset + 50 < queue.length) await sleep(IGDB_DELAY);
  }
  console.log(`IGDB: recorded ${found} of ${queue.length} requested game pages.`);
}

if (comicVinePending.length && lookups < limit) {
  const key = process.env.COMICVINE_API_KEY?.trim();
  if (!key) throw new Error('COMICVINE_API_KEY is required to fetch Comic Vine volume pages');
  const queue = take(comicVinePending);
  let found = 0;
  for (const item of queue) {
    try {
      const url = new URL(`https://comicvine.gamespot.com/api/volume/4050-${item.id}/`);
      url.search = new URLSearchParams({api_key: key, format: 'json', field_list: 'id,site_detail_url,resource_type'});
      const response = await fetch(url, {headers: {'User-Agent': USER_AGENT}, signal: AbortSignal.timeout(20000)});
      if (response.status === 401 || response.status === 403) throw new Error(`Comic Vine authentication failed (HTTP ${response.status})`);
      if (!response.ok) { console.error(`${item.workId}: Comic Vine HTTP ${response.status}`); continue; }
      const page = parseComicVineVolume(await response.json(), item.id);
      if (!page) continue;
      entries[item.workId] = {provider: 'comicvine', id: page.id, url: page.url};
      found += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/authentication failed/.test(message)) throw error;
      console.error(`${item.workId}: ${message}`);
    } finally {
      lookups += 1;
      await sleep(COMICVINE_DELAY);
    }
  }
  console.log(`Comic Vine: recorded ${found} of ${queue.length} requested volume pages.`);
}

const file = publicSourcePages({generatedAt: new Date().toISOString(), entries});
await writeFile(sourcePath, `${JSON.stringify(file, null, 2)}\n`);
const count = (provider) => Object.values(file.entries).filter((entry) => entry.provider === provider).length;
const missing = [...desired.keys()].filter((workId) => !file.entries[workId]);
console.log(`Saved ${Object.keys(file.entries).length} public source pages (${count('igdb')} IGDB, ${count('comicvine')} Comic Vine); ${missing.length} known id(s) still have no page.`);
