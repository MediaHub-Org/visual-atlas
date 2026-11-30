/** A remaster uses the original work's cover; never trust an automatically matched re-release cover. */
export function posterId(work: {id: string; remasterOf?: string}, ids: Set<string>): string | null {
  const id = work.remasterOf ?? work.id;
  return ids.has(id) ? id : null;
}
