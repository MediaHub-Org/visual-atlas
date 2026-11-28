// Strict reading of the DC Extended Universe Wiki's event timeline (its year and decade pages).
// Each event line may carry {{Media button|CODE}} naming the film it comes from. A film's in-world year is the
// year holding the most of its tagged events; a tie, or no tagged event at all, dates nothing.

/** The year and decade page titles linked from Template:TimelineNavigation (alternate timelines excluded). */
export function navigationPages(templateText) {
  const titles = [...templateText.matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)].map(match => match[1].trim());
  return [...new Set(titles.filter(title => title !== 'Timeline' && !title.startsWith('Timeline (') && !title.includes(':')))];
}

/**
 * Tagged events of one timeline page as {year, code}. A page titled with a year ("2013") dates every event
 * on it; a decade or century page dates events by its `==1918==` (or `==3000 BC==`) headings, and events
 * under "Undated events" or before any year heading are skipped.
 */
export function taggedEvents(title, wikitext) {
  const pageYear = /^\d{4}$/.test(title) ? Number(title) : null;
  let year = pageYear;
  const events = [];
  for (const line of wikitext.split('\n')) {
    const heading = line.match(/^==\s*(?:c\.\s*)?(\d{1,4})\s*(BC|B\.C\.)?\s*==\s*$/);
    if (heading && pageYear === null) { year = heading[2] ? -Number(heading[1]) : Number(heading[1]); continue; }
    if (/^==[^=]/.test(line) && pageYear === null) { year = null; continue; }
    if (year === null) continue;
    for (const match of line.matchAll(/\{\{Media button\|([^}|]+)\}\}/g)) events.push({year, code: match[1].trim()});
  }
  return events;
}

/**
 * The year with the most events tagged with any of `codes`, with the counts that decided it, or null when
 * no event is tagged or two years tie for the most.
 */
export function mainYear(events, codes) {
  const counts = new Map();
  for (const event of events) if (codes.includes(event.code)) counts.set(event.year, (counts.get(event.year) ?? 0) + 1);
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  if (ranked.length === 0 || (ranked.length > 1 && ranked[0][1] === ranked[1][1])) return null;
  const total = ranked.reduce((sum, [, count]) => sum + count, 0);
  return {year: ranked[0][0], count: ranked[0][1], total, others: ranked.slice(1, 4)};
}
