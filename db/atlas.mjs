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

/** Local standalone works and their provisional catalogue links. */
export async function catalogueRecords(db) {
  const works = (await db.query(`
    select w.seed_key as id, w.title, w.synopsis, w.format, w.setting, w.release_status,
           w.is_animation, w.is_anime, original.seed_key as remaster_of, w.remaster_kind
      from works w left join works original on original.id = w.remaster_of
     where w.seed_key is not null and w.review_status <> 'rejected'
       and w.format in ('film','short_film','motion_comic','series','comic_series','manga_series','graphic_novel','novel','story_collection','video_game')
     order by w.seed_key
  `)).rows;
  const franchises = (await db.query("select seed_key as id, name from franchises where seed_key is not null and review_status <> 'rejected' order by seed_key")).rows;
  const continuities = (await db.query("select seed_key as id, name from continuities where seed_key is not null and review_status <> 'rejected' order by seed_key")).rows;
  const memberships = (await db.query(`
    select w.seed_key as work_id, f.seed_key as franchise_id, c.seed_key as continuity_id
      from franchise_memberships fm
      join works w on w.id = fm.work_id and w.review_status <> 'rejected'
      join franchises f on f.id = fm.franchise_id and f.review_status <> 'rejected'
      left join continuity_memberships cm on cm.work_id = fm.work_id and cm.franchise_id = fm.franchise_id and cm.review_status <> 'rejected'
      left join continuities c on c.id = cm.continuity_id and c.review_status <> 'rejected'
     where fm.review_status <> 'rejected' and w.seed_key is not null and f.seed_key is not null
  `)).rows;
  const releases = (await db.query(`
    select w.seed_key as work_id, r.release_year as year, r.release_month as month, r.release_day as day,
           r.territory, r.release_kind as kind, s.title as source_title, s.url as source_url
      from releases r join works w on w.id = r.work_id
      left join sources s on s.id = r.source_id
     where w.seed_key is not null and w.review_status <> 'rejected'
     order by w.seed_key, r.release_year, r.release_month nulls first, r.release_day nulls first, r.id
  `)).rows;
  // Provider ids kept for a work. The 'seed' rows are the import's own JSON archive,
  // not an external identifier, so they are not exposed as an origin page.
  const externalIds = (await db.query(`
    select w.seed_key as work_id, m.provider, m.external_id
      from imported_metadata m join works w on w.id = m.work_id
     where w.seed_key is not null and w.review_status <> 'rejected' and m.provider <> 'seed'
     order by w.seed_key, m.provider, m.external_id
  `)).rows;
  return {works, franchises, continuities, memberships, releases, externalIds};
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
