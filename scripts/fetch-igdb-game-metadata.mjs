// Local, provisional IGDB metadata using cover IDs already matched to games.
// It never stores credentials or treats companies as owners. Data from a
// specific edition is not asserted to be the original release.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmdbExpiry} from './tmdb-cache.mjs';
import {normaliseGameTitle} from './igdb-match.mjs';

const clientId = process.env.IGDB_CLIENT_ID?.trim();
const clientSecret = process.env.IGDB_CLIENT_SECRET?.trim();
if (!clientId || !clientSecret) throw new Error('IGDB_CLIENT_ID and IGDB_CLIENT_SECRET are required');
const authResponse = await fetch('https://id.twitch.tv/oauth2/token', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials'}), signal: AbortSignal.timeout(15000)});
if (!authResponse.ok) throw new Error(`Twitch authentication failed (HTTP ${authResponse.status})`);
const auth = await authResponse.json();
if (!auth.access_token) throw new Error('No access token');
const seed = JSON.parse(await readFile('public/data/media_games_seed.json', 'utf8'));
const previous = await readFile('public/data/igdb_game_metadata.json', 'utf8').then(JSON.parse).catch(() => null);
const byId = new Map();
const steamWorks = new Map();
for (const work of seed.works.filter(row => row.format === 'video_game')) {
  for (const ext of ['jpg', 'png', 'webp']) {
    const meta = await readFile(join('public', 'posters', `${work.id}.${ext}.json`), 'utf8').then(JSON.parse).catch(() => null);
    if (meta?.source === 'IGDB' && Number.isInteger(meta.igdbId) && !meta.suppressed && Date.parse(meta.expires) > Date.now()) {
      const entries = byId.get(meta.igdbId) ?? [];
      entries.push(work); byId.set(meta.igdbId, entries); break;
    }
    if (meta?.source === 'Steam' && Number.isInteger(meta.steamId) && !meta.suppressed && Date.parse(meta.expires) > Date.now()) { steamWorks.set(String(meta.steamId), work); break; }
  }
}
// Reuse Steam's exact application IDs through IGDB's external-game mapping;
// never infer a title solely from a search result.
if (steamWorks.size) {
  const headers = {'Client-ID': clientId, Authorization: `Bearer ${auth.access_token}`, Accept: 'application/json'};
  const sourcesResponse = await fetch('https://api.igdb.com/v4/external_game_sources', {method: 'POST', headers, body: 'fields name; where name = "Steam"; limit 10;', signal: AbortSignal.timeout(20000)});
  if (!sourcesResponse.ok) throw new Error(`IGDB source lookup HTTP ${sourcesResponse.status}; existing cache left untouched`);
  const sources = await sourcesResponse.json();
  if (!Array.isArray(sources) || sources.length !== 1 || !Number.isInteger(sources[0].id)) throw new Error('Ambiguous Steam source; existing cache left untouched');
  const uids = [...steamWorks.keys()].map(uid => JSON.stringify(uid)).join(',');
  const lookup = `fields uid,game.name,game.game_type.type,external_game_source.name; where external_game_source = ${sources[0].id} & uid = (${uids}); limit 100;`;
  const externalResponse = await fetch('https://api.igdb.com/v4/external_games', {method: 'POST', headers, body: lookup, signal: AbortSignal.timeout(20000)});
  if (!externalResponse.ok) throw new Error(`IGDB external lookup HTTP ${externalResponse.status}; existing cache left untouched`);
  const external = await externalResponse.json();
  if (!Array.isArray(external) || external.length >= 100) throw new Error('Ambiguous Steam mappings; existing cache left untouched');
  for (const [uid, work] of steamWorks) {
    // A Steam-ID match can also identify an explicitly named remake, such as
    // Counter-Strike: Source. Its release year is still not inferred below.
    const candidates = external.filter(row => row.uid === uid && row.external_game_source?.name === 'Steam' && Number.isInteger(row.game?.id) && normaliseGameTitle(row.game.name) === normaliseGameTitle(work.title) && ['main game', 'standalone expansion', 'remake'].includes(normaliseGameTitle(row.game.game_type?.type)));
    const games = [...new Set(candidates.map(row => row.game.id))];
    if (games.length === 1) { const list = byId.get(games[0]) ?? []; list.push(work); byId.set(games[0], list); }
  }
}
const ids = [...byId.keys()];
// Retain previously cached entries when an individual cover or provider record
// is temporarily unavailable; the reader still ignores expired entries.
const entries = previous?.source === 'IGDB' && previous.entries && typeof previous.entries === 'object' && !Array.isArray(previous.entries) ? {...previous.entries} : {};
// These catalog entries are broader than IGDB's particular computer or port
// record. Do not misrepresent that edition's release as the original release.
const noYear = new Set(['game--minecraft--1', 'game--tetris--1', 'game--castlevania--3', 'game--monster-hunter--2']);
for (let offset = 0; offset < ids.length; offset += 50) {
  const chunk = ids.slice(offset, offset + 50);
  const query = `fields name,cover.image_id,first_release_date,game_type.type,platforms.name,involved_companies.company.name,involved_companies.developer,involved_companies.publisher; where id = (${chunk.join(',')}); limit 50;`;
  const response = await fetch('https://api.igdb.com/v4/games', {method: 'POST', headers: {'Client-ID': clientId, Authorization: `Bearer ${auth.access_token}`, Accept: 'application/json'}, body: query, signal: AbortSignal.timeout(20000)});
  if (!response.ok) throw new Error(`IGDB HTTP ${response.status}; existing cache left untouched`);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Invalid IGDB response; existing cache left untouched');
  for (const row of rows) {
    if (!Number.isInteger(row.id) || !byId.has(row.id)) continue;
    const type = String(row.game_type?.type ?? '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
    const date = Number.isFinite(row.first_release_date) ? new Date(row.first_release_date * 1000) : null;
    const year = date && Number.isFinite(date.getTime()) ? date.getUTCFullYear() : null;
    const unique = values => [...new Set(values.filter(value => typeof value === 'string' && value.trim()).map(value => value.trim()))];
    const platforms = unique((Array.isArray(row.platforms) ? row.platforms : []).map(value => value?.name));
    const companies = Array.isArray(row.involved_companies) ? row.involved_companies : [];
    const developers = unique(companies.filter(value => value?.developer === true).map(value => value.company?.name));
    const publishers = unique(companies.filter(value => value?.publisher === true).map(value => value.company?.name));
    for (const work of byId.get(row.id)) {
      const validYear = !noYear.has(work.id) && ['main game', 'standalone expansion'].includes(type) && Number.isInteger(year) && year >= 1950 && year <= new Date().getUTCFullYear();
      entries[work.id] = {igdbId: row.id, coverImageId: typeof row.cover?.image_id === 'string' && /^[a-zA-Z0-9_-]+$/.test(row.cover.image_id) ? row.cover.image_id : null, year: validYear ? year : null, platforms, developers, publishers, review_status: 'needs_review', expires: tmdbExpiry()};
    }
  }
  await new Promise(resolve => setTimeout(resolve, 350));
}
await writeFile('public/data/igdb_game_metadata.json', `${JSON.stringify({source: 'IGDB', note: 'Local provisional metadata from matched entries; platforms may include later releases.', generatedAt: new Date().toISOString(), entries}, null, 2)}\n`);
console.log(`Saved metadata for ${Object.keys(entries).length} games; ${Object.values(entries).filter(row => row.year).length} have a usable IGDB year. Local cache only.`);
