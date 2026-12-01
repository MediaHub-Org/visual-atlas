// Add missing games from selected franchises without refreshing existing rows.
import {readFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {PGlite} from '@electric-sql/pglite';
import {importSeed} from './import.mjs';
import {migrate} from './migrate.mjs';

const here = dirname(fileURLToPath(import.meta.url));

export async function importNewGames(db, games, franchiseIds) {
  const selected = new Set(franchiseIds);
  if (!selected.size || [...selected].some(id => !games.franchises.some(row => row.id === id))) throw new Error('Select existing game franchises');
  const existingWorks = new Set((await db.query('select seed_key from works where seed_key is not null')).rows.map(row => row.seed_key));
  const existingFranchises = new Set((await db.query('select seed_key from franchises where seed_key is not null')).rows.map(row => row.seed_key));
  const candidates = games.memberships.filter(row => selected.has(row.franchise_id) && !existingWorks.has(row.work_id));
  const candidateIds = new Set(candidates.map(row => row.work_id));
  const missingFranchises = new Set(candidates.map(row => row.franchise_id).filter(id => !existingFranchises.has(id)));
  const supplement = {
    works: games.works.filter(row => candidateIds.has(row.id)),
    franchises: games.franchises.filter(row => missingFranchises.has(row.id)),
    memberships: candidates,
  };
  const counts = await importSeed(db, {}, {games: supplement});
  return {works: supplement.works.length, franchises: supplement.franchises.length, counts};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const selected = process.argv.slice(2);
  if (!selected.length) throw new Error('Pass one or more franchise IDs');
  const games = JSON.parse(await readFile(join(here, '..', 'public', 'data', 'media_games_seed.json'), 'utf8'));
  const db = new PGlite(join(here, '.data'));
  try { await migrate(db); console.log(JSON.stringify(await importNewGames(db, games, selected), null, 2)); }
  finally { await db.close(); }
}
