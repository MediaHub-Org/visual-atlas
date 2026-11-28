import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {describe, it} from 'node:test';
import {works} from '../scripts/chronology/harry-potter-pages.mjs';
import {buildEntry} from '../scripts/fetch-harry-potter-dates.mjs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const seed = read('../public/data/media_atlas_seed.json');
const committed = read('../public/data/chronology/harry-potter.json');
const now = new Date('2026-11-28T00:00:00Z');
const GOF = 'film--harry-potter-and-the-goblet-of-fire--2005';

describe('Harry Potter editorial year map', () => {
  it('dates a film when its year page mentions every clue', () => {
    const entry = buildEntry(GOF, new Map([['1994–1995 school year', {text: 'The Triwizard Tournament was held.', revision: 5}]]), now);
    assert.deepEqual(entry.periods, [{label: null, start: 1994, end: 1995, qualifier: 'exact', primary: true}]);
    assert.equal(entry.revision, 5);
    assert.equal(entry.field, 'editorial map');
  });
  it('dates nothing when the page lacks a clue or is missing', () => {
    assert.equal(buildEntry(GOF, new Map([['1994–1995 school year', {text: 'Quidditch only.', revision: 5}]]), now).parsed, false);
    const missing = buildEntry(GOF, new Map(), now);
    assert.equal(missing.parsed, false);
    assert.deepEqual(missing.periods, []);
  });
  it('maps only Wizarding World works of the seed, each with a year range in order', () => {
    const wizarding = new Set(seed.memberships.filter(m => m.franchise_id === 'wizarding-world').map(m => m.work_id));
    for (const [id, target] of Object.entries(works)) {
      assert.ok(wizarding.has(id), id);
      assert.ok(target.end >= target.start && target.clues.length > 0, id);
    }
  });
  it('commits well-formed entries that say they come from an editorial map', () => {
    assert.equal(committed.calendar.franchise, 'wizarding-world');
    for (const [id, entry] of Object.entries(committed.entries)) {
      assert.equal(entry.field, 'editorial map', id);
      assert.match(entry.url, /^https:\/\/harrypotter\.fandom\.com\//, id);
      if (entry.parsed) assert.equal(entry.periods.filter(period => period.primary).length, 1, id);
    }
  });
});
