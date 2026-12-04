import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {createServer} from 'vite';
import {migrate} from '../db/migrate.mjs';
import {reviewedWorks, workReview, saveWorkReview, catalogueRecords} from '../db/atlas.mjs';
import {importSeed} from '../db/import.mjs';

test('reviewed database corrections reach the catalogue while drafts stay provisional', async () => {
  const db = new PGlite();
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    await migrate(db);
    const seed = JSON.parse(readFileSync(new URL('../public/data/media_atlas_seed.json', import.meta.url), 'utf8'));
    const [reviewed, draft] = seed.works.filter(work => work.format === 'film');
    reviewed.animation_classification = null;
    reviewed.release_year = 1980;
    draft.release_year = null;
    await db.query("insert into works (seed_key, title, format, synopsis, is_animation, review_status, reviewed_at) values ($1, 'Reviewed title', 'film', 'Reviewed synopsis', true, 'reviewed', current_date), ($2, 'Draft title', 'film', null, false, 'needs_review', null)", [reviewed.id, draft.id]);
    await db.query("insert into releases (work_id, release_year) select id, 1990 from works where seed_key = $1", [reviewed.id]);
    await db.query("insert into releases (work_id, release_year) select id, 2001 from works where seed_key = $1", [draft.id]);
    const rows = await reviewedWorks(db);
    assert.equal(rows.length, 1);
    const {buildDataset} = await server.ssrLoadModule('/src/data.ts');
    const data = buildDataset(seed, null, null, [], [], null, null, null, null, null, null, null, null, rows, await catalogueRecords(db));
    assert.equal(data.worksById.get(reviewed.id).title, 'Reviewed title');
    assert.equal(data.worksById.get(reviewed.id).description, 'Reviewed synopsis');
    assert.equal(data.worksById.get(reviewed.id).animated, false);
    assert.equal(data.worksById.get(reviewed.id).year, 1980);
    assert.equal(data.worksById.get(reviewed.id).databaseReleases[0].year, 1990);
    assert.equal(data.worksById.get(draft.id).title, draft.title);
    assert.equal(data.worksById.get(draft.id).year, 2001);
    assert.equal(data.worksById.get(draft.id).yearFromDatabase, true);
    const pending = await workReview(db, draft.id);
    assert.equal(pending.review_status, 'needs_review');
    assert.equal(pending.title, 'Draft title');
    assert.equal(await workReview(db, "' OR true --"), null);
  } finally { await server.close(); await db.close(); }
});

