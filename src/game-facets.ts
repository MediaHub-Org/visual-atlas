/** Counts for each game facet with the other two selections applied. */
export function gameFacetCounts(works: {medium: string; platforms?: string[]; gameDevelopers?: string[]; gamePublishers?: string[]}[], selected: {platform: string; developer: string; publisher: string}) {
  const platforms = new Map<string, number>(), developers = new Map<string, number>(), publishers = new Map<string, number>();
  const add = (map: Map<string, number>, values: string[]) => { for (const value of new Set(values)) map.set(value, (map.get(value) ?? 0) + 1); };
  for (const work of works) {
    if (work.medium !== 'game') continue;
    const ps = work.platforms ?? [], ds = work.gameDevelopers ?? [], ss = work.gamePublishers ?? [];
    const platform = !selected.platform || ps.includes(selected.platform);
    const developer = !selected.developer || ds.includes(selected.developer);
    const publisher = !selected.publisher || ss.includes(selected.publisher);
    if (developer && publisher) add(platforms, ps);
    if (platform && publisher) add(developers, ds);
    if (platform && developer) add(publishers, ss);
  }
  const sorted = (map: Map<string, number>) => [...map].map(([name, count]) => ({name, count})).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return {platforms: sorted(platforms), developers: sorted(developers), publishers: sorted(publishers)};
}
