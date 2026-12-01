import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createServer} from 'vite';

const read = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));
test('game story orders use sourced memberships and reject malformed sequences', async () => {
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{buildDataset}, {parseGameSequences}] = await Promise.all([server.ssrLoadModule('/src/data.ts'), server.ssrLoadModule('/src/game-sequences.ts')]);
    const dataset = buildDataset(read('media_atlas_seed'), null, null, [], [], read('media_text_seed'), null, null, null, read('media_games_seed'), read('media_novels_seed'), null, read('game_sequences'));
    const halo = dataset.sequences.find(sequence => sequence.id === 'game-sequence--halo-main');
    assert.deepEqual(halo.items.map(item => item.workId), ['game--halo--1', 'game--halo--2', 'game--halo--3', 'game--halo--4']);
    assert.match(halo.sourceUrl, /^https:\/\//);
    assert.equal(parseGameSequences({sequences: [{id: 'bad', name: 'Bad', franchiseId: 'halo', sourceUrl: 'https://example.com', works: ['game--halo--1', 'game--the-witcher--1']}]}, dataset.works).length, 0);
    assert.equal(parseGameSequences({sequences: [{id: 'bad', name: 'Bad', franchiseId: 'halo', sourceUrl: 'javascript:alert(1)', works: ['game--halo--1', 'game--halo--2']}]}, dataset.works).length, 0);
  } finally { await server.close(); }
});
