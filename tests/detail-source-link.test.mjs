import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

test('a work detail shows the public source page recorded for it', async () => {
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{DetailPanel}, {SettingsProvider}, {buildDataset}, {translate}] = await Promise.all([
      server.ssrLoadModule('/src/components/DetailPanel.tsx'), server.ssrLoadModule('/src/settings.tsx'),
      server.ssrLoadModule('/src/data.ts'), server.ssrLoadModule('/src/i18n.ts'),
    ]);
    const seed = JSON.parse(readFileSync(new URL('../public/data/media_atlas_seed.json', import.meta.url), 'utf8'));
    const work = buildDataset(seed).worksById.get('series--arcane');
    assert.ok(work);
    assert.equal(work.originLinks[0].url, 'https://media.netflix.com/en/only-on-netflix/81435684');
    const html = renderToStaticMarkup(React.createElement(SettingsProvider, null, React.createElement(DetailPanel, {
      work, t: (key, values) => translate('en', key, values), tags: [], universe: [], franchiseGroups: [], onFranchise() {}, onPerson() {},
      onOpenOrder() {}, onWork() {}, links: {asSource: [], asAdapted: []}, onAdaptation() {}, posters: {ids: new Set(), version: 0},
      onPosterSaved() {}, onClose() {},
    })));
    assert.match(html, /Original source/);
    assert.match(html, /href="https:\/\/media\.netflix\.com\/en\/only-on-netflix\/81435684"/);
    const spanish = renderToStaticMarkup(React.createElement(SettingsProvider, null, React.createElement(DetailPanel, {
      work, t: (key, values) => translate('es', key, values), tags: [], universe: [], franchiseGroups: [], onFranchise() {}, onPerson() {},
      onOpenOrder() {}, onWork() {}, links: {asSource: [], asAdapted: []}, onAdaptation() {}, posters: {ids: new Set(), version: 0},
      onPosterSaved() {}, onClose() {},
    })));
    assert.match(spanish, /Fuente original/);
    assert.match(spanish, /href="https:\/\/media\.netflix\.com\/en\/only-on-netflix\/81435684"/);
  } finally {
    await server.close();
  }
});
