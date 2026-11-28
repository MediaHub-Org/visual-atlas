import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {describe, it} from 'node:test';
import {absoluteYear, extractDate, linkedAgeYears, titleYear} from '../scripts/chronology/middle-earth.mjs';
import {calendar, works} from '../scripts/chronology/middle-earth-pages.mjs';
import {buildEntry} from '../scripts/fetch-middle-earth-dates.mjs';
import {formatYear} from '../src/chronology.ts';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const seed = read('../public/data/media_atlas_seed.json');
const committed = read('../public/data/chronology/middle-earth.json');
const cal = {id: 'x', name: 'x', eraBefore: 'F.A.', eraAfter: '', anchorEvent: '', ages: calendar.ages};

describe('Middle-earth ages', () => {
  it('counts ages as one line and prints each in its own age', () => {
    assert.equal(absoluteYear('TA', 2941), 6382);
    assert.equal(absoluteYear('SA', 1693), 1693);
    assert.equal(formatYear(6382, cal), 'T.A. 2941');
    assert.equal(formatYear(1693, cal), 'S.A. 1693');
    assert.equal(formatYear(absoluteYear('FA', 590), cal), 'F.A. 590');
    assert.ok(absoluteYear('SA', 3441) < absoluteYear('TA', 1));
  });
  it('reads only linked age years from a date field, and year-page titles', () => {
    assert.equal(extractDate('{{Battle\n|date = [[March 3]] - [[March 4|4]], [[TA 3019]]<ref>x</ref>\n}}'), '[[March 3]] - [[March 4|4]], [[TA 3019]]');
    assert.deepEqual(linkedAgeYears('[[SA 1693]] - [[SA 1701]]'), [1693, 1701]);
    assert.deepEqual(linkedAgeYears('[[November 23]], [[TA 2941|2941]]'), [6382]);
    assert.deepEqual(linkedAgeYears('Third Age 3019'), []);
    assert.equal(titleYear('TA 2941'), 6382);
    assert.equal(titleYear('Battle of Five Armies'), null);
  });
});

describe('Middle-earth entries', () => {
  const now = new Date('2026-11-28T00:00:00Z');
  it('dates from a date field, and from a year page only while it mentions the clue', () => {
    const ttt = buildEntry('film--the-lord-of-the-rings-the-two-towers--2002', new Map([['Battle of the Hornburg', {text: '{{B\n|date = [[March 3]], [[TA 3019]]\n}}', revision: 1}]]), now);
    assert.equal(ttt.periods[0].start, absoluteYear('TA', 3019));
    const hobbit = id => buildEntry(id, new Map([['TA 2941', {text: 'Bilbo leaves the Shire.', revision: 2}]]), now);
    assert.equal(hobbit('film--the-hobbit-an-unexpected-journey--2012').parsed, true);
    assert.equal(hobbit('film--the-hobbit-the-desolation-of-smaug--2013').parsed, false);
  });
  it('maps every Middle-earth work of the seed; the committed file is well-formed', () => {
    const ids = seed.memberships.filter(m => m.franchise_id === 'middle-earth').map(m => m.work_id).sort();
    assert.deepEqual(Object.keys(works).sort(), ids);
    assert.equal(committed.calendar.franchise, 'middle-earth');
    for (const [id, entry] of Object.entries(committed.entries)) {
      assert.match(entry.url, /^https:\/\/lotr\.fandom\.com\//, id);
      if (entry.parsed) assert.ok(entry.periods[0].end >= entry.periods[0].start, id);
    }
  });
});
