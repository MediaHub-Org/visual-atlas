type GroupWork = {id: string; title: string; year: number | null; memberships: {franchiseId: string; franchise: string}[]};

/** Group actual works by the selected work's franchise, without implying continuity. */
export function franchiseGroups<T extends GroupWork>(selected: GroupWork, works: T[]) {
  const unique = new Map(selected.memberships.map(membership => [membership.franchiseId, membership.franchise]));
  return [...unique].map(([id, name]) => ({
    id, name,
    works: works.filter(item => item.memberships.some(membership => membership.franchiseId === id))
      .sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || a.title.localeCompare(b.title)),
  })).filter(group => group.works.length > 0);
}
