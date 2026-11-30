import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {describe, it} from 'node:test';
import {eventYears, sections} from '../scripts/chronology/jurassic.mjs';
import {works} from '../scripts/chronology/jurassic-pages.mjs';
import {buildEntry} from '../scripts/fetch-jurassic-dates.mjs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const seed = read('../public/data/media_atlas_seed.json');
const committed = read('../public/data/chronology/jurassic.json');

const PAGE = `== 20th Century ==
===1993===
'''Events of ''[[Jurassic Park (film)|Jurassic Park]]'' begin.'''
===May 1997===
'''Events of {{film|2}} begin.'''
===2010===
*An incident on Ile Saint-Hubert occurs.<ref>{{film|7}}</ref>
===2015===
*The Indominus rex escapes.
===2027===
*The events of {{film|7}} occur.`;

describe('Jurassic Park Wiki Timeline', () => {
  const list = sections(PAGE);
  it('reads year sections, taking the year out of headings like "May 1997"', () => {
    assert.deepEqual(list.map(section => section.year), [null, 1993, 1997, 2010, 2015, 2027]);
  });
  it('dates a film only where the page says its events happen, by {{film|N}} or by link', () => {
    assert.deepEqual(eventYears(list, {number: 1, page: 'Jurassic Park (film)'}), [1993]);
    assert.deepEqual(eventYears(list, {number: 2, page: 'The Lost World: Jurassic Park'}), [1997]);
    // A mere citation of film 7 in 2010 is not "events of".
    assert.deepEqual(eventYears(list, {number: 7, page: 'Jurassic World Rebirth'}), [2027]);
  });
  it('falls back to an editorial year only while its section mentions the clue', () => {
    const now = new Date('2026-11-28T00:00:00Z');
    const jw = buildEntry('film--jurassic-world--2015', list, 3, now);
    assert.equal(jw.field, 'editorial year');
    assert.equal(jw.periods[0].start, 2015);
    const gone = buildEntry('film--jurassic-world--2015', sections('===2015===\n*Nothing here.'), 3, now);
    assert.equal(gone.parsed, false);
  });
  it('maps every original Jurassic work of the seed; the committed file is well-formed', () => {
    const originals = new Set(seed.works.filter(work => !work.remaster_of).map(work => work.id));
    const ids = seed.memberships.filter(m => m.franchise_id === 'jurassic' && originals.has(m.work_id)).map(m => m.work_id).sort();
    assert.deepEqual(Object.keys(works).sort(), ids);
    assert.equal(committed.calendar.franchise, 'jurassic');
    for (const [id, entry] of Object.entries(committed.entries)) if (entry.parsed) assert.equal(entry.periods.filter(p => p.primary).length, 1, id);
  });
});
