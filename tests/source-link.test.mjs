import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {mergeOriginLinks, originKind, originLinks, sourceLabel, sourceUrl} from '../src/source-link.ts';

test('each supported provider builds its page only from a valid id', () => {
  assert.equal(sourceUrl('tmdb', 1893, 'film'), 'https://www.themoviedb.org/movie/1893');
  assert.equal(sourceUrl('TMDB', '1399', 'series'), 'https://www.themoviedb.org/tv/1399');
  assert.equal(sourceUrl('tmdb_movie', '11', 'unknown'), 'https://www.themoviedb.org/movie/11');
  assert.equal(sourceUrl('tmdb_tv', '1399', 'unknown'), 'https://www.themoviedb.org/tv/1399');
  assert.equal(sourceUrl('imdb', 'tt0133093'), 'https://www.imdb.com/title/tt0133093/');
  assert.equal(sourceUrl('wikidata', 'Q212965'), 'https://www.wikidata.org/wiki/Q212965');
  assert.equal(sourceUrl('anilist', 30042, 'manga'), 'https://anilist.co/manga/30042');
  assert.equal(sourceUrl('anilist', 21, 'film'), 'https://anilist.co/anime/21');
  assert.equal(sourceUrl('openlibrary', '978-1-63215-674-7'), 'https://openlibrary.org/isbn/9781632156747');
  assert.equal(sourceUrl('openlibrary', 'works/OL35128514W'), 'https://openlibrary.org/works/OL35128514W');
  assert.equal(sourceUrl('steam', 242050), 'https://store.steampowered.com/app/242050/');
  assert.equal(sourceUrl('igdb', 'the-witcher-3-wild-hunt'), 'https://www.igdb.com/games/the-witcher-3-wild-hunt');
});

test('an id that cannot identify the page produces no link instead of a guess', () => {
  assert.equal(sourceUrl('tmdb', 1893), null, 'TMDB needs film or series');
  assert.equal(sourceUrl('tmdb', 'star-wars', 'film'), null);
  assert.equal(sourceUrl('imdb', 'star-wars'), null);
  assert.equal(sourceUrl('wikidata', 'Star Wars'), null);
  assert.equal(sourceUrl('anilist', 30042), null, 'AniList needs a media kind');
  assert.equal(sourceUrl('openlibrary', 'not-an-isbn'), null);
  assert.equal(sourceUrl('igdb', 80), null, 'A numeric IGDB id has no public page');
  assert.equal(sourceUrl('comicvine', 12345, 'comic'), null, 'Comic Vine needs a slug');
  assert.equal(sourceUrl('unknown-provider', 42, 'film'), null);
  assert.equal(sourceLabel('tmdb'), 'TMDB');
  assert.equal(sourceLabel('unlisted'), 'unlisted');
});

test('links come from recorded ids and source rows, never from a title', () => {
  const links = originLinks({
    kind: 'film',
    externalIds: {tmdb: 1893, imdb: 'tt0120915', wikidata: 'not-a-qid'},
    sources: [
      {title: 'Official site', url: 'https://example.org/film'},
      {title: 'Duplicate', url: 'https://example.org/film'},
      {title: 'Insecure', url: 'http://example.org/film'},
    ],
    poster: {name: 'TMDB', url: 'https://www.themoviedb.org/movie/1893'},
  });
  assert.deepEqual(links.map(link => link.url), [
    'https://www.themoviedb.org/movie/1893',
    'https://www.imdb.com/title/tt0120915/',
    'https://example.org/film',
  ]);
  assert.equal(links[2].label, 'Official site');
});

test('merging runtime links keeps the first copy of a URL', () => {
  const poster = {provider: 'TMDB', label: 'TMDB', url: 'https://www.themoviedb.org/movie/1893'};
  const merged = mergeOriginLinks([poster], null, [poster], {provider: 'X', label: 'X', url: 'https://example.org/x'});
  assert.deepEqual(merged.map(link => link.url), ['https://www.themoviedb.org/movie/1893', 'https://example.org/x']);
});

test('origin kind follows the seed format without guessing', () => {
  assert.equal(originKind('film'), 'film');
  assert.equal(originKind('Short film'), 'film');
  assert.equal(originKind('series'), 'series');
  assert.equal(originKind('manga_series'), 'manga');
  assert.equal(originKind('Comic'), 'comic');
  assert.equal(originKind('graphic_novel'), 'comic');
  assert.equal(originKind('novel'), 'novel');
  assert.equal(originKind('video_game'), 'game');
  assert.equal(originKind('unknown-format'), 'unknown');
});

test('every source_url in the committed seeds yields its own URL, unmodified', () => {
  for (const file of ['media_atlas_seed.json', 'media_text_seed.json', 'media_games_seed.json', 'media_novels_seed.json']) {
    const seed = JSON.parse(readFileSync(new URL(`../public/data/${file}`, import.meta.url), 'utf8'));
    for (const work of seed.works ?? []) {
      if (!/^https:\/\//.test(work.source_url ?? '')) continue;
      const [link] = originLinks({kind: originKind(work.format), sourceUrl: work.source_url});
      assert.equal(link.url, work.source_url);
    }
  }
});
