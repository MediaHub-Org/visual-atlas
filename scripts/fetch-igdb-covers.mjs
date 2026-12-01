// Local, provisional IGDB cover cache. Never exposes credentials to the browser
// or overwrites an existing user cover. Ambiguous results are skipped.
// node --env-file-if-exists=.env scripts/fetch-igdb-covers.mjs [--limit N] [--only work-id] [--franchises id,id]
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chooseIgdbGame, queryOf} from './igdb-match.mjs';
import {tmdbExpiry} from './tmdb-cache.mjs';

const clientId = process.env.IGDB_CLIENT_ID?.trim();
const clientSecret = process.env.IGDB_CLIENT_SECRET?.trim();
if (!clientId || !clientSecret) {
  console.error('IGDB_CLIENT_ID and IGDB_CLIENT_SECRET are required in the local .env file.');
  process.exit(1);
}
const args = process.argv.slice(2);
const option = name => { const i = args.indexOf(`--${name}`); return i < 0 ? undefined : args[i + 1]; };
const limit = Number(option('limit') ?? 300);
if (!Number.isInteger(limit) || limit < 1 || limit > 10000) throw new Error('Invalid --limit');
const seed = JSON.parse(await readFile('public/data/media_games_seed.json', 'utf8'));
const franchises = option('franchises')?.split(',').filter(Boolean);
if (franchises?.some(id => !seed.franchises.some(row => row.id === id))) throw new Error('Unknown franchise id');
const allowedWorks = franchises && new Set(seed.memberships.filter(row => franchises.includes(row.franchise_id)).map(row => row.work_id));
const works = seed.works.filter(work => work.format === 'video_game' && (!option('only') || work.id === option('only')) && (!allowedWorks || allowedWorks.has(work.id)));
if (option('only') && !works.length) throw new Error('Unknown game id');
const authResponse = await fetch('https://id.twitch.tv/oauth2/token', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials'}), signal: AbortSignal.timeout(15000)});
if (!authResponse.ok) throw new Error(`Twitch authentication failed (HTTP ${authResponse.status})`);
const auth = await authResponse.json();
if (typeof auth.access_token !== 'string' || !auth.access_token) throw new Error('Twitch did not return an access token');
const dir = join(process.cwd(), 'public', 'posters');
await mkdir(dir, {recursive: true});
let attempted = 0, saved = 0, skipped = 0;
for (const work of works) {
  const existing = await Promise.all(['jpg', 'png', 'webp'].map(ext => readFile(join(dir, `${work.id}.${ext}`)).then(() => true).catch(() => false)));
  if (existing.some(Boolean)) continue;
  if (attempted >= limit) break;
  attempted++;
  try {
    const {title} = queryOf(work);
    // Search is relevance-ranked and may truncate the exact record behind mods.
    // Equality returns homonyms together so the year/type checks can reject ties.
    const query = `fields name,cover.image_id,first_release_date,game_type.type; where name = ${JSON.stringify(title)}; limit 50;`;
    const response = await fetch('https://api.igdb.com/v4/games', {method: 'POST', headers: {'Client-ID': clientId, Authorization: `Bearer ${auth.access_token}`, Accept: 'application/json'}, body: query, signal: AbortSignal.timeout(15000)});
    if (!response.ok) throw new Error(`IGDB HTTP ${response.status}`);
    const match = chooseIgdbGame(work, await response.json());
    if (!match) { console.log(`${work.title}: no unique verified match`); skipped++; continue; }
    const imageUrl = `https://images.igdb.com/igdb/image/upload/t_cover_big/${match.cover.image_id}.jpg`;
    const image = await fetch(imageUrl, {signal: AbortSignal.timeout(15000)});
    const bytes = new Uint8Array(await image.arrayBuffer());
    if (!image.ok || !image.headers.get('content-type')?.startsWith('image/jpeg') || bytes.length < 1000 || bytes.length > 5000000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Invalid image');
    const file = join(dir, `${work.id}.jpg`);
    // Exclusive create protects a cover saved while the request was in flight.
    await writeFile(file, bytes, {flag: 'wx'});
    const now = new Date();
    await writeFile(`${file}.json`, JSON.stringify({source: 'IGDB', sourceUrl: 'https://www.igdb.com/', imageUrl, igdbId: match.id, matchedTitle: match.name, matchedYear: Number.isFinite(match.first_release_date) ? new Date(match.first_release_date * 1000).getUTCFullYear() : null, match: 'exact_unique_provisional', review_status: 'needs_review', cachedAt: now.toISOString(), expires: tmdbExpiry(now), sha256: createHash('sha256').update(bytes).digest('hex')}, null, 2));
    console.log(`${work.title}: saved`); saved++;
  } catch (error) { console.error(`${work.title}: ${error.message}`); skipped++; }
  finally { await new Promise(resolve => setTimeout(resolve, 350)); }
}
console.log(`Saved ${saved}; skipped ${skipped}; attempted ${attempted}. Images remain local.`);
