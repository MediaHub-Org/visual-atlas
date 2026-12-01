import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createServer} from 'vite';

const read = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));

test('new reading works have stable IDs, provisional links and source references', async () => {
  const novels = read('media_novels_seed');
  const text = read('media_text_seed');
  for (const seed of [novels, text]) assert.equal(new Set(seed.works.map(work => work.id)).size, seed.works.length);
  assert.equal(novels.works.find(work => work.id === 'novel--the-witcher--1').title, 'Blood of Elves');
  assert.equal(novels.works.find(work => work.id === 'novel--percy-jackson--1').title, 'The Lightning Thief');
  for (const title of ['Crossroads of Ravens', 'The Lost Hero', 'The Lion, the Witch and the Wardrobe', 'Foundation', 'Mistborn: The Final Empire', 'The Way of Kings', 'Red Rising', 'Murder on the Orient Express']) {
    const work = novels.works.find(row => row.title === title);
    assert.ok(work, title);
    assert.equal(work.review_status, 'needs_review');
    assert.equal(work.release_year, title === 'Mistborn: The Final Empire' ? 2006 : null);
    assert.match(work.source_url, /^https:\/\//);
    assert.ok(novels.memberships.some(row => row.work_id === work.id && row.continuity_id === null));
  }
  for (const title of ['Uzumaki', 'Tomie', 'Gyo', 'Kagurabachi', 'Blue Box', 'Witch Watch', 'Undead Unluck']) {
    const work = text.works.find(row => row.title === title);
    assert.equal(work?.format, 'manga_series');
    assert.equal(work.review_status, 'needs_review');
    assert.match(work.source_url, /^https:\/\//);
  }
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const {buildDataset} = await server.ssrLoadModule('/src/data.ts');
    const data = buildDataset(read('media_atlas_seed'), null, null, [], [], text, null, null, null, read('media_games_seed'), novels);
    for (const title of ['Foundation', 'Mistborn: The Final Empire', 'Uzumaki']) assert.ok(data.works.some(work => work.title === title && work.medium === 'text'), title);
  } finally { await server.close(); }
});
