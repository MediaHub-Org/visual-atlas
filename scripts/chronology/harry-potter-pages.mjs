// Harry Potter / Wizarding World. Unlike Wookieepedia or Memory Alpha, the Harry Potter Wiki has no in-world date
// field on its film or novel pages, so the years here are an EDITORIAL MAP: each film points at the wiki page of
// its Hogwarts school year (or calendar year), and the fetch keeps a film dated only if that page mentions every
// clue listed for it. A page that no longer mentions them leaves the film undated; nothing is guessed.

export const calendar = {
  id: 'wizarding-world-earth',
  name: 'Earth calendar (in-story years)',
  franchise: 'wizarding-world',
  anchor_event: '',
  unit: 'year',
  era_before: 'BC',
  era_after: '',
  zero_year_exists: false,
};

/** work id -> {page: wiki page of its year, start, end, clues: text the page must contain}. */
export const works = {
  "film--harry-potter-and-the-philosopher-s-stone--2001": {page: '1991–1992 school year', start: 1991, end: 1992, clues: ["Philosopher's Stone"]},
  'film--harry-potter-and-the-chamber-of-secrets--2002': {page: '1992–1993 school year', start: 1992, end: 1993, clues: ['Chamber of Secrets']},
  'film--harry-potter-and-the-prisoner-of-azkaban--2004': {page: '1993–1994 school year', start: 1993, end: 1994, clues: ['Sirius Black']},
  'film--harry-potter-and-the-goblet-of-fire--2005': {page: '1994–1995 school year', start: 1994, end: 1995, clues: ['Triwizard Tournament']},
  'film--harry-potter-and-the-order-of-the-phoenix--2007': {page: '1995–1996 school year', start: 1995, end: 1996, clues: ['Umbridge']},
  'film--harry-potter-and-the-half-blood-prince--2009': {page: '1996–1997 school year', start: 1996, end: 1997, clues: ['Slughorn']},
  'film--harry-potter-and-the-deathly-hallows-part-1--2010': {page: '1997–1998 school year', start: 1997, end: 1998, clues: ['Battle of Hogwarts']},
  'film--harry-potter-and-the-deathly-hallows-part-2--2011': {page: 'Battle of Hogwarts', start: 1998, end: 1998, clues: ['1998']},
  'film--fantastic-beasts-and-where-to-find-them--2016': {page: '1926', start: 1926, end: 1926, clues: ['Newt Scamander']},
  'film--fantastic-beasts-the-crimes-of-grindelwald--2018': {page: '1927', start: 1927, end: 1927, clues: ['Grindelwald', 'Paris']},
  'film--fantastic-beasts-the-secrets-of-dumbledore--2022': {page: '1932', start: 1932, end: 1932, clues: ['Grindelwald', 'Dumbledore']},
};
