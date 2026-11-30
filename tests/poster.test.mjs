import assert from 'node:assert/strict';
import {test} from 'node:test';
import {posterId} from '../src/poster-id.ts';

test('a re-release cannot show a poster matched to an unrelated remake', () => {
  const work = {id: 'lion-3d', remasterOf: 'lion-original'};
  const posters = {ids: new Set(['lion-3d', 'lion-original']), version: 1, urls: {'lion-3d': 'wrong', 'lion-original': 'original'}};
  assert.equal(posterId(work, posters.ids), 'lion-original');
  posters.ids.delete('lion-original');
  assert.equal(posterId(work, posters.ids), null);
  assert.equal(posterId({id: 'lion-3d'}, posters.ids), 'lion-3d');
});
