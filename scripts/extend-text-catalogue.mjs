// Editorial candidates. No dates, publishers, continuity or adaptation links are guessed.
import {readFile, writeFile} from 'node:fs/promises';
const path = 'public/data/media_text_seed.json';
const seed = JSON.parse(await readFile(path, 'utf8'));
const video = JSON.parse(await readFile('public/data/media_atlas_seed.json', 'utf8'));
const manga = [
  'One-Punch Man', 'Black Clover', 'Blue Lock', 'Tokyo Revengers', 'Oshi no Ko', 'Dandadan',
  'Frieren: Beyond Journey’s End', 'Kaiju No. 8', 'The Promised Neverland', 'Assassination Classroom',
  'Mob Psycho 100', 'Soul Eater', 'Fire Force', 'The Seven Deadly Sins', 'Black Butler', 'D.Gray-man',
  'Inuyasha', 'Dr. Slump', 'Hikaru no Go', 'Trigun', 'Baki the Grappler', 'Kingdom', 'Golden Kamuy',
  'Made in Abyss', 'The Apothecary Diaries', 'Delicious in Dungeon', 'Pluto', 'Parasyte', 'Beastars',
  'Dorohedoro', 'Claymore', 'Nana', 'Natsume’s Book of Friends', 'Kaguya-sama: Love Is War',
  'Sakamoto Days', 'Vagabond' /* existing rows are skipped */,
  'Uzumaki', 'Tomie', 'Gyo', 'Kagurabachi', 'Blue Box', 'Witch Watch', 'Undead Unluck',
];
const references = Object.fromEntries([
  ...['Uzumaki', 'Tomie', 'Gyo'].map(title => [title, 'https://www.viz.com/uzumaki']),
  ...['Kagurabachi', 'Blue Box', 'Witch Watch', 'Undead Unluck'].map(title => [title, 'https://www.viz.com/blog/posts/mangaka-musings-12-22-2024']),
]);
const comics = [
  'The Umbrella Academy', 'Locke & Key', 'Paper Girls', 'Y: The Last Man', 'Transmetropolitan',
  'The Crow', '30 Days of Night', 'The Wicked + The Divine', 'Monstress', 'Chew', 'East of West',
  'Sex Criminals', 'The Invisibles', 'The League of Extraordinary Gentlemen', 'The Authority',
  'Lucifer', 'Harley Quinn', 'Moon Knight', 'Ms. Marvel', 'Jessica Jones', 'Luke Cage',
  'The Witcher', 'Mafalda', 'Condorito', 'El Eternauta', 'Corto Maltese', 'Blacksad', 'Superlópez',
  'Zipi y Zape', '13, Rue del Percebe', 'El Capitán Trueno', 'Valérian and Laureline', 'The Smurfs',
];
const graphic = [
  ['Batman: The Dark Knight Returns', 'batman'], ['Batman: The Killing Joke', 'batman'],
  ['Batman: The Long Halloween', 'batman'], ['From Hell', null], ['Fun Home', null], ['Daytripper', null],
  ['The Incal', null], ['The Arrival', null],
];
const slug = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const norm = text => slug(text).replace(/-/g, '');
const titles = new Set(seed.works.map(row => norm(row.title)));
const franchiseIds = new Set([...seed.franchises, ...video.franchises].map(row => row.id));
let added = 0;
for (const [title, format, linked] of [...manga.map(title => [title, 'manga_series', null]), ...comics.map(title => [title, 'comic_series', null]), ...graphic.map(([title, linked]) => [title, 'graphic_novel', linked])]) {
  if (titles.has(norm(title))) continue;
  const key = slug(title);
  const id = `text--${key}`;
  if (seed.works.some(row => row.id === id)) throw new Error(`Duplicate work id: ${id}`);
  const franchise = linked ?? key;
  if (!franchiseIds.has(franchise)) { seed.franchises.push({id: franchise, name: title}); franchiseIds.add(franchise); }
  seed.works.push({id, title, format, release_year: null, original_title: null, release_precision: null, review_status: 'needs_review', source_ids: [], ...(references[title] ? {source_url: references[title]} : {})});
  seed.memberships.push({id: `text-m-${key}`, work_id: id, franchise_id: franchise, continuity_id: null, review_status: 'needs_review', source_ids: [], notes: 'Editorial grouping; continuity not asserted.'});
  titles.add(norm(title));
  added++;
}
const note = ' Additional reading candidates are provisional; years, publishers, continuity and adaptation links are not assumed.';
if (!seed.metadata.note.includes(note.trim())) seed.metadata.note += note;
await writeFile(path, `${JSON.stringify(seed, null, 2)}\n`);
console.log(`Added ${added} provisional reading works.`);
