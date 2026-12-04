// Shared boilerplate for the small import CLIs: run only when executed directly,
// and open the local database with the migrations applied.
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {PGlite} from '@electric-sql/pglite';
import {migrate} from './migrate.mjs';

/** True when `moduleUrl` is the script Node was started with, not an import. */
export function isMain(moduleUrl) {
  return Boolean(process.argv[1]) && moduleUrl === pathToFileURL(process.argv[1]).href;
}

/** Run `work` against db/.data, closing it afterwards; the caller decides what to print. */
export async function withLocalDb(work) {
  const db = new PGlite(join(dirname(fileURLToPath(import.meta.url)), '.data'));
  try {
    await migrate(db);
    return await work(db);
  } finally {
    await db.close();
  }
}
