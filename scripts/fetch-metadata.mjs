#!/usr/bin/env node
// Fills only the release years the seed leaves empty, from TMDB. Everything it
// writes is imported metadata: the app shows it with a marker and the seed's
// curated fields are never touched. Resumable; ambiguous titles are skipped.
// The output is a local TMDB cache (ignored by Git): every entry carries an
// `expires` date, the app ignores expired entries and this script re-fetches them.
//
//   node --env-file-if-exists=.env scripts/fetch-metadata.mjs
//   node --env-file-if-exists=.env scripts/fetch-metadata.mjs --limit 10
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chooseMatches} from './match.mjs';
import {tmdbExpiry} from './tmdb-cache.mjs';
import {titleRules} from './title-rules.mjs';

const args = process.argv.slice(2);
const value = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const limit = Number(value('limit') ?? 1000);
const delayMs = 260;

const key = process.env.TMDB_API_KEY?.trim();
if (!key) {
  console.error('TMDB_API_KEY is not set. Put it in .env (ignored by Git) and rerun.');
  process.exit(1);
}
const bearer = key.startsWith('eyJ');
const root = process.cwd();
const seed = JSON.parse(await readFile(join(root, 'public', 'data', 'media_atlas_seed.json'), 'utf8'));
const posterDir = join(root, 'public', 'posters');
const outPath = join(root, 'public', 'data', 'tmdb_metadata.json');

const output = JSON.parse(await readFile(outPath, 'utf8').catch(() => '{"entries":{}}'));
output.source = 'TMDB';
output.note = 'Imported release metadata. Not independently verified; it never overwrites curated seed fields.';

async function api(path, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [name, entry] of Object.entries(params)) if (entry !== undefined && entry !== '') url.searchParams.set(name, entry);
  if (!bearer) url.searchParams.set('api_key', key);
  const response = await fetch(url, {headers: bearer ? {Authorization: `Bearer ${key}`} : {}, signal: AbortSignal.timeout(15000)});
  if (response.status === 429) { await new Promise(r => setTimeout(r, 2000)); return api(path, params); }
  if (!response.ok) throw new Error(`TMDB ${response.status} for ${path}`);
  return response.json();
}

async function persist() {
  output.generatedAt = new Date().toISOString();
  await writeFile(outPath, JSON.stringify(output, null, 2));
}

let filled = 0, skipped = 0;

for (const work of seed.works) {
  if (work.release_year) continue;
  const cached = output.entries[work.id];
  if (cached?.year && Date.parse(cached.expires) > Date.now()) continue;
  if (filled + skipped >= limit) break;

  // A saved poster already carries TMDB's primary release date.
  let sidecar = null;
  try {
    sidecar = JSON.parse(await readFile(join(posterDir, `${work.id}.jpg.json`), 'utf8'));
  } catch {}
  const sidecarDate = sidecar?.releaseDate;
  if (sidecarDate && /^\d{4}-\d{2}-\d{2}$/.test(sidecarDate)) {
    output.entries[work.id] = {
      tmdbId: sidecar.tmdbId ?? null,
      title: sidecar.matchedTitle ?? work.title,
      date: sidecarDate,
      year: Number(sidecarDate.slice(0, 4)),
      origin: 'poster-cache',
      match: 'exact',
      importedAt: new Date().toISOString(),
      expires: tmdbExpiry(),
    };
    filled += 1;
    console.log(`${work.title} -> ${sidecarDate} (poster cache)`);
    if (filled % 20 === 0) await persist();
    continue;
  }

  const kind = work.format === 'film' || work.format === 'short_film' ? 'movie' : 'tv';
  const rule = titleRules[work.id];
  const query = rule?.query ?? work.title;
  let body;
  try {
    const params = {query};
    if (rule?.year) {
      if (kind === 'movie') params.year = rule.year; else params.first_air_date_year = rule.year;
    }
    body = await api(`/search/${kind}`, params);
  } catch (error) {
    console.error(`${work.title}: ${error.message}`);
    skipped += 1;
    continue;
  }
  const candidates = (body.results ?? []).filter(result => (result.release_date ?? result.first_air_date ?? '') !== '');
  const matches = chooseMatches(candidates, query, rule);

  if (matches.length !== 1) {
    output.entries[work.id] = {status: matches.length ? 'ambiguous' : 'unmatched', title: work.title, checkedAt: new Date().toISOString()};
    skipped += 1;
    console.log(`${work.title}: ${matches.length ? 'ambiguous' : 'no match'} — skipped`);
    await new Promise(r => setTimeout(r, delayMs));
    continue;
  }

  const match = matches[0];
  const date = match.release_date ?? match.first_air_date;
  output.entries[work.id] = {
    tmdbId: match.id,
    title: match.title ?? match.name,
    date,
    year: Number(String(date).slice(0, 4)),
    origin: 'search',
    query,
    match: rule ? 'rule' : 'title',
    importedAt: new Date().toISOString(),
    expires: tmdbExpiry(),
  };
  filled += 1;
  console.log(`${work.title} -> ${date} (${match.title ?? match.name})`);
  if (filled % 20 === 0) await persist();
  await new Promise(r => setTimeout(r, delayMs));
}

await persist();
console.log(`\nFilled ${filled} · skipped ${skipped}`);
console.log(`Metadata: ${outPath}`);
