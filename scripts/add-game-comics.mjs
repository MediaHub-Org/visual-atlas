// Source-linked reading works for game franchises. Each is one series/collection,
// not a volume count or a claim that different adaptations share a continuity.
import {readFile, writeFile} from 'node:fs/promises';
const path = 'public/data/media_text_seed.json';
const seed = JSON.parse(await readFile(path, 'utf8'));
const video = JSON.parse(await readFile('public/data/media_atlas_seed.json', 'utf8'));
const videoFranchises = new Map(video.franchises.map(row => [row.id, row]));
// Text memberships can refer to a video franchise, but must not redefine it.
// Refuse consolidation if a text row has extra information that would be lost.
seed.franchises = seed.franchises.filter(row => {
  const parent = videoFranchises.get(row.id);
  if (!parent) return true;
  if (row.name !== parent.name || Object.keys(row).some(key => !['id', 'name', 'review_status'].includes(key)) || (row.review_status && row.review_status !== 'needs_review')) throw new Error(`Cannot consolidate franchise ${row.id} without review`);
  return false;
});
if (!videoFranchises.has('elden-ring') && !seed.franchises.some(row => row.id === 'elden-ring')) seed.franchises.push({id: 'elden-ring', name: 'Elden Ring'});
for (const [id, name] of [['god-of-war', 'God of War'], ['uncharted', 'Uncharted'], ['horizon', 'Horizon'], ['last-of-us', 'The Last of Us'], ['spider-man-insomniac', "Marvel's Spider-Man (Insomniac)"], ['gears-of-war', 'Gears of War'], ['assassins-creed', "Assassin's Creed"], ['resident-evil', 'Resident Evil'], ['dark-souls', 'Dark Souls'], ['devil-may-cry', 'Devil May Cry']]) {
  if (!videoFranchises.has(id) && !seed.franchises.some(row => row.id === id)) seed.franchises.push({id, name, review_status: 'needs_review'});
}
const entries = [
  ['text--elden-ring-road-to-erdtree', 'Elden Ring: The Road to the Erdtree', 'manga_series', 'elden-ring', 'https://yenpress.com/series/elden-ring-the-road-to-the-erdtree'],
  ['text--elden-ring-become-lord', 'Elden Ring: Become Lord', 'manga_series', 'elden-ring', 'https://yenpress.com/series/elden-ring-become-lord'],
  ['text--elden-ring-distant-tales', 'Elden Ring: Distant Tales Between', 'manga_series', 'elden-ring', 'https://yenpress.com/series/elden-ring-distant-tales-between'],
  ['text--super-mario-adventures', 'Super Mario Adventures', 'comic_series', 'super-mario', 'https://www.viz.com/manga-books/manga/super-mario-adventures/product/4959'],
  ['text--league-of-legends-lux', 'League of Legends: Lux', 'comic_series', 'league-of-legends', 'https://www.riotgames.com/en/news/first-lux-comic-available-now'],
  ['text--league-of-legends-ashe-warmother', 'League of Legends: Ashe - Warmother', 'comic_series', 'league-of-legends', 'https://merch.riotgames.com/en-us/product/league-of-legends-ashe-warmother/'],
  ['text--warcraft-ashbringer', 'World of Warcraft: Ashbringer', 'comic_series', 'warcraft', 'https://worldofwarcraft.blizzard.com/en-us/media/comic/world-of-warcraft-ashbringer'],
  ['text--warcraft-curse-of-the-worgen', 'World of Warcraft: Curse of the Worgen', 'comic_series', 'warcraft', 'https://worldofwarcraft.blizzard.com/en-gb/media/comic/curse-of-the-worgen'],
  ['text--god-of-war-comic-2010', 'God of War (2010 Comic Series)', 'comic_series', 'god-of-war', 'https://www.dc.com/graphic-novels/god-of-war-2010/god-of-war'],
  ['text--god-of-war-fallen-god', 'God of War: Fallen God', 'comic_series', 'god-of-war', 'https://digital.darkhorse.com/books/e6572bd34536420aaf73bb453f8fabf1/god-of-war-fallen-god-1'],
  ['text--god-of-war-comic-2018', 'God of War (2018 Comic Series)', 'comic_series', 'god-of-war', 'https://digital.darkhorse.com/books/21b45ef763dd4aad975b246e2be1d344/god-of-war-1'],
  ['text--uncharted-comic', 'Uncharted (DC Comic)', 'comic_series', 'uncharted', 'https://www.dc.com/graphic-novels/uncharted-2011/uncharted'],
  ['text--horizon-sunhawk', 'Horizon Zero Dawn: The Sunhawk', 'comic_series', 'horizon', 'https://titan-comics.com/comics/series/394-horizon-zero-dawn/'],
  ['text--horizon-liberation', 'Horizon Zero Dawn: Liberation', 'comic_series', 'horizon', 'https://titan-comics.com/comics/series/394-horizon-zero-dawn/'],
  ['text--last-of-us-american-dreams', 'The Last of Us: American Dreams', 'comic_series', 'last-of-us', 'https://images.darkhorse.com/libraries/downloads/LIBCON25_ESSENTIALS.pdf'],
  ['text--spider-man-velocity', "Marvel's Spider-Man: Velocity", 'comic_series', 'spider-man-insomniac', 'https://www.marvel.com/comics/series'],
  ['text--spider-man-black-cat-strikes', "Marvel's Spider-Man: The Black Cat Strikes", 'comic_series', 'spider-man-insomniac', 'https://www.marvel.com/comics/series'],
  ['text--gears-of-war-comic', 'Gears of War (Comic Series)', 'comic_series', 'gears-of-war', 'https://www.dc.com/comics/gears-of-war-2008/gears-of-war-1'],
  ['text--assassins-creed-shao-jun', "Assassin's Creed: Blade of Shao Jun", 'manga_series', 'assassins-creed', 'https://www.ubisoft.com/en-us/game/assassins-creed/news/2uqjOoBLqxYgpkVqeHwfYU/assassins-creed-blade-of-shao-jun'],
  ['text--assassins-creed-dynasty', "Assassin's Creed: Dynasty", 'comic_series', 'assassins-creed', 'https://news.ubisoft.com/en-ca/article/46Wf8mArRMOeTH3OwzIlih/assassins-creed-universe-expands-with-new-novels-graphic-novels-and-more'],
  ['text--resident-evil-marhawa', 'Resident Evil: The Marhawa Desire', 'manga_series', 'resident-evil', 'https://proapi.planetadelibros.com/descargas/sala-prensa-libro/sinopsis-y-biografia/241963/resident-evil-heavenly-island-n-0305.pdf'],
  ['text--resident-evil-heavenly-island', 'Resident Evil: Heavenly Island', 'manga_series', 'resident-evil', 'https://proapi.planetadelibros.com/descargas/sala-prensa-libro/sinopsis-y-biografia/241963/resident-evil-heavenly-island-n-0305.pdf'],
  ['text--dark-souls-breath-andolus', 'Dark Souls: The Breath of Andolus', 'graphic_novel', 'dark-souls', 'https://titan-comics.com/comics/series/208-dark-souls/'],
  ['text--dark-souls-winters-spite', "Dark Souls: Winter's Spite", 'graphic_novel', 'dark-souls', 'https://titan-comics.com/comics/891-dark-souls-vol-2-winters-spite/'],
  ['text--dark-souls-legends-flame', 'Dark Souls: Legends of the Flame', 'graphic_novel', 'dark-souls', 'https://media.titan-comics.com/comics/rights/guides/files/Comics_LBF25_lowres.pdf'],
  ['text--dark-souls-age-fire', 'Dark Souls: The Age of Fire', 'graphic_novel', 'dark-souls', 'https://media.titan-comics.com/comics/rights/guides/files/Comics_LBF25_lowres.pdf'],
  ['text--devil-may-cry-3', 'Devil May Cry 3 (Manga)', 'manga_series', 'devil-may-cry', 'https://www.capcom.co.jp/ir/english/news/pdf/e090318.pdf'],
  ['text--devil-may-cry-visions-v', 'Devil May Cry 5: Visions of V', 'manga_series', 'devil-may-cry', 'https://prtimes.jp/main/html/rd/p/000001158.000013450.html'],
];
for (const [id, title, format, franchise, source] of entries) {
  if (!seed.works.some(row => row.id === id)) seed.works.push({id, title, format, release_year: null, review_status: 'needs_review', source_ids: [], source_url: source, ...(id === 'text--assassins-creed-dynasty' ? {release_note: {en: 'Chinese manhua.', es: 'Manhua chino.'}} : {})});
  if (!seed.memberships.some(row => row.work_id === id && row.franchise_id === franchise)) seed.memberships.push({id: `membership--${id}`, work_id: id, franchise_id: franchise, continuity_id: null, source_ids: []});
}
await writeFile(path, `${JSON.stringify(seed, null, 2)}\n`);
