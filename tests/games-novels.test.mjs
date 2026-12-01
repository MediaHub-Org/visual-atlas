import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createServer} from 'vite';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const read = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));

test('games and novels join their existing franchises without inventing continuity', async () => {
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{buildDataset}, medium] = await Promise.all([server.ssrLoadModule('/src/data.ts'), server.ssrLoadModule('/src/medium.ts')]);
    const dataset = buildDataset(read('media_atlas_seed'), null, null, [], [], read('media_text_seed'), null, null, null, read('media_games_seed'), read('media_novels_seed'));
    const witcher = dataset.works.filter(work => work.memberships.some(m => m.franchiseId === 'the-witcher'));
    assert.ok(witcher.some(work => work.format === 'Novel'));
    assert.ok(witcher.some(work => work.format === 'Video game'));
    assert.ok(witcher.some(work => work.medium === 'text' && work.format !== 'Novel'));
    assert.equal(dataset.works.filter(work => work.memberships.some(m => m.franchiseId === 'avatar-cameron')).length, 5);
    assert.ok(dataset.works.some(work => work.format === 'Novel' && work.memberships.some(m => m.franchiseId === 'wizarding-world')));
    assert.equal(medium.parseMedium('game'), 'game');
    assert.equal(medium.inCatalogue('game', 'video'), false);
    assert.equal(medium.inCatalogue('game', 'all'), true);
    assert.equal(medium.clampFormat('Video game', 'game'), 'Video game');
    assert.ok(dataset.works.filter(work => work.medium === 'game').every(work => work.memberships.length && !work.inWorld));
    assert.equal(dataset.works.find(work => work.id === 'game--grand-theft-auto--7').year, 2013);
    const avatar = dataset.works.find(work => work.id === 'game--avatar-cameron--2');
    assert.equal(avatar.year, 2023);
    assert.ok(avatar.platforms.includes('PlayStation 5'));
    assert.equal(avatar.developer, 'Massive Entertainment');
    assert.equal(dataset.works.find(work => work.id === 'novel--wizarding-world--1').creators, 'J.K. Rowling (Author)');
    assert.equal(dataset.works.filter(work => work.medium === 'game' && work.memberships.some(m => m.franchiseId === 'halo')).length, 5);
    assert.equal(dataset.works.filter(work => work.format === 'Novel' && work.memberships.some(m => m.franchiseId === 'game-of-thrones')).length, 5);
    assert.equal(dataset.works.find(work => work.id === 'novel--percy-jackson--1').creators, 'Rick Riordan (Author)');
    for (const [franchise, formats] of [['super-mario', ['Film', 'Video game', 'Comic']], ['league-of-legends', ['Series', 'Video game', 'Comic']], ['warcraft', ['Film', 'Video game', 'Novel', 'Comic']], ['elden-ring', ['Video game', 'Manga']]]) {
      const actual = new Set(dataset.works.filter(work => work.memberships.some(m => m.franchiseId === franchise)).map(work => work.format));
      for (const format of formats) assert.ok(actual.has(format), `${franchise} missing ${format}`);
    }
  } finally { await server.close(); }
});

test('undated games remain accessible in the release timeline', async () => {
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{TimelineView}, {SettingsProvider}, {buildDataset}, {translate}] = await Promise.all([
      server.ssrLoadModule('/src/components/TimelineView.tsx'), server.ssrLoadModule('/src/settings.tsx'),
      server.ssrLoadModule('/src/data.ts'), server.ssrLoadModule('/src/i18n.ts'),
    ]);
    const dataset = buildDataset(read('media_atlas_seed'), null, null, [], [], read('media_text_seed'), null, null, null, read('media_games_seed'), read('media_novels_seed'));
    const work = dataset.works.find(item => item.id === 'game--minecraft--1');
    const html = renderToStaticMarkup(React.createElement(SettingsProvider, null, React.createElement(TimelineView, {
      works: [work], t: (key, values) => translate('es', key, values), posters: {ids: new Set(), version: 0}, onSelect() {},
    })));
    assert.match(html, /<details[^>]*open=""/);
    assert.match(html, /Minecraft/);
  } finally { await server.close(); }
});

test('welcome counts only present universe groups across all media', async () => {
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{Welcome}, {buildDataset}, {parseFamilies, buildBlocks}, {translate}] = await Promise.all([
      server.ssrLoadModule('/src/components/Welcome.tsx'), server.ssrLoadModule('/src/data.ts'),
      server.ssrLoadModule('/src/families.ts'), server.ssrLoadModule('/src/i18n.ts'),
    ]);
    const dataset = buildDataset(read('media_atlas_seed'), null, null, [], parseFamilies(read('universe_families')), read('media_text_seed'), null, null, null, read('media_games_seed'), read('media_novels_seed'));
    const present = new Set(dataset.works.flatMap(work => work.memberships.map(m => m.franchiseId)));
    const expected = buildBlocks(dataset.franchises.filter(f => present.has(f.id)), dataset.families).length;
    const html = renderToStaticMarkup(React.createElement(Welcome, {dataset, posters: {ids: new Set(), version: 0}, t: (key, values) => translate('es', key, values), onEnter() {}, onWork() {}, onTv() {}}));
    assert.match(html, new RegExp(`${expected} universos y agrupaciones`));
  } finally { await server.close(); }
});

test('welcome can feature a games-only franchise', async () => {
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{Welcome}, {buildDataset}, {translate}] = await Promise.all([
      server.ssrLoadModule('/src/components/Welcome.tsx'), server.ssrLoadModule('/src/data.ts'), server.ssrLoadModule('/src/i18n.ts'),
    ]);
    const dataset = buildDataset(read('media_atlas_seed'), null, null, [], [], read('media_text_seed'), null, null, null, read('media_games_seed'), read('media_novels_seed'));
    dataset.works = dataset.works.filter(work => work.memberships.some(m => m.franchiseId === 'halo') || work.id === 'film--super-mario-bros-movie--2023');
    dataset.franchises = dataset.franchises.filter(franchise => ['halo', 'super-mario'].includes(franchise.id));
    const html = renderToStaticMarkup(React.createElement(Welcome, {dataset, posters: {ids: new Set(), version: 0}, t: (key, values) => translate('es', key, values), onEnter() {}, onWork() {}, onTv() {}}));
    assert.match(html, /<strong>Halo<\/strong>/);
  } finally { await server.close(); }
});
