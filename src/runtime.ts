export type RuntimeEntry = {minutes?: number; expires?: string};

/** Imported durations are usable only while fresh and expressed as whole minutes. */
export function runtimeMinutes(entry: RuntimeEntry | undefined, now = Date.now()): number | undefined {
  if (!entry || !entry.expires || !(Date.parse(entry.expires) > now)) return undefined;
  return Number.isInteger(entry.minutes) && entry.minutes! > 0 && entry.minutes! <= 1440 ? entry.minutes : undefined;
}

export function formatRuntime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours ? `${hours} h${remainder ? ` ${remainder} min` : ''}` : `${remainder} min`;
}
