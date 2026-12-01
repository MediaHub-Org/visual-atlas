// Add specifically selected audiovisual works without refreshing existing rows.
import {readFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {PGlite} from '@electric-sql/pglite';
import {importSeed} from './import.mjs';
import {migrate} from './migrate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export async function importNewVideo(db, seed, ids) {
  const selected = new Set(ids);
  if (!selected.size || [...selected].some(id => !seed.works.some(row => row.id === id))) throw new Error('Unknown video work');
  const existing = {};
  for (const table of ['works', 'franchises', 'continuities', 'sources']) existing[table] = new Set((await db.query(`select seed_key from ${table} where seed_key is not null`)).rows.map(row => row.seed_key));
  const works = seed.works.filter(row => selected.has(row.id) && !existing.works.has(row.id));
  const workIds = new Set(works.map(row => row.id));
  const memberships = seed.memberships.filter(row => workIds.has(row.work_id));
  const franchiseIds = new Set(memberships.map(row => row.franchise_id));
  const continuityIds = new Set(memberships.map(row => row.continuity_id).filter(Boolean));
  const franchises = seed.franchises.filter(row => franchiseIds.has(row.id) && !existing.franchises.has(row.id));
  const continuities = seed.continuities.filter(row => continuityIds.has(row.id) && !existing.continuities.has(row.id));
  const sourceIds = new Set([...works, ...memberships, ...continuities].flatMap(row => row.source_ids ?? []));
  const sources = seed.sources.filter(row => sourceIds.has(row.id) && !existing.sources.has(row.id));
  const counts = await importSeed(db, {works, memberships, franchises, continuities, sources});
  return {works: works.length, counts};
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ids = process.argv.slice(2);
  const seed = JSON.parse(await readFile(join(here, '..', 'public', 'data', 'media_atlas_seed.json'), 'utf8'));
  const db = new PGlite(join(here, '.data'));
  try { await migrate(db); console.log(JSON.stringify(await importNewVideo(db, seed, ids), null, 2)); }
  finally { await db.close(); }
}
