const norm = value => String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
const authorKey = value => norm(value).replace(/\s/g, '');

/** A unique work with exact title and author; a full result page is ambiguous. */
export function chooseBook(title, author, docs, preferredWork = null) {
  if (!title || !author || !Array.isArray(docs) || (docs.length >= 50 && !preferredWork)) return null;
  const found = docs.filter(row => typeof row?.key === 'string' && /^\/works\/OL\d+W$/.test(row.key) && (!preferredWork || row.key === preferredWork)
    && norm(row.title) === norm(title) && Array.isArray(row.author_name)
    && row.author_name.some(name => authorKey(name) === authorKey(author))
    && Number.isInteger(row.cover_i) && row.cover_i > 0);
  return found.length === 1 ? found[0] : null;
}
