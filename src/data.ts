import type { Calendar, Period, Qualifier } from './chronology';
import { parseFamilies, type Family } from './families';
import { BASE, DEV } from './base';
import { catalogueFranchises, creatorsOf, franchiseWorkIds, mediumOfFormat, mergeTextSeed, textMetadataFor, type Adaptation, type Medium } from './medium';
import {runtimeMinutes, type RuntimeEntry} from './runtime';
import type {LocalizedTitleEntry} from './localized-title';
import {parseGameSequences} from './game-sequences';
import {holdSmallUniverses} from './catalogue-policy';
import {originKind, originLinks, type OriginLink, type PublicSourcePage} from './source-link';

export type Person = { id: number; name: string };
export type Credits = {
  tmdbId: number;
  kind: 'movie' | 'tv';
  directors: Person[];
  /** Writers of a film, or the creators of a series (job "Creator"). */
  writers: (Person & { job: string })[];
  cast: (Person & { character: string | null })[];
};

/** In-world dates of a work, imported from Wookieepedia (public/data/chronology). */
export type InWorld = {
  calendarId: string;
  page: string;
  url: string;
  revision: number | null;
  licence: string;
  periods: Period[];
};

export type Membership = { franchiseId: string; franchise: string; continuity: string };
export type DatabaseRelease = {work_id: string; year: number; month: number | null; day: number | null; territory: string | null; kind: string | null; source_title: string | null; source_url: string | null};
export type Work = {
  id: string;
  title: string;
  /** Available locally from the database, outside the static catalogue. */
  databaseOnly?: boolean;
  databaseReleases?: DatabaseRelease[];
  /** The seed title remains available to search if a localized title is displayed. */
  sourceTitle?: string;
  localizedTitle?: LocalizedTitleEntry;
  year: number | null;
  /** True when the year came from imported TMDB metadata, not the curated seed. */
  yearImported?: boolean;
  yearImportedGame?: boolean;
  yearFromDatabase?: boolean;
  releaseNote?: {en?: string; es?: string};
  /** Approximate duration of this film, from the local TMDB cache, while fresh. */
  runtime?: number;
  /** A sourced end year for this particular run, where available. */
  finish?: {year: number; source: string};
  format: 'Film' | 'Series' | 'Short film' | 'Motion comic' | 'Comic' | 'Manga' | 'Graphic novel' | 'Novel' | 'Story collection' | 'Video game';
  /** Derived from the format: video (films, series) or text (comics, manga). */
  medium: Medium;
  /** Adaptation links to or from this work (both directions). */
  links: number;
  memberships: Membership[];
  anime: boolean;
  /** Western or other non-anime animation. */
  cartoon: boolean;
  animated: boolean;
  creators: string;
  /** Original publisher of a comic or manga (a seed claim, needs_review); absent on films and series. */
  publisher?: string;
  developer?: string;
  gameDevelopers?: string[];
  platforms?: string[];
  gamePublishers?: string[];
  gameMetadataImported?: boolean;
  gameKind?: 'expansion';
  editorialSource?: string;
  /** Where the story is set; 'unknown' until the owner classifies it. */
  setting: 'earth' | 'earth_fantasy' | 'fictional_world' | 'unknown';
  /** Announced and not released yet (the year, when there is one, is the announced window). */
  announced: boolean;
  /** Id of the film or series this work re-releases; absent on every other work. */
  remasterOf?: string;
  remasterKind?: '3d' | 'restoration' | 'special_edition';
  /** In-world dates; absent when the chronology file has none for this work. */
  inWorld?: InWorld;
  /** Imported from TMDB, absent until `scripts/fetch-credits.mjs` has run or once expired. */
  credits?: Credits;
  /** Public pages this catalogue can prove (provider ids, source rows, poster page). */
  originLinks?: OriginLink[];
  description: string;
  color: string;
};
export type Company = {
  id: string;
  name: string;
  parentId: string | null;
  childIds: string[];
  franchiseIds: string[];
  subtreeFranchiseIds: string[];
  /** Every work under this company and its children: films and series by franchise, comics and manga by publisher. */
  subtreeWorkIds: string[];
  depth: number;
};
export type Franchise = { id: string; name: string; companyIds: string[]; workIds: string[] };
export type EditorialTag = { id: string; name: string; rationale: string };

