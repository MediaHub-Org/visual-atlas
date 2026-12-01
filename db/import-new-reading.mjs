// Add selected missing reading works without refreshing existing editorial data.
import {readFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {PGlite} from '@electric-sql/pglite';
import {importSeed} from './import.mjs';
import {migrate} from './migrate.mjs';

const here = dirname(fileURLToPath(import.meta.url));

export async function importNewReading(db, text, novels, textIds, novelFranchiseIds) {
  const selectedText = new Set(textIds);
  const selectedFranchises = new Set(novelFranchiseIds);
  if ([...selectedText].some(id => !text.works.some(row => row.id === id)) || [...selectedFranchises].some(id => !novels.franchises.some(row => row.id === id))) throw new Error('Unknown reading selection');
  const existingWorks = new Set((await db.query('select seed_key from works where seed_key is not null')).rows.map(row => row.seed_key));
  const franchiseIds = new Set((await db.query('select seed_key from franchises where seed_key is not null')).rows.map(row => row.seed_key));
  function select(seed, allowed) {
    const works = seed.works.filter(row => allowed.has(row.id) && !existingWorks.has(row.id));
    const ids = new Set(works.map(row => row.id));
    const memberships = seed.memberships.filter(row => ids.has(row.work_id));
    const needed = new Set(memberships.map(row => row.franchise_id));
    const franchises = seed.franchises.filter(row => needed.has(row.id) && !franchiseIds.has(row.id));
    for (const row of franchises) franchiseIds.add(row.id);
    return {works, memberships, franchises};
  }
  const selectedNovelWorks = new Set(novels.memberships.filter(row => selectedFranchises.has(row.franchise_id)).map(row => row.work_id));
  const textSeed = select(text, selectedText);
  const novelSeed = select(novels, selectedNovelWorks);
  const counts = await importSeed(db, {}, {text: textSeed, novels: novelSeed});
  return {textWorks: textSeed.works.length, novels: novelSeed.works.length, counts};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const option = name => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? [] : (process.argv[i + 1] ?? '').split(',').filter(Boolean); };
  const textIds = option('text-ids'), novelFranchises = option('novel-franchises');
  if (!textIds.length && !novelFranchises.length) throw new Error('Select text IDs or novel franchises');
  const [text, novels] = await Promise.all(['media_text_seed.json', 'media_novels_seed.json'].map(name => readFile(join(here, '..', 'public', 'data', name), 'utf8').then(JSON.parse)));
  const db = new PGlite(join(here, '.data'));
  try { await migrate(db); console.log(JSON.stringify(await importNewReading(db, text, novels, textIds, novelFranchises), null, 2)); }
  finally { await db.close(); }
}
