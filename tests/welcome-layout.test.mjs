import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');

test('the seven welcome stats fill their grid instead of leaving an empty panel', () => {
  // Six columns (three and two on narrow screens) for seven stats: the last one
  // spans the row, so the grid background never shows through as a blank tile.
  assert.match(css, /\.w-stats > div:last-child\s*\{\s*grid-column:\s*1 \/ -1;?\s*\}/);
});

test('narrow screens keep the game filters and catalogue switch inside the viewport', () => {
  // A long developer or publisher name plus its select overflowed a 320px phone.
  assert.match(css, /@media\s*\(max-width:\s*620px\)\s*\{[\s\S]*?\.game-company-filters label\s*\{\s*width:\s*100%;/);
  assert.match(css, /@media\s*\(max-width:\s*620px\)\s*\{[\s\S]*?\.game-company-filters select\s*\{\s*flex:\s*1 1 auto;\s*max-width:\s*none;/);
  // Inicio and Ver/Leer/Jugar stay on one row.
  assert.match(css, /@media\s*\(max-width:\s*380px\)\s*\{[\s\S]*?\.mobile-catalogue \.media-switch button\s*\{/);
});

test('the welcome heading keeps a word boundary before the emphasised line', async () => {
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{Welcome}, {buildDataset}, {translate}] = await Promise.all([
      server.ssrLoadModule('/src/components/Welcome.tsx'),
      server.ssrLoadModule('/src/data.ts'),
      server.ssrLoadModule('/src/i18n.ts'),
    ]);
    const seed = JSON.parse(readFileSync(new URL('../public/data/media_atlas_seed.json', import.meta.url), 'utf8'));
    const dataset = buildDataset(seed);
    const html = renderToStaticMarkup(React.createElement(Welcome, {
      dataset, posters: {ids: new Set(), version: 0}, t: (key, values) => translate('en', key, values),
      onEnter() {}, onWork() {},
    }));
    // A line break is not a space for a screen reader: keep the text node boundary.
    assert.match(html, /Every story has <br\/>/);
    assert.equal((html.match(/class="w-stats"/g) ?? []).length, 1);
  } finally {
    await server.close();
  }
});
