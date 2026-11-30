// Curated seed additions; membership and dates remain subject to editorial review.
import {readFile, writeFile} from 'node:fs/promises';

const path = 'public/data/media_atlas_seed.json';
const seed = JSON.parse(await readFile(path, 'utf8'));
const franchise = 'wallace-and-gromit';
const source = 'wallace-and-gromit-official';
if (seed.franchises.some(row => row.id === franchise)) throw new Error('Franchise already exists');
seed.sources.push({id: source, source_type: 'website', title: 'Wallace & Gromit: Films', url: 'https://wallaceandgromit.com/films', retrieved_at: null, verification_status: 'needs_review'});
seed.franchises.push({id: franchise, name: 'Wallace & Gromit', review_status: 'needs_review', source_ids: [source], description: null});
const entries = [
  ['A Grand Day Out', 1989, 'short_film'],
  ['The Wrong Trousers', 1993, 'short_film'],
  ['A Close Shave', 1995, 'short_film'],
  ['The Curse of the Were-Rabbit', 2005, 'film'],
  ['A Matter of Loaf and Death', 2008, 'short_film'],
  ['Vengeance Most Fowl', 2024, 'film'],
];
for (const [title, year, format] of entries) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/g, '');
  const id = `${format === 'film' ? 'film' : 'short'}--wallace-gromit-${slug}--${year}`;
  seed.works.push({id, title, format, release_year: year, release_date: null, release_precision: 'year', release_calendar: 'gregory', release_territory: null, original_title: null, review_status: 'needs_review', source_ids: [source], animation_classification: 'animation', synopsis: null, artwork: null, episode_count: null, external_ids: {}});
  seed.memberships.push({id: `${franchise}--${id}`, work_id: id, franchise_id: franchise, continuity_id: null, membership_type: 'included', notes: 'Franchise membership; continuity not asserted.', review_status: 'needs_review', source_ids: [source]});
}
await writeFile(path, `${JSON.stringify(seed, null, 2)}\n`);
