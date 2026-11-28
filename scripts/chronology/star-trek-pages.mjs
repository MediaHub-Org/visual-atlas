// Which Memory Alpha pages date each Star Trek work of the seed. A film is its own page. A series spans from
// its first to its last episode; each end lists candidates in order, and the first one whose date field links
// a year is used (the Enterprise finale and the Strange New Worlds pilot give no year). Remastered series
// share the original's episodes. Kelvin-timeline films are labelled: that reality is not the prime one.

export const calendar = {
  id: 'star-trek-earth',
  name: 'Earth calendar (in-story years)',
  franchise: 'star-trek',
  anchor_event: '',
  unit: 'year',
  era_before: 'BC',
  era_after: '',
  zero_year_exists: false,
};

const KELVIN = 'Kelvin timeline';
const TOS = {first: ['The Man Trap (episode)'], last: ['Turnabout Intruder (episode)']};
const TNG = {first: ['Encounter at Farpoint (episode)'], last: ['All Good Things... (episode)']};

/** work id -> {page} for a film, {first, last} candidate episode lists for a series; optional label. */
export const works = {
  'film--star-trek-the-motion-picture--1979': {page: 'Star Trek: The Motion Picture'},
  'film--star-trek-ii-the-wrath-of-khan--1982': {page: 'Star Trek II: The Wrath of Khan'},
  'film--star-trek-iii-the-search-for-spock--1984': {page: 'Star Trek III: The Search for Spock'},
  'film--star-trek-iv-the-voyage-home--1986': {page: 'Star Trek IV: The Voyage Home'},
  'film--star-trek-v-the-final-frontier--1989': {page: 'Star Trek V: The Final Frontier'},
  'film--star-trek-vi-the-undiscovered-country--1991': {page: 'Star Trek VI: The Undiscovered Country'},
  'film--star-trek-generations--1994': {page: 'Star Trek Generations'},
  'film--star-trek-first-contact--1996': {page: 'Star Trek: First Contact'},
  'film--star-trek-insurrection--1998': {page: 'Star Trek: Insurrection'},
  'film--star-trek-nemesis--2002': {page: 'Star Trek Nemesis'},
  'film--star-trek--2009': {page: 'Star Trek (film)', label: KELVIN},
  'film--star-trek-into-darkness--2013': {page: 'Star Trek Into Darkness', label: KELVIN},
  'film--star-trek-beyond--2016': {page: 'Star Trek Beyond', label: KELVIN},
  'series--star-trek-the-original-series': TOS,
  'series--star-trek-the-original-series-remastered': TOS,
  'series--star-trek-the-next-generation': TNG,
  'series--star-trek-the-next-generation-remastered': TNG,
  'series--star-trek-deep-space-nine': {first: ['Emissary (episode)'], last: ['What You Leave Behind (episode)']},
  'series--star-trek-voyager': {first: ['Caretaker (episode)'], last: ['Endgame (episode)']},
  'series--star-trek-enterprise': {first: ['Broken Bow (episode)'], last: ['These Are the Voyages... (episode)', 'Terra Prime (episode)']},
  'series--star-trek-strange-new-worlds': {first: ['Strange New Worlds (episode)', 'Children of the Comet (episode)'], last: ['New Life and New Civilizations (episode)', 'Hegemony, Part II (episode)']},
};

/** Every page a fetch needs, once. */
export function allPages() {
  return [...new Set(Object.values(works).flatMap(target => target.page ? [target.page] : [...target.first, ...target.last]))];
}
