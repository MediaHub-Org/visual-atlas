import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createServer} from 'vite';
import {holdSmallUniverses} from '../src/catalogue-policy.ts';

const read = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));

test('minimum counts distinct works across media and does not remove shared works', () => {
  const works = [{id: 'a'}, {id: 'b'}, {id: 'c'}, {id: 'd'}, {id: 'shared'}];
  const memberships = ['a', 'b', 'c', 'd'].map(work_id => ({work_id, franchise_id: 'candidate'}));
  memberships.push({work_id: 'a', franchise_id: 'candidate'}, {work_id: 'shared', franchise_id: 'other'}, {work_id: 'shared', franchise_id: 'candidate'});
  assert.equal(holdSmallUniverses(works, memberships, ['candidate']).works.length, 5);
  const below = holdSmallUniverses(works.slice(0, 4), memberships, ['candidate']);
  assert.equal(below.works.length, 0);
  const shared = holdSmallUniverses(works, memberships.filter(row => row.work_id !== 'd'), ['candidate']);
  assert.deepEqual(shared.works.map(work => work.id), ['d', 'shared']);
});

test('requested game groups meet the minimum without merging unrelated Valve worlds', async () => {
  const games = read('media_games_seed');
  const {works, memberships} = games;
  const titles = id => works.filter(work => memberships.some(row => row.work_id === work.id && row.franchise_id === id)).map(work => work.title);
  assert.ok(titles('fifa-ea-sports-fc').length > 4);
  assert.ok(titles('pes-efootball').length > 4);
  assert.ok(titles('the-legend-of-zelda').length > 4);
  assert.ok(titles('counter-strike').includes('Counter-Strike: Global Offensive'));
  assert.equal(titles('counter-strike').length, 5);
  assert.equal(titles('half-life').length, 7);
  assert.deepEqual(titles('portal'), ['Portal', 'Portal 2']);
  assert.ok(!games.franchises.some(row => ['team-fortress', 'left-4-dead', 'day-of-defeat', 'alien-swarm', 'deadlock'].includes(row.id)));
  const families = read('universe_families').families;
  assert.deepEqual(families.find(row => row.id === 'half-life-portal').franchises, ['half-life', 'portal']);
  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const [{buildDataset}, {parseFamilies}] = await Promise.all([server.ssrLoadModule('/src/data.ts'), server.ssrLoadModule('/src/families.ts')]);
    const dataset = buildDataset(read('media_atlas_seed'), null, null, [], parseFamilies({families}), read('media_text_seed'), null, null, null, games, read('media_novels_seed'));
    assert.ok(!dataset.works.some(work => work.memberships.some(row => row.franchiseId === 'dota')));
    assert.equal(dataset.works.filter(work => work.memberships.some(row => ['half-life', 'portal'].includes(row.franchiseId))).length, 9);
  } finally { await server.close(); }
});
