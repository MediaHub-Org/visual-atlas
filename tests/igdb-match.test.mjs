import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chooseIgdbGame, queryOf} from '../scripts/igdb-match.mjs';

const row = {id: 1, name: 'Modern Warfare', cover: {image_id: 'co123'}, first_release_date: Date.UTC(2019, 0, 1) / 1000, game_type: {type: 'Main Game'}};
test('IGDB matches exactly and uses a title year to distinguish releases', () => {
  assert.deepEqual(queryOf({title: 'Modern Warfare (2019)'}), {title: 'Modern Warfare', year: 2019});
  assert.equal(chooseIgdbGame({title: 'Modern Warfare (2019)'}, [row]), row);
  assert.equal(chooseIgdbGame({title: 'Modern Warfare (2009)'}, [row]), null);
  assert.equal(chooseIgdbGame({title: 'Modern Warfare'}, [row, {...row, id: 2}]), null);
  assert.equal(chooseIgdbGame({title: 'Modern Warfare'}, [{...row, game_type: {type: 'Remake'}}]), null);
  assert.equal(chooseIgdbGame({title: 'Modern Warfare'}, [{...row, cover: {image_id: '../bad'}}]), null);
  assert.equal(chooseIgdbGame({title: 'Modern Warfare'}, [{...row, name: 'Modern Warfare Remastered'}]), null);
  assert.equal(chooseIgdbGame({title: 'Modern Warfare'}, [row, ...Array.from({length: 49}, (_, index) => ({...row, id: index + 10, name: `Other ${index}`}))]), null);
  assert.deepEqual(queryOf({id: 'game--pokemon--1', title: 'Pokémon Red'}), {title: 'Pokémon Red Version', year: 1996});
  const mario = {id: 1067, name: 'Super Mario Bros. 2', cover: {image_id: 'co123'}, first_release_date: Date.UTC(1988, 0, 1) / 1000, game_type: {type: 'Port'}};
  assert.equal(chooseIgdbGame({id: 'game--super-mario--2', title: 'Super Mario Bros. 2'}, [mario]), mario);
  assert.equal(chooseIgdbGame({id: 'game--super-mario--2', title: 'Super Mario Bros. 2'}, [{...mario, id: 163155}]), null);
  const expansion = {id: 240009, name: 'Elden Ring: Shadow of the Erdtree', cover: {image_id: 'co7sly'}, first_release_date: Date.UTC(2024, 5, 21) / 1000, game_type: {type: 'Expansion'}};
  assert.equal(chooseIgdbGame({id: 'game--elden-ring--3', title: expansion.name}, [expansion]), expansion);
  assert.equal(chooseIgdbGame({id: 'game--elden-ring--3', title: expansion.name}, [{...expansion, id: 240010}]), null);
});
