// Only reviewed work fields are promoted into the local UI. Seed payloads and
// relationships remain separate until they have their own read models.
export async function reviewedWorks(db) {
  const {rows} = await db.query(`
    select seed_key as id, title, synopsis
      from works
     where review_status = 'reviewed' and seed_key is not null
     order by seed_key
  `);
  return rows;
}

/** A bounded, searchable queue; status remains provisional until a person reviews it. */
export async function pendingWorks(db, search = '', offset = 0) {
  const where = "review_status = 'needs_review' and seed_key is not null and position(lower($1) in lower(title)) > 0";
  const total = (await db.query(`select count(*)::int as count from works where ${where}`, [search])).rows[0].count;
  const {rows} = await db.query(`select seed_key as id, title, format from works where ${where} order by lower(title), seed_key limit 25 offset $2`, [search, offset]);
  return {works: rows, total, offset};
}

/** Local editorial record for one seed work; no review state is changed. */
export async function workReview(db, id) {
  const {rows} = await db.query(`
    select seed_key as id, title, synopsis, review_status,
           reviewed_at::text as reviewed_at, reviewed_by, editorial_source_url, editorial_revision
      from works where seed_key = $1
  `, [id]);
  return rows[0] ?? null;
}

/** Save exactly the fields exposed by the local editor, with optimistic locking. */
export async function saveWorkReview(db, id, input) {
  if (!input || typeof input.title !== 'string' || !input.title.trim() || input.title.length > 500 ||
      typeof input.synopsis !== 'string' || input.synopsis.length > 10000 ||
      !Number.isInteger(input.revision) || input.revision < 0 ||
      !['needs_review', 'reviewed'].includes(input.status) || typeof input.source !== 'string' || input.source.length > 2000) {
    throw new Error('Invalid editorial fields');
  }
  const source = input.source.trim();
  if (source) {
    try { if (new URL(source).protocol !== 'https:') throw new Error(); }
    catch { throw new Error('The source must be an HTTPS URL'); }
  }
  if (input.status === 'reviewed' && !source) throw new Error('A source URL is required for review');
  const {rows} = await db.query(`
    update works set title = $1, synopsis = $2, review_status = $3,
      editorial_source_url = $4, editorial_override = true,
      reviewed_at = case when $3 = 'reviewed' then current_date else null end,
      reviewed_by = null, editorial_revision = editorial_revision + 1
    where seed_key = $5 and editorial_revision = $6
    returning seed_key
  `, [input.title.trim(), input.synopsis.trim() || null, input.status, source || null, id, input.revision]);
  return rows.length > 0;
}
