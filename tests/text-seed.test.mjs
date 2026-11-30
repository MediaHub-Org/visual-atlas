// The committed text seed (public/data/media_text_seed.json) against the video seed:
// the rules the importer and the app rely on, checked on the real files.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { mergeTextSeed, mediumOfFormat, publicationOrder } from '../src/medium.ts';

const read = name => JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), 'utf8'));
const video = read('media_atlas_seed.json');
const text = read('media_text_seed.json');

describe('the committed text seed', () => {
  it('has only text formats and unique ids across both seeds', () => {
    for (const work of text.works) assert.equal(mediumOfFormat(work.format), 'text', work.id);
    const ids = [...video.works, ...text.works].map(work => work.id);
    assert.equal(new Set(ids).size, ids.length);
    const franchises = [...video.franchises, ...text.franchises].map(row => row.id);
    assert.equal(new Set(franchises).size, franchises.length);
  });
  it('gives every text work a franchise that exists, and needs_review status', () => {
    const franchiseIds = new Set([...video.franchises, ...text.franchises].map(row => row.id));
    for (const work of text.works) {
      assert.equal(work.review_status, 'needs_review', work.id);
      const memberships = text.memberships.filter(row => row.work_id === work.id);
      assert.ok(memberships.length > 0, `${work.id} has no franchise`);
      for (const row of memberships) assert.ok(franchiseIds.has(row.franchise_id), `${work.id}: ${row.franchise_id}`);
    }
  });
  it('copies no synopsis, and keeps every adaptation unverified', () => {
    for (const work of text.works) assert.ok(!work.synopsis, `${work.id} carries a synopsis`);
    for (const link of text.adaptations) assert.ok(['unknown', 'estimated'].includes(link.certainty), link.id);
  });
  it('links only works that exist, and every link survives the app merge', () => {
    const ids = new Set([...video.works, ...text.works].map(work => work.id));
    for (const link of text.adaptations) {
      assert.ok(ids.has(link.source_work_id) && ids.has(link.adapted_work_id), link.id);
      assert.notEqual(link.source_work_id, link.adapted_work_id);
    }
    const merged = mergeTextSeed(video, text);
    assert.equal(merged.adaptations.length, text.adaptations.length);
    assert.equal(merged.seed.works.length, video.works.length + text.works.length);
  });
  it('validates known years, locations and original publishers, while allowing provisional gaps', () => {
    const companies = new Set([...video.companies, ...text.companies].map(row => row.id));
    for (const work of text.works) {
      if (work.release_year != null) assert.ok(Number.isInteger(work.release_year) && work.release_year > 1800 && work.release_year < 2100, `${work.id} has an invalid year`);
      if (work.setting != null) assert.ok(['earth', 'earth_fantasy', 'fictional_world'].includes(work.setting), `${work.id} has an invalid location`);
      const credits = text.work_company_credits.filter(row => row.work_id === work.id && row.role === 'original_publisher');
      assert.ok(credits.length <= 1, `${work.id} has multiple original publishers`);
      if (credits.length) assert.ok(companies.has(credits[0].company_id), `${work.id}: ${credits[0].company_id}`);
    }
  });
  it('never redefines a video company, and keeps publishers and collections through the merge', () => {
    const videoCompanies = new Set(video.companies.map(row => row.id));
    for (const row of text.companies) assert.ok(!videoCompanies.has(row.id), `${row.id} is already a video company`);
    const merged = mergeTextSeed(video, text).seed;
    assert.equal(merged.companies.length, video.companies.length + text.companies.length);
    assert.equal(merged.work_company_credits.length, text.work_company_credits.length);
    assert.equal(merged.tags.length, video.tags.length + text.tags.length);
    assert.equal(merged.work_tags.length, video.work_tags.length + text.work_tags.length);
    // Publisher parent links (Disney -> Marvel Comics) join the video claims, both ends known.
    assert.equal(merged.company_relationship_claims.length, video.company_relationship_claims.length + text.company_relationship_claims.length);
    assert.ok(merged.company_relationship_claims.some(row => row.subject_company_id === 'disney' && row.object_company_id === 'marvel-comics'));
  });
  it('tags only text works, with collections that exist', () => {
    const tags = new Set(text.tags.map(row => row.id));
    const works = new Set(text.works.map(row => row.id));
    for (const row of text.work_tags) assert.ok(tags.has(row.tag_id) && works.has(row.work_id), `${row.work_id} / ${row.tag_id}`);
  });
});

describe('company claims of both seeds', () => {
  it('give valid_from and valid_to as null or a full ISO date (the database column is a date)', () => {
    for (const row of [...video.company_relationship_claims, ...(text.company_relationship_claims ?? [])]) {
      for (const field of ['valid_from', 'valid_to']) {
        const value = row[field];
        assert.ok(value === null || value === undefined || /^\d{4}-\d{2}-\d{2}$/.test(value), `${row.id}.${field} = ${value}`);
      }
    }
  });
});

describe('publicationOrder', () => {
  it('sorts by first year, ties by title, and puts a work with no year last', () => {
    const order = publicationOrder([{title: 'X-Men', year: 1963}, {title: 'Unknown', year: null}, {title: 'Fantastic Four', year: 1961}, {title: 'Avengers', year: 1963}]);
    assert.deepEqual(order.map(work => work.title), ['Fantastic Four', 'Avengers', 'X-Men', 'Unknown']);
  });
});
