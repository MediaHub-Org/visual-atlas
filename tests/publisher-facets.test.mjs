import assert from 'node:assert/strict';
import {test} from 'node:test';
import {matchesPublisher, publisherFacets} from '../src/medium.ts';

const publishers = [
  {id: 'dc', name: 'DC Comics', workIds: ['batman', 'superman', 'watchmen']},
  {id: 'image', name: 'Image Comics', workIds: ['saga', 'chew']},
  {id: 'empty', name: 'Empty Press', workIds: ['film-only']},
];
const works = [
  {id: 'batman', medium: 'text'},
  {id: 'superman', medium: 'text'},
  {id: 'watchmen', medium: 'video'}, // a film adaptation is not a reading work
  {id: 'saga', medium: 'text'},
  {id: 'chew', medium: 'text'},
  {id: 'film-only', medium: 'video'},
];

test('publisher pills count only the works of the open catalogue', () => {
  assert.deepEqual(publisherFacets(publishers, works, 'text'), [
    {id: 'dc', name: 'DC Comics', count: 2},
    {id: 'image', name: 'Image Comics', count: 2},
  ]);
  assert.deepEqual(publisherFacets(publishers, works, 'all'), [
    {id: 'dc', name: 'DC Comics', count: 3},
    {id: 'image', name: 'Image Comics', count: 2},
    {id: 'empty', name: 'Empty Press', count: 1},
  ]);
});

test('a publisher with no work in the catalogue is not offered', () => {
  assert.deepEqual(publisherFacets(publishers, works, 'game'), []);
});

test('a repeated work id is counted once', () => {
  assert.deepEqual(publisherFacets([{id: 'dc', name: 'DC Comics', workIds: ['batman', 'batman']}], works, 'text'), [
    {id: 'dc', name: 'DC Comics', count: 1},
  ]);
});

test('the publisher filter narrows reading works only', () => {
  const dc = new Set(['batman']);
  assert.equal(matchesPublisher({id: 'batman', medium: 'text'}, dc), true);
  assert.equal(matchesPublisher({id: 'superman', medium: 'text'}, dc), false);
  // A combined catalogue keeps its films and series; the Read filter does not hide them.
  assert.equal(matchesPublisher({id: 'film', medium: 'video'}, dc), true);
  assert.equal(matchesPublisher({id: 'game', medium: 'game'}, dc), true);
  assert.equal(matchesPublisher({id: 'batman', medium: 'text'}, null), true);
});
