import test from 'node:test';
import assert from 'node:assert/strict';
import {posterLinks, cleanUrl} from '../scripts/poster-links.mjs';

test('suppressed doubtful artwork is not published', () => {
  assert.deepEqual(posterLinks([{id: 'text--example', meta: {source: 'TMDB', poster: '/example.jpg', suppressed: true}}]), {});
});

const now = Date.parse('2026-11-28T00:00:00Z');
const future = '2027-04-01T00:00:00Z';
const past = '2026-01-01T00:00:00Z';

test('TMDB posters link to the TMDB image CDN', () => {
  const links = posterLinks([{id: 'film--a', meta: {source: 'TMDB', poster: '/abc.jpg', expires: future}}], {}, now);
  assert.deepEqual(links, {'film--a': 'https://image.tmdb.org/t/p/w342/abc.jpg'});
});

test('Wikipedia covers keep their URL without tracking parameters', () => {
  const links = posterLinks([{id: 'film--b', meta: {source: 'Wikipedia lead image', imageUrl: 'https://thumb.wikimedia.org/x/330px-a.jpg?utm_source=en.wikipedia.org&utm_campaign=api', expires: future}}], {}, now);
  assert.equal(links['film--b'], 'https://thumb.wikimedia.org/x/330px-a.jpg');
});

test('AniList and Comic Vine covers come from text metadata', () => {
  const links = posterLinks(
    [{id: 'text--a', meta: {source: 'AniList', expires: future}}, {id: 'text--b', meta: {source: 'Comic Vine', expires: future}}],
    {'text--a': {coverUrl: 'https://s4.anilist.co/file/a.jpg', expires: future}, 'text--b': {coverUrl: 'https://comicvine.gamespot.com/a/b.jpg', expires: future}},
    now,
  );
  assert.deepEqual(Object.keys(links), ['text--a', 'text--b']);
});

test('expired, owner-supplied and foreign-host covers are left out', () => {
  const links = posterLinks([
    {id: 'film--old', meta: {source: 'TMDB', poster: '/old.jpg', expires: past}},
    {id: 'text--mine', meta: null},
    {id: 'film--odd', meta: {source: 'Wikipedia lead image', imageUrl: 'https://example.com/a.jpg', expires: future}},
    {id: 'film--bad', meta: {source: 'TMDB', poster: '../x', expires: future}},
  ], {}, now);
  assert.deepEqual(links, {});
});

test('cleanUrl refuses non-https URLs', () => {
  assert.equal(cleanUrl('http://image.tmdb.org/t/p/w342/a.jpg'), null);
  assert.equal(cleanUrl('not a url'), null);
});

test('links validated IGDB and Open Library covers without exposing arbitrary hosts', () => {
  const links = posterLinks([
    {id: 'game--a', meta: {source: 'IGDB', imageUrl: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co123.jpg', expires: future}},
    {id: 'novel--b', meta: {source: 'Open Library', imageUrl: 'https://covers.openlibrary.org/b/id/123-L.jpg?default=false', expires: future}},
    {id: 'game--bad', meta: {source: 'IGDB', imageUrl: 'https://images.igdb.com/other.jpg', expires: future}},
    {id: 'game--suppressed', meta: {source: 'IGDB', suppressed: true, expires: future}},
    {id: 'game--owner', meta: {source: 'uploaded by the owner'}},
  ], {}, now, {'game--suppressed': {coverImageId: 'co2', expires: future}, 'game--owner': {coverImageId: 'co3', expires: future}, 'game--steam': {coverImageId: 'co4', expires: future}});
  assert.deepEqual(links, {'game--a': 'https://images.igdb.com/igdb/image/upload/t_cover_big/co123.jpg', 'game--steam': 'https://images.igdb.com/igdb/image/upload/t_cover_big/co4.jpg', 'novel--b': 'https://covers.openlibrary.org/b/id/123-L.jpg?default=false'});
});
