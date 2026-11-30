export type LocalizedTitleEntry = {es?: string; en?: string; expires?: string};

/** Only explicit, fresh provider translations; retain the catalogue title otherwise. */
export function localizedTitle(entry: LocalizedTitleEntry | undefined, language: 'en' | 'es', fallback: string, now = Date.now()): string {
  if (!entry?.expires || !(Date.parse(entry.expires) > now)) return fallback;
  const value = entry[language];
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}
