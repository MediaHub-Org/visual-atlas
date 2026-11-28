// Middle-earth years from The One Wiki to Rule Them All (lotr.fandom.com). Years are counted in ages; the app stores
// one continuous count so works sort across ages: First Age y -> y - 590, Second Age y -> y, Third Age y -> 3441 + y
// (the Second Age lasted 3441 years, the First 590). Only years the wiki links ([[TA 3019]], [[SA 1693]]) count.

export const AGES = [
  {label: 'F.A.', key: 'FA', from: -589, offset: -590},
  {label: 'S.A.', key: 'SA', from: 1, offset: 0},
  {label: 'T.A.', key: 'TA', from: 3442, offset: 3441},
];

/** "TA", 3019 -> 6460; an unknown age -> null. */
export function absoluteYear(age, year) {
  const entry = AGES.find(item => item.key === age.toUpperCase());
  return entry ? entry.offset + year : null;
}

/** The raw infobox `date` field, or null. */
export function extractDate(wikitext) {
  const match = /^\|\s*date\s*=([^\n]*)$/mi.exec(wikitext);
  return match ? match[1].replace(/<ref\b[^>]*\/>|<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '').trim() : null;
}

/** Absolute years linked in a text: "[[March 3]] - [[March 4|4]], [[TA 3019]]" -> [6460]. */
export function linkedAgeYears(text) {
  return [...(text ?? '').matchAll(/\[\[(FA|SA|TA) (\d{1,4})(?:\|[^\]]*)?\]\]/gi)]
    .map(match => absoluteYear(match[1], Number(match[2])))
    .filter(value => value !== null);
}

/** A year page title ("TA 2941") -> its absolute year, anything else -> null. */
export function titleYear(title) {
  const match = /^(FA|SA|TA) (\d{1,4})$/i.exec(title.trim());
  return match ? absoluteYear(match[1], Number(match[2])) : null;
}
