// Audit new provisional rows after import. Suppress doubtful artwork rather than
// delete it; a later correctly identified fetch can replace the sidecar.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const root = process.cwd();
const seed = JSON.parse(await readFile(join(root, 'public/data/media_text_seed.json'), 'utf8'));
const path = join(root, 'public/data/text_metadata.json');
const cache = JSON.parse(await readFile(path, 'utf8'));
const pending = seed.works.filter(work => work.release_year == null && work.setting == null && work.release_precision == null);
const manga = pending.filter(work => cache.entries[work.id]?.source === 'anilist');
const ids = manga.map(work => cache.entries[work.id].sourceId);
let records = new Map();
if (ids.length) {
  const response = await fetch('https://graphql.anilist.co', {method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json'}, body: JSON.stringify({query: 'query ($ids:[Int]) { Page(perPage:50) { media(id_in:$ids,type:MANGA) { id format } } }', variables: {ids}}), signal: AbortSignal.timeout(20000)});
  if (!response.ok) throw new Error(`AniList audit returned ${response.status}; no cached data changed`);
  const body = await response.json();
  records = new Map((body.data?.Page?.media ?? []).map(row => [row.id, row.format]));
  if (records.size !== new Set(ids).size) throw new Error('AniList audit incomplete; no cached data changed');
}
const suppress = [];
for (const work of pending) {
  const entry = cache.entries[work.id];
  if (!entry) continue;
  if (entry.source === 'comicvine' || (entry.source === 'anilist' && records.get(entry.sourceId) !== 'MANGA')) {
    delete cache.entries[work.id];
    suppress.push(work.id);
  }
}
await writeFile(path, `${JSON.stringify(cache, null, 2)}\n`);
for (const id of suppress) for (const ext of ['jpg', 'png', 'webp']) {
  const sidecar = join(root, 'public/posters', `${id}.${ext}.json`);
  try { const meta = JSON.parse(await readFile(sidecar, 'utf8')); meta.suppressed = true; await writeFile(sidecar, `${JSON.stringify(meta, null, 2)}\n`); } catch {}
}
console.log(`Audited ${manga.length} manga entries; suppressed ${suppress.length} ambiguous or wrong-edition matches.`);
