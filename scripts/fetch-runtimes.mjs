// Local, expiring TMDB cache. Only accept movie IDs from a poster match whose
// original release year agrees with the seed and the movie details response.
// node --env-file-if-exists=.env scripts/fetch-runtimes.mjs [--limit 30]
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmdbExpiry} from './tmdb-cache.mjs';

const key = process.env.TMDB_API_KEY?.trim();
if (!key) throw new Error('TMDB_API_KEY is not configured');
const args = process.argv.slice(2);
const index = args.indexOf('--limit');
const limit = index >= 0 ? Number(args[index + 1]) : Infinity;
if (!(limit > 0)) throw new Error('--limit must be positive');
const root = process.cwd();
const seed = JSON.parse(await readFile(join(root, 'public/data/media_atlas_seed.json'), 'utf8'));
const path = join(root, 'public/data/tmdb_runtimes.json');
const cache = JSON.parse(await readFile(path, 'utf8').catch(() => '{"entries":{}}'));
cache.source = 'TMDB';
cache.note = 'Imported runtime in minutes, not independently verified; local cache only.';
cache.entries ??= {};
const posterDir = join(root, 'public/posters');
const candidates = [];
for (const work of seed.works) {
  if (!['film', 'short_film'].includes(work.format) || work.remaster_of || !Number.isInteger(work.release_year)) continue;
  if (cache.entries[work.id]?.minutes > 0 && Date.parse(cache.entries[work.id]?.expires) > Date.now()) continue;
  let sidecar;
  for (const ext of ['jpg', 'png', 'webp']) {
    try { sidecar = JSON.parse(await readFile(join(posterDir, `${work.id}.${ext}.json`), 'utf8')); break; } catch {}
  }
  if (!Number.isInteger(sidecar?.tmdbId) || Number(String(sidecar.releaseDate ?? '').slice(0, 4)) !== work.release_year) continue;
  candidates.push({id: work.id, year: work.release_year, tmdbId: sidecar.tmdbId});
  if (candidates.length >= limit) break;
}

let saved = 0, skipped = 0, errors = 0;
const bearer = key.startsWith('eyJ');
for (let offset = 0; offset < candidates.length; offset += 6) {
  await Promise.all(candidates.slice(offset, offset + 6).map(async work => {
    const url = new URL(`https://api.themoviedb.org/3/movie/${work.tmdbId}`);
    if (!bearer) url.searchParams.set('api_key', key);
    try {
      const response = await fetch(url, {headers: bearer ? {Authorization: `Bearer ${key}`} : {}, signal: AbortSignal.timeout(12000)});
      if (!response.ok) throw new Error(`TMDB returned ${response.status}`);
      const details = await response.json();
      const minutes = details.runtime;
      if (details.id !== work.tmdbId || Number(String(details.release_date ?? '').slice(0, 4)) !== work.year || !Number.isInteger(minutes) || minutes <= 0 || minutes > 1440) { skipped++; return; }
      cache.entries[work.id] = {minutes, tmdbId: work.tmdbId, importedAt: new Date().toISOString(), expires: tmdbExpiry()};
      saved++;
    } catch { errors++; }
  }));
  cache.generatedAt = new Date().toISOString();
  await writeFile(path, `${JSON.stringify(cache, null, 2)}\n`);
  if (errors >= 6 && saved === 0) break;
}
console.log(`Durations saved: ${saved}; skipped: ${skipped}; request errors: ${errors}.`);
if (errors && !saved) process.exitCode = 1;
