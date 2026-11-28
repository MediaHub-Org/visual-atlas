// Which {{Media button}} codes of the DC Extended Universe Wiki's timeline tag each DCEU film of the seed.
// Justice League pools the theatrical (JL) and Snyder cut (ZSJL) tags: the wiki dates the same events
// under both, mostly under ZSJL.

export const calendar = {
  id: 'dceu-earth',
  name: 'Earth calendar (in-story years)',
  franchise: 'dceu',
  anchor_event: '',
  unit: 'year',
  era_before: 'BC',
  era_after: '',
  zero_year_exists: false,
};

/** work id -> {page: the film's wiki page, codes: its Media button codes}. */
export const works = {
  'film--man-of-steel--2013': {page: 'Man of Steel', codes: ['MoS']},
  'film--batman-v-superman-dawn-of-justice--2016': {page: 'Batman v Superman: Dawn of Justice', codes: ['BvS']},
  'film--suicide-squad--2016': {page: 'Suicide Squad', codes: ['SS']},
  'film--wonder-woman--2017': {page: 'Wonder Woman (film)', codes: ['WW']},
  'film--justice-league--2017': {page: 'Justice League (film)', codes: ['JL', 'ZSJL']},
  'film--aquaman--2018': {page: 'Aquaman (film)', codes: ['Aqu']},
  'film--shazam--2019': {page: 'Shazam!', codes: ['Sha']},
  'film--birds-of-prey--2020': {page: 'Birds of Prey (And the Fantabulous Emancipation of One Harley Quinn)', codes: ['BoP']},
  'film--wonder-woman-1984--2020': {page: 'Wonder Woman 1984', codes: ['WW84']},
  'film--the-suicide-squad--2021': {page: 'The Suicide Squad', codes: ['TSS']},
  'film--black-adam--2022': {page: 'Black Adam (film)', codes: ['BA']},
  'film--shazam-fury-of-the-gods--2023': {page: 'Shazam! Fury of the Gods', codes: ['FotG', 'SFotG']},
  'film--the-flash--2023': {page: 'The Flash (film)', codes: ['TF']},
  'film--blue-beetle--2023': {page: 'Blue Beetle (film)', codes: ['BB']},
  'film--aquaman-and-the-lost-kingdom--2023': {page: 'Aquaman and the Lost Kingdom', codes: ['Aq2', 'AatLK']},
};
