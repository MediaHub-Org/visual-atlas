import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chooseBook} from '../scripts/openlibrary-match.mjs';
test('book covers require an unambiguous title, author, work ID and cover', () => {
  const row = {key: '/works/OL123W', title: 'The Hobbit', author_name: ['J. R. R. Tolkien'], cover_i: 123};
  assert.equal(chooseBook('The Hobbit', 'J.R.R. Tolkien', [row]), row);
  assert.equal(chooseBook('The Hobbit', 'Another Author', [row]), null);
  assert.equal(chooseBook('The Hobbit', 'J.R.R. Tolkien', [row, {...row, key: '/works/OL456W'}]), null);
  assert.equal(chooseBook('The Hobbit', 'J.R.R. Tolkien', [row, {...row, key: '/works/OL456W'}], '/works/OL123W'), row);
  const full = [row, ...Array.from({length: 49}, (_, index) => ({...row, key: `/works/OL${index + 200}W`, title: 'Other'}))];
  assert.equal(chooseBook('The Hobbit', 'J.R.R. Tolkien', full), null);
  assert.equal(chooseBook('The Hobbit', 'J.R.R. Tolkien', full, '/works/OL123W'), row);
  assert.equal(chooseBook('The Hobbit', 'J.R.R. Tolkien', [{...row, key: '/books/OL123M'}]), null);
  assert.equal(chooseBook('The Hobbit', 'J.R.R. Tolkien', [{...row, cover_i: 0}]), null);
});
