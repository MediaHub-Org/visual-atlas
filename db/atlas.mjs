// Only reviewed work fields are promoted into the local UI. Seed payloads and
// relationships remain separate until they have their own read models.
export async function reviewedWorks(db) {
  const {rows} = await db.query(`
    select seed_key as id, title, synopsis, format, setting, release_status,
           is_animation, is_anime
      from works
     where review_status = 'reviewed' and seed_key is not null
     order by seed_key
  `);
  return rows;
}
