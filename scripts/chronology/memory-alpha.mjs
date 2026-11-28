// Strict reading of Memory Alpha's infobox `date` field (films and episodes). Only years the field links
// ([[2285]], or a decade [[2270s]]) count; stardates and unlinked text are never converted into years.

const REF = /<ref\b[^>]*\/>|<ref\b[^>]*>[\s\S]*?<\/ref>/gi;

/** The raw `date` field of a page's infobox, or null when it has none. */
export function extractDate(wikitext) {
  const match = /^\|\s*date\s*=([^\n]*)$/m.exec(wikitext);
  return match ? match[1].replace(REF, '').trim() : null;
}

/**
 * The years a date field links: "8130.3–8141.6 ([[2285]])" -> {start: 2285, end: 2285, circa: false};
 * "([[2270s]])" -> {start: 2270, end: 2279, circa: true}; several links span from the first to the last.
 * No linked year -> null.
 */
export function linkedYears(raw) {
  const spans = [...(raw ?? '').matchAll(/\[\[(?:[^\]|]*\|)?(\d{4})(s?)\]\]/g)].map(match => {
    const year = Number(match[1]);
    return match[2] ? {start: year, end: year + 9, circa: true} : {start: year, end: year, circa: false};
  });
  if (spans.length === 0) return null;
  return {start: Math.min(...spans.map(span => span.start)), end: Math.max(...spans.map(span => span.end)), circa: spans.some(span => span.circa)};
}
