import assert from 'node:assert/strict';
import {test} from 'node:test';
import {localizedTitle} from '../src/localized-title.ts';

test('uses a fresh explicit translation and otherwise retains the seed title', () => {
  const now = Date.parse('2026-01-01T00:00:00Z');
  const entry = {es: 'El rey león', en: 'The Lion King', expires: '2026-02-01T00:00:00Z'};
  assert.equal(localizedTitle(entry, 'es', 'Original', now), 'El rey león');
  assert.equal(localizedTitle(entry, 'en', 'Original', now), 'The Lion King');
  assert.equal(localizedTitle({en: 'Title', expires: entry.expires}, 'es', 'Original', now), 'Original');
  assert.equal(localizedTitle({...entry, expires: '2025-12-31'}, 'es', 'Original', now), 'Original');
  assert.equal(localizedTitle({es: '  ', expires: entry.expires}, 'es', 'Original', now), 'Original');
});
