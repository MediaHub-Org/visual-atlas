import assert from 'node:assert/strict';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

test('a TV detail link renders the requested work and related versions in Spanish', async () => {
  const previous = globalThis.location;
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    globalThis.location = {pathname: '/', search: '?media=tv&tvwork=tv--naked-and-afraid--united-states--castaways'};
    const {TvCatalogue} = await server.ssrLoadModule('/src/components/TvCatalogue.tsx');
    const {translate} = await server.ssrLoadModule('/src/i18n.ts');
    const html = renderToStaticMarkup(React.createElement(TvCatalogue, {t: (key, values) => translate('es', key, values), language: 'es', onLanguage() {}, onHome() {}, posters: {ids: new Set(), version: 0}, cardStyle: 'poster', onCardStyle() {}}));
    assert.match(html, /role="dialog"/);
    assert.match(html, /Naked and Afraid: Castaways/);
    assert.match(html, /Otros programas de este formato/);
    assert.match(html, /Programa derivado/);
  } finally {
    if (previous === undefined) delete globalThis.location; else globalThis.location = previous;
    await server.close();
  }
});

test('TV formats can render inside Watch without their own page header', async () => {
  const previous = globalThis.location;
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    globalThis.location = {pathname: '/', search: '?media=video&section=tv'};
    const [{TvCatalogue}, {translate}, {MediaSwitch}] = await Promise.all([
      server.ssrLoadModule('/src/components/TvCatalogue.tsx'), server.ssrLoadModule('/src/i18n.ts'), server.ssrLoadModule('/src/components/Sidebar.tsx'),
    ]);
    const t = (key, values) => translate('es', key, values);
    const tv = renderToStaticMarkup(React.createElement(TvCatalogue, {embedded: true, t, language: 'es', onLanguage() {}, onHome() {}, posters: {ids: new Set(), version: 0}, cardStyle: 'poster', onCardStyle() {}}));
    assert.match(tv, /tv-embedded/);
    assert.doesNotMatch(tv, /tv-header/);
    assert.match(tv, /Volver al atlas/);
    const selector = renderToStaticMarkup(React.createElement(MediaSwitch, {medium: 'video,text', t, onMedium() {}}));
    assert.equal((selector.match(/aria-pressed="true"/g) ?? []).length, 2);
    assert.doesNotMatch(selector, /aria-label="Todo"/);
  } finally {
    if (previous === undefined) delete globalThis.location; else globalThis.location = previous;
    await server.close();
  }
});
