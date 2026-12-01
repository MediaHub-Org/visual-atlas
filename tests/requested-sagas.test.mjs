import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createServer} from 'vite';

const read = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));

test('requested game-world works keep their format, scoped membership and review state', async () => {
  const games = read('media_games_seed'), novels = read('media_novels_seed'), text = read('media_text_seed'), video = read('media_atlas_seed');
  for (const seed of [games, novels, text, video]) assert.equal(new Set(seed.works.map(work => work.id)).size, seed.works.length);
  for (const [id, title] of [['game--god-of-war--1', 'God of War'], ['game--spider-man--1', "Marvel's Spider-Man"], ['game--halo--1', 'Halo: Combat Evolved'], ['game--grand-theft-auto--7', 'Grand Theft Auto V']]) assert.equal(games.works.find(work => work.id === id)?.title, title);
  for (const name of ['The Last Wish', 'Sword of Destiny']) assert.equal(novels.works.find(work => work.title === name)?.format, 'story_collection');
  assert.equal(games.works.find(work => work.title === 'Fable (2027)')?.release_status, 'announced');
  assert.equal(games.works.find(work => work.title === 'The Witcher IV')?.release_status, 'announced');
  assert.equal(games.works.find(work => work.title === 'Grand Theft Auto VI')?.release_status, undefined);
  assert.equal(video.works.find(work => work.title === 'Uncharted: Eye of Indra')?.format, 'motion_comic');
  assert.equal(video.memberships.find(row => row.work_id === 'series--halo--2022')?.continuity_id, 'halo--silver');

  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{buildDataset}, {parseFamilies}] = await Promise.all([server.ssrLoadModule('/src/data.ts'), server.ssrLoadModule('/src/families.ts')]);
    const data = buildDataset(video, null, null, [], parseFamilies(read('universe_families')), text, null, null, null, games, novels);
    const byFranchise = id => data.works.filter(work => work.memberships.some(m => m.franchiseId === id));
    for (const id of ['god-of-war', 'uncharted', 'horizon', 'halo', 'gears-of-war', 'fable', 'the-witcher', 'assassins-creed', 'grand-theft-auto', 'resident-evil', 'dark-souls', 'devil-may-cry', 'spider-man-insomniac']) assert.ok(byFranchise(id).length > 4, id);
    assert.equal(byFranchise('spider-man-insomniac').length, 7);
    assert.equal(byFranchise('elden-ring').length, 7);
    assert.equal(byFranchise('last-of-us').length, 5);
    assert.equal(data.works.find(work => work.title === 'The Last of Us: Left Behind')?.gameKind, 'expansion');
    assert.equal(data.works.find(work => work.title === 'Elden Ring: Shadow of the Erdtree')?.gameKind, 'expansion');
    assert.equal(data.works.find(work => work.id === 'film--elden-ring-a24')?.announced, true);
    assert.equal(data.works.find(work => work.title === 'Elden Ring Nightreign')?.releaseNote?.es.includes('paralelo'), true);
    assert.ok(!byFranchise('elden-ring').some(work => work.title.startsWith('Dark Souls')));
    assert.equal(data.works.find(work => work.title === 'The Last Wish')?.format, 'Story collection');
    assert.equal(data.works.find(work => work.title === 'Uncharted: Eye of Indra')?.format, 'Motion comic');
  } finally { await server.close(); }
});
