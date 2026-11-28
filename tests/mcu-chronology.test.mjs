import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {describe, it} from 'node:test';
import {parseRows, periodOf, yearsIn} from '../scripts/chronology/mcu-timeline.mjs';
import {works} from '../scripts/chronology/mcu-pages.mjs';
import {buildEntry} from '../scripts/fetch-mcu-dates.mjs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const seed = read('../public/data/media_atlas_seed.json');
const committed = read('../public/data/chronology/mcu.json');

const TABLE = `{| class="sortable"
|-
! NAME !! Dates
|-
|[[File:Logo.png|center|100px]]
|<center>''[[Captain America: The First Avenger]]''</center>
|<center>[[1942|March 1942]] - [[1945|March 1, 1945]]</center>
|data-row-id="CATFA"|<center>July 22, 2011</center>
|-
|style="background:rgba(178, 0, 255, 0.25)" |[[File:FF.png|center|100px]]
|style="background:rgba(178, 0, 255, 0.25)" |<center>''[[The Fantastic Four: First Steps]]''</center>
|style="background:rgba(178, 0, 255, 0.25)" |<center>[[1960s/Earth-828|August 1965 - December 1965]]</center>
|-
|<center>''[[Legends and Lies|Eyes of Wakanda: 1.02: Legends and Lies]]''</center>
|<center>[[Before 20th Century#1200 B.C.|1200 B.C.]]</center>
|-
|<center>''[[Glorious Purpose|Loki: 1.01: Glorious Purpose]]''</center>
|<center>[[Time Variance Authority Office|Outside of Space-Time]]</center>
|-
|<center>''[[Lamentis (episode)|Loki: 1.03: Lamentis]]''</center>
|<center>[[2077/TVA|2077]]</center>
|}`;

describe('MCU Viewing Timeline parser', () => {
  const rows = parseRows(TABLE);
  it('reads the linked name, the Dates cell and an alternate Earth', () => {
    assert.equal(rows.length, 5);
    assert.deepEqual(rows[0], {page: 'Captain America: The First Avenger', label: 'Captain America: The First Avenger', dates: '[[1942|March 1942]] - [[1945|March 1, 1945]]', universe: null});
    assert.equal(rows[1].universe, 'Earth-828');
    assert.equal(rows[2].label, 'Eyes of Wakanda: 1.02: Legends and Lies');
  });
  it('reads four-digit years and B.C./A.D. years, never day numbers', () => {
    assert.deepEqual(yearsIn('[[1942|March 1942]] - [[1945|March 1, 1945]]'), [1942, 1945]);
    assert.deepEqual(yearsIn('[[x|1260 B.C.]]'), [-1260]);
    assert.deepEqual(yearsIn('[[x|965 A.D.]]'), [965]);
    assert.deepEqual(yearsIn('Outside of Space-Time'), []);
  });
  it('spans a work from its earliest to its latest year, labelled with an alternate Earth', () => {
    assert.deepEqual(periodOf([rows[0]]).periods, [{label: null, start: 1942, end: 1945, qualifier: 'exact', primary: true}]);
    assert.equal(periodOf([rows[1]]).periods[0].label, 'Earth-828');
  });
  it('dates no series when one of its episodes has no year', () => {
    assert.deepEqual(periodOf([rows[3], rows[4]]), {parsed: false, periods: []});
  });
  it('builds an entry with provenance, and an error when no row names the work', () => {
    const now = new Date('2026-11-28T00:00:00Z');
    const entry = buildEntry('film--captain-america-the-first-avenger--2011', rows, 42, now);
    assert.equal(entry.parsed, true);
    assert.equal(entry.revision, 42);
    assert.equal(entry.retrievedAt, '2026-11-28T00:00:00.000Z');
    assert.match(entry.url, /^https:\/\/marvelcinematicuniverse\.fandom\.com\/wiki\//);
    assert.ok(buildEntry('film--iron-man--2008', rows, 42, now).error);
  });
});

describe('the committed MCU chronology', () => {
  it('maps every work of the seed\'s MCU franchise, and nothing else', () => {
    const mcu = seed.memberships.filter(m => m.franchise_id === 'marvel').map(m => m.work_id).sort();
    assert.deepEqual(Object.keys(works).sort(), mcu);
  });
  it('has a calendar on the marvel franchise and well-formed entries', () => {
    assert.equal(committed.calendar.franchise, 'marvel');
    assert.equal(committed.source.licence, 'CC BY-SA 3.0');
    for (const [id, entry] of Object.entries(committed.entries)) {
      assert.match(entry.url, /^https:\/\//, id);
      if (!entry.parsed) { assert.deepEqual(entry.periods, [], id); continue; }
      assert.equal(entry.periods.filter(period => period.primary).length, 1, id);
      for (const period of entry.periods) assert.ok(period.end >= period.start, id);
    }
  });
});
