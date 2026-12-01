/** Apply an explicit minimum only to the listed candidate universes.
 * Count distinct works across media; do not infer shared worlds from a studio.
 */
export function holdSmallUniverses<T extends {id: string}, M extends {work_id: string; franchise_id: string}>(works: T[], memberships: M[], franchiseIds: string[], minimum = 5) {
  const present = new Set(works.map(work => work.id));
  const held = new Set(franchiseIds.filter(id => new Set(memberships.filter(row => row.franchise_id === id && present.has(row.work_id)).map(row => row.work_id)).size < minimum));
  if (!held.size) return {works, memberships};
  const visibleMemberships = memberships.filter(row => !held.has(row.franchise_id));
  const keep = new Set(visibleMemberships.map(row => row.work_id));
  const heldOnly = new Set(memberships.filter(row => held.has(row.franchise_id)).map(row => row.work_id));
  return {works: works.filter(work => !heldOnly.has(work.id) || keep.has(work.id)), memberships: visibleMemberships};
}
