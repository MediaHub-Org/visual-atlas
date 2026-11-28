// Strict parsing of the Marvel Cinematic Universe Wiki's "Chronological Order/Viewing Timeline" table.
// Each table row names a film or episode and its in-world "Dates" cell. Nothing here guesses: a cell with no
// year ("Outside of Space-Time") parses to no period at all.

const LINK = /\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/;

/** [[a|b]] -> b, [[a]] -> a, HTML tags dropped, whitespace collapsed. */
export function plain(text) {
  return text
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The table rows as {page, label, dates, universe}: `page` is the link target of the name cell, `label` its
 * text, `dates` the raw wikitext of the Dates cell, `universe` the alternate Earth its date links to
 * ("1960s/Earth-828" -> "Earth-828"), or null on the main timeline. Rows without a linked name are skipped.
 */
export function parseRows(wikitext) {
  return wikitext.split(/\n\|-[^\n]*\n/).flatMap(chunk => {
    const cells = chunk.split('\n')
      .filter(line => line.startsWith('|') && !line.startsWith('|}') && !line.startsWith('|-'))
      .map(line => line.match(/<center>([\s\S]*?)<\/center>/)?.[1])
      .filter(cell => cell !== undefined);
    const link = cells[0]?.match(LINK);
    if (!link) return [];
    const dates = cells[1] ?? '';
    const universe = dates.match(/\[\[[^\]|]*\/(Earth-\d+)[^\]|]*(?:\||\]\])/)?.[1] ?? null;
    return [{page: link[1].trim(), label: plain(link[2] ?? link[1]), dates, universe}];
  });
}

/**
 * Years named in a Dates cell, in order: a four-digit number is a year (day numbers have one or two digits);
 * "1260 B.C." is -1260 and "965 A.D." is 965. There is no year zero, as on the Gregorian calendar.
 */
export function yearsIn(text) {
  const years = [];
  const pattern = /(\d{1,4})\s*(B\.C\.|BC|A\.D\.|AD)|\b(\d{4})\b/g;
  for (const match of plain(text).matchAll(pattern)) {
    if (match[1]) years.push(/^B/.test(match[2]) ? -Number(match[1]) : Number(match[1]));
    else years.push(Number(match[3]));
  }
  return years;
}

/**
 * One period from the rows of a work (one row for a film, every episode row for a series): earliest to
 * latest year named, labelled with the alternate Earth when every row is set on the same one. If any row
 * names no year ("Outside of Space-Time") the work is not dated at all: a span stitched from the few
 * dated episodes would misplace it.
 */
export function periodOf(rows) {
  const perRow = rows.map(row => yearsIn(row.dates));
  if (perRow.length === 0 || perRow.some(years => years.length === 0)) return {parsed: false, periods: []};
  const years = perRow.flat();
  const universes = new Set(rows.map(row => row.universe ?? null));
  const label = universes.size === 1 ? [...universes][0] : null;
  return {parsed: true, periods: [{label, start: Math.min(...years), end: Math.max(...years), qualifier: 'exact', primary: true}]};
}