test('database-only works join the local catalogue without inventing dates or rejected links', async () => {
  const db = new PGlite();
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    await migrate(db);
    await db.query("insert into works (seed_key, title, format) values ('local-work', 'Local work', 'film'), ('local-year', 'Single year', 'film'), ('rejected-work', 'Rejected', 'film')");
    await db.query("update works set review_status = 'rejected' where seed_key = 'rejected-work'");
    await db.query("insert into franchises (seed_key, name) values ('local-franchise', 'Local franchise'), ('rejected-franchise', 'Rejected franchise')");
    await db.query("insert into franchise_memberships (work_id, franchise_id, review_status) select w.id, f.id, case when f.seed_key = 'rejected-franchise' then 'rejected' else 'needs_review' end from works w cross join franchises f where w.seed_key = 'local-work'");
    await db.query("insert into sources (title, url) values ('Reference', 'https://example.org/release')");
    await db.query("insert into releases (work_id, release_year, release_month, release_day, source_id) select id, 2001, null, null, null from works where seed_key = 'local-work'");
    await db.query("insert into releases (work_id, release_year, release_month, release_day, territory, source_id) select w.id, 2002, 3, 5, 'ES', s.id from works w cross join sources s where w.seed_key = 'local-work' and s.title = 'Reference'");
    await db.query("insert into releases (work_id, release_year, release_month) select id, 2010, 7 from works where seed_key = 'local-year'");
    await db.query("insert into imported_metadata (work_id, provider, external_id, payload) select id, 'tmdb', '12345', '{}'::jsonb from works where seed_key = 'local-work'");
    const catalogue = await catalogueRecords(db);
    const seed = JSON.parse(readFileSync(new URL('../public/data/media_atlas_seed.json', import.meta.url), 'utf8'));
    const {buildDataset} = await server.ssrLoadModule('/src/data.ts');
    const data = buildDataset(seed, null, null, [], [], null, null, null, null, null, null, null, null, [], catalogue);
    const work = data.worksById.get('local-work');
    assert.equal(work.databaseOnly, true);
    assert.equal(work.year, null);
    assert.equal(work.databaseReleases.length, 2);
    assert.equal(work.databaseReleases[0].month, null);
    assert.equal(work.databaseReleases[1].source_url, 'https://example.org/release');
    assert.equal(work.databaseReleases[1].territory, 'ES');
    assert.equal(data.worksById.get('local-year').year, 2010);
    assert.equal(data.worksById.get('local-year').databaseReleases[0].day, null);
    assert.equal(work.animated, false);
    assert.deepEqual(work.memberships.map(item => item.franchiseId), ['local-franchise']);
    assert.deepEqual(work.originLinks.map(link => link.url), ['https://www.themoviedb.org/movie/12345']);
    assert.equal(data.worksById.has('rejected-work'), false);
  } finally { await server.close(); await db.close(); }
});

test('local edits survive reimport and review requires a source and current revision', async () => {
  const db = new PGlite();
  try {
    await migrate(db);
    const seed = {works: [{id: 'test-work', title: 'Seed title', format: 'film'}]};
    await importSeed(db, seed);
    const draft = {title: 'Edited title', synopsis: 'Edited synopsis', source: '', status: 'needs_review', revision: 0};
    assert.equal(await saveWorkReview(db, 'test-work', draft), true);
    assert.equal(await saveWorkReview(db, 'test-work', draft), false);
    await importSeed(db, {...seed, works: [{...seed.works[0], setting: 'earth'}]});
    let record = await workReview(db, 'test-work');
    assert.equal(record.title, 'Edited title');
    assert.equal(record.review_status, 'needs_review');
    assert.equal((await db.query("select setting from works where seed_key = 'test-work'")).rows[0].setting, 'earth');
    const review = {...draft, status: 'reviewed', revision: record.editorial_revision};
    await assert.rejects(() => saveWorkReview(db, 'test-work', review), /source URL/);
    await assert.rejects(() => saveWorkReview(db, 'test-work', {...review, source: 'javascript:alert(1)'}), /HTTPS/);
    assert.equal(await saveWorkReview(db, 'test-work', {...review, source: 'https://example.org/source'}), true);
    record = await workReview(db, 'test-work');
    assert.equal(record.review_status, 'reviewed');
    assert.equal(record.editorial_source_url, 'https://example.org/source');
    assert.ok(record.reviewed_at);
    assert.equal((await reviewedWorks(db))[0].title, 'Edited title');
  } finally { await db.close(); }
});

test('image provenance follows the cover actually displayed for a re-release', async () => {
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const {posterSource} = await server.ssrLoadModule('/src/poster.ts');
    const posters = {ids: new Set(['original', 'remaster']), version: 1, sources: {original: {name: 'Open Library', url: 'https://openlibrary.org/works/example'}, remaster: {name: 'Other'}}};
    assert.deepEqual(posterSource({id: 'remaster', remasterOf: 'original'}, posters), posters.sources.original);
    assert.deepEqual(posterSource({id: 'original'}, {ids: new Set(['original']), version: 1, urls: {original: 'https://image.tmdb.org/t/p/w342/a.jpg'}}), {name: 'TMDB'});
    assert.equal(posterSource({id: 'missing'}, posters), null);
  } finally { await server.close(); }
});
