// Cache verified TV-version posters and format logos locally, using TMDB.
// Ambiguous matches are skipped; never guess a programme from its name alone.
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {TV_FORMATS, tvVersionId} from '../src/tv-formats.ts';
import {tmdbExpiry} from './tmdb-cache.mjs';

const key = process.env.TMDB_API_KEY?.trim();
if (!key) throw new Error('TMDB_API_KEY is not configured');
const bearer = key.startsWith('eyJ');
const countries = {'Netherlands': ['NL'], 'Netherlands / Belgium': ['NL', 'BE'], 'Spain': ['ES'], 'United Kingdom': ['GB'], 'Brazil': ['BR'], 'United States': ['US'], 'Australia': ['AU'], 'Sweden': ['SE'], 'France': ['FR'], 'South Africa': ['ZA'], 'Italy': ['IT'], 'Germany': ['DE'], 'South Korea': ['KR'], 'India': ['IN'], 'Finland': ['FI']};
const preferredLogo = {'big-brother': 'United Kingdom', 'the-voice': 'United States', masterchef: 'Australia', survivor: 'United States', 'temptation-island': 'Spain', 'love-island': 'United Kingdom', 'got-talent': 'United States', 'masked-singer': 'United States', millionaire: 'United Kingdom', 'naked-and-afraid': 'United States', 'adam-looking-for-eve': 'Netherlands', 'naked-attraction': 'United Kingdom'};
// Verified aliases in TMDB; details must still match the year and country below.
const verifiedIds = {'tv--survivor--sweden': 12610, 'tv--temptation-island--italy': 72803, 'tv--masked-singer--south-korea': 66046};
const dir = join(process.cwd(), 'public/posters');
await mkdir(dir, {recursive: true});
const metadataPath = join(process.cwd(), 'public/data/tmdb_tv_details.json');
const metadata = JSON.parse(await readFile(metadataPath, 'utf8').catch(() => '{"entries":{}}'));
metadata.source = 'TMDB';
metadata.note = 'Local provisional TV metadata; seasons and episodes may include specials or change over time.';
metadata.entries ??= {};
const normalise = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
async function api(path, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
  if (!bearer) url.searchParams.set('api_key', key);
  const response = await fetch(url, {headers: bearer ? {Authorization: `Bearer ${key}`} : {}, signal: AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error(`TMDB response ${response.status}`);
  return response.json();
}
async function save(id, imagePath, tmdbId, matchedTitle, releaseDate) {
  if (!/^\/[\w.-]+\.(jpg|png|webp)$/i.test(imagePath)) return false;
  const ext = imagePath.split('.').pop().toLowerCase();
  const path = join(dir, `${id}.${ext}`);
  try {
    const existing = JSON.parse(await readFile(`${path}.json`, 'utf8'));
    if (existing.tmdbId === tmdbId && existing.poster === imagePath && Date.parse(existing.expires) > Date.now()) return true;
  } catch {}
  const response = await fetch(`https://image.tmdb.org/t/p/w342${imagePath}`, {signal: AbortSignal.timeout(15000)});
  if (!response.ok) return false;
  const image = Buffer.from(await response.arrayBuffer());
  await writeFile(path, image);
  await writeFile(`${path}.json`, JSON.stringify({source: 'TMDB', poster: imagePath, tmdbId, matchedTitle, releaseDate, cachedAt: new Date().toISOString(), expires: tmdbExpiry(), sha256: createHash('sha256').update(image).digest('hex')}, null, 2));
  return true;
}

let posters = 0, logos = 0, skipped = 0;
for (const format of TV_FORMATS) {
  for (const version of format.versions) {
    try {
      if (!version.year || !countries[version.country]) { skipped++; continue; }
      const versionId = tvVersionId(format.id, version.country, version.variant);
      const data = verifiedIds[versionId] ? {results: [await api(`/tv/${verifiedIds[versionId]}`)]} : await api('/search/tv', {query: version.title, first_air_date_year: version.year, language: version.country === 'Spain' ? 'es-ES' : 'en-US'});
      const expected = normalise(version.title);
      const matches = (data.results ?? []).filter(row => Number(String(row.first_air_date ?? '').slice(0, 4)) === version.year && row.origin_country?.some(country => countries[version.country].includes(country)) && (verifiedIds[versionId] === row.id || [row.name, row.original_name].some(name => typeof name === 'string' && normalise(name) === expected)));
      if (matches.length !== 1) { skipped++; continue; }
      const match = matches[0];
      const details = await api(`/tv/${match.id}`);
      if (details.id !== match.id || Number(String(details.first_air_date ?? '').slice(0, 4)) !== version.year || !details.origin_country?.some(country => countries[version.country].includes(country))) { skipped++; continue; }
      metadata.entries[versionId] = {tmdbId: match.id, seasons: details.number_of_seasons, episodes: details.number_of_episodes, importedAt: new Date().toISOString(), expires: tmdbExpiry()};
      if (match.poster_path && await save(versionId, match.poster_path, match.id, match.name, match.first_air_date)) posters++;
      if (!version.spinoff && version.country === preferredLogo[format.id]) {
        const images = await api(`/tv/${match.id}/images`, {include_image_language: version.country === 'Spain' ? 'es,en,null' : 'en,null'});
        const logo = (images.logos ?? []).filter(item => item.iso_639_1 === 'en' || item.iso_639_1 === null || (version.country === 'Spain' && item.iso_639_1 === 'es')).sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))[0];
        if (logo?.file_path && await save(`tv--${format.id}--logo`, logo.file_path, match.id, match.name, match.first_air_date)) logos++;
      }
    } catch { skipped++; }
  }
}
metadata.generatedAt = new Date().toISOString();
await writeFile(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`);
console.log(`TV artwork: ${posters} posters, ${logos} logos; ${skipped} versions skipped or unavailable.`);
