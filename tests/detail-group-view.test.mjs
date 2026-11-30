import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

test('a work detail offers its franchise preview and an action to open all works', async () => {
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{DetailPanel}, {SettingsProvider}, {buildDataset}, {franchiseGroups}, {translate}] = await Promise.all([
      server.ssrLoadModule('/src/components/DetailPanel.tsx'), server.ssrLoadModule('/src/settings.tsx'),
      server.ssrLoadModule('/src/data.ts'), server.ssrLoadModule('/src/franchise-groups.ts'), server.ssrLoadModule('/src/i18n.ts'),
    ]);
    const seed = JSON.parse(readFileSync(new URL('../public/data/media_atlas_seed.json', import.meta.url), 'utf8'));
    const dataset = buildDataset(seed);
    const work = dataset.works.find(item => item.memberships.some(membership => membership.franchise === 'Terminator'));
    assert.ok(work);
    const groups = franchiseGroups(work, dataset.works);
    const props = {work, t: (key, values) => translate('es', key, values), tags: [], universe: [], franchiseGroups: groups,
      onFranchise() {}, onPerson() {}, onOpenOrder() {}, onWork() {}, links: {asSource: [], asAdapted: []}, onAdaptation() {},
      posters: {ids: new Set(), version: 0}, onPosterSaved() {}, onClose() {}};
    const html = renderToStaticMarkup(React.createElement(SettingsProvider, null, React.createElement(DetailPanel, props)));
    assert.match(html, /Ver todas las obras de Terminator/);
    assert.match(html, /Agrupación editorial/);
  } finally {
    await server.close();
  }
});
