// Source-identified representative editions. Previously suppressed automatic
// matches are archived only after their local digest is verified; owner uploads
// and unsuppressed files are never replaced.
import {constants} from 'node:fs';
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {tmdbExpiry} from './tmdb-cache.mjs';

const editions = [
  {id: 'text--paper-girls', isbn: '9781632156747', coverId: 12715025, expected: /paper girls/i, source: 'https://imagecomics.com/press-releases/brian-k-vaughan-cliff-chiang-celebrate-10-year-anniversary-of-award-winning-paper-girls-series-with-compact-backpack-editions'},
  {id: 'text--batman-the-long-halloween', isbn: '9781401232597', coverId: 7416663, expected: /long halloween/i, source: 'https://shop.dc.com/products/batman-the-long-halloween'},
  {id: 'text--batman-the-killing-joke', isbn: '9781401294052', coverId: 10232104, expected: /killing joke/i, source: 'https://www.penguinrandomhouse.com/books/608775/batman-the-killing-joke-deluxe-new-edition-by-alan-moore/9781401294052/'},
  {id: 'text--super-mario-adventures', isbn: '9781421588643', coverId: 7596122, expected: /super mario adventures/i, source: 'https://www.viz.com/manga-books/manga/super-mario-adventures/product/4959'},
  {id: 'text--blacksad', isbn: '9781595823939', coverId: 6671224, expected: /blacksad/i, source: 'https://www.penguinrandomhouse.com/books/245450/blacksad-by-juan-diaz-canales-juanjo-guarnido/'},
  {id: 'text--from-hell', isbn: '9781603093972', coverId: 8889709, expected: /from hell/i, source: 'https://www.penguinrandomhouse.com/books/559663/from-hell-by-alan-moore/'},
  {id: 'text--daytripper', isbn: '9781401229696', coverId: 6927903, expected: /daytripper/i, source: 'https://www.penguinrandomhouse.com/books/208626/daytripper-by-gabriel-ba/'},
  {id: 'text--monstress', isbn: '9781632157096', coverId: 8746080, expected: /monstress/i, source: 'https://imagecomics.com/press-releases/marjorie-liu-sana-takedas-multiple-award-winning-monstress-gets-compendium-treatment-for-10th-anniversary-this-year'},
  {id: 'text--the-wicked-the-divine', isbn: '9781632150196', coverId: 12154751, expected: /wicked.*divine/i, source: 'https://imagecomics.com/news/gods-are-the-ultimate-pop-stars-in-the-wicked-the-divine'},
  {id: 'text--the-umbrella-academy', isbn: '9781506715476', coverId: 15202819, expected: /umbrella academy.*apocalypse suite/i, source: 'https://www.penguinrandomhouse.com/books/622123/the-umbrella-academy-library-edition-volume-1-apocalypse-suite-by-gerard-way-gabriel-ba-dave-stewart-and-nate-piekos/'},
  {id: 'text--locke-key', isbn: '9781631402241', coverId: 14642541, expected: /locke and key/i, source: 'https://www.penguinrandomhouse.com/books/560838/locke-and-key-master-edition-volume-1-by-joe-hill/hardcover/'},
  {id: 'text--east-of-west', isbn: '9781632153814', coverId: 7866739, expected: /east of west/i, source: 'https://imagecomics.com/news/beautiful-and-deadly'},
  {id: 'text--kaiju-no-8', isbn: '9781974725984', coverId: 15132989, expected: /kaiju no\.? 8/i, source: 'https://www.viz.com/manga-books/manga/kaiju-8-volume-1/product/6891/paperback'},
  {id: 'text--the-authority', isbn: '9781779524362', coverId: 14043779, expected: /the authority/i, source: 'https://www.penguinrandomhouse.com/books/738756/the-authority-book-one-new-edition-by-warren-ellis/'},
  {id: 'text--batman-the-dark-knight-returns', isbn: '9781401263119', coverId: 12673834, expected: /dark knight returns/i, source: 'https://www.penguinrandomhouse.com/books/539451/batman-the-dark-knight-returns-30th-anniversary-edition-by-frank-miller/'},
  {id: 'text--chew', isbn: '9781607061595', coverId: 7456432, expected: /chew.*taster.s choice/i, source: 'https://imagecomics.com/news/go-ahead-bite-off-more-than-you-can-chew-1'},
  {id: 'text--sex-criminals', isbn: '9781607069461', coverId: 7898981, expected: /sex criminals.*one weird trick/i, source: 'https://www.simonandschuster.com/books/Sex-Criminals-Volume-1-One-Weird-Trick/Chip-Zdarsky/Sex-Criminals/9781607069461'},
];
const seed = JSON.parse(await readFile('public/data/media_text_seed.json', 'utf8'));
const known = new Set(seed.works.map(work => work.id));
const dir = join(process.cwd(), 'public', 'posters');
const archive = join(dir, '.review-archive');
await mkdir(dir, {recursive: true});
let saved = 0, skipped = 0;
for (const item of editions) {
  if (!known.has(item.id)) throw new Error(`Unknown work ${item.id}`);
  const file = join(dir, `${item.id}.jpg`);
  const otherBlocked = await Promise.all(['png', 'webp'].map(async ext => {
    const path = join(dir, `${item.id}.${ext}`);
    const data = await readFile(path).catch(() => null);
    if (!data) return false;
    const meta = await readFile(`${path}.json`, 'utf8').then(JSON.parse).catch(() => null);
    // A verified, suppressed Comic Vine file stays untouched alongside the new
    // JPEG; any owner-supplied or otherwise unknown image blocks replacement.
    return !meta?.suppressed || meta.source !== 'Comic Vine' || createHash('sha256').update(data).digest('hex') !== meta.sha256;
  }));
  if (otherBlocked.some(Boolean)) { console.log(`${item.id}: existing image preserved`); skipped++; continue; }
  const old = await readFile(file).catch(() => null);
  const oldMeta = old ? await readFile(`${file}.json`, 'utf8').then(JSON.parse).catch(() => null) : null;
  if (old && (!oldMeta?.suppressed || oldMeta.source !== 'Comic Vine' || createHash('sha256').update(old).digest('hex') !== oldMeta.sha256)) { console.log(`${item.id}: existing image preserved`); skipped++; continue; }
  try {
    const book = await fetch(`https://openlibrary.org/isbn/${item.isbn}.json`, {headers: {'User-Agent': 'VisualAtlas/0.1 (personal open-source catalogue)'}, signal: AbortSignal.timeout(20000)});
    if (!book.ok) throw new Error(`Open Library HTTP ${book.status}`);
    const info = await book.json();
    if (!item.expected.test(`${info.title ?? ''} ${info.subtitle ?? ''}`) || !Array.isArray(info.covers) || !info.covers.includes(item.coverId)) throw new Error('Edition or cover does not match');
    const imageUrl = `https://covers.openlibrary.org/b/id/${item.coverId}-L.jpg?default=false`;
    const image = await fetch(imageUrl, {signal: AbortSignal.timeout(20000)});
    const bytes = new Uint8Array(await image.arrayBuffer());
    if (!image.ok || !image.headers.get('content-type')?.startsWith('image/jpeg') || bytes.length < 1000 || bytes.length > 5000000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Invalid image');
    if (old) {
      await mkdir(archive, {recursive: true});
      for (const [from, to] of [[file, join(archive, `${item.id}-${oldMeta.sha256}.jpg`)], [`${file}.json`, join(archive, `${item.id}-${oldMeta.sha256}.jpg.json`)]]) {
        try { await copyFile(from, to, constants.COPYFILE_EXCL); } catch (error) { if (error.code !== 'EEXIST') throw error; }
      }
    }
    await writeFile(file, bytes);
    const now = new Date();
    await writeFile(`${file}.json`, JSON.stringify({source: 'Open Library', sourceUrl: `https://openlibrary.org/isbn/${item.isbn}`, publisherSource: item.source, imageUrl, isbn: item.isbn, matchedTitle: info.title, note: 'Representative edition; not necessarily the first edition.', review_status: 'needs_review', cachedAt: now.toISOString(), expires: tmdbExpiry(now), sha256: createHash('sha256').update(bytes).digest('hex')}, null, 2));
    console.log(`${item.id}: restored`); saved++;
  } catch (error) { console.error(`${item.id}: ${error.message}`); skipped++; }
  finally { await new Promise(resolve => setTimeout(resolve, 1100)); }
}
console.log(`Restored ${saved}; skipped ${skipped}. Previous suppressed images are retained in the local archive.`);
