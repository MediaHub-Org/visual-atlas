import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {describe, it} from 'node:test';
import {extractDate, linkedYears} from '../scripts/chronology/memory-alpha.mjs';
import {allPages, works} from '../scripts/chronology/star-trek-pages.mjs';
import {buildEntry} from '../scripts/fetch-memory-alpha-dates.mjs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const seed = read('../public/data/media_atlas_seed.json');
const committed = read('../public/data/chronology/star-trek.json');
const page = (date, revision = 1) => ({text: `{{sidebar film\n|image = x.jpg\n${date === null ? '' : `|date = ${date}\n`}|arc = y\n}}`, revision});

describe('Memory Alpha date field', () => {
  it('reads the infobox date field without its references', () => {
    assert.equal(extractDate('{{sidebar film\n|date        = 8130.3&ndash;8141.6 ({{dis|March|month}} [[2285]])<ref>x</ref>\n|arc = y\n}}'), '8130.3&ndash;8141.6 ({{dis|March|month}} [[2285]])');
    assert.equal(extractDate('{{sidebar film\n|arc = y\n}}'), null);
  });
  it('counts only linked years, a decade as an approximate span, never stardates', () => {
    assert.deepEqual(linkedYears('8130.3–8141.6 ([[2285]])'), {start: 2285, end: 2285, circa: false});
    assert.deepEqual(linkedYears('7410.2–7414.1 ([[2270s]])'), {start: 2270, end: 2279, circa: true});
    assert.deepEqual(linkedYears('[[January|January 22]], [[2155]]'), {start: 2155, end: 2155, circa: false});
    assert.equal(linkedYears('1739.12/2259.42'), null);
  });
});

describe('Star Trek entries', () => {
  const now = new Date('2026-11-28T00:00:00Z');
  it('dates a film from its page and keeps a Kelvin label', () => {
    const entry = buildEntry('film--star-trek--2009', new Map([['Star Trek (film)', page('{{NIR}}: 2233.04–2258.42 ([[2258]])', 9)]]), now);
    assert.deepEqual(entry.periods, [{label: 'Kelvin timeline', start: 2258, end: 2258, qualifier: 'exact', primary: true}]);
    assert.equal(entry.revision, 9);
  });
  it('spans a series from its first to its last episode, falling back to the next candidate', () => {
    const pages = new Map([
      ['Broken Bow (episode)', page('[[April|16 April]] [[2151]]')],
      ['These Are the Voyages... (episode)', page(null)],
      ['Terra Prime (episode)', page('[[January|January 22]], [[2155]]')],
    ]);
    const entry = buildEntry('series--star-trek-enterprise', pages, now);
    assert.equal(entry.parsed, true);
    assert.equal(entry.periods[0].start, 2151);
    assert.equal(entry.periods[0].end, 2155);
    assert.match(entry.raw, /Terra Prime/);
  });
  it('dates nothing when an end has no linked year', () => {
    const entry = buildEntry('series--star-trek-enterprise', new Map([['Broken Bow (episode)', page('[[2151]]')]]), now);
    assert.equal(entry.parsed, false);
    assert.deepEqual(entry.periods, []);
  });
  it('marks a decade as approximate', () => {
    const entry = buildEntry('film--star-trek-the-motion-picture--1979', new Map([['Star Trek: The Motion Picture', page('7410.2 ([[2270s]])')]]), now);
    assert.equal(entry.periods[0].qualifier, 'circa');
  });
});

describe('the committed Star Trek chronology', () => {
  it('maps every Star Trek work of the seed, and lists each page once', () => {
    const trek = seed.memberships.filter(m => m.franchise_id === 'star-trek').map(m => m.work_id).sort();
    assert.deepEqual(Object.keys(works).sort(), trek);
    assert.equal(new Set(allPages()).size, allPages().length);
  });
  it('credits Memory Alpha under its own licence, with well-formed entries', () => {
    assert.equal(committed.source.licence, 'CC BY-NC 4.0');
    assert.equal(committed.calendar.franchise, 'star-trek');
    for (const [id, entry] of Object.entries(committed.entries)) {
      assert.match(entry.url, /^https:\/\/memory-alpha\.fandom\.com\//, id);
      if (!entry.parsed) continue;
      assert.equal(entry.periods.filter(period => period.primary).length, 1, id);
      assert.ok(entry.periods[0].end >= entry.periods[0].start, id);
    }
  });
});
