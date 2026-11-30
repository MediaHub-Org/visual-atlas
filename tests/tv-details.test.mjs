import assert from 'node:assert/strict';
import {test} from 'node:test';
import {tvCounts} from '../src/tv-details.ts';

test('only positive current counts are displayed', () => {
  const now = Date.parse('2026-01-01');
  assert.deepEqual(tvCounts({seasons: 2, episodes: 8, expires: '2026-02-01'}, now), {seasons: 2, episodes: 8});
  assert.deepEqual(tvCounts({seasons: 0, episodes: -2, expires: '2026-02-01'}, now), {seasons: undefined, episodes: undefined});
  assert.deepEqual(tvCounts({seasons: 2, episodes: 8, expires: '2025-01-01'}, now), {seasons: undefined, episodes: undefined});
});
