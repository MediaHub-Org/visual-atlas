// Which rows of the MCU Wiki's "Chronological Order/Viewing Timeline" date each work of the seed's
// Marvel Cinematic Universe franchise. A film is one row (by its page); a series is every episode row
// whose name matches (Daredevil is the 2015 Netflix series, so Daredevil: Born Again is excluded).

export const SOURCE_PAGE = 'Chronological Order/Viewing Timeline';

export const calendar = {
  id: 'mcu-earth',
  name: 'Earth calendar (in-story years)',
  franchise: 'marvel',
  anchor_event: '',
  unit: 'year',
  era_before: 'BC',
  // Common-era years print bare ("2012"), as the wiki writes them.
  era_after: '',
  zero_year_exists: false,
};

/** work id -> {page} for a film, {episodes: RegExp source} for a series. */
export const works = {
  'film--captain-america-the-first-avenger--2011': {page: 'Captain America: The First Avenger'},
  'film--captain-marvel--2019': {page: 'Captain Marvel (film)'},
  'film--iron-man--2008': {page: 'Iron Man (film)'},
  'film--iron-man-2--2010': {page: 'Iron Man 2'},
  'film--the-incredible-hulk--2008': {page: 'The Incredible Hulk'},
  'film--thor--2011': {page: 'Thor (film)'},
  'film--the-avengers--2012': {page: 'The Avengers'},
  'film--thor-the-dark-world--2013': {page: 'Thor: The Dark World'},
  'film--iron-man-3--2013': {page: 'Iron Man 3'},
  'film--captain-america-the-winter-soldier--2014': {page: 'Captain America: The Winter Soldier'},
  'film--guardians-of-the-galaxy--2014': {page: 'Guardians of the Galaxy (film)'},
  'film--guardians-of-the-galaxy-vol-2--2017': {page: 'Guardians of the Galaxy Vol. 2'},
  'film--avengers-age-of-ultron--2015': {page: 'Avengers: Age of Ultron'},
  'film--ant-man--2015': {page: 'Ant-Man (film)'},
  'film--captain-america-civil-war--2016': {page: 'Captain America: Civil War'},
  'film--black-widow--2021': {page: 'Black Widow (film)'},
  'film--black-panther--2018': {page: 'Black Panther (film)'},
  'film--spider-man-homecoming--2017': {page: 'Spider-Man: Homecoming'},
  'film--doctor-strange--2016': {page: 'Doctor Strange (film)'},
  'film--thor-ragnarok--2017': {page: 'Thor: Ragnarok'},
  'film--ant-man-and-the-wasp--2018': {page: 'Ant-Man and the Wasp'},
  'film--avengers-infinity-war--2018': {page: 'Avengers: Infinity War'},
  'film--avengers-endgame--2019': {page: 'Avengers: Endgame'},
  'film--shang-chi-and-the-legend-of-the-ten-rings--2021': {page: 'Shang-Chi and the Legend of the Ten Rings'},
  'film--eternals--2021': {page: 'Eternals (film)'},
  'film--spider-man-far-from-home--2019': {page: 'Spider-Man: Far From Home'},
  'film--spider-man-no-way-home--2021': {page: 'Spider-Man: No Way Home'},
  'film--doctor-strange-in-the-multiverse-of-madness--2022': {page: 'Doctor Strange in the Multiverse of Madness'},
  'film--black-panther-wakanda-forever--2022': {page: 'Black Panther: Wakanda Forever'},
  'film--thor-love-and-thunder--2022': {page: 'Thor: Love and Thunder'},
  'film--ant-man-and-the-wasp-quantumania--2023': {page: 'Ant-Man and the Wasp: Quantumania'},
  'film--guardians-of-the-galaxy-vol-3--2023': {page: 'Guardians of the Galaxy Vol. 3'},
  'film--the-marvels--2023': {page: 'The Marvels'},
  'film--captain-america-brave-new-world--2025': {page: 'Captain America: Brave New World'},
  'film--thunderbolts--2025': {page: 'Thunderbolts*'},
  'film--spider-man-brand-new-day--2026': {page: 'Spider-Man: Brand New Day'},
  'film--the-fantastic-four-first-steps--2025': {page: 'The Fantastic Four: First Steps'},
  'film--deadpool-wolverine--2024': {page: 'Deadpool & Wolverine'},
  'series--wandavision': {episodes: '^WandaVision: \\d+\\.\\d+', page: 'WandaVision'},
  'series--loki': {episodes: '^Loki: \\d+\\.\\d+', page: 'Loki (TV series)'},
  'series--daredevil': {episodes: '^Daredevil: \\d+\\.\\d+', page: 'Daredevil (TV series)'},
  // Not on the Viewing Timeline until it is released: mapped, so it is dated once the wiki lists it.
  'film--avengers-doomsday--2026': {page: 'Avengers: Doomsday'},
  'series--the-falcon-and-the-winter-soldier': {episodes: '^The Falcon and The Winter Soldier: \\d+\\.\\d+', page: 'The Falcon and The Winter Soldier'},
  'series--hawkeye': {episodes: '^Hawkeye: \\d+\\.\\d+', page: 'Hawkeye (TV series)'},
  'series--moon-knight': {episodes: '^Moon Knight: \\d+\\.\\d+', page: 'Moon Knight (TV series)'},
  'series--ms-marvel': {episodes: '^Ms\\. Marvel: \\d+\\.\\d+', page: 'Ms. Marvel (TV series)'},
  'series--she-hulk-attorney-at-law': {episodes: '^She-Hulk: Attorney at Law: \\d+\\.\\d+', page: 'She-Hulk: Attorney at Law'},
  'series--secret-invasion': {episodes: '^Secret Invasion: \\d+\\.\\d+', page: 'Secret Invasion'},
  'series--echo': {episodes: '^Echo: \\d+\\.\\d+', page: 'Echo (TV series)'},
  'series--agatha-all-along': {episodes: '^Agatha All Along: \\d+\\.\\d+', page: 'Agatha All Along'},
  'series--daredevil-born-again': {episodes: '^Daredevil: Born Again: \\d+\\.\\d+', page: 'Daredevil: Born Again'},
  'series--ironheart': {episodes: '^Ironheart: \\d+\\.\\d+', page: 'Ironheart (TV series)'},
};
