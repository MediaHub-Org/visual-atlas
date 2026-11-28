import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {describe, it} from 'node:test';
import {mainYear, navigationPages, taggedEvents} from '../scripts/chronology/dceu-timeline.mjs';
import {works} from '../scripts/chronology/dceu-pages.mjs';
import {buildEntry} from '../scripts/fetch-dceu-dates.mjs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const seed = read('../public/data/media_atlas_seed.json');
const committed = read('../public/data/chronology/dceu.json');

const DECADE = `{{Event|name= 1910s}}
==Undated events==
*Something undated. {{Media button|WW}}
==1917==
*A flashback. {{Media button|WW}}
==1918==
===November===
*Diana reaches the front. {{Media button|WW}}
*The armistice is near. {{Media button|WW}} {{Media button|BvS}}`;

describe('DCEU timeline reader', () => {
  it('lists the year and decade pages of the navigation, not the alternate timelines', () => {
    const pages = navigationPages('[[Timeline|<span>Timeline</span>]] [[1910s]] • [[2013]] • [[Timeline (Flashpoint)|Flashpoint]] [[Category:Navbox templates]]');
    assert.deepEqual(pages, ['1910s', '2013']);
  });
  it('dates events by year headings on a decade page and skips undated ones', () => {
    assert.deepEqual(taggedEvents('1910s', DECADE), [
      {year: 1917, code: 'WW'}, {year: 1918, code: 'WW'}, {year: 1918, code: 'WW'}, {year: 1918, code: 'BvS'},
    ]);
  });
  it('dates every event of a year page by its title, and reads BC headings', () => {
    assert.deepEqual(taggedEvents('2013', '==Events==\n===June===\n*Zod arrives. {{Media button|MoS}}'), [{year: 2013, code: 'MoS'}]);
    assert.deepEqual(taggedEvents('Before 19th century', '==3000 BC==\n*Ares falls. {{Media button|WW}}'), [{year: -3000, code: 'WW'}]);
  });
  it('picks the year with the most tagged events, and nothing on a tie or with no tag', () => {
    const events = taggedEvents('1910s', DECADE);
    assert.equal(mainYear(events, ['WW']).year, 1918);
    assert.equal(mainYear(events, ['MoS']), null);
    assert.equal(mainYear([{year: 2013, code: 'X'}, {year: 2014, code: 'X'}], ['X']), null);
  });
  it('builds an entry that says how its year was decided', () => {
    const entry = buildEntry('film--wonder-woman--2017', taggedEvents('1910s', DECADE), {'1910s': 7}, new Date('2026-11-28T00:00:00Z'));
    assert.equal(entry.periods[0].start, 1918);
    assert.match(entry.raw, /^2 of 3 events tagged WW fall in 1918/);
    assert.equal(buildEntry('film--man-of-steel--2013', [], {}).parsed, false);
  });
});

describe('the committed DCEU chronology', () => {
  it('maps every DCEU film of the seed', () => {
    const dceu = seed.memberships.filter(m => m.franchise_id === 'dceu').map(m => m.work_id).sort();
    assert.deepEqual(Object.keys(works).sort(), dceu);
  });
  it('has well-formed entries on the dceu franchise', () => {
    assert.equal(committed.calendar.franchise, 'dceu');
    for (const [id, entry] of Object.entries(committed.entries)) {
      assert.match(entry.url, /^https:\/\//, id);
      if (!entry.parsed) { assert.deepEqual(entry.periods, [], id); continue; }
      assert.equal(entry.periods.filter(period => period.primary).length, 1, id);
    }
  });
});
