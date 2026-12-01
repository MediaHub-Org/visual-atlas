// Local cover pilot. Search Open Library by title and author, reject ties and
// protect existing images. An edition cover is not necessarily the first edition.
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chooseBook} from './openlibrary-match.mjs';
import {tmdbExpiry} from './tmdb-cache.mjs';
const seed = JSON.parse(await readFile('public/data/media_novels_seed.json', 'utf8'));
const onlyAt = process.argv.indexOf('--only');
const only = onlyAt < 0 ? null : process.argv[onlyAt + 1];
const isBook = row => row.format === 'novel' || row.format === 'story_collection';
if (onlyAt >= 0 && !seed.works.some(row => isBook(row) && row.id === only)) throw new Error('Unknown book id');
const franchisesAt = process.argv.indexOf('--franchises');
const franchises = franchisesAt < 0 ? null : (process.argv[franchisesAt + 1] ?? '').split(',').filter(Boolean);
if (franchises && (!franchises.length || franchises.some(id => !seed.franchises.some(row => row.id === id)))) throw new Error('Unknown franchise id');
const allowedWorks = franchises && new Set(seed.memberships.filter(row => franchises.includes(row.franchise_id)).map(row => row.work_id));
const dir = join(process.cwd(), 'public', 'posters');
await mkdir(dir, {recursive: true});
let saved = 0, skipped = 0;
// Open Library also lists a graphic adaptation and duplicate works as "The Hobbit".
const reviewedWorks = {
  'novel--middle-earth--1': {key: '/works/OL27482W', title: 'The Hobbit'},
  'novel--the-witcher--1': {key: '/works/OL2577486W', title: 'Krew elfów'},
  'novel--the-witcher--2': {key: '/works/OL2577481W', title: 'Czas pogardy'},
  'novel--the-witcher--3': {key: '/works/OL2577480W', title: 'Chrzest ognia'},
  'novel--the-witcher--4': {key: '/works/OL2577478W', title: 'Wieża jaskółki'},
  'novel--the-witcher--5': {key: '/works/OL18132161W', title: 'Pani Jeziora'},
  'novel--the-witcher--8': {key: '/works/OL2577482W', title: 'Ostatnie życzenie'},
  'novel--the-witcher--9': {key: '/works/OL2577472W', title: 'Miecz przeznaczenia'},
  'novel--wizarding-world--1': {key: '/works/OL82563W', title: "Harry Potter and the Philosopher's Stone"},
  'novel--wizarding-world--3': {key: '/works/OL82536W', title: 'Harry Potter and the Prisoner of Azkaban'},
  'novel--wizarding-world--6': {key: '/works/OL82565W', title: 'Harry Potter and the Half-Blood Prince'},
  'novel--dune--1': {key: '/works/OL893414W', title: 'Dune'},
  // Open Library's work title is "The Final Empire"; the subtitle identifies
  // the Mistborn novel rather than a different work with a similar title.
  'novel--mistborn--1': {key: '/works/OL5738148W', title: 'The Final Empire'},
  // The work-level Open Library title omits the franchise and character.
  'novel--spider-man-insomniac--2': {key: '/works/OL24557900W', title: 'Wings of Fury'},
  'novel--game-of-thrones--1': {key: '/works/OL257943W', title: 'A Game of Thrones'},
  'novel--game-of-thrones--2': {key: '/works/OL257939W', title: 'A Clash of Kings'},
  'novel--percy-jackson--1': {key: '/works/OL492658W', title: 'The Lightning Thief'},
  'novel--warcraft--1': {key: '/works/OL5696525W', title: 'Arthas'},
  // Open Library puts Wolfheart in the subtitle; its edition lists ISBN
  // 9781451605754, which identifies the Richard A. Knaak novel.
  'novel--warcraft--3': {key: '/works/OL15980890W', title: 'World of warcraft'},
  'novel--warcraft--5': {key: '/works/OL17929801W', title: 'Before the Storm (World of Warcraft)'},
};
const searchTitles = {
  'novel--warcraft--1': 'Arthas: Rise of the Lich King',
  'novel--warcraft--2': 'The Shattering',
  'novel--warcraft--3': 'Wolfheart',
  'novel--warcraft--4': 'War Crimes',
  'novel--warcraft--5': 'Before the Storm',
};
for (const work of seed.works.filter(row => isBook(row) && (!only || row.id === only) && (!allowedWorks || allowedWorks.has(row.id)))) {
  if ((await Promise.all(['jpg', 'png', 'webp'].map(ext => readFile(join(dir, `${work.id}.${ext}`)).then(() => true).catch(() => false)))).some(Boolean)) continue;
  const author = work.creators?.find(person => person.role === 'Author')?.name;
  if (!author) { skipped++; continue; }
  try {
    const url = new URL('https://openlibrary.org/search.json');
    const reviewed = reviewedWorks[work.id];
    const searchTitle = reviewed?.title ?? searchTitles[work.id] ?? work.title;
    url.searchParams.set('title', searchTitle); url.searchParams.set('author', author);
    url.searchParams.set('fields', 'key,title,author_name,cover_i'); url.searchParams.set('limit', '50');
    const response = await fetch(url, {headers: {'User-Agent': 'VisualAtlas/0.1 (personal open-source catalogue)'}, signal: AbortSignal.timeout(20000)});
    if (!response.ok) throw new Error(`Open Library HTTP ${response.status}`);
    const match = chooseBook(searchTitle, author, (await response.json()).docs, reviewed?.key);
    if (!match) { console.log(`${work.title}: no unique title and author`); skipped++; continue; }
    const imageUrl = `https://covers.openlibrary.org/b/id/${match.cover_i}-L.jpg?default=false`;
    const image = await fetch(imageUrl, {signal: AbortSignal.timeout(20000)});
    const bytes = new Uint8Array(await image.arrayBuffer());
    if (!image.ok || !image.headers.get('content-type')?.startsWith('image/jpeg') || bytes.length < 1000 || bytes.length > 5000000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Invalid image');
    const file = join(dir, `${work.id}.jpg`);
    await writeFile(file, bytes, {flag: 'wx'});
    const now = new Date();
    await writeFile(`${file}.json`, JSON.stringify({source: 'Open Library', sourceUrl: `https://openlibrary.org${match.key}`, imageUrl, matchedTitle: match.title, matchedAuthor: author, note: 'Edition cover, not necessarily first edition; review required.', review_status: 'needs_review', cachedAt: now.toISOString(), expires: tmdbExpiry(now), sha256: createHash('sha256').update(bytes).digest('hex')}, null, 2));
    console.log(`${work.title}: saved`); saved++;
  } catch (error) { console.error(`${work.title}: ${error.message}`); skipped++; }
  finally { await new Promise(resolve => setTimeout(resolve, 1100)); }
}
console.log(`Saved ${saved}; skipped ${skipped}. Covers remain local.`);
