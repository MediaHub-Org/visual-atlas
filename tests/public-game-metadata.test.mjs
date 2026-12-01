import assert from 'node:assert/strict';
import {test} from 'node:test';
import {publicGameMetadata} from '../scripts/public-game-metadata.mjs';
test('public IGDB metadata is limited to fresh known games and allowed fields', () => {
  const seed = {works: [{id: 'game--a', format: 'video_game'}]};
  const future = '2028-01-01T00:00:00Z';
  const result = publicGameMetadata({source: 'IGDB', entries: {'game--a': {igdbId: 1, coverImageId: 'co123', year: 2001, platforms: ['PC', 'PC'], developers: ['Studio'], publishers: [], expires: future, secret: 'never-copy'}, 'game--unknown': {igdbId: 2, expires: future}}}, seed, Date.parse('2026-01-01'));
  assert.deepEqual(Object.keys(result.entries), ['game--a']);
  assert.deepEqual(result.entries['game--a'].platforms, ['PC']);
  assert.equal(result.entries['game--a'].secret, undefined);
  assert.equal(publicGameMetadata({source: 'IGDB', entries: {'game--a': {igdbId: 1, expires: '2000-01-01'}}}, seed).entries['game--a'], undefined);
});
