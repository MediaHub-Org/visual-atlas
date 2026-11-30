import {readFile, writeFile} from 'node:fs/promises';

const path = 'public/data/media_atlas_seed.json';
const seed = JSON.parse(await readFile(path, 'utf8'));
const id = 'short--ciao-alberto--2021';
if (!seed.works.some(work => work.id === id)) {
  const source = 'source--pixar-ciao-alberto';
  seed.sources.push({id: source, source_type: 'website', title: 'Pixar short films', url: 'https://www.pixar.com/short-films', verification_status: 'needs_review'});
  seed.works.push({id, title: 'Ciao Alberto', format: 'short_film', release_year: 2021, release_precision: 'year', review_status: 'needs_review', source_ids: [source], animation_classification: 'animation', synopsis: null});
  seed.memberships.push({id: `pixar--${id}`, work_id: id, franchise_id: 'pixar', continuity_id: null, membership_type: 'included', review_status: 'needs_review', source_ids: [source], notes: 'Set in the world of Luca; exact chronology not asserted.'});
  await writeFile(path, `${JSON.stringify(seed, null, 2)}\n`);
}