export type Dataset = {
  works: Work[];
  worksById: Map<string, Work>;
  /** Imported people (TMDB id -> name) for the person filter and search. */
  people: Map<number, string>;
  /** In-world calendars by id (`franchise` is the franchise name), and where their dates come from. */
  calendars: Map<string, Calendar & { franchise: string }>;
  /** Owner-approved groups of franchises sharing one world (public/data/universe_families.json). */
  families: Family[];
  /** Links between a text work and a video work (public/data/media_text_seed.json). */
  adaptations: Adaptation[];
  /** Sources of the local text-metadata cache actually used, for the footer credit. */
  textSources: ('anilist' | 'comicvine')[];
  /** Where each calendar's dates come from (one fan wiki per calendar). */
  chronologySources: { name: string; licence: string; licenceUrl: string; calendarId: string; editorial: boolean }[];
  franchises: Franchise[];
  companies: Map<string, Company>;
  roots: string[];
  sequences: {
    id: string;
    franchiseId: string;
    franchise: string;
    continuityId: string;
    continuity: string;
    continuityEs?: string;
    name: string;
    basis: string;
    sourceUrl?: string;
    items: { workId: string; position: number }[];
  }[];
  tags: EditorialTag[];
  workTags: Map<string, string[]>;
  /** Original publishers of comics and manga (the Read catalogue's companies), largest first. */
  publishers: { id: string; name: string; workIds: string[] }[];
  stats: { films: number; series: number; textWorks: number; franchises: number; companies: number };
};

type SeedWork = {
  id: string;
  title: string;
  databaseOnly?: boolean;
  databaseReleases?: DatabaseRelease[];
  yearFromDatabase?: boolean;
  format: string;
  release_year: number | null;
  synopsis: string | null;
  animation_classification: string | null;
  /** 'announced' for a work with no release yet; absent means released. */
  release_status?: string;
  /** Film or series this work re-releases (3D, restoration, special edition); never set on comics or manga. */
  remaster_of?: string;
  remaster_kind?: string;
  /** Curated people of a comic or manga; they win over the imported ones. */
  creators?: unknown;
  developer?: string;
  work_kind?: string;
  platforms?: unknown;
  source_url?: string;
  release_note?: {en?: unknown; es?: unknown};
  /** 'earth', 'earth_fantasy' or 'fictional_world'; absent means not classified yet. */
  setting?: string;
  /** Source rows supporting this work (ids into the seed's `sources`). */
  source_ids?: string[];
  /** Provider -> id, when one was captured; never guessed from the title. */
  external_ids?: Record<string, unknown>;
};
type SeedSource = {id: string; title: string; url?: string | null};
type Seed = {
  works: SeedWork[];
  sources?: SeedSource[];
  franchises: { id: string; name: string }[];
  continuities: { id: string; name: string }[];
  memberships: { work_id: string; franchise_id: string; continuity_id: string | null }[];
  companies: { id: string; name: string }[];
  company_relationship_claims: { subject_company_id: string; object_company_id: string; relationship_type: string }[];
  franchise_company_associations: { franchise_id: string; company_id: string }[];
  sequences: { id: string; franchise_id: string; continuity_id: string; name: string; sequence_type: string; ordering_basis: string }[];
  sequence_items: { sequence_id: string; work_id: string; position: number }[];
  tags: { id: string; name: string; selection_rationale: string | null }[];
  work_tags: { work_id: string; tag_id: string }[];
  /** A comic or manga's original publisher (role 'original_publisher'); empty in the video seed. */
  work_company_credits?: { work_id: string; company_id: string; role: string }[];
};

const COLORS = ['#94674f', '#4b6877', '#a28255', '#707856', '#687481', '#566653', '#706479', '#a36b59'];

type ImportedCreditsEntry = Partial<Credits> & {expires?: string};
type ImportedCredits = {entries?: Record<string, ImportedCreditsEntry>};

type ImportedMetadata = {
  entries?: Record<string, {year?: number; date?: string; title?: string; origin?: string; expires?: string}>;
};
type ImportedRuntimes = {entries?: Record<string, RuntimeEntry>};
type ImportedTitles = {entries?: Record<string, LocalizedTitleEntry>};
type ImportedGameMetadata = {entries?: Record<string, {year?: number | null; platforms?: unknown; developers?: unknown; publishers?: unknown; expires?: string}>};
/** Public origin pages for numeric provider ids (public/data/source_pages.json). */
type ImportedSourcePages = {entries?: Record<string, PublicSourcePage>};
export type ReviewedWork = {id: string; title: string; synopsis: string | null};
export type DatabaseCatalogue = {
  works: {id: string; title: string; synopsis: string | null; format: string; setting: string; release_status: string; is_animation: boolean; is_anime: boolean; remaster_of: string | null; remaster_kind: string | null}[];
  franchises: Seed['franchises']; continuities: Seed['continuities']; memberships: Seed['memberships']; releases?: DatabaseRelease[];
  /** Provider rows kept verbatim in imported_metadata (never used as curated facts). */
  externalIds?: {work_id: string; provider: string; external_id: string}[];
};

