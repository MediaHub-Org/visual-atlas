import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formatRuntime, runtimeMinutes} from '../src/runtime.ts';

test('fresh, valid film durations display in hours and minutes', () => {
  const now = Date.parse('2026-01-01T00:00:00Z');
  assert.equal(runtimeMinutes({minutes: 102, expires: '2026-02-01T00:00:00Z'}, now), 102);
  assert.equal(formatRuntime(102), '1 h 42 min');
  assert.equal(formatRuntime(60), '1 h');
  assert.equal(formatRuntime(7), '7 min');
  for (const entry of [undefined, {minutes: 0, expires: '2026-02-01'}, {minutes: 1.5, expires: '2026-02-01'}, {minutes: 102, expires: '2025-12-31'}, {minutes: 102}]) {
    assert.equal(runtimeMinutes(entry, now), undefined);
  }
});
