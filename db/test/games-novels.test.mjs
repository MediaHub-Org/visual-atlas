import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {migrate} from '../migrate.mjs';
import {importSeed} from '../import.mjs';
import {importNewGames} from '../import-new-games.mjs';
import {importNewReading} from '../import-new-reading.mjs';
import {importNewVideo} from '../import-new-video.mjs';

test('games and novels import as distinct provisional works under a shared franchise', async () => {
  const db = new PGlite();
  try {
    await migrate(db);
    const seed = {franchises: [{id: 'franchise', name: 'Franchise'}], works: [], memberships: []};
    const novels = {franchises: [{id: 'franchise', name: 'Franchise'}], works: [{id: 'book', title: 'Book', format: 'novel'}], memberships: [{id: 'book-membership', work_id: 'book', franchise_id: 'franchise'}]};
    const games = {franchises: [{id: 'franchise', name: 'Franchise'}], works: [{id: 'game', title: 'Game', format: 'video_game'}], memberships: [{id: 'game-membership', work_id: 'game', franchise_id: 'franchise'}]};
    await importSeed(db, seed, {novels, games});
    const works = (await db.query('select format, review_status from works order by format')).rows;
    assert.deepEqual(works, [{format: 'novel', review_status: 'needs_review'}, {format: 'video_game', review_status: 'needs_review'}]);
    assert.equal((await db.query('select count(*)::int as n from franchise_memberships')).rows[0].n, 2);
    await assert.rejects(() => db.query("insert into works (title, format, is_animation) values ('bad', 'video_game', true)"), {code: '23514'});
    await assert.rejects(() => importSeed(db, seed, {games: {...games, works: [{id: 'game', title: 'Invalid', format: 'podcast'}]}}), /unexpected supplemental format/);
  } finally { await db.close(); }
});

test('story collections and motion comics retain their formats in the database', async () => {
  const db = new PGlite();
  try {
    await migrate(db);
    await importSeed(db, {franchises: [{id: 'series', name: 'Edited series'}], works: []}, {novels: {works: [{id: 'stories', title: 'Stories', format: 'story_collection'}]}});
    const seed = {sources: [{id: 'source', title: 'Reference'}], franchises: [{id: 'series', name: 'Seed name'}], continuities: [], works: [{id: 'motion', title: 'Motion', format: 'motion_comic', source_ids: ['source']}], memberships: [{id: 'm', work_id: 'motion', franchise_id: 'series'}]};
    assert.equal((await importNewVideo(db, seed, ['motion'])).works, 1);
    assert.equal((await importNewVideo(db, seed, ['motion'])).works, 0);
    assert.equal((await db.query("select name from franchises where seed_key = 'series'")).rows[0].name, 'Edited series');
    assert.deepEqual((await db.query("select format from works where seed_key in ('stories','motion') order by format")).rows.map(row => row.format), ['motion_comic', 'story_collection']);
    await assert.rejects(() => db.query("insert into works (title, format, is_animation) values ('bad', 'story_collection', true)"), {code: '23514'});
  } finally { await db.close(); }
});

test('adding reading works preserves existing edits and can be repeated', async () => {
  const db = new PGlite();
  try {
    await migrate(db);
    await importSeed(db, {franchises: [{id: 'series', name: 'Edited series'}], works: [{id: 'old', title: 'Edited book', format: 'novel'}]});
    const text = {franchises: [{id: 'manga', name: 'Manga'}], works: [{id: 'text-new', title: 'Manga title', format: 'manga_series'}], memberships: [{id: 'm-text', work_id: 'text-new', franchise_id: 'manga'}]};
    const novels = {franchises: [{id: 'series', name: 'Original series'}], works: [{id: 'old', title: 'Original book', format: 'novel'}, {id: 'new', title: 'New book', format: 'novel'}], memberships: [{id: 'm-old', work_id: 'old', franchise_id: 'series'}, {id: 'm-new', work_id: 'new', franchise_id: 'series'}]};
    const first = await importNewReading(db, text, novels, ['text-new'], ['series']);
    assert.equal(first.textWorks, 1);
    assert.equal(first.novels, 1);
    const again = await importNewReading(db, text, novels, ['text-new'], ['series']);
    assert.equal(again.textWorks + again.novels, 0);
    assert.equal((await db.query("select title from works where seed_key = 'old'")).rows[0].title, 'Edited book');
    assert.equal((await db.query("select name from franchises where seed_key = 'series'")).rows[0].name, 'Edited series');
    assert.equal((await db.query("select count(*)::int as n from works where seed_key in ('new', 'text-new') and review_status = 'needs_review'")).rows[0].n, 2);
  } finally { await db.close(); }
});

test('adding missing sports games preserves existing works and franchise edits', async () => {
  const db = new PGlite();
  try {
    await migrate(db);
    await importSeed(db, {franchises: [{id: 'sports', name: 'Edited franchise'}], works: [{id: 'old', title: 'Edited game', format: 'video_game'}]});
    const games = {franchises: [{id: 'sports', name: 'Seed franchise'}], works: [{id: 'old', title: 'Old game', format: 'video_game'}, {id: 'new', title: 'New game', format: 'video_game'}], memberships: [{id: 'old-membership', work_id: 'old', franchise_id: 'sports'}, {id: 'new-membership', work_id: 'new', franchise_id: 'sports'}]};
    const first = await importNewGames(db, games, ['sports']);
    assert.equal(first.works, 1);
    assert.equal(first.addedMemberships, 1);
    const second = await importNewGames(db, games, ['sports']);
    assert.equal(second.works, 0);
    assert.equal(second.addedMemberships, 0);
    assert.equal((await db.query("select name from franchises where seed_key = 'sports'")).rows[0].name, 'Edited franchise');
    assert.equal((await db.query("select title from works where seed_key = 'old'")).rows[0].title, 'Edited game');
    assert.equal((await db.query("select review_status from works where seed_key = 'new'")).rows[0].review_status, 'needs_review');
    assert.equal((await db.query('select count(*)::int as n from franchise_memberships')).rows[0].n, 2);
  } finally { await db.close(); }
});
