// Source-reviewed title/author pairs; local editions only, never replace an
// existing or suppressed image. A series may show one representative volume.
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chooseBook} from './openlibrary-match.mjs';
import {tmdbExpiry} from './tmdb-cache.mjs';
const entries = [
  ['text--fun-home', 'Fun Home', 'Alison Bechdel'],
  ['text--the-arrival', 'The Arrival', 'Shaun Tan'],
  ['text--mafalda', 'Mafalda', 'Quino', '/works/OL3582604W'],
  ['text--condorito', 'Condorito!', 'Pepo', '/works/OL275998W'],
  // Publisher ISBN 9781594650932 identifies this collected edition.
  ['text--the-incal', 'The Incal', 'Alejandro Jodorowsky', '/works/OL19714308W'],
  ['text--kaiju-no-8', 'Kaiju No. 8', 'Naoya Matsumoto'],
  ['text--super-mario-adventures', 'Super Mario Adventures', 'Kentaro Takekuma'],
  // Publisher ISBN 9781616552121 resolves to this collected edition's work.
  ['text--last-of-us-american-dreams', 'The Last of Us', 'Faith Erin Hicks', '/works/OL20365508W'],
  ['text--god-of-war-comic-2010', 'God of War', 'Marv Wolfman'],
  ['text--god-of-war-fallen-god', 'God of War: Fallen God', 'Chris Roberson'],
  ['text--god-of-war-comic-2018', 'God of War', 'Chris Roberson'],
  ['text--uncharted-comic', 'Uncharted', 'Joshua Williamson'],
  ['text--horizon-sunhawk', 'Horizon Zero Dawn: The Sunhawk', 'Anne Toole'],
  ['text--horizon-liberation', 'Horizon Zero Dawn: Liberation', 'Anne Toole'],
  ['text--gears-of-war-comic', 'Gears of War', 'Joshua Ortega'],
  ['text--dark-souls-breath-andolus', 'Dark Souls: The Breath of Andolus', 'George Mann'],
  ['text--dark-souls-winters-spite', "Dark Souls: Winter's Spite", 'George Mann'],
  ['text--dark-souls-legends-flame', 'Dark Souls: Legends of the Flame', 'George Mann'],
  ['text--dark-souls-age-fire', 'Dark Souls: The Age of Fire', "Ryan O'Sullivan"],
];
const seed = JSON.parse(await readFile('public/data/media_text_seed.json', 'utf8'));
const ids = new Set(seed.works.map(work => work.id));
const dir = join(process.cwd(), 'public', 'posters');
await mkdir(dir, {recursive: true});
let saved = 0, skipped = 0;
const onlyAt = process.argv.indexOf('--only');
const only = onlyAt < 0 ? null : (process.argv[onlyAt + 1] ?? '').split(',').filter(Boolean);
if (only && (!only.length || only.some(id => !entries.some(([entryId]) => id === entryId)))) throw new Error('Unknown comic id');
for (const [id, title, author, reviewedWork] of entries) {
  if (only && !only.includes(id)) continue;
  if (!ids.has(id)) throw new Error(`Unknown work ${id}`);
  if ((await Promise.all(['jpg', 'png', 'webp'].map(ext => readFile(join(dir, `${id}.${ext}`)).then(() => true).catch(() => false)))).some(Boolean)) continue;
  try {
    const url = new URL('https://openlibrary.org/search.json');
    url.searchParams.set('title', title); url.searchParams.set('author', author);
    url.searchParams.set('fields', 'key,title,author_name,cover_i'); url.searchParams.set('limit', '50');
    const response = await fetch(url, {headers: {'User-Agent': 'VisualAtlas/0.1 (personal open-source catalogue)'}, signal: AbortSignal.timeout(20000)});
    if (!response.ok) throw new Error(`Open Library HTTP ${response.status}`);
    const match = chooseBook(title, author, (await response.json()).docs, reviewedWork);
    if (!match) { console.log(`${title}: no unique title and author`); skipped++; continue; }
    const imageUrl = `https://covers.openlibrary.org/b/id/${match.cover_i}-L.jpg?default=false`;
    const image = await fetch(imageUrl, {signal: AbortSignal.timeout(20000)});
    const bytes = new Uint8Array(await image.arrayBuffer());
    if (!image.ok || !image.headers.get('content-type')?.startsWith('image/jpeg') || bytes.length < 1000 || bytes.length > 5000000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Invalid image');
    const file = join(dir, `${id}.jpg`);
    await writeFile(file, bytes, {flag: 'wx'});
    const now = new Date();
    await writeFile(`${file}.json`, JSON.stringify({source: 'Open Library', sourceUrl: `https://openlibrary.org${match.key}`, imageUrl, matchedTitle: match.title, matchedAuthor: author, note: 'One edition or representative volume, not necessarily the first; review required.', review_status: 'needs_review', cachedAt: now.toISOString(), expires: tmdbExpiry(now), sha256: createHash('sha256').update(bytes).digest('hex')}, null, 2));
    console.log(`${title}: saved`); saved++;
  } catch (error) { console.error(`${title}: ${error.message}`); skipped++; }
  finally { await new Promise(resolve => setTimeout(resolve, 1100)); }
}
console.log(`Saved ${saved}; skipped ${skipped}. Covers remain local.`);
