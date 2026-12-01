/** Source-linked editorial story groupings; never infer a placement from release order. */
export function parseGameSequences(raw: unknown, works: {id: string; medium: string; memberships: {franchiseId: string; franchise: string}[]}[]) {
  const rows = raw && typeof raw === 'object' && Array.isArray((raw as {sequences?: unknown}).sequences) ? (raw as {sequences: unknown[]}).sequences : [];
  const byId = new Map(works.map(work => [work.id, work]));
  const used = new Set<string>();
  return rows.flatMap(value => {
    if (!value || typeof value !== 'object') return [];
    const row = value as Record<string, unknown>;
    if (typeof row.id !== 'string' || !row.id || used.has(row.id) || typeof row.franchiseId !== 'string' || typeof row.name !== 'string' || typeof row.sourceUrl !== 'string' || !/^https:\/\//.test(row.sourceUrl) || !Array.isArray(row.works) || row.works.length < 2) return [];
    if (row.works.some(id => typeof id !== 'string') || new Set(row.works).size !== row.works.length) return [];
    const members = row.works.map(id => byId.get(id as string));
    if (members.some(work => !work || work.medium !== 'game' || !work.memberships.some(m => m.franchiseId === row.franchiseId))) return [];
    used.add(row.id);
    const franchise = members[0]!.memberships.find(m => m.franchiseId === row.franchiseId)!.franchise;
    return [{id: row.id, franchiseId: row.franchiseId, franchise, continuityId: row.id, continuity: row.name, continuityEs: typeof row.nameEs === 'string' ? row.nameEs : undefined, name: row.name, basis: 'editorial_proposal', sourceUrl: row.sourceUrl, items: (row.works as string[]).map((workId, index) => ({workId, position: index + 1}))}];
  });
}
