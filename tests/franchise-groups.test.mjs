import assert from 'node:assert/strict';
import {test} from 'node:test';
import {franchiseGroups} from '../src/franchise-groups.ts';

test('franchise previews include video and reading works once without merging franchises', () => {
  const a = {franchiseId: 'terminator', franchise: 'Terminator'};
  const b = {franchiseId: 'other', franchise: 'Other'};
  const selected = {id: 'film', title: 'Terminator', year: 1984, memberships: [a, a, b]};
  const reading = {id: 'comic', title: 'Comic', year: 1990, memberships: [a]};
  const unknown = {id: 'series', title: 'Series', year: null, memberships: [a]};
  const unrelated = {id: 'other', title: 'Other', year: 1970, memberships: [b]};
  const groups = franchiseGroups(selected, [unknown, reading, unrelated, selected]);
  assert.deepEqual(groups.map(group => group.id), ['terminator', 'other']);
  assert.deepEqual(groups[0].works.map(work => work.id), ['film', 'comic', 'series']);
  assert.deepEqual(groups[1].works.map(work => work.id), ['other', 'film']);
  assert.deepEqual(franchiseGroups({...selected, memberships: []}, [selected]), []);
});
