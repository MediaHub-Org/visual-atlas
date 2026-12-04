import assert from 'node:assert/strict';
import {test} from 'node:test';
import {comicvineVerdict, exactTitleCandidates, parseComicVineVolumes, publishersMatch, reviewCandidates} from '../scripts/comicvine-sources.mjs';

const volume = (overrides = {}) => ({
  id: 2128,
  title: 'Sin City',
  year: 1991,
  publisher: 'Dark Horse Comics',
  issues: 7,
  siteDetailUrl: 'https://comicvine.gamespot.com/sin-city/4050-2128/',
  ...overrides,
});
const work = (overrides = {}) => ({title: 'Sin City', year: 1991, publisher: 'Dark Horse Comics', ...overrides});
const body = (rows) => ({status_code: 1, results: rows});

test('a volume is parsed only with its own fields and own public page', () => {
  assert.deepEqual(parseComicVineVolumes(body([
    {id: 2128, name: 'Sin City', start_year: '1991', publisher: {name: 'Dark Horse Comics'}, count_of_issues: 7, site_detail_url: 'https://comicvine.gamespot.com/sin-city/4050-2128/'},
    {id: 0, name: 'Zero'},
    {id: 1, name: ''},
    {id: 2, name: 'No year', start_year: '1991?'},
    null,
  ])), [
    {id: 2128, title: 'Sin City', year: 1991, publisher: 'Dark Horse Comics', issues: 7, siteDetailUrl: 'https://comicvine.gamespot.com/sin-city/4050-2128/'},
    {id: 2, title: 'No year', year: null, publisher: null, issues: null, siteDetailUrl: null},
  ]);
  assert.deepEqual(parseComicVineVolumes(null), []);
});

test('publishers match on spelling aliases only', () => {
  assert.equal(publishersMatch('DC', 'DC Comics'), true);
  assert.equal(publishersMatch('Marvel Comics', 'Marvel'), true);
  assert.equal(publishersMatch('Editorial Bruguera', 'Bruguera'), true);
  assert.equal(publishersMatch('Dark Horse Comics', 'Dark Horse'), true);
  assert.equal(publishersMatch('Dark Horse Comics', 'Image Comics'), false);
  assert.equal(publishersMatch('Raw Books', 'Pantheon Books'), false);
  assert.equal(publishersMatch('', 'DC Comics'), false);
});

test('only an exact title is a candidate', () => {
  const candidates = parseComicVineVolumes(body([
    {id: 1, name: 'Maus', start_year: '1980'},
    {id: 2, name: 'Maus: A Survivor\'s Tale', start_year: '1986'},
  ]));
  assert.deepEqual(exactTitleCandidates({title: 'Maus'}, candidates).map((row) => row.id), [1]);
  assert.deepEqual(exactTitleCandidates({title: 'Maus', originalTitle: "Maus: A Survivor's Tale"}, candidates).map((row) => row.id), [1, 2]);
});

test('title + year + publisher that all agree is accepted with the volume page', () => {
  const verdict = comicvineVerdict(work(), parseComicVineVolumes(body([{id: 2128, name: 'Sin City', start_year: '1991', publisher: {name: 'Dark Horse Comics'}, site_detail_url: 'https://comicvine.gamespot.com/sin-city/4050-2128/'}])));
  assert.equal(verdict.status, 'accepted');
  assert.deepEqual(verdict.entry, {provider: 'comicvine', id: 2128, url: 'https://comicvine.gamespot.com/sin-city/4050-2128/'});
});

test('a title alone never gets a link', () => {
  const candidates = parseComicVineVolumes(body([{id: 1, name: 'Sin City', start_year: '1991', publisher: {name: 'Dark Horse Comics'}, site_detail_url: 'https://comicvine.gamespot.com/sin-city/4050-1/'}]));
  assert.equal(comicvineVerdict(work({year: undefined}), candidates).status, 'review');
  assert.match(comicvineVerdict(work({year: undefined}), candidates).reason, /no release year/);
  assert.equal(comicvineVerdict(work({publisher: undefined}), candidates).status, 'review');
  assert.match(comicvineVerdict(work({publisher: undefined}), candidates).reason, /no original publisher/);
});

test('a year or publisher that disagrees sends the work to review', () => {
  const candidates = parseComicVineVolumes(body([{id: 1, name: 'Sin City', start_year: '2005', publisher: {name: 'Dark Horse Comics'}, site_detail_url: 'https://comicvine.gamespot.com/sin-city/4050-1/'}]));
  assert.match(comicvineVerdict(work(), candidates).reason, /year differs/);
  const other = parseComicVineVolumes(body([{id: 1, name: 'Sin City', start_year: '1991', publisher: {name: 'Example Press'}, site_detail_url: 'https://comicvine.gamespot.com/sin-city/4050-1/'}]));
  assert.match(comicvineVerdict(work(), other).reason, /publisher differs/);
});

test('a volume without its own public page is not accepted', () => {
  const candidates = parseComicVineVolumes(body([{id: 1, name: 'Sin City', start_year: '1991', publisher: {name: 'Dark Horse Comics'}, site_detail_url: 'https://example.org/x'}]));
  const verdict = comicvineVerdict(work(), candidates);
  assert.equal(verdict.status, 'review');
  assert.match(verdict.reason, /no recorded public page/);
});

test('a title with no exact match lists related candidates for a human, never a link', () => {
  const candidates = parseComicVineVolumes(body([
    {id: 9, name: 'Maus: A Survivor\'s Tale', start_year: '1986', publisher: {name: 'Pantheon Books'}, site_detail_url: 'https://comicvine.gamespot.com/maus-a-survivors-tale/4050-9/'},
    {id: 10, name: 'MetaMaus', start_year: '2011'},
  ]));
  const verdict = comicvineVerdict({title: 'Maus', year: 1980, publisher: 'Raw Books'}, candidates);
  assert.equal(verdict.status, 'review');
  assert.match(verdict.reason, /no exact title/);
  assert.deepEqual(verdict.candidates.map((row) => row.id), [9, 10]);
  assert.equal(reviewCandidates({title: 'MetaMaus'}, candidates).length, 1);
});

test('the catalogue year and publisher break a tie between exact volumes', () => {
  const candidates = parseComicVineVolumes(body([
    {id: 1, name: 'Sin City', start_year: '1991', publisher: {name: 'Dark Horse Comics'}, site_detail_url: 'https://comicvine.gamespot.com/sin-city/4050-1/'},
    {id: 2, name: 'Sin City', start_year: '2005', publisher: {name: 'Dark Horse Comics'}, site_detail_url: 'https://comicvine.gamespot.com/sin-city/4050-2/'},
  ]));
  const verdict = comicvineVerdict(work(), candidates);
  assert.equal(verdict.status, 'accepted');
  assert.equal(verdict.entry.id, 1);
});

test('two indistinguishable exact volumes are left for review', () => {
  const candidates = parseComicVineVolumes(body([
    {id: 1, name: 'Sin City', start_year: '1991', publisher: {name: 'Dark Horse Comics'}, site_detail_url: 'https://comicvine.gamespot.com/sin-city/4050-1/'},
    {id: 2, name: 'Sin City', start_year: '1991', publisher: {name: 'Dark Horse Comics'}, site_detail_url: 'https://comicvine.gamespot.com/sin-city/4050-2/'},
  ]));
  const verdict = comicvineVerdict(work(), candidates);
  assert.equal(verdict.status, 'review');
  assert.match(verdict.reason, /ambiguous/);
});
