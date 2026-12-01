import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

test('mobile navigation retains labelled catalogue choices and results count', async () => {
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{MobileCatalogueNav}, {ResultsCount}, {translate}] = await Promise.all([
      server.ssrLoadModule('/src/components/Sidebar.tsx'), server.ssrLoadModule('/src/components/ResultsCount.tsx'), server.ssrLoadModule('/src/i18n.ts'),
    ]);
    const t = (key, values) => translate('es', key, values);
    const nav = renderToStaticMarkup(React.createElement(MobileCatalogueNav, {medium: 'game', onHome() {}, onMedium() {}, t}));
    for (const label of ['Inicio', 'Ver', 'Leer', 'Jugar']) assert.match(nav, new RegExp(label));
    assert.match(nav, /aria-pressed="true"/);
    const count = renderToStaticMarkup(React.createElement(ResultsCount, {shown: 3, total: 17, t}));
    assert.match(count, /3 resultados de 17 obras/);
    const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    assert.match(css, /@media\s*\(max-width:\s*900px\)\s*\{\s*\.sidebar\s*\{\s*display:\s*none/);
  } finally { await server.close(); }
});
