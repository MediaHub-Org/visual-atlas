import assert from 'node:assert/strict';
import {test} from 'node:test';
import {igdbPageUrl, parseComicVineVolume, parseIgdbSlugRows, publicSourcePages, sourcePageEntry, sourcePageHostsAreAllowed, validIgdbSlug} from '../scripts/source-pages.mjs';

test('an IGDB slug is a page name, never a numeric id', () => {
  assert.equal(validIgdbSlug('portal-2'), true);
  assert.equal(igdbPageUrl('Portal-2'), 'https://www.igdb.com/games/portal-2');
  assert.equal(validIgdbSlug('80'), false);
  assert.equal(validIgdbSlug('portal 2'), false);
  assert.equal(validIgdbSlug(''), false);
  assert.equal(igdbPageUrl(80), null);
});

test('IGDB rows keep id, slug and the page the slug names', () => {
  const pages = parseIgdbSlugRows([
    {id: 80, slug: 'portal-2', url: 'https://www.igdb.com/games/portal-2'},
    {id: 81, slug: '12345', url: 'https://www.igdb.com/games/12345'}, // no numeric page
    {id: 82, slug: 'portal-2', url: 'https://example.org/games/portal-2'}, // another host
    {id: 83, slug: 'portal-2', url: 'https://www.igdb.com/games/half-life'}, // another game
    {id: 0, slug: 'zero'},
    {id: 84},
    null,
  ]);
  assert.deepEqual([...pages.keys()], [80]);
  assert.deepEqual(pages.get(80), {id: 80, slug: 'portal-2', url: 'https://www.igdb.com/games/portal-2'});
  assert.deepEqual([...parseIgdbSlugRows('not a list').keys()], []);
});

test('a Comic Vine volume page must be this volume on Comic Vine over https', () => {
  const body = (overrides = {}) => ({status_code: 1, results: {id: 5218, resource_type: 'volume', site_detail_url: 'https://comicvine.gamespot.com/aquaman/4050-5218/', ...overrides}});
  assert.deepEqual(parseComicVineVolume(body(), 5218), {id: 5218, url: 'https://comicvine.gamespot.com/aquaman/4050-5218/'});
  assert.equal(parseComicVineVolume(body(), 9999), null, 'the id must match the requested volume');
  assert.equal(parseComicVineVolume(body({site_detail_url: 'https://comicvine.gamespot.com/aquaman/4000-5218/'}), 5218), null, 'an issue is not a volume');
  assert.equal(parseComicVineVolume(body({site_detail_url: 'https://example.org/aquaman/4050-5218/'}), 5218), null);
  assert.equal(parseComicVineVolume(body({site_detail_url: 'http://comicvine.gamespot.com/aquaman/4050-5218/'}), 5218), null);
  assert.equal(parseComicVineVolume(body({resource_type: 'issue'}), 5218), null);
  assert.equal(parseComicVineVolume({status_code: 0, results: body().results}, 5218), null);
  assert.equal(parseComicVineVolume(null, 5218), null);
});

test('a public entry stores only the provider, id and public page', () => {
  assert.deepEqual(sourcePageEntry({provider: 'igdb', id: 80, slug: 'Portal-2', name: 'Portal 2', cover: 'co1', url: 'https://www.igdb.com/games/portal-2'}),
    {provider: 'igdb', id: 80, slug: 'portal-2', url: 'https://www.igdb.com/games/portal-2'});
  assert.equal(sourcePageEntry({provider: 'igdb', id: 80, slug: 'portal-2', url: 'https://www.igdb.com/games/half-life'}), null);
  assert.deepEqual(sourcePageEntry({provider: 'comicvine', id: '5218', url: 'https://comicvine.gamespot.com/aquaman/4050-5218/', title: 'Aquaman'}),
    {provider: 'comicvine', id: 5218, url: 'https://comicvine.gamespot.com/aquaman/4050-5218/'});
  assert.equal(sourcePageEntry({provider: 'comicvine', id: 5218, url: 'https://comicvine.gamespot.com/aquaman/4050-9999/'}), null);
  assert.equal(sourcePageEntry({provider: 'unknown', id: 1, url: 'https://example.org/x'}), null);
  assert.equal(sourcePageEntry({provider: 'igdb', id: 0, slug: 'x'}), null);
});

test('the public file is sorted, known-work-only and free of provider payloads', () => {
  const file = publicSourcePages({
    generatedAt: '2026-12-04T10:00:00.000Z',
    entries: {
      'text--aquaman-comic': {provider: 'comicvine', id: 5218, url: 'https://comicvine.gamespot.com/aquaman/4050-5218/', name: 'Aquaman', image: 'https://example.org/a.jpg'},
      'game--portal--2': {provider: 'igdb', id: 80, slug: 'portal-2', url: 'https://www.igdb.com/games/portal-2', name: 'Portal 2', secret: 'never-copy'},
      'not-a-work': {provider: 'igdb', id: 1, slug: 'x'},
      'game--broken': {provider: 'igdb', id: 2, slug: '2'},
    },
  });
  assert.deepEqual(Object.keys(file.entries), ['game--portal--2', 'text--aquaman-comic']);
  assert.deepEqual(file.entries['game--portal--2'], {provider: 'igdb', id: 80, slug: 'portal-2', url: 'https://www.igdb.com/games/portal-2'});
  assert.equal(file.entries['text--aquaman-comic'].name, undefined);
  assert.equal(file.generatedAt, '2026-12-04T10:00:00.000Z');
  assert.match(file.note, /no credentials or provider payloads/);
  assert.equal(JSON.stringify(file).includes('never-copy'), false);
  assert.equal(publicSourcePages({entries: {}}).generatedAt, null);
  assert.equal(publicSourcePages({entries: {}}).note, file.note);
});

test('the publish guard accepts only the providers’ own https pages', () => {
  assert.equal(sourcePageHostsAreAllowed({entries: {
    'game--portal--2': {provider: 'igdb', id: 80, slug: 'portal-2', url: 'https://www.igdb.com/games/portal-2'},
    'text--aquaman-comic': {provider: 'comicvine', id: 5218, url: 'https://comicvine.gamespot.com/aquaman/4050-5218/'},
  }}), true);
  assert.equal(sourcePageHostsAreAllowed({entries: {
    'game--portal--2': {provider: 'igdb', id: 80, slug: 'portal-2', url: 'https://example.org/games/portal-2'},
  }}), false);
});
