// Source-linked adaptations; sharing a franchise never asserts one continuity.
import {readFile, writeFile} from 'node:fs/promises';

const path = 'public/data/media_atlas_seed.json';
const seed = JSON.parse(await readFile(path, 'utf8'));
const groups = [
  ['elden-ring', 'Elden Ring', [
    ['film--elden-ring-a24', 'Elden Ring (Film)', 'film', 2028, null, 'https://a24films.com/films/elden-ring', 'film'],
  ]],
  ['last-of-us', 'The Last of Us', [
    ['series--last-of-us-hbo', 'The Last of Us (TV Series)', 'series', 2023, null, 'https://press.wbd.com/us/media-release/hbo-0/last-us/hbo-original-drama-series-last-us-debuts-january-15', 'hbo'],
  ]],
  ['uncharted', 'Uncharted', [
    ['series--uncharted-eye-indra', 'Uncharted: Eye of Indra', 'motion_comic', 2009, 'animation', 'https://blog.playstation.com/?p=18184', null],
    ['film--uncharted--2022', 'Uncharted', 'film', 2022, null, 'https://www.sonypictures.com/movies/uncharted', 'film'],
  ]],
  ['halo', 'Halo', [
    ['series--halo-legends', 'Halo Legends', 'series', null, 'anime', 'https://news.xbox.com/en-us/2022/05/31/get-your-halo-post-show-fix-with-a-universe-of-games-books-and-more/amp/', null],
    ['series--halo-forward-unto-dawn', 'Halo 4: Forward Unto Dawn', 'series', 2012, null, 'https://news.xbox.com/en-us/2012/11/02/watch-all-five-parts-of-the-halo-4-forward-unto-dawn-live-action-halo-series/', null],
    ['series--halo-nightfall', 'Halo: Nightfall', 'series', 2014, null, 'https://news.xbox.com/en-us/2014/11/10/get-first-look-halo-5-guardians-halofest-tonight/', null],
    ['series--halo--2022', 'Halo (TV Series)', 'series', 2022, null, 'https://www.halowaypoint.com/news/silver-debrief-a-new-beginning', 'silver'],
  ]],
  ['the-witcher', 'The Witcher', [
    ['series--witcher-netflix', 'The Witcher', 'series', 2019, null, 'https://www.netflix.com/tudum/the-witcher', 'netflix'],
    ['film--witcher-nightmare-wolf', 'The Witcher: Nightmare of the Wolf', 'film', 2021, 'anime', 'https://www.netflix.com/title/81037868', 'netflix'],
    ['film--witcher-sirens-deep', 'The Witcher: Sirens of the Deep', 'film', 2025, 'animation', 'https://www.netflix.com/tudum/articles/witcher-sirens-of-the-deep-release-date-photos', 'netflix'],
    ['series--witcher-blood-origin', 'The Witcher: Blood Origin', 'series', 2022, null, 'https://www.netflix.com/title/81279312', 'netflix'],
  ]],
  ['assassins-creed', "Assassin's Creed", [
    ['film--assassins-creed--2016', "Assassin's Creed", 'film', 2016, null, 'https://www.20thcenturystudios.com/movies/assassins-creed', 'film'],
  ]],
  ['resident-evil', 'Resident Evil', [
    ['series--resident-evil-infinite-darkness', 'Resident Evil: Infinite Darkness', 'series', 2021, 'anime', 'https://media.netflix.com/en/only-on-netflix/80987064', null],
  ]],
  ['devil-may-cry', 'Devil May Cry', [
    ['series--devil-may-cry--2007', 'Devil May Cry (2007 Anime)', 'series', 2007, 'anime', 'https://www.capcom.co.jp/ir/english/data/pdf/annual/2012/annual_2012_01.pdf', null],
    ['series--devil-may-cry--2025', 'Devil May Cry (Netflix)', 'series', 2025, 'animation', 'https://media.netflix.com/en/only-on-netflix/81506915', 'netflix'],
  ]],
];
for (const [franchise, name, works] of groups) {
  if (!seed.franchises.some(row => row.id === franchise)) seed.franchises.push({id: franchise, name, review_status: 'needs_review', source_ids: [], description: null});
  for (const [id, title, format, year, animation, url, branch] of works) {
    const source = `source--${id}`;
    if (!seed.sources.some(row => row.id === source)) seed.sources.push({id: source, title, url, source_type: 'website', retrieved_at: null, verification_status: 'needs_review'});
    const continuity = branch ? `${franchise}--${branch}` : null;
    if (continuity && !seed.continuities.some(row => row.id === continuity)) seed.continuities.push({id: continuity, franchise_id: franchise, name: branch === 'silver' ? 'Silver Timeline' : branch === 'film' ? 'Film adaptation' : branch === 'hbo' ? 'HBO adaptation' : 'Netflix adaptation', description: null, review_status: 'needs_review', source_ids: [source]});
    if (!seed.works.some(row => row.id === id)) seed.works.push({id, title, format, release_year: year, release_precision: year === null ? null : 'year', release_date: null, release_calendar: year === null ? null : 'gregory', release_territory: null, original_title: null, review_status: 'needs_review', ...(id === 'film--elden-ring-a24' ? {release_status: 'announced'} : {}), source_ids: [source], source_url: url, animation_classification: animation, synopsis: null, artwork: null, episode_count: null, external_ids: {}});
    if (!seed.memberships.some(row => row.work_id === id && row.franchise_id === franchise)) seed.memberships.push({id: `membership--${id}`, work_id: id, franchise_id: franchise, continuity_id: continuity, membership_type: 'included', notes: 'Franchise grouping; different adaptations retain separate or unspecified continuity.', review_status: 'needs_review', source_ids: [source]});
  }
}
await writeFile(path, `${JSON.stringify(seed, null, 2)}\n`);
