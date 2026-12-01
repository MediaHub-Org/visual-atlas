import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const seed = JSON.parse(readFileSync(new URL('../public/data/media_atlas_seed.json', import.meta.url), 'utf8'));

test('Simpsons and related animation retain separate franchises with a sourced crossover collection', () => {
  const members = id => seed.memberships.filter(row => row.franchise_id === id).map(row => seed.works.find(work => work.id === row.work_id));
  assert.ok(members('the-simpsons').some(work => work.id === 'series--the-simpsons' && work.release_year === 1989));
  assert.ok(members('the-simpsons').some(work => work.title === 'The Simpsons Movie' && work.release_year === 2007));
  assert.ok(members('the-simpsons').some(work => work.title === 'The Simpsons Movie sequel' && work.release_status === 'announced'));
  assert.ok(members('the-simpsons').filter(work => work.format === 'short_film').length >= 9);
  assert.equal(members('futurama').filter(work => work.format === 'film').length, 4);
  assert.ok(members('family-guy').some(work => work.title === 'The Cleveland Show'));
  assert.equal(members('american-dad').length, 1);
  const crossed = ['series--the-simpsons', 'series--futurama--1999', 'series--family-guy--1999', 'series--american-dad--2005'];
  assert.ok(crossed.every(id => seed.work_tags.some(row => row.work_id === id && row.tag_id === 'animation-crossovers')));
  assert.ok(members('futurama').every(work => !seed.memberships.some(row => row.work_id === work.id && row.franchise_id === 'the-simpsons')));
});
