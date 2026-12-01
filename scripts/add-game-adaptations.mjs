// Source-linked franchise groupings; adaptations do not imply shared continuity.
import {readFile, writeFile} from 'node:fs/promises';
const path = 'public/data/media_atlas_seed.json';
const seed = JSON.parse(await readFile(path, 'utf8'));
const groups = [
  ['super-mario', 'Super Mario', [
    ['film--super-mario-great-mission--1986', 'Super Mario Bros.: The Great Mission to Rescue Princess Peach!', 'film', 1986, 'anime', 'https://www.allcinema.net/cinema/pdf/149839'],
    ['film--super-mario-bros--1993', 'Super Mario Bros.', 'film', 1993, null, 'https://d23.com/a-to-z/super-mario-bros-film/'],
    ['film--super-mario-bros-movie--2023', 'The Super Mario Bros. Movie', 'film', 2023, 'animation', 'https://www.nintendo.com/us/whatsnew/bring-home-the-super-mario-bros-movie/'],
    ['film--super-mario-galaxy-movie--2026', 'The Super Mario Galaxy Movie', 'film', 2026, 'animation', 'https://www.nintendo.com/ph/movie/super-mario-galaxy/index.html'],
  ]],
  ['league-of-legends', 'League of Legends', [['series--arcane', 'Arcane', 'series', 2021, 'animation', 'https://media.netflix.com/en/only-on-netflix/81435684']]],
  ['dota', 'Dota', [['series--dota-dragons-blood--2021', "DOTA: Dragon's Blood", 'series', 2021, 'anime', 'https://about.netflix.com/en/news/netflix-announces-dota-dragons-blood-anime-series-based-on-the-popular-video']]],
  ['warcraft', 'Warcraft', [['film--warcraft--2016', 'Warcraft', 'film', 2016, null, 'https://www.netflix.com/title/80093133']]],
  ['fallout', 'Fallout', [['series--fallout--2024', 'Fallout', 'series', 2024, null, 'https://www.primevideo.com/detail/0HAQAA7JM43QWX0H6GUD3IOF70']]],
  ['monster-hunter', 'Monster Hunter', [
    ['film--monster-hunter--2020', 'Monster Hunter', 'film', 2020, null, 'https://www.sonypictures.com/movies/monsterhunter'],
    ['film--monster-hunter-legends-of-the-guild--2021', 'Monster Hunter: Legends of the Guild', 'film', 2021, 'animation', 'https://media.netflix.com/en/only-on-netflix/81346827'],
  ]],
];
for (const [franchise, name, works] of groups) {
  if (!seed.franchises.some(row => row.id === franchise)) seed.franchises.push({id: franchise, name, review_status: 'needs_review', source_ids: [], description: null});
  for (const [id, title, format, year, animation, url] of works) {
    const source = `source--${id}`;
    if (!seed.sources.some(row => row.id === source)) seed.sources.push({id: source, title, url, source_type: 'website', retrieved_at: null, verification_status: 'needs_review'});
    let work = seed.works.find(row => row.id === id);
    if (!work) {
      work = {id, title, format, release_year: year, release_precision: 'year', release_date: null, release_calendar: 'gregory', release_territory: null, original_title: null, review_status: 'needs_review', source_ids: [source], animation_classification: animation, synopsis: null, artwork: null, episode_count: null, external_ids: {}};
      seed.works.push(work);
    } else if (work.release_year === null) {
      work.release_year = year; work.release_precision = 'year'; work.release_calendar = 'gregory';
      work.source_ids = [...new Set([...(work.source_ids ?? []), source])];
    }
    if (!seed.memberships.some(row => row.work_id === id && row.franchise_id === franchise)) seed.memberships.push({id: `${franchise}--${id}`, work_id: id, franchise_id: franchise, continuity_id: null, membership_type: 'included', notes: 'Franchise grouping, not a continuity claim.', review_status: 'needs_review', source_ids: [source]});
  }
}
await writeFile(path, `${JSON.stringify(seed, null, 2)}\n`);
