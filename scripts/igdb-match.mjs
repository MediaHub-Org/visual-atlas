// Conservative IGDB game matching: one exact title, supported game type, and
// matching release year whenever the seed or a parenthesized title states one.
export const normaliseGameTitle = value => String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[®™]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// IGDB spells these original releases with "Version". The year rules out
// similarly named remakes and later regional records.
const ALIASES = {
  // Publisher identifies this as an expansion; do not match a base game.
  'game--elden-ring--3': {title: 'Elden Ring: Shadow of the Erdtree', year: 2024, igdbId: 240009, allowedType: 'expansion'},
  'game--pokemon--1': {title: 'Pokémon Red Version', year: 1996},
  'game--pokemon--2': {title: 'Pokémon Blue Version', year: 1996},
  'game--pokemon--3': {title: 'Pokémon Gold Version', year: 1999},
  'game--pokemon--4': {title: 'Pokémon Silver Version', year: 1999},
  'game--pokemon--5': {title: 'Pokémon Ruby Version', year: 2002},
  'game--pokemon--6': {title: 'Pokémon Sapphire Version', year: 2002},
  // IGDB classifies the original 1988 NES release as a port and also has an
  // unrelated 1998 main-game record with the same name.
  'game--super-mario--2': {title: 'Super Mario Bros. 2', year: 1988, igdbId: 1067, allowedType: 'port'},
  'game--minecraft--1': {title: 'Minecraft: Java Edition', year: 2011, igdbId: 121},
  'game--fallout--1': {title: 'Fallout: A Post Nuclear Role Playing Game', year: 1997, igdbId: 13},
  'game--star-wars--2': {title: 'Star Wars: Knights of the Old Republic II - The Sith Lords', year: 2004, igdbId: 118},
  'game--toy-story--2': {title: 'Toy Story 2: Buzz Lightyear to the Rescue!', year: 1999, igdbId: 3619},
  'game--tomb-raider--3': {title: 'Tomb Raider III: Adventures of Lara Croft', year: 1998, igdbId: 1157},
  'game--monster-hunter--2': {title: 'Monster Hunter Freedom', year: 2005, igdbId: 2269, allowedType: 'expanded game'},
  'game--castlevania--3': {title: "Castlevania III: Dracula's Curse", year: 1990, igdbId: 1119, allowedType: 'port'},
  // IDs distinguish the intended console game from homonymous portable games,
  // unlicensed ports, remakes or later games with the same title.
  'game--call-of-duty--5': {title: 'Call of Duty: Warzone', year: 2020, igdbId: 131800},
  'game--middle-earth--2': {title: 'The Lord of the Rings: The Return of the King', year: 2003, igdbId: 2973},
  'game--sonic--1': {title: 'Sonic the Hedgehog', year: 1991, igdbId: 3192},
  'game--sonic--2': {title: 'Sonic the Hedgehog 2', year: 1992, igdbId: 4438},
  'game--final-fantasy--5': {title: 'Final Fantasy VII', year: 1997, igdbId: 393025},
  'game--tekken--2': {title: 'Tekken 2', year: 1995, igdbId: 1243},
  'game--toy-story--3': {title: 'Toy Story 3', year: 2010, igdbId: 287629},
  'game--toy-story--4': {title: 'Toy Story Mania!', year: 2009, igdbId: 5241},
  // IGDB dates this entry 1994 although the arcade game first appeared in 1993.
  'game--mortal-kombat--2': {title: 'Mortal Kombat II', year: 1994, igdbId: 1619},
  // Tetris has no commercial box for its original computer release; IGDB uses
  // a title-screen image and dates this particular record 1985.
  'game--tetris--1': {title: 'Tetris', year: 1985, igdbId: 130749},
  'game--toy-story--1': {title: "Disney's Toy Story", year: 1995, igdbId: 289027},
  // The US title of the PlayStation adaptation of Philosopher's Stone.
  'game--wizarding-world--1': {title: "Harry Potter and the Sorcerer's Stone", year: 2001, igdbId: 341},
};
export function queryOf(work) {
  if (work?.id && ALIASES[work.id]) return ALIASES[work.id];
  const suffix = String(work?.title ?? '').match(/\s*\((\d{4})\)\s*$/);
  return {title: suffix ? work.title.slice(0, suffix.index).trim() : String(work?.title ?? ''), year: Number.isInteger(work?.release_year) ? work.release_year : suffix ? Number(suffix[1]) : null};
}
export function chooseIgdbGame(work, rows) {
  const {title, year} = queryOf(work);
  // The query is capped at 50; a full page cannot establish uniqueness.
  if (!title || !Array.isArray(rows) || rows.length >= 50) return null;
  const matches = rows.filter(row => {
    const type = normaliseGameTitle(row?.game_type?.type);
    const image = row?.cover?.image_id;
    const candidateYear = Number.isFinite(row?.first_release_date) ? new Date(row.first_release_date * 1000).getUTCFullYear() : null;
    return Number.isInteger(row?.id) && normaliseGameTitle(row?.name) === normaliseGameTitle(title)
      && (!ALIASES[work?.id]?.igdbId || row.id === ALIASES[work.id].igdbId)
      && (ALIASES[work?.id]?.allowedType ? type === ALIASES[work.id].allowedType : ['main game', 'standalone expansion'].includes(type))
      && typeof image === 'string' && /^[a-zA-Z0-9_-]+$/.test(image)
      && (year === null || candidateYear === year);
  });
  return matches.length === 1 ? matches[0] : null;
}
