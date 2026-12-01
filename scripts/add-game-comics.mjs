// Source-linked reading works for game franchises. Each is one series/collection,
// not a volume count or a claim that different adaptations share a continuity.
import {readFile, writeFile} from 'node:fs/promises';
const path = 'public/data/media_text_seed.json';
const seed = JSON.parse(await readFile(path, 'utf8'));
if (!seed.franchises.some(row => row.id === 'elden-ring')) seed.franchises.push({id: 'elden-ring', name: 'Elden Ring'});
const entries = [
  ['text--elden-ring-road-to-erdtree', 'Elden Ring: The Road to the Erdtree', 'manga_series', 'elden-ring', 'https://yenpress.com/series/elden-ring-the-road-to-the-erdtree'],
  ['text--super-mario-adventures', 'Super Mario Adventures', 'comic_series', 'super-mario', 'https://www.viz.com/manga-books/manga/super-mario-adventures/product/4959'],
  ['text--league-of-legends-lux', 'League of Legends: Lux', 'comic_series', 'league-of-legends', 'https://www.riotgames.com/en/news/first-lux-comic-available-now'],
  ['text--league-of-legends-ashe-warmother', 'League of Legends: Ashe - Warmother', 'comic_series', 'league-of-legends', 'https://merch.riotgames.com/en-us/product/league-of-legends-ashe-warmother/'],
  ['text--warcraft-ashbringer', 'World of Warcraft: Ashbringer', 'comic_series', 'warcraft', 'https://worldofwarcraft.blizzard.com/en-us/media/comic/world-of-warcraft-ashbringer'],
  ['text--warcraft-curse-of-the-worgen', 'World of Warcraft: Curse of the Worgen', 'comic_series', 'warcraft', 'https://worldofwarcraft.blizzard.com/en-gb/media/comic/curse-of-the-worgen'],
];
for (const [id, title, format, franchise, source] of entries) {
  if (!seed.works.some(row => row.id === id)) seed.works.push({id, title, format, release_year: null, review_status: 'needs_review', source_ids: [], source_url: source});
  if (!seed.memberships.some(row => row.work_id === id && row.franchise_id === franchise)) seed.memberships.push({id: `membership--${id}`, work_id: id, franchise_id: franchise, continuity_id: null, source_ids: []});
}
await writeFile(path, `${JSON.stringify(seed, null, 2)}\n`);
