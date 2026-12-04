#!/usr/bin/env node
// Builds the static site into site/ (committed), the folder GitHub Pages serves. The workflow
// (.github/workflows/pages.yml) only uploads site/: it never runs npm or builds anything, so what is
// published is exactly what was built and checked here.
//
//   npm run site:build        build, copy, check
//   node scripts/publish-site.mjs --check   check the committed site/ without rebuilding
import {spawnSync} from 'node:child_process';
import {cp, mkdir, readFile, readdir, rm, stat, writeFile} from 'node:fs/promises';
import {join, relative, sep} from 'node:path';
import {forbiddenFiles, missingFiles} from './publish-guard.mjs';
import {cleanUrl, posterLinks} from './poster-links.mjs';
import {publicGameMetadata} from './public-game-metadata.mjs';
import {publicSourcePages} from './source-pages.mjs';
import {isDeepStrictEqual} from 'node:util';

const root = process.cwd();
const dist = join(root, 'dist');
const site = join(root, 'site');
const checkOnly = process.argv.includes('--check');

async function listFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, {withFileTypes: true})) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await listFiles(path));
    else out.push(relative(site, path).split(sep).join('/'));
  }
  return out;
}

if (!checkOnly) {
  const build = spawnSync(process.execPath, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build'], {stdio: 'inherit'});
  if (build.status !== 0) { console.error('The build failed; site/ was not touched.'); process.exit(1); }
  await rm(site, {recursive: true, force: true});
  await mkdir(site, {recursive: true});
  await cp(dist, site, {recursive: true});
  // Pages must serve the files as they are, not run them through Jekyll.
  await writeFile(join(site, '.nojekyll'), '');
  // Covers are linked from their source's CDN, never copied: only id -> URL goes into the site.
  const posterDir = join(root, 'public', 'posters');
  const sidecars = [];
  for (const file of (await readdir(posterDir).catch(() => [])).filter(name => /^(film|series|short|text|tv|game|novel)--[a-z0-9-]+\.(jpg|png|webp)\.json$/.test(name))) {
    const meta = await readFile(join(posterDir, file), 'utf8').then(JSON.parse).catch(() => null);
    sidecars.push({id: file.replace(/\.(jpg|png|webp)\.json$/, ''), meta});
  }
  const textCovers = await readFile(join(root, 'public', 'data', 'text_metadata.json'), 'utf8').then(text => JSON.parse(text).entries ?? {}).catch(() => ({}));
  const gameSeed = await readFile(join(root, 'public', 'data', 'media_games_seed.json'), 'utf8').then(JSON.parse);
  const gameCache = await readFile(join(root, 'public', 'data', 'igdb_game_metadata.json'), 'utf8').then(JSON.parse).catch(() => null);
  const publicGames = publicGameMetadata(gameCache, gameSeed);
  await writeFile(join(site, 'data', 'game_metadata_public.json'), `${JSON.stringify(publicGames, null, 2)}\n`);
  const links = posterLinks(sidecars, textCovers, Date.now(), publicGames.entries);
  await writeFile(join(site, 'data', 'poster_links.json'), `${JSON.stringify(links, null, 1)}\n`);
  console.log(`Linked ${Object.keys(links).length} covers from their source CDNs (no image files copied).`);
}

const files = await listFiles(site).catch(() => []);
const bad = forbiddenFiles(files);
const missing = missingFiles(files);
if (bad.length || missing.length) {
  if (bad.length) console.error(`Not publishable (terms forbid redistributing it, or it is a secret):\n  ${bad.join('\n  ')}`);
  if (missing.length) console.error(`Missing from the site:\n  ${missing.join('\n  ')}`);
  process.exit(1);
}
// The link map may only point at the allowed cover CDNs, over https.
const linkMap = await readFile(join(site, 'data', 'poster_links.json'), 'utf8').then(JSON.parse).catch(() => ({}));
const badLinks = Object.entries(linkMap).filter(([, url]) => typeof url !== 'string' || cleanUrl(url) !== url);
if (badLinks.length) { console.error(`poster_links.json has links outside the allowed CDNs:\n  ${badLinks.map(([id]) => id).join('\n  ')}`); process.exit(1); }
// Origin pages may only be a known work's own provider page, never a payload or another host.
const pagesFile = await readFile(join(site, 'data', 'source_pages.json'), 'utf8').then(JSON.parse).catch(() => null);
if (!pagesFile || !isDeepStrictEqual(pagesFile, publicSourcePages(pagesFile))) {
  console.error('source_pages.json is malformed, unsorted or contains unexpected fields; run npm run slugs:fetch and rebuild the site.');
  process.exit(1);
}
const publishedGames = await readFile(join(site, 'data', 'media_games_seed.json'), 'utf8').then(JSON.parse).catch(() => null);
const publishedMetadata = await readFile(join(site, 'data', 'game_metadata_public.json'), 'utf8').then(JSON.parse).catch(() => null);
if (!publishedGames || !publishedMetadata || !isDeepStrictEqual(publishedMetadata, publicGameMetadata(publishedMetadata, publishedGames))) {
  console.error('Game metadata is malformed, expired or contains unexpected fields; rebuild the site.');
  process.exit(1);
}
let bytes = 0;
for (const file of files) bytes += (await stat(join(site, file))).size;
console.log(`site/ is ready: ${files.length} files, ${(bytes / 1024 / 1024).toFixed(1)} MB, nothing forbidden.`);
