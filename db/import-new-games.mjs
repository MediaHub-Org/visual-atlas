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
  const selectedMemberships = games.memberships.filter(row => selected.has(row.franchise_id));
  const candidates = selectedMemberships.filter(row => !existingWorks.has(row.work_id));
  const candidateIds = new Set(candidates.map(row => row.work_id));
  const missingFranchises = new Set(selectedMemberships.map(row => row.franchise_id).filter(id => !existingFranchises.has(id)));
  const supplement = {
    works: games.works.filter(row => candidateIds.has(row.id)),
    franchises: games.franchises.filter(row => missingFranchises.has(row.id)),
    memberships: candidates,
  };
  const counts = await importSeed(db, {}, {games: supplement});
  // Existing works may gain a newly requested second membership (e.g. the
  // Insomniac sub-franchise). Never refresh existing works or relationships.
  let addedMemberships = 0;
  await db.transaction(async tx => {
    for (const row of selectedMemberships.filter(item => existingWorks.has(item.work_id))) {
      const result = await tx.query(`insert into franchise_memberships (work_id, franchise_id)
        select w.id, f.id from works w join franchises f on f.seed_key = $2 where w.seed_key = $1
        on conflict (work_id, franchise_id) do nothing returning work_id`, [row.work_id, row.franchise_id]);
      if (!result.rows.length) continue;
      addedMemberships++;
      await tx.query(`insert into imported_metadata (provider, external_id, payload, work_id)
        select 'seed', $1, $2::jsonb, id from works where seed_key = $3
        on conflict (provider, external_id) do nothing`, [`memberships:${row.id}`, JSON.stringify(row), row.work_id]);
    }
  });
  return {works: supplement.works.length, franchises: supplement.franchises.length, addedMemberships, counts};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const selected = process.argv.slice(2);
  if (!selected.length) throw new Error('Pass one or more franchise IDs');
  const games = JSON.parse(await readFile(join(here, '..', 'public', 'data', 'media_games_seed.json'), 'utf8'));
  const db = new PGlite(join(here, '.data'));
  try { await migrate(db); console.log(JSON.stringify(await importNewGames(db, games, selected), null, 2)); }
  finally { await db.close(); }
}
