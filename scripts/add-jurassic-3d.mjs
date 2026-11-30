import {readFile, writeFile} from 'node:fs/promises';
const path = 'public/data/media_atlas_seed.json';
const seed = JSON.parse(await readFile(path, 'utf8'));
const id = 'film--jurassic-park-3d--2013';
const originalId = 'film--jurassic-park--1993';
if (!seed.works.some(work => work.id === id)) {
  const original = seed.works.find(work => work.id === originalId);
  if (!original) throw new Error('Original Jurassic Park is missing');
  const sourceId = 'source--jurassic-park-3d-universal';
  seed.sources.push({id: sourceId, source_type: 'website', title: 'Universal Pictures: Jurassic Park 3D', url: 'https://www.prnewswire.com/news-releases/from-universal-studios-home-entertainment-jurassic-park-3d-202999591.html', verification_status: 'needs_review'});
  seed.works.push({...original, id, title: 'Jurassic Park 3D', release_year: 2013, release_date: null, release_precision: 'year', review_status: 'needs_review', source_ids: [sourceId], remaster_of: originalId, remaster_kind: '3d', external_ids: {}, artwork: null});
  for (const membership of seed.memberships.filter(row => row.work_id === originalId)) {
    seed.memberships.push({...membership, id: `${membership.id}--3d-2013`, work_id: id, review_status: 'needs_review', source_ids: [sourceId], notes: '3D re-release; inherited franchise membership.'});
  }
  await writeFile(path, `${JSON.stringify(seed, null, 2)}\n`);
}
