// Jurassic Park Wiki "Timeline" page: year sections (===1993===, ===May 1997===) list events. A film is dated by
// the section that says its events happen ("Events of {{film|2}} begin", "The events of {{film|7}} occur"),
// referring to it as {{film|N}} or by a link to its page. A film the page never says that of can be dated by an
// editorial clue instead (see jurassic-pages.mjs); nothing else is guessed.

/** Sections of the page as {heading, year, text}; `year` is the first four-digit year of the heading, or null. */
export function sections(wikitext) {
  const out = [];
  let current = null;
  for (const line of wikitext.split('\n')) {
    const heading = line.match(/^(={2,4})\s*(.+?)\s*\1\s*$/);
    if (heading) {
      current = {heading: heading[2], year: Number(heading[2].match(/\b(\d{4})\b/)?.[1] ?? NaN) || null, text: ''};
      out.push(current);
      continue;
    }
    if (current) current.text += `${line}\n`;
  }
  return out;
}

/** Years of the sections that say "events of" this film (by {{film|N}} or a link to `page`), in page order. */
export function eventYears(list, {number, page}) {
  const refs = [`\\{\\{film\\|${number}\\}\\}`, `\\[\\[${page.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\|[^\\]]*)?\\]\\]`].join('|');
  const said = new RegExp(`events of (?:''+)?(?:${refs})`, 'i');
  return list.filter(section => section.year !== null && said.test(section.text)).map(section => section.year);
}
