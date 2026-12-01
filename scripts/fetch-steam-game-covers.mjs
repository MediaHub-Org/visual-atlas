// Locally cache explicitly identified Steam covers. Never match by title alone.
// Covers remain local; no redistribution or image-rights claim is made.
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmdbExpiry} from './tmdb-cache.mjs';

const entries = [
  ['game--counter-strike--1', 10, 'Counter-Strike'],
  ['game--counter-strike--2', 80, 'Counter-Strike: Condition Zero'],
  ['game--counter-strike--3', 240, 'Counter-Strike: Source'],
  ['game--counter-strike--4', 730, 'Counter-Strike 2'],
  ['game--dota--1', 570, 'Dota 2'],
  ['game--elden-ring--1', 1245620, 'ELDEN RING'],
  ['game--elden-ring--2', 2622380, 'ELDEN RING NIGHTREIGN'],
  ['game--civilization--5', 8930, "Sid Meier's Civilization V"],
  ['game--civilization--6', 289070, "Sid Meier's Civilization VI"],
  ['game--fallout--5', 377160, 'Fallout 4'],
  ['game--monster-hunter--4', 582010, 'Monster Hunter: World'],
  ['game--minecraft--4', 1928870, 'Minecraft Legends'],
  ['game--league-of-legends--6', 1276800, 'CONVERGENCE: A League of Legends Story'],
  ['game--portal--1', 400, 'Portal'],
  ['game--assassins-creed--8', 242050, "Assassin's Creed IV Black Flag"],
];
const seed = JSON.parse(await readFile('public/data/media_games_seed.json', 'utf8'));
const ids = new Set(seed.works.filter(work => work.format === 'video_game').map(work => work.id));
const dir = join(process.cwd(), 'public', 'posters');
await mkdir(dir, {recursive: true});
let saved = 0, skipped = 0;
const onlyAt = process.argv.indexOf('--only');
const only = onlyAt < 0 ? null : process.argv[onlyAt + 1];
if (onlyAt >= 0 && !entries.some(([id]) => id === only)) throw new Error('Unknown reviewed Steam game id');
const normaliseTitle = text => typeof text === 'string' ? text.replace(/[®™]/g, '').replace(/[’‘]/g, "'").trim().toLowerCase() : '';
for (const [id, steamId, expected] of entries) {
  if (only && id !== only) continue;
  if (!ids.has(id)) throw new Error(`Unknown game ${id}`);
  const file = join(dir, `${id}.jpg`);
  const existing = await Promise.all(['jpg', 'png', 'webp'].map(ext => readFile(join(dir, `${id}.${ext}`)).then(() => true).catch(() => false)));
  if (existing.some(Boolean)) { skipped++; continue; }
  try {
    const api = await fetch(`https://store.steampowered.com/api/appdetails?appids=${steamId}&l=english&cc=us`, {signal: AbortSignal.timeout(15000)}).then(response => response.json());
    const data = api?.[steamId]?.data;
    if (!api?.[steamId]?.success || data?.type !== 'game' || normaliseTitle(data?.name) !== normaliseTitle(expected)) { console.log(`${id}: source title differs; skipped`); skipped++; continue; }
    const url = `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${steamId}/library_600x900.jpg`;
    const response = await fetch(url, {signal: AbortSignal.timeout(15000)});
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/jpeg') || bytes.length < 1000 || bytes.length > 5000000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('No valid cover');
    await writeFile(file, bytes);
    const now = new Date();
    await writeFile(`${file}.json`, JSON.stringify({source: 'Steam', sourceUrl: `https://store.steampowered.com/app/${steamId}/`, imageUrl: url, steamId, matchedTitle: data.name, cachedAt: now.toISOString(), expires: tmdbExpiry(now), sha256: createHash('sha256').update(bytes).digest('hex')}, null, 2));
    console.log(`${id}: saved`); saved++;
  } catch (error) { console.log(`${id}: ${error.message}`); skipped++; }
  await new Promise(resolve => setTimeout(resolve, 350));
}
console.log(`Saved ${saved}; skipped ${skipped}. Covers are local only.`);
