import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createServer} from 'vite';

const read = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));

// IMDb tt32896542 was opened on 2026-12-04 and shows "Elden Ring (2028)", the
// live-action A24 adaptation; the A24 site has no film page for it yet.
const IMDB = 'https://www.imdb.com/title/tt32896542/';

test('the announced Elden Ring film links to an existing page, not the guessed A24 path', async () => {
  const video = read('media_atlas_seed');
  const work = video.works.find(row => row.id === 'film--elden-ring-a24');
  assert.ok(work, 'the work stays in the catalogue');
  assert.equal(work.release_status, 'announced');
  assert.equal(work.source_url, IMDB, 'the work cites the verified page');
  assert.equal(video.sources.find(row => row.id === 'source--film--elden-ring-a24')?.url, IMDB,
    'the supporting source row cites the same verified page');
  assert.ok(!JSON.stringify(video).includes('a24films.com/films/elden-ring'),
    'the A24 URL that returned 404 is gone from the seed');

  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const {buildDataset} = await server.ssrLoadModule('/src/data.ts');
    const data = buildDataset(video, null, null, [], [], read('media_text_seed'), null, null, null, read('media_games_seed'));
    const built = data.works.find(row => row.id === 'film--elden-ring-a24');
    assert.ok(built);
    assert.equal(built.editorialSource, IMDB);
    assert.deepEqual(built.originLinks.map(link => link.url), [IMDB]);
  } finally { await server.close(); }
});
