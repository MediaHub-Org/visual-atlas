import assert from 'node:assert/strict';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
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
  await mkdir(join(temp, 'public', 'posters'), {recursive: true});
  const image = join(temp, 'public', 'posters', 'film--test.jpg');
  await writeFile(image, 'first image');
  const db = new PGlite(join(temp, 'db', '.data'));
  try {
    await migrate(db);
    await importSeed(db, {works: [{id: 'test-work', title: 'Seed', format: 'film'}]});
    await db.query("insert into works (seed_key, title, format) select 'work-' || n, 'Queue ' || lpad(n::text, 2, '0'), 'film' from generate_series(1, 30) n");
  } finally { await db.close(); }
  process.chdir(temp);
  const server = await createServer({root: project, configFile: join(project, 'vite.config.ts'), server: {host: '127.0.0.1', port: 0}, logLevel: 'silent'});
  try {
    await server.listen();
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
    const url = `${origin}/api/atlas/work?id=test-work`;
    const pending = `${origin}/api/atlas/pending`;
    const first = await (await fetch(`${pending}?q=queue`)).json();
    assert.equal(first.total, 30);
    assert.equal(first.works.length, 25);
    const last = await (await fetch(`${pending}?q=QUEUE&offset=25`)).json();
    assert.equal(last.works.length, 5);
    assert.equal((await (await fetch(`${pending}?q=%25`)).json()).total, 0);
    assert.equal((await fetch(`${pending}?offset=-1`)).status, 400);
    const data = {title: 'Correction', synopsis: '', source: 'https://example.org/source', status: 'reviewed', revision: 0};
    const post = (body, requestOrigin = origin) => fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json', Origin: requestOrigin}, body: JSON.stringify(body)});
    assert.equal((await post(data, 'https://example.org')).status, 403);
    assert.equal((await post(data)).status, 200);
    assert.equal((await post(data)).status, 409);
    const result = await (await fetch(url)).json();
    assert.equal(result.work.title, 'Correction');
    assert.equal(result.work.review_status, 'reviewed');
    assert.equal(result.work.editorial_source_url, data.source);
    assert.equal((await (await fetch(`${pending}?q=Seed`)).json()).total, 0);
    const artworkUrl = `${origin}/api/posters/provenance?workId=film--test&ext=jpg`;
    const originalNotes = await (await fetch(artworkUrl)).json();
    const notes = {...originalNotes, attribution: 'Example author', licence: 'Permission recorded', sourceUrl: 'https://example.org/image'};
    const postNotes = (body, requestOrigin = origin) => fetch(artworkUrl, {method: 'POST', headers: {'Content-Type': 'application/json', Origin: requestOrigin}, body: JSON.stringify(body)});
    assert.equal((await postNotes(notes, 'https://example.org')).status, 403);
    assert.equal((await postNotes({...notes, sourceUrl: 'javascript:alert(1)'})).status, 400);
    assert.equal((await postNotes(notes)).status, 200);
    assert.equal((await postNotes(notes)).status, 409);
    const savedNotes = await (await fetch(artworkUrl)).json();
    assert.equal(savedNotes.attribution, 'Example author');
    assert.equal((await postNotes({...savedNotes, attribution: 'Corrected author'})).status, 200);
    assert.equal((await (await fetch(artworkUrl)).json()).attribution, 'Corrected author');
    await writeFile(image, 'replacement image');
    const replacement = await (await fetch(artworkUrl)).json();
    assert.equal(replacement.attribution, '');
    assert.notEqual(replacement.sha256, originalNotes.sha256);
    assert.equal((await postNotes(notes)).status, 409);
  } finally {
    await server.close();
    process.chdir(project);
    if (resolve(temp).startsWith(resolve(tmpdir()) + '\\') || resolve(temp).startsWith(resolve(tmpdir()) + '/')) await rm(temp, {recursive: true, force: true});
  }
});