async function loadLocalCatalogue(): Promise<{works: ReviewedWork[]; catalogue?: DatabaseCatalogue}> {
  if (!DEV) return {works: []};
  const response = await fetch(`${BASE}api/atlas/reviewed-works`);
  if (!response.ok) throw new Error('Unable to load reviewed local database records.');
  const result = await response.json() as {works?: ReviewedWork[]; catalogue?: DatabaseCatalogue};
  if (!Array.isArray(result.works)) throw new Error('Invalid local database response.');
  return {works: result.works, catalogue: result.catalogue};
}

/**
 * The local TMDB years cache, or null. It is optional (ignored by Git, stripped
 * from builds), and a missing file comes back from the dev server as HTML, so
 * anything that is not JSON simply means "no imported years".
 */
async function loadLocalJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url);
    if (!response.ok || !response.headers.get('content-type')?.includes('json')) return null;
    return await response.json() as T;
  } catch {
    return null;
  }
}

const loadImportedMetadata = () => DEV ? loadLocalJson<ImportedMetadata>(`${BASE}data/tmdb_metadata.json`) : Promise.resolve(null);
const loadImportedCredits = () => DEV ? loadLocalJson<ImportedCredits>(`${BASE}data/tmdb_credits.json`) : Promise.resolve(null);

/** The shape of public/data/chronology/<franchise>.json (see scripts/fetch-wookieepedia-dates.mjs). */
export type ChronologyFile = {
  source?: { name?: string; licence?: string; licence_url?: string; method?: string };
  calendar?: { id?: string; name?: string; franchise?: string; anchor_event?: string; era_before?: string; era_after?: string; ages?: unknown };
  entries?: Record<string, { parsed?: boolean; page?: string; url?: string; revision?: number | null; periods?: unknown }>;
};

const CHRONOLOGY_FILES = ['star-wars', 'mcu', 'dceu', 'star-trek', 'harry-potter', 'middle-earth', 'jurassic', 'pixar'];
const QUALIFIERS: Qualifier[] = ['exact', 'circa', 'open_after', 'days_before'];

async function loadChronology(): Promise<ChronologyFile[]> {
  const files = await Promise.all(CHRONOLOGY_FILES.map(name => loadLocalJson<ChronologyFile>(`${BASE}data/chronology/${name}.json`)));
  return files.filter((file): file is ChronologyFile => file !== null && typeof file === 'object');
}

const isHttps = (value: unknown): value is string => typeof value === 'string' && /^https:\/\//.test(value);

/** A period the file claims, or null when it is malformed (a bad row never reaches the UI). */
function validPeriod(raw: unknown): Period | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const number = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
  const start = number(row.start);
  const end = number(row.end);
  if (start === null || !Number.isInteger(start) || (end !== null && (!Number.isInteger(end) || end < start))) return null;
  if (!QUALIFIERS.includes(row.qualifier as Qualifier)) return null;
  return {
    label: typeof row.label === 'string' ? row.label : null,
    start,
    end,
    qualifier: row.qualifier as Qualifier,
    primary: row.primary === true,
  };
}

export async function loadAtlas(url = `${BASE}data/media_atlas_seed.json`): Promise<Dataset> {
  const [seedResponse, metadata, credits, chronology, familiesFile, textSeed, textCache, runtimes, titles, gamesSeed, novelsSeed, gameMetadata, gameSequences, sourcePages, local] = await Promise.all([fetch(url), loadImportedMetadata(), loadImportedCredits(), loadChronology(), loadLocalJson<unknown>(`${BASE}data/universe_families.json`), loadLocalJson<unknown>(`${BASE}data/media_text_seed.json`), (DEV ? loadLocalJson<unknown>(`${BASE}data/text_metadata.json`) : Promise.resolve(null)), (DEV ? loadLocalJson<ImportedRuntimes>(`${BASE}data/tmdb_runtimes.json`) : Promise.resolve(null)), (DEV ? loadLocalJson<ImportedTitles>(`${BASE}data/tmdb_titles.json`) : Promise.resolve(null)), loadLocalJson<unknown>(`${BASE}data/media_games_seed.json`), loadLocalJson<unknown>(`${BASE}data/media_novels_seed.json`), loadLocalJson<ImportedGameMetadata>(`${BASE}data/${DEV ? 'igdb_game_metadata.json' : 'game_metadata_public.json'}`), loadLocalJson<unknown>(`${BASE}data/game_sequences.json`), loadLocalJson<ImportedSourcePages>(`${BASE}data/source_pages.json`), loadLocalCatalogue()]);
  if (!seedResponse.ok) throw new Error(`Unable to load the atlas dataset (${seedResponse.status}).`);
  return buildDataset(await seedResponse.json() as Seed, metadata, credits, chronology, parseFamilies(familiesFile), textSeed, textCache, runtimes, titles, gamesSeed, novelsSeed, gameMetadata, gameSequences, local.works, local.catalogue, sourcePages);
}

