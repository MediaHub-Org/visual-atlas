import assert from 'node:assert/strict';
import {mkdtemp, mkdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {createServer} from 'vite';
import {migrate} from '../db/migrate.mjs';
import {importSeed} from '../db/import.mjs';

test('local editor API saves safely and rejects cross-origin and stale writes', async () => {
  const project = process.cwd();
  const temp = await mkdtemp(join(tmpdir(), 'atlas-editor-test-'));
  await mkdir(join(temp, 'db'));
  const db = new PGlite(join(temp, 'db', '.data'));
  try {
    await migrate(db);
    await importSeed(db, {works: [{id: 'test-work', title: 'Seed', format: 'film'}]});
  } finally { await db.close(); }
  process.chdir(temp);
  const server = await createServer({root: project, configFile: join(project, 'vite.config.ts'), server: {host: '127.0.0.1', port: 0}, logLevel: 'silent'});
  try {
    await server.listen();
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
    const url = `${origin}/api/atlas/work?id=test-work`;
    const data = {title: 'Correction', synopsis: '', source: 'https://example.org/source', status: 'reviewed', revision: 0};
    const post = (body, requestOrigin = origin) => fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json', Origin: requestOrigin}, body: JSON.stringify(body)});
    assert.equal((await post(data, 'https://example.org')).status, 403);
    assert.equal((await post(data)).status, 200);
    assert.equal((await post(data)).status, 409);
    const result = await (await fetch(url)).json();
    assert.equal(result.work.title, 'Correction');
    assert.equal(result.work.review_status, 'reviewed');
    assert.equal(result.work.editorial_source_url, data.source);
  } finally {
    await server.close();
    process.chdir(project);
    if (resolve(temp).startsWith(resolve(tmpdir()) + '\\') || resolve(temp).startsWith(resolve(tmpdir()) + '/')) await rm(temp, {recursive: true, force: true});
  }
});
