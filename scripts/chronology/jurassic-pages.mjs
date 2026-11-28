// Which film of the Jurassic Park Wiki each seed work is ({{film|N}} numbers the seven films), and, for the two
// the Timeline never says "events of" (Jurassic World, Fallen Kingdom), an editorial year whose section must
// mention the clue.

export const calendar = {
  id: 'jurassic-earth',
  name: 'Earth calendar (in-story years)',
  franchise: 'jurassic',
  anchor_event: '',
  unit: 'year',
  era_before: 'BC',
  era_after: '',
  zero_year_exists: false,
};

/** work id -> {number, page, fallback?: {year, clue}}. */
export const works = {
  'film--jurassic-park--1993': {number: 1, page: 'Jurassic Park (film)'},
  'film--the-lost-world-jurassic-park--1997': {number: 2, page: 'The Lost World: Jurassic Park'},
  'film--jurassic-park-iii--2001': {number: 3, page: 'Jurassic Park III'},
  'film--jurassic-world--2015': {number: 4, page: 'Jurassic World (film)', fallback: {year: 2015, clue: 'Indominus'}},
  'film--jurassic-world-fallen-kingdom--2018': {number: 5, page: 'Jurassic World: Fallen Kingdom', fallback: {year: 2018, clue: 'Mount Sibo'}},
  'film--jurassic-world-dominion--2022': {number: 6, page: 'Jurassic World Dominion'},
  'film--jurassic-world-rebirth--2025': {number: 7, page: 'Jurassic World Rebirth'},
};
