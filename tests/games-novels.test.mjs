import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createServer} from 'vite';

const read = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));

test('games and novels join their existing franchises without inventing continuity', async () => {
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{buildDataset}, medium] = await Promise.all([server.ssrLoadModule('/src/data.ts'), server.ssrLoadModule('/src/medium.ts')]);
    const dataset = buildDataset(read('media_atlas_seed'), null, null, [], [], read('media_text_seed'), null, null, null, read('media_games_seed'), read('media_novels_seed'));
    const witcher = dataset.works.filter(work => work.memberships.some(m => m.franchiseId === 'the-witcher'));
    assert.ok(witcher.some(work => work.format === 'Novel'));
    assert.ok(witcher.some(work => work.format === 'Video game'));
    assert.ok(witcher.some(work => work.medium === 'text' && work.format !== 'Novel'));
    assert.equal(dataset.works.filter(work => work.memberships.some(m => m.franchiseId === 'avatar-cameron')).length, 5);
    assert.ok(dataset.works.some(work => work.format === 'Novel' && work.memberships.some(m => m.franchiseId === 'wizarding-world')));
    assert.equal(medium.parseMedium('game'), 'game');
    assert.equal(medium.inCatalogue('game', 'video'), false);
    assert.equal(medium.inCatalogue('game', 'all'), true);
    assert.equal(medium.clampFormat('Video game', 'game'), 'Video game');
    assert.ok(dataset.works.filter(work => work.medium === 'game').every(work => work.memberships.length && !work.inWorld));
    assert.equal(dataset.works.find(work => work.id === 'game--grand-theft-auto--7').year, 2013);
    assert.equal(dataset.works.find(work => work.id === 'novel--wizarding-world--1').creators, 'J.K. Rowling (Author)');
  } finally { await server.close(); }
});