/** Credits past their cache limit are not shown; fetch-credits.mjs re-fetches them. */
function freshCredits(entry?: ImportedCreditsEntry): Credits | undefined {
  if (!entry?.expires || !(Date.parse(entry.expires) > Date.now())) return undefined;
  if (typeof entry.tmdbId !== 'number' || !Array.isArray(entry.cast)) return undefined;
  return {
    tmdbId: entry.tmdbId,
    kind: entry.kind === 'tv' ? 'tv' : 'movie',
    directors: entry.directors ?? [],
    writers: entry.writers ?? [],
    cast: entry.cast,
  };
}

const FORMATS: Record<string, Work['format']> = { film: 'Film', short_film: 'Short film', motion_comic: 'Motion comic', comic_series: 'Comic', manga_series: 'Manga', graphic_novel: 'Graphic novel', novel: 'Novel', story_collection: 'Story collection', video_game: 'Video game' };

export function buildDataset(videoSeed: Seed, metadata?: ImportedMetadata | null, credits?: ImportedCredits | null, chronology: ChronologyFile[] = [], families: Family[] = [], textSeed?: unknown, textCache?: unknown, runtimes?: ImportedRuntimes | null, titles?: ImportedTitles | null, gamesSeed?: unknown, novelsSeed?: unknown, gameMetadata?: ImportedGameMetadata | null, gameSequences?: unknown, reviewed: ReviewedWork[] = [], database?: DatabaseCatalogue, sourcePages?: ImportedSourcePages | null): Dataset {
  // Comics and manga ride in the same arrays; with no (or a malformed) text seed this is the video seed itself.
  const text = mergeTextSeed(videoSeed, textSeed);
  const novels = mergeTextSeed(text.seed, novelsSeed);
  const supplementalVideo = mergeTextSeed(novels.seed, gamesSeed, 'video');
  const games = mergeTextSeed(supplementalVideo.seed, gamesSeed, 'game');
  const corrections = new Map(reviewed.map(work => [work.id, work]));
  const existing = new Set(games.seed.works.map(work => work.id));
  const releasesByWork = new Map<string, DatabaseRelease[]>();
  for (const release of database?.releases ?? []) {
    const list = releasesByWork.get(release.work_id) ?? [];
    list.push(release); releasesByWork.set(release.work_id, list);
  }
  const extraWorks: SeedWork[] = (database?.works ?? []).filter(work => !existing.has(work.id)).map(work => {
    const releases = releasesByWork.get(work.id) ?? [];
    return {
      id: work.id, title: work.title, synopsis: work.synopsis, format: work.format, setting: work.setting,
      release_status: work.release_status, release_year: null, databaseOnly: true, databaseReleases: releases,
      animation_classification: work.is_anime ? 'anime' : work.is_animation ? 'animation' : null,
      remaster_of: work.remaster_of ?? undefined, remaster_kind: work.remaster_of ? work.remaster_kind ?? undefined : undefined,
    };
  });
  const extraIds = new Set(extraWorks.map(work => work.id));
  const unique = <T extends {id: string}>(existingRows: T[], additions: T[]) => {
    const ids = new Set(existingRows.map(row => row.id));
    return [...existingRows, ...additions.filter(row => !ids.has(row.id))];
  };
  const combinedMemberships = [...games.seed.memberships, ...(database?.memberships ?? []).filter(row => extraIds.has(row.work_id))];
  // Apply the minimum to the specific candidates reviewed with the owner;
  // common creators do not merge Dark Souls with Elden Ring.
  const eligible = holdSmallUniverses([...games.seed.works, ...extraWorks], combinedMemberships, ['dota', 'elden-ring', 'last-of-us']);
  const seed = {...games.seed, franchises: unique(games.seed.franchises, database?.franchises ?? []),
    continuities: unique(games.seed.continuities, database?.continuities ?? []),
    memberships: eligible.memberships,
    works: eligible.works.map(work => {
      const row = corrections.get(work.id);
      const releases = releasesByWork.get(work.id) ?? [];
      const years = new Set(releases.map(release => release.year));
      const yearFromDatabase = !Number.isInteger(work.release_year) && years.size === 1;
      return {...work, ...(row ? {title: row.title, synopsis: row.synopsis} : {}), databaseReleases: releases,
        release_year: yearFromDatabase ? releases[0].year : work.release_year, yearFromDatabase};
    })};
  const adaptations = [...text.adaptations, ...novels.adaptations, ...games.adaptations];
  const franchiseNames = new Map(seed.franchises.map(f => [f.id, f.name]));

  const calendars = new Map<string, Calendar & { franchise: string }>();
  const chronologySources: Dataset['chronologySources'] = [];
  const inWorldByWork = new Map<string, InWorld>();
  for (const file of chronology) {
    const calendar = file.calendar;
    // era_after may be empty: a calendar of ordinary years prints them bare ("2012").
    if (!calendar?.id || !calendar.era_before || typeof calendar.era_after !== 'string') continue;
    calendars.set(calendar.id, {
      id: calendar.id,
      name: calendar.name ?? calendar.id,
      eraBefore: calendar.era_before,
      eraAfter: calendar.era_after,
      anchorEvent: calendar.anchor_event ?? '',
      ...(Array.isArray(calendar.ages) ? {ages: (calendar.ages as {label?: unknown; from?: unknown; offset?: unknown}[])
        .filter(age => typeof age.label === 'string' && Number.isInteger(age.from) && Number.isInteger(age.offset))
        .map(age => ({label: age.label as string, from: age.from as number, offset: age.offset as number}))} : {}),
      franchise: franchiseNames.get(calendar.franchise ?? '') ?? calendar.franchise ?? '',
    });
    if (file.source?.name && file.source.licence) {
      chronologySources.push({ name: file.source.name, licence: file.source.licence, licenceUrl: isHttps(file.source.licence_url) ? file.source.licence_url! : '', calendarId: calendar.id, editorial: file.source.method === 'editorial-map' });
    }
    for (const [workId, entry] of Object.entries(file.entries ?? {})) {
      if (!entry?.parsed || !Array.isArray(entry.periods) || typeof entry.page !== 'string' || typeof entry.url !== 'string') continue;
      const periods = entry.periods.map(validPeriod).filter((period): period is Period => period !== null);
      // Exactly one primary period, and only web links: a malformed entry never reaches the UI.
      if (periods.length === 0 || periods.length !== entry.periods.length || periods.filter(period => period.primary).length !== 1) continue;
      if (!isHttps(entry.url)) continue;
      inWorldByWork.set(workId, {
        calendarId: calendar.id, page: entry.page, url: entry.url, revision: entry.revision ?? null,
        licence: file.source?.licence ?? '', periods,
      });
    }
  }
  const continuityNames = new Map(seed.continuities.map(c => [c.id, c.name]));

  const byWork = new Map<string, Membership[]>();
  for (const membership of seed.memberships) {
    const franchise = franchiseNames.get(membership.franchise_id);
    if (!franchise) continue;
    const list = byWork.get(membership.work_id) ?? [];
    const continuity = (membership.continuity_id && continuityNames.get(membership.continuity_id)) || 'Continuity not specified';
    if (!list.some(item => item.franchiseId === membership.franchise_id && item.continuity === continuity)) {
      list.push({ franchiseId: membership.franchise_id, franchise, continuity });
    }
    byWork.set(membership.work_id, list);
  }

  const textSources = new Set<'anilist' | 'comicvine'>();
  const linkCount = new Map<string, number>();
  for (const link of adaptations) {
    linkCount.set(link.sourceId, (linkCount.get(link.sourceId) ?? 0) + 1);
    linkCount.set(link.adaptedId, (linkCount.get(link.adaptedId) ?? 0) + 1);
  }
  const companyName = new Map(seed.companies.map(company => [company.id, company.name]));
  const publisherOf = new Map((seed.work_company_credits ?? [])
    .filter(credit => credit.role === 'original_publisher' && companyName.has(credit.company_id))
    .map(credit => [credit.work_id, credit.company_id]));
  // Origin pages: only rows whose URL is already in the catalogue, and provider ids
  // imported verbatim. A title never becomes a URL.
  const sourceById = new Map((seed.sources ?? [])
    .filter(source => typeof source?.id === 'string' && typeof source.title === 'string')
    .map(source => [source.id, source]));
  const externalByWork = new Map<string, Record<string, string>>();
  for (const row of database?.externalIds ?? []) {
    if (typeof row?.work_id !== 'string' || typeof row.provider !== 'string' || typeof row.external_id !== 'string') continue;
    const ids = externalByWork.get(row.work_id) ?? {};
    if (!(row.provider in ids)) ids[row.provider] = row.external_id;
    externalByWork.set(row.work_id, ids);
  }
  const works: Work[] = seed.works.map((work, index) => {
    const seedYear = Number.isInteger(work.release_year) ? work.release_year : null;
    const conflictingDatabaseYears = (work.databaseReleases?.length ?? 0) > 0 && seedYear === null;
    const imported = metadata?.entries?.[work.id];
    const importedYear = imported?.year;
    // TMDB data past its cache limit is not shown; fetch-metadata.mjs re-fetches it.
    const fresh = Boolean(imported?.expires) && Date.parse(imported!.expires!) > Date.now();
    // Comics and manga: year and creators from the local AniList / Comic Vine cache, never over a seed value.
    const text = mediumOfFormat(work.format) === 'text' ? textMetadataFor(textCache, work.id) : null;
    const gameEntry = work.format === 'video_game' ? gameMetadata?.entries?.[work.id] : undefined;
    const gameFresh = !!gameEntry?.expires && Date.parse(gameEntry.expires) > Date.now();
    const strings = (value: unknown) => Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).map(item => item.trim()))] : [];
    const importedGameYear = gameFresh && Number.isInteger(gameEntry?.year) && gameEntry!.year! >= 1950 && gameEntry!.year! <= new Date().getUTCFullYear() ? gameEntry!.year! : null;
    const gameYear = seedYear === null && !conflictingDatabaseYears ? importedGameYear : null;
    const gameDevelopers = gameFresh ? strings(gameEntry?.developers) : [];
    const gamePlatforms = gameFresh ? strings(gameEntry?.platforms) : [];
    const gamePublishers = gameFresh ? strings(gameEntry?.publishers) : [];
    if (text?.source === 'anilist' || text?.source === 'comicvine') textSources.add(text.source);
    const textYear = seedYear === null && !conflictingDatabaseYears ? text?.year ?? null : null;
    const useImported = seedYear === null && !conflictingDatabaseYears && fresh && Number.isInteger(importedYear) && importedYear! > 1800 && importedYear! < 2200;
    return {
      id: work.id,
      title: work.title,
      databaseOnly: work.databaseOnly,
      databaseReleases: work.databaseReleases,
      localizedTitle: !work.remaster_of && !corrections.has(work.id) ? titles?.entries?.[work.id] : undefined,
      year: gameYear ?? (useImported ? importedYear! : (textYear ?? seedYear)),
      yearImported: useImported || textYear !== null || gameYear !== null || undefined,
      yearImportedGame: gameYear !== null || undefined,
      yearFromDatabase: work.yearFromDatabase || undefined,
      releaseNote: work.release_note && typeof work.release_note === 'object' ? {en: typeof work.release_note.en === 'string' ? work.release_note.en : undefined, es: typeof work.release_note.es === 'string' ? work.release_note.es : undefined} : undefined,
      runtime: (work.format === 'film' || work.format === 'short_film') && !work.remaster_of ? runtimeMinutes(runtimes?.entries?.[work.id]) : undefined,
      finish: work.id === 'text--dragon-ball-manga' ? {year: 1995, source: 'https://en.dragon-ball-official.com/news/01_962.html'} : undefined,
      format: FORMATS[work.format] ?? 'Series',
      medium: mediumOfFormat(work.format),
      links: linkCount.get(work.id) ?? 0,
      memberships: byWork.get(work.id) ?? [],
      anime: work.animation_classification === 'anime',
      cartoon: work.animation_classification === 'animation',
      animated: work.animation_classification === 'anime' || work.animation_classification === 'animation',
      creators: (() => {
        const people = mediumOfFormat(work.format) === 'text' ? creatorsOf(work.creators, text?.creators ?? []) : [];
        return people.length ? people.map(entry => entry.role ? `${entry.name} (${entry.role})` : entry.name).join(', ') : 'Not supplied in seed';
      })(),
      publisher: companyName.get(publisherOf.get(work.id) ?? ''),
      developer: typeof work.developer === 'string' ? work.developer : gameDevelopers.length ? gameDevelopers.join(', ') : undefined,
      gameDevelopers: gameDevelopers.length ? gameDevelopers : typeof work.developer === 'string' ? [work.developer] : [],
      platforms: gamePlatforms.length ? gamePlatforms : strings(work.platforms),
      gamePublishers: gamePublishers.length ? gamePublishers : undefined,
      gameMetadataImported: gameFresh || undefined,
      gameKind: work.format === 'video_game' && work.work_kind === 'expansion' ? 'expansion' : undefined,
      editorialSource: isHttps(work.source_url) ? work.source_url : undefined,
      setting: work.setting === 'earth' || work.setting === 'earth_fantasy' || work.setting === 'fictional_world' ? work.setting : 'unknown',
      announced: work.release_status === 'announced',
      remasterOf: work.remaster_of,
      remasterKind: work.remaster_kind === '3d' || work.remaster_kind === 'restoration' || work.remaster_kind === 'special_edition' ? work.remaster_kind : undefined,
      // A remaster without credits of its own shows those of the film or series it re-releases.
      credits: freshCredits(credits?.entries?.[work.id]) ?? (work.remaster_of ? freshCredits(credits?.entries?.[work.remaster_of]) : undefined),
      inWorld: inWorldByWork.get(work.id),
      originLinks: originLinks({
        externalIds: {...(work.external_ids ?? {}), ...(externalByWork.get(work.id) ?? {})},
        kind: originKind(work.format),
        sourceUrl: work.source_url,
        sources: (work.source_ids ?? []).map(id => sourceById.get(id)).filter((source): source is SeedSource => Boolean(source)),
        sourcePage: sourcePages?.entries?.[work.id],
      }),
      description: work.synopsis ?? 'Synopsis not supplied in seed.',
      color: COLORS[index % COLORS.length],
    };
  });
  const worksById = new Map(works.map(work => [work.id, work]));

  const franchises: Franchise[] = seed.franchises.map(franchise => ({
    id: franchise.id,
    name: franchise.name,
    companyIds: seed.franchise_company_associations.filter(a => a.franchise_id === franchise.id).map(a => a.company_id),
    // Video works only: a franchise's count in the video catalogue must not change when text works are present.
    workIds: franchiseWorkIds(franchise.id, seed.memberships, new Map(works.map(work => [work.id, work.medium])), 'video'),
  }));

  const parentOf = new Map<string, string>();
  for (const claim of seed.company_relationship_claims) {
    if (claim.relationship_type === 'parent_company_claim' && !parentOf.has(claim.object_company_id)) {
      parentOf.set(claim.object_company_id, claim.subject_company_id);
    }
  }

  // Only companies that reach a franchise or publish a work are part of the browsing tree.
  const companyNames = new Map(seed.companies.map(c => [c.id, c.name]));
  // Direct works: video works of the company's franchises (a franchise link never claims a comic: Sony makes
  // Spider-Man films, Marvel Comics publishes the comic), and the text works it publishes.
  const directWorks = new Map<string, Set<string>>();
  const addWork = (companyId: string, workId: string) => {
    const set = directWorks.get(companyId) ?? new Set<string>();
    set.add(workId);
    directWorks.set(companyId, set);
  };
  for (const franchise of franchises) for (const companyId of franchise.companyIds) for (const workId of franchise.workIds) addWork(companyId, workId);
  for (const [workId, companyId] of publisherOf) addWork(companyId, workId);
  const directFranchises = new Map<string, string[]>();
  for (const franchise of franchises) {
    for (const companyId of franchise.companyIds) {
      const list = directFranchises.get(companyId) ?? [];
      list.push(franchise.id);
      directFranchises.set(companyId, list);
    }
  }
  const needed = new Set<string>();
  for (const companyId of new Set([...directFranchises.keys(), ...directWorks.keys()])) {
    let current: string | undefined = companyId;
    const guard = new Set<string>();
    while (current && !guard.has(current)) {
      guard.add(current);
      needed.add(current);
      current = parentOf.get(current);
    }
  }

  const companies = new Map<string, Company>();
  for (const companyId of needed) {
    companies.set(companyId, {
      id: companyId,
      name: companyNames.get(companyId) ?? companyId,
      parentId: parentOf.get(companyId) ?? null,
      childIds: [],
      franchiseIds: directFranchises.get(companyId) ?? [],
      subtreeFranchiseIds: [],
      subtreeWorkIds: [],
      depth: 0,
    });
  }
  for (const company of companies.values()) {
    if (company.parentId && companies.has(company.parentId)) companies.get(company.parentId)!.childIds.push(company.id);
  }
  for (const company of companies.values()) {
    company.childIds.sort((a, b) => {
      const left = companies.get(a)!, right = companies.get(b)!;
      return right.franchiseIds.length - left.franchiseIds.length || left.name.localeCompare(right.name);
    });
  }
  const collect = (id: string, seen = new Set<string>()): string[] => {
    const company = companies.get(id);
    if (!company || seen.has(id)) return [];
    seen.add(id);
    const ids = new Set(company.franchiseIds);
    const workIds = new Set(directWorks.get(id) ?? []);
    for (const child of company.childIds) {
      for (const franchiseId of collect(child, seen)) ids.add(franchiseId);
      for (const workId of companies.get(child)?.subtreeWorkIds ?? []) workIds.add(workId);
    }
    company.subtreeFranchiseIds = [...ids];
    company.subtreeWorkIds = [...workIds];
    return company.subtreeFranchiseIds;
  };
  const roots: string[] = [];
  for (const company of companies.values()) {
    if (!company.parentId || !companies.has(company.parentId)) {
      roots.push(company.id);
      company.depth = 0;
      collect(company.id);
    }
  }
  const setDepth = (id: string, depth: number) => {
    const company = companies.get(id);
    if (!company || company.depth >= depth) return;
    company.depth = depth;
    for (const child of company.childIds) setDepth(child, depth + 1);
  };
  for (const root of roots) setDepth(root, 0);
  roots.sort((a, b) => (companies.get(b)?.subtreeFranchiseIds.length ?? 0) - (companies.get(a)?.subtreeFranchiseIds.length ?? 0) || companies.get(a)!.name.localeCompare(companies.get(b)!.name));

  const sequences: Dataset['sequences'] = seed.sequences
    .filter(sequence => sequence.sequence_type === 'narrative')
    .map(sequence => ({
      id: sequence.id,
      franchiseId: sequence.franchise_id,
      franchise: franchiseNames.get(sequence.franchise_id) ?? 'Unknown franchise',
      continuityId: sequence.continuity_id,
      continuity: continuityNames.get(sequence.continuity_id) ?? 'Continuity not specified',
      name: sequence.name,
      basis: sequence.ordering_basis,
      items: seed.sequence_items
        .filter(item => item.sequence_id === sequence.id && worksById.has(item.work_id))
        .sort((a, b) => a.position - b.position)
        .map(item => ({ workId: item.work_id, position: item.position })),
    }));
  const existingSequenceIds = new Set(sequences.map(sequence => sequence.id));
  sequences.push(...parseGameSequences(gameSequences, works).filter(sequence => !existingSequenceIds.has(sequence.id)));

  const tags: EditorialTag[] = seed.tags.map(tag => ({
    id: tag.id,
    name: tag.name,
    rationale: tag.selection_rationale ?? '',
  }));
  const tagIds = new Set(tags.map(tag => tag.id));
  const workTags = new Map<string, string[]>();
  for (const entry of seed.work_tags) {
    if (!tagIds.has(entry.tag_id) || !worksById.has(entry.work_id)) continue;
    const list = workTags.get(entry.work_id) ?? [];
    if (!list.includes(entry.tag_id)) list.push(entry.tag_id);
    workTags.set(entry.work_id, list);
  }

  const people = new Map<number, string>();
  for (const work of works) {
    for (const entry of [...(work.credits?.directors ?? []), ...(work.credits?.writers ?? []), ...(work.credits?.cast ?? [])]) {
      people.set(entry.id, entry.name);
    }
  }

  return {
    works,
    worksById,
    people,
    calendars,
    families,
    adaptations,
    textSources: [...textSources],
    chronologySources,
    franchises,
    companies,
    roots,
    sequences,
    tags,
    workTags,
    publishers: [...new Set(publisherOf.values())]
      .map(id => ({id, name: companyName.get(id)!, workIds: works.filter(work => publisherOf.get(work.id) === id).map(work => work.id)}))
      .sort((a, b) => b.workIds.length - a.workIds.length || a.name.localeCompare(b.name)),
    stats: {
      films: works.filter(work => work.format === 'Film').length,
      series: works.filter(work => work.format === 'Series').length,
      textWorks: works.filter(work => work.medium === 'text').length,
      franchises: catalogueFranchises(franchises, works, 'video').length,
      companies: [...companies.keys()].length,
    },
  };
}
