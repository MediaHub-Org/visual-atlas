import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createServer} from 'vite';

const read = name => JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));

test('sports game groups retain stable IDs, provisional status and sourced titles', async () => {
  const games = read('media_games_seed');
  const works = new Map(games.works.map(work => [work.id, work]));
  assert.equal(works.size, games.works.length);
  assert.equal(works.get('game--fifa-ea-sports-fc--1').title, 'FIFA 21');
  assert.equal(works.get('game--pes-efootball--1').title, 'Pro Evolution Soccer 2017');
  const groups = ['fifa-ea-sports-fc', 'pes-efootball', 'nba-2k', 'nba-live', 'wwe-2k', 'ea-sports-ufc', 'madden-nfl', 'ea-sports-nhl', 'mlb-the-show', 'pga-tour-2k', 'topspin', 'f1-games'];
  for (const group of groups) {
    const members = games.memberships.filter(row => row.franchise_id === group);
    assert.ok(members.length, group);
    for (const member of members) {
      assert.equal(member.review_status, 'needs_review');
      assert.equal(member.continuity_id, null);
      assert.equal(works.get(member.work_id)?.review_status, 'needs_review');
    }
  }
  const get = title => games.works.find(work => work.title === title);
  assert.equal(get('eFootball PES 2021 SEASON UPDATE').release_year, 2020);
  assert.equal(get('NBA 2K24').release_year, 2023);
  assert.equal(get('EA Sports FC 27').release_year, null);
  assert.match(get('WWE 2K25').source_url, /^https:\/\//);

  const server = await createServer({configFile: false, server: {middlewareMode: true}, appType: 'custom', logLevel: 'silent'});
  try {
    const {buildDataset} = await server.ssrLoadModule('/src/data.ts');
    const data = buildDataset(read('media_atlas_seed'), null, null, [], [], read('media_text_seed'), null, null, null, games, read('media_novels_seed'));
    for (const group of groups) assert.ok(data.works.some(work => work.medium === 'game' && work.memberships.some(m => m.franchiseId === group)), group);
  } finally { await server.close(); }
});
