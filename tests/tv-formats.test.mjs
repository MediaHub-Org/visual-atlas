import assert from 'node:assert/strict';
import {test} from 'node:test';
import {TV_FORMATS, findTvVersion, tvVersionId, versionCountries} from '../src/tv-formats.ts';

test('TV pilot contains distinct sourced national versions, not individual seasons', () => {
  for (const id of ['big-brother', 'the-voice', 'masterchef', 'survivor', 'temptation-island', 'love-island', 'got-talent', 'masked-singer', 'millionaire', 'naked-and-afraid', 'adam-looking-for-eve', 'naked-attraction']) {
    assert.ok(TV_FORMATS.some(format => format.id === id), id);
  }
  assert.equal(new Set(TV_FORMATS.map(format => format.id)).size, TV_FORMATS.length);
  for (const format of TV_FORMATS) {
    assert.ok(format.versions.length >= 4);
    assert.ok(format.origin && format.originEs);
    assert.equal(new Set(format.versions.map(version => tvVersionId(format.id, version.country, version.variant))).size, format.versions.length);
    assert.match(format.source, /^https:\/\//);
    for (const version of format.versions) {
      assert.ok(version.title && version.country && version.countryEs);
      assert.ok(version.year === null || Number.isInteger(version.year));
      assert.match(version.url, /^https:\/\//);
    }
  }
});

test('format origin and version country remain distinct, including regional adaptations', () => {
  const survivor = TV_FORMATS.find(format => format.id === 'survivor');
  assert.equal(survivor.origin, 'United Kingdom');
  assert.equal(survivor.versions[0].country, 'Sweden');
  const joint = TV_FORMATS.find(format => format.id === 'temptation-island').versions.find(version => version.country.includes(' / '));
  assert.deepEqual(versionCountries(joint), ['Netherlands', 'Belgium']);
});

test('spin-offs remain separate works without pretending to be additional countries', () => {
  const format = TV_FORMATS.find(item => item.id === 'naked-and-afraid');
  const us = format.versions.filter(version => version.country === 'United States');
  assert.ok(us.some(version => version.spinoff));
  assert.equal(new Set(us.map(version => tvVersionId(format.id, version.country, version.variant))).size, us.length);
});

test('a detail link identifies the correct national version or spin-off', () => {
  const detail = findTvVersion('tv--naked-and-afraid--united-states--castaways');
  assert.equal(detail?.format.id, 'naked-and-afraid');
  assert.equal(detail?.version.title, 'Naked and Afraid: Castaways');
  assert.equal(findTvVersion('tv--does-not-exist'), undefined);
});
