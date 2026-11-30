// Import explicit TMDB translations only for a movie/series ID already matched
// by a poster sidecar and independently checked against the seed release year.
// The local cache is not included in published builds.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmdbExpiry} from './tmdb-cache.mjs';

const key = process.env.TMDB_API_KEY?.trim();
if (!key) throw new Error('TMDB_API_KEY is not configured');
const args = process.argv.slice(2);
const limitIndex = args.indexOf('--limit');
const limit = limitIndex >= 0 ? Number(args[limitIndex + 1]) : Infinity;
if (!(limit > 0)) throw new Error('--limit must be positive');
const root = process.cwd();
const seed = JSON.parse(await readFile(join(root, 'public/data/media_atlas_seed.json'), 'utf8'));
const path = join(root, 'public/data/tmdb_titles.json');
const cache = JSON.parse(await readFile(path, 'utf8').catch(() => '{"entries":{}}'));
cache.source = 'TMDB';
cache.note = 'Imported localized titles; unverified and local only.';
cache.entries ??= {};
const candidates = [];
for (const work of seed.works) {
  if (!['film', 'short_film', 'series'].includes(work.format) || work.remaster_of || !Number.isInteger(work.release_year)) continue;
  if (Date.parse(cache.entries[work.id]?.expires) > Date.now()) continue;
  let sidecar;
  for (const ext of ['jpg', 'png', 'webp']) {
    try { sidecar = JSON.parse(await readFile(join(root, 'public/posters', `${work.id}.${ext}.json`), 'utf8')); break; } catch {}
  }
  if (!Number.isInteger(sidecar?.tmdbId) || Number(String(sidecar.releaseDate ?? '').slice(0, 4)) !== work.release_year) continue;
  candidates.push({id: work.id, year: work.release_year, tmdbId: sidecar.tmdbId, kind: work.format === 'series' ? 'tv' : 'movie'});
  if (candidates.length >= limit) break;
}
const bearer = key.startsWith('eyJ');
let saved = 0, skipped = 0, errors = 0;
for (let offset = 0; offset < candidates.length; offset += 6) {
  await Promise.all(candidates.slice(offset, offset + 6).map(async work => {
    const url = new URL(`https://api.themoviedb.org/3/${work.kind}/${work.tmdbId}`);
    url.searchParams.set('append_to_response', 'translations');
    if (!bearer) url.searchParams.set('api_key', key);
    try {
      const response = await fetch(url, {headers: bearer ? {Authorization: `Bearer ${key}`} : {}, signal: AbortSignal.timeout(15000)});
      if (!response.ok) throw new Error(`TMDB returned ${response.status}`);
      const details = await response.json();
      const year = Number(String(work.kind === 'movie' ? details.release_date ?? '' : details.first_air_date ?? '').slice(0, 4));
      if (details.id !== work.tmdbId || year !== work.year) { skipped++; return; }
      const entries = details.translations?.translations ?? [];
      const pick = (language, regions) => {
        for (const region of regions) {
          const data = entries.find(row => row.iso_639_1 === language && row.iso_3166_1 === region)?.data;
          const value = work.kind === 'movie' ? data?.title : data?.name;
          if (typeof value === 'string' && value.trim()) return value.trim();
        }
      };
      const es = pick('es', ['ES']);
      const en = pick('en', ['US', 'GB']);
      if (!es && !en) { skipped++; return; }
      cache.entries[work.id] = {es, en, tmdbId: work.tmdbId, importedAt: new Date().toISOString(), expires: tmdbExpiry()};
      saved++;
    } catch { errors++; }
  }));
  cache.generatedAt = new Date().toISOString();
  await writeFile(path, `${JSON.stringify(cache, null, 2)}\n`);
  if (errors >= 6 && saved === 0) break;
}
console.log(`Localized title entries saved: ${saved}; skipped: ${skipped}; request errors: ${errors}.`);
if (errors && !saved) process.exitCode = 1;
