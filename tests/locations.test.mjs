import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {placesOf} from '../src/locations.ts';

test('sourced places distinguish real and fictional locations', () => {
  const seed = JSON.parse(readFileSync(new URL('../public/data/media_atlas_seed.json', import.meta.url), 'utf8'));
  const ids = new Set(seed.works.map(work => work.id));
  for (const [id, city, fictional] of [
    ['film--turning-red--2022', 'toronto', false],
    ['film--ratatouille--2007', 'paris', false],
    ['film--soul--2020', 'new-york', false],
    ['film--batman-begins--2005', 'gotham', true],
    ['film--luca--2021', 'portorosso', true],
    ['film--cars--2006', 'radiator-springs', true],
  ]) {
    assert.ok(ids.has(id));
    const [place] = placesOf(id);
    assert.equal(place.id, city);
    assert.equal(place.fictional, fictional);
    assert.match(place.url, /^https:\/\//);
  }
  assert.deepEqual(placesOf('unknown'), []);
});
