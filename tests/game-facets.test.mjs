import assert from 'node:assert/strict';
import {test} from 'node:test';
import {gameFacetCounts} from '../src/game-facets.ts';

test('game facets count works under the other selected facets, without duplicating values', () => {
  const works = [
    {medium: 'game', platforms: ['PC', 'Xbox', 'PC'], gameDevelopers: ['A'], gamePublishers: ['P']},
    {medium: 'game', platforms: ['PC'], gameDevelopers: ['B'], gamePublishers: ['P']},
    {medium: 'game', platforms: ['Xbox'], gameDevelopers: ['A'], gamePublishers: ['Q']},
    {medium: 'video', platforms: ['PC'], gameDevelopers: ['A'], gamePublishers: ['P']},
  ];
  const result = gameFacetCounts(works, {platform: 'PC', developer: 'A', publisher: 'P'});
  assert.deepEqual(result.platforms, [{name: 'PC', count: 1}, {name: 'Xbox', count: 1}]);
  assert.deepEqual(result.developers, [{name: 'A', count: 1}, {name: 'B', count: 1}]);
  assert.deepEqual(result.publishers, [{name: 'P', count: 1}]);
});
