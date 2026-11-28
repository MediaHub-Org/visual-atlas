// Which pages of The One Wiki to Rule Them All date each Middle-earth work of the seed. An event page with an
// infobox `date` (Battle of the Hornburg: [[TA 3019]]) gives its years directly. A year page ("TA 2941") gives the
// year of its title, an editorial choice, kept only while the page mentions every clue listed. A work spanning
// several pages runs from the earliest to the latest year.
import {AGES} from './middle-earth.mjs';

export const calendar = {
  id: 'middle-earth-ages',
  name: 'Years of the Sun, by age',
  franchise: 'middle-earth',
  anchor_event: '',
  unit: 'year',
  era_before: 'F.A.',
  era_after: '',
  zero_year_exists: false,
  ages: AGES.map(({label, from, offset}) => ({label, from, offset})),
};

/** work id -> pages, each {page, clues?}; clues are required on a year page. */
export const works = {
  'film--the-lord-of-the-rings-the-war-of-the-rohirrim--2024': [{page: 'TA 2758', clues: ['Helm']}, {page: 'TA 2759', clues: ['Helm']}],
  'film--the-hobbit-an-unexpected-journey--2012': [{page: 'TA 2941', clues: ['Bilbo']}],
  'film--the-hobbit-the-desolation-of-smaug--2013': [{page: 'TA 2941', clues: ['Smaug']}],
  'film--the-hobbit-the-battle-of-the-five-armies--2014': [{page: 'Battle of Five Armies'}],
  'film--the-lord-of-the-rings-the-fellowship-of-the-ring--2001': [{page: 'TA 3018', clues: ['Rivendell']}],
  'film--the-lord-of-the-rings-the-two-towers--2002': [{page: 'Battle of the Hornburg'}],
  'film--the-lord-of-the-rings-the-return-of-the-king--2003': [{page: 'Battle of the Pelennor Fields'}],
  'film--the-lord-of-the-rings--1978': [{page: 'TA 3018', clues: ['Frodo']}, {page: 'Battle of the Hornburg'}],
  'series--the-lord-of-the-rings-the-rings-of-power': [{page: 'War of the Elves and Sauron'}],
};
