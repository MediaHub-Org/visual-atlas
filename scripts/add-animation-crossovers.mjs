// Source-linked starter set. Crossovers are editorial links, not a shared canon.
import {readFile, writeFile} from 'node:fs/promises';
const path = 'public/data/media_atlas_seed.json';
const seed = JSON.parse(await readFile(path, 'utf8'));
const sources = [
  ['source--simpsons-collection', 'The Simpsons collection', 'https://www.disneyplus.com/explore/articles/the-simpsons-collection-guide'],
  ['source--simpsons-shorts', 'The Simpsons shorts', 'https://press.disneyplus.com/press.disneyplus.com/news/disney-plus-the-simpsons-new-short-may-the-12th-be-with-you-premiering-may-10'],
  ['source--futurama-films', 'Futurama films', 'https://ir.paramount.com/static-files/70bc4c84-fbb6-435c-b755-5116b6b4e99c'],
  ['source--animated-crossovers', 'Animation crossover episodes', 'https://www.disneyplus.com/explore/articles/hulu-animayhem-crossover-episodes'],
  ['source--family-guy-film', 'Stewie Griffin: The Untold Story', 'https://images.bestbuy.com/BestBuy_US/en_US/images/musicmoviegame/movies/promos/DVDInsider_BacktoSchool.pdf'],
];
for (const [id, title, url] of sources) if (!seed.sources.some(row => row.id === id)) seed.sources.push({id, title, url, source_type: 'website', retrieved_at: null, verification_status: 'needs_review'});
const groups = [
  {id: 'the-simpsons', name: 'The Simpsons', source: 'source--simpsons-collection', works: [
    ['series--the-simpsons', 'The Simpsons', 'series', 1989],
    ['film--the-simpsons-movie--2007', 'The Simpsons Movie', 'film', 2007],
    ['film--the-simpsons-movie-sequel--2027', 'The Simpsons Movie sequel', 'film', 2027, true],
    ['short--simpsons-longest-daycare--2012', 'Maggie Simpson in "The Longest Daycare"', 'short_film', 2012],
    ['short--simpsons-playdate-with-destiny--2020', 'Maggie Simpson in "Playdate with Destiny"', 'short_film', 2020],
    ['short--simpsons-force-awakens-from-its-nap--2021', 'Maggie Simpson in "The Force Awakens from Its Nap"', 'short_film', 2021],
    ['short--simpsons-good-bart-loki--2021', 'The Good, the Bart, and the Loki', 'short_film', 2021],
    ['short--simpsons-plusaversary--2021', 'The Simpsons in Plusaversary', 'short_film', 2021],
    ['short--simpsons-when-billie-met-lisa--2022', 'When Billie Met Lisa', 'short_film', 2022],
    ['short--simpsons-welcome-to-the-club--2022', 'Welcome to the Club', 'short_film', 2022],
    ['short--simpsons-feliz-navidad--2022', 'The Simpsons Meet the Bocellis in "Feliz Navidad"', 'short_film', 2022],
    ['short--simpsons-rogue-not-quite-one--2023', 'Maggie Simpson in "Rogue Not Quite One"', 'short_film', 2023],
    ['short--simpsons-may-the-12th-be-with-you--2024', 'May the 12th Be With You', 'short_film', 2024],
  ]},
  {id: 'futurama', name: 'Futurama', source: 'source--futurama-films', works: [
    ['series--futurama--1999', 'Futurama', 'series', 1999],
    ['film--futurama-benders-big-score--2007', "Futurama: Bender's Big Score", 'film', 2007],
    ['film--futurama-beast-billion-backs--2008', 'Futurama: The Beast with a Billion Backs', 'film', 2008],
    ['film--futurama-benders-game--2008', "Futurama: Bender's Game", 'film', 2008],
    ['film--futurama-into-wild-green-yonder--2009', 'Futurama: Into the Wild Green Yonder', 'film', 2009],
  ]},
  {id: 'family-guy', name: 'Family Guy', source: 'source--animated-crossovers', works: [
    ['series--family-guy--1999', 'Family Guy', 'series', 1999],
    ['series--the-cleveland-show--2009', 'The Cleveland Show', 'series', 2009],
    ['film--stewie-griffin-untold-story--2005', 'Stewie Griffin: The Untold Story', 'film', 2005],
  ]},
  {id: 'american-dad', name: 'American Dad!', source: 'source--animated-crossovers', works: [
    ['series--american-dad--2005', 'American Dad!', 'series', 2005],
  ]},
];
for (const group of groups) {
  if (!seed.franchises.some(row => row.id === group.id)) seed.franchises.push({id: group.id, name: group.name, review_status: 'needs_review', source_ids: [group.source], description: null});
  for (const [id, title, format, year, announced] of group.works) {
    let work = seed.works.find(row => row.id === id);
    if (!work) {
      work = {id, title, format, release_year: year, release_date: null, release_precision: 'year', release_calendar: 'gregory', release_territory: null, original_title: null, review_status: 'needs_review', source_ids: [group.source], animation_classification: 'animation', synopsis: null, artwork: null, episode_count: null, external_ids: {}, ...(announced ? {release_status: 'announced'} : {})};
      if (group.id === 'the-simpsons' && format === 'short_film') work.source_ids = ['source--simpsons-shorts'];
      if (id === 'film--stewie-griffin-untold-story--2005') work.source_ids = ['source--family-guy-film'];
      seed.works.push(work);
    } else if (id === 'series--the-simpsons' && work.release_year === null) {
      work.release_year = 1989; work.release_precision = 'year'; work.release_calendar = 'gregory';
      work.source_ids = [...new Set([...(work.source_ids ?? []), group.source])];
    }
    if (!seed.memberships.some(row => row.work_id === id && row.franchise_id === group.id)) seed.memberships.push({id: `${group.id}--${id}`, work_id: id, franchise_id: group.id, continuity_id: null, membership_type: 'included', notes: 'Franchise membership; no cross-franchise continuity implied.', review_status: 'needs_review', source_ids: [group.source]});
  }
}
const tag = 'animation-crossovers';
if (!seed.tags.some(row => row.id === tag)) seed.tags.push({id: tag, name: 'Animation crossovers', tag_type: 'editorial_collection', selection_rationale: 'The Simpsons, Futurama, Family Guy, The Cleveland Show and American Dad have crossover episodes; this does not establish a single canon. https://www.disneyplus.com/explore/articles/hulu-animayhem-crossover-episodes'});
for (const id of ['series--the-simpsons', 'series--futurama--1999', 'series--family-guy--1999', 'series--the-cleveland-show--2009', 'series--american-dad--2005']) if (!seed.work_tags.some(row => row.work_id === id && row.tag_id === tag)) seed.work_tags.push({work_id: id, tag_id: tag});
await writeFile(path, `${JSON.stringify(seed, null, 2)}\n`);
