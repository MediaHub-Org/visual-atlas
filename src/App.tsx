import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {loadAtlas, type Dataset, type Work} from './data';
import {useSettings} from './settings';
import {qty} from './i18n';
import {adaptationsFor, catalogueFranchises, clampFormat, facetLists, clampView, FORMATS_BY_MEDIUM, matchesFormat, matchesPublisher, matchesSetting, parseMedium, parseSetting, publisherFacets, settingCounts, includeMedium, withoutRemasters, inCatalogue, type Catalogue, type SettingFilter} from './medium';
import {MobileCatalogueNav, Sidebar} from './components/Sidebar';
import {ResultsCount} from './components/ResultsCount';
import {Welcome, type WelcomeTarget} from './components/Welcome';
import {WorkCard, type PosterLookup} from './components/WorkCard';
import {TimelineView} from './components/TimelineView';
import {HierarchyView, SequenceView} from './components/Views';
import {DetailPanel} from './components/DetailPanel';
import {BASE, DEV} from './base';
import {SettingsPanel} from './components/SettingsPanel';
import {placesOf} from './locations';
import {TvCatalogue} from './components/TvCatalogue';
import {TV_FORMATS} from './tv-formats';
import {localizedTitle} from './localized-title';
import {franchiseGroups} from './franchise-groups';
import {gameFacetCounts} from './game-facets';

type View = 'cards' | 'hierarchy' | 'sequence' | 'timeline';
type Sort = 'releaseAsc' | 'releaseDesc' | 'title' | 'titleDesc';
type Format = 'All' | 'Film' | 'Series' | 'Short film' | 'Motion comic' | 'Anime' | 'Cartoon' | 'Comic' | 'Manga' | 'Graphic novel' | 'Novel' | 'Story collection' | 'Video game';
const FORMATS = FORMATS_BY_MEDIUM as Record<Catalogue, Exclude<Format, 'All'>[]>;
/** Tabs per catalogue: text media has no in-world order yet. */
const VIEWS_BY_MEDIUM: Record<Catalogue, View[]> = {all: ['cards', 'sequence', 'timeline'], video: ['cards', 'sequence', 'timeline'], text: ['cards', 'sequence', 'timeline'], game: ['cards', 'sequence', 'timeline'], 'video,text': ['cards', 'sequence', 'timeline'], 'video,game': ['cards', 'sequence', 'timeline'], 'text,game': ['cards', 'sequence', 'timeline']};

/** The dashboard's tabs. Hierarchy is no longer a tab: only the sidebar's "+N more" companies link opens it. */
const VIEWS: View[] = ['cards', 'sequence', 'timeline'];
const ROUTABLE: View[] = [...VIEWS, 'hierarchy'];
const SORTS: Sort[] = ['releaseAsc', 'releaseDesc', 'title', 'titleDesc'];
/** The two sort keys of the toolbar; clicking the active one reverses it. */
const SORT_KEYS = [
  {key: 'release', up: 'releaseAsc', down: 'releaseDesc'},
  {key: 'title', up: 'title', down: 'titleDesc'},
] as const;
const SETTINGS = ['earth', 'earth_fantasy', 'fictional_world', 'unknown'] as const;

function readUrl() {
  const params = new URLSearchParams(location.search);
  const view = params.get('view') as View | null;
  const sort = params.get('sort') as Sort | null;
  const format = params.get('format');
  // The catalogue decides which views and formats exist: a URL cannot ask for a hidden one.
  const media = params.get('media') === 'tv' ? 'video' : parseMedium(params.get('media'));
  return {
    // A bare address is the welcome page; any parameter (the dashboard always writes media=) opens a catalogue.
    welcome: params.size === 0,
    tv: params.get('media') === 'tv' || (params.get('section') === 'tv' && inCatalogue('video', media)),
    query: params.get('q') ?? '',
    franchise: params.get('franchise') ?? 'All',
    company: params.get('company') ?? '',
    universe: params.get('universe') ?? '',
    setting: parseSetting(params.get('setting')),
    city: params.get('city') ?? '',
    platform: inCatalogue('game', media) ? params.get('platform') ?? '' : '',
    developer: inCatalogue('game', media) ? params.get('developer') ?? '' : '',
    gamePublisher: inCatalogue('game', media) ? params.get('gamePublisher') ?? '' : '',
    tag: params.get('tag') ?? '',
    publisher: inCatalogue('text', media) ? params.get('publisher') ?? '' : '',
    person: params.get('person') ?? '',
    seq: params.get('seq') ?? '',
    at: params.get('at') ?? '',
    decade: /^\d{3}0$/.test(params.get('decade') ?? '') ? Number(params.get('decade')) : null,
    axis: params.get('axis') === '1',
    media,
    format: clampFormat(format ?? 'All', media) as Format,
    sort: sort && SORTS.includes(sort) ? sort : 'releaseAsc' as Sort,
    view: clampView(view && ROUTABLE.includes(view) ? view : 'cards', media) as View,
    work: params.get('work') ?? '',
  };
}

function hasPerson(work: Work, id: number) {
  const credits = work.credits;
  return !!credits && [...credits.directors, ...credits.writers, ...credits.cast].some(entry => entry.id === id);
}

/** What the search box matches: title, franchises and the imported credits. */
function searchText(work: Work) {
  const credits = work.credits;
  const people = credits ? [...credits.directors, ...credits.writers, ...credits.cast].map(entry => entry.name) : [];
  return `${work.title} ${work.sourceTitle ?? ''} ${work.memberships.map(m => m.franchise).join(' ')} ${people.join(' ')} ${work.creators.startsWith('Not supplied') ? '' : work.creators} ${work.developer ?? ''} ${(work.gamePublishers ?? []).join(' ')} ${(work.platforms ?? []).join(' ')}`.toLowerCase();
}

export default function App() {
  const settings = useSettings();
  const {t} = settings;
  const [loaded, setDataset] = useState<Dataset | null>(null);
  // Remasters are separate works; the user's switch decides whether every list, count and view sees them.
  const dataset = useMemo(() => {
    if (!loaded) return null;
    const allWorks = loaded.works.map(work => ({...work, sourceTitle: work.title, title: localizedTitle(work.localizedTitle, settings.language, work.title)}));
    return {...loaded, works: withoutRemasters(allWorks, settings.remasters), worksById: new Map(allWorks.map(work => [work.id, work]))};
  }, [loaded, settings.remasters, settings.language]);
  const remasterCount = useMemo(() => loaded?.works.filter(work => work.remasterOf).length ?? 0, [loaded]);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const initial = useMemo(readUrl, []);
  const [welcome, setWelcome] = useState(initial.welcome);
  const [showTv, setShowTv] = useState(initial.tv);
  const [query, setQuery] = useState(initial.query);
  const [franchise, setFranchise] = useState(initial.franchise);
  const [company, setCompany] = useState(initial.company);
  const [universe, setUniverse] = useState(initial.universe);
  const [setting, setSetting] = useState<SettingFilter>(initial.setting);
  const [city, setCity] = useState(initial.city);
  const [platform, setPlatform] = useState(initial.platform);
  const [developer, setDeveloper] = useState(initial.developer);
  const [gamePublisher, setGamePublisher] = useState(initial.gamePublisher);
  const [tag, setTag] = useState(initial.tag);
  const [publisher, setPublisher] = useState(initial.publisher);
  const [person, setPerson] = useState(initial.person);
  const [seq, setSeq] = useState(initial.seq);
  const [at, setAt] = useState(initial.at);
  const [decade, setDecade] = useState<number | null>(initial.decade);
  const [axis, setAxis] = useState(initial.axis);
  const [medium, setMedium] = useState<Catalogue>(initial.media);
  const [format, setFormat] = useState<Format>(initial.format);
  const [sort, setSort] = useState<Sort>(initial.sort);
  const [view, setView] = useState<View>(initial.view);
  const [selected, setSelected] = useState(initial.work);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [posters, setPosters] = useState<PosterLookup>({ids: new Set(), version: 0});
  const [tmdbConfigured, setTmdbConfigured] = useState(false);

  useEffect(() => {
    let alive = true;
    setError(false);
    loadAtlas().then(data => { if (alive) setDataset(data); }).catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [attempt]);

  const refreshPosters = useCallback(() => {
    // The poster endpoints exist only under `npm run dev`. The published site hosts no covers: it
    // links to each one on its source's CDN (data/poster_links.json, written by site:build).
    if (!DEV) {
      fetch(`${BASE}data/poster_links.json`)
        .then(response => response.ok ? response.json() : null)
        .then((urls: Record<string, string> | null) => {
          if (urls) setPosters({ids: new Set(Object.keys(urls)), urls, version: 0});
        })
        .catch(() => {});
      return;
    }
    fetch(`${BASE}api/posters/status`)
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!data) return;
        setPosters({ids: new Set<string>(data.posters), types: data.types ?? {}, sources: data.sources ?? {}, version: Date.now()});
        setTmdbConfigured(data.configured);
      })
      .catch(() => {});
  }, []);
  useEffect(refreshPosters, [refreshPosters]);

  // Entering or leaving the welcome page is a new history entry, so Back returns to it; filters replace.
  const lastWelcome = useRef(welcome);
  // "/" focuses the search from anywhere, unless the user is already typing in a field.
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== '/' || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable) return;
      event.preventDefault();
      if (showTv) document.querySelector<HTMLInputElement>('.tv-search input')?.focus();
      else searchRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showTv]);
  useEffect(() => {
    if (showTv) return;
    const params = new URLSearchParams();
    const page = lastWelcome.current !== welcome ? 'pushState' : 'replaceState';
    lastWelcome.current = welcome;
    if (welcome) {
      if (location.search) history[page](null, '', location.pathname);
      return;
    }
    params.set('media', medium);
    if (query) params.set('q', query);
    if (franchise !== 'All') params.set('franchise', franchise);
    if (company) params.set('company', company);
    if (universe) params.set('universe', universe);
    if (setting !== 'All') params.set('setting', setting);
    if (city) params.set('city', city);
    if (platform) params.set('platform', platform);
    if (developer) params.set('developer', developer);
    if (gamePublisher) params.set('gamePublisher', gamePublisher);
    if (tag) params.set('tag', tag);
    if (publisher) params.set('publisher', publisher);
    if (person) params.set('person', person);
    if (seq) params.set('seq', seq);
    if (at) params.set('at', at);
    if (decade !== null) params.set('decade', String(decade));
    if (axis) params.set('axis', '1');
    if (format !== 'All') params.set('format', format);
    if (sort !== 'releaseAsc') params.set('sort', sort);
    if (view !== 'cards') params.set('view', view);
    if (selected) params.set('work', selected);
    const next = `${location.pathname}${params.size ? `?${params}` : ''}`;
    if (next !== `${location.pathname}${location.search}`) history[page](null, '', next);
  }, [showTv, welcome, query, franchise, company, universe, setting, city, platform, developer, gamePublisher, tag, publisher, person, seq, at, decade, axis, medium, format, sort, view, selected]);

  useEffect(() => {
    const onPop = () => {
      const next = readUrl();
      setShowTv(next.tv);
      lastWelcome.current = next.welcome;
      setWelcome(next.welcome); setQuery(next.query); setFranchise(next.franchise); setCompany(next.company); setUniverse(next.universe); setSetting(next.setting); setCity(next.city); setPlatform(next.platform); setDeveloper(next.developer); setGamePublisher(next.gamePublisher); setTag(next.tag); setPublisher(next.publisher); setPerson(next.person); setSeq(next.seq); setAt(next.at); setDecade(next.decade); setAxis(next.axis);
      setMedium(next.media); setFormat(next.format); setSort(next.sort); setView(next.view);
      setSelected(next.work);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const closeDetail = useCallback(() => setSelected(''), []);

  /** Open one universe's in-world order at a work, clearing filters that would hide part of it. */
  function openOrder(sequenceId: string, workId: string) {
    setWelcome(false); setMedium(current => includeMedium(current, 'video')); setSeq(sequenceId); setAt(workId); setAxis(false); setView('sequence'); setSelected('');
    setQuery(''); setFranchise('All'); setCompany(''); setUniverse(''); setSetting('All'); setCity(''); setPlatform(''); setDeveloper(''); setGamePublisher(''); setPublisher(''); setTag(''); setPerson(''); setFormat('All');
  }
  // A link or reload can name a work or franchise of the other catalogue: follow the work's medium
  // and drop a franchise this catalogue does not have, once the data is known.
  useEffect(() => {
    if (!dataset) return;
    const work = selected ? dataset.worksById.get(selected) : undefined;
    const next: Catalogue = work ? includeMedium(medium, work.medium) : medium;
    if (next !== medium) setMedium(next);
    if (franchise !== 'All' && !catalogueFranchises(dataset.franchises, dataset.works, next).some(entry => entry.name === franchise)) setFranchise('All');
    if (publisher && (!inCatalogue('text', next) || !dataset.publishers.some(entry => entry.id === publisher))) setPublisher('');
    setView(current => clampView(current, next) as View);
  }, [dataset, selected, publisher]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The brand link: back to the welcome page, as a fresh visit (no filters). */
  function goHome() {
    setShowTv(false);
    setWelcome(true);
    setMedium('all'); setQuery(''); setFranchise('All'); setCompany(''); setUniverse(''); setSetting('All'); setCity(''); setPlatform(''); setDeveloper(''); setGamePublisher(''); setPublisher(''); setTag(''); setPerson(''); setFormat('All');
    setSeq(''); setAt(''); setAxis(false); setSort('releaseAsc'); setView('cards'); setSelected('');
    setDecade(null);
    setSettingsOpen(false);
    window.scrollTo({top: 0});
  }

  /** Open a catalogue's dashboard (from the welcome page or the sidebar switch). */
  function enter(next: Catalogue) {
    setWelcome(false);
    setShowTv(false);
    switchMedium(next);
    window.scrollTo({top: 0});
  }

  function openTv() {
    const next = inCatalogue('video', medium) ? medium : 'video';
    setMedium(next);
    setWelcome(false);
    setSelected('');
    setPublisher('');
    const params = new URLSearchParams({media: next, section: 'tv'});
    history.pushState(null, '', `${location.pathname}?${params}`);
    setShowTv(true);
    window.scrollTo({top: 0});
  }

  /** A welcome-page link: a catalogue, optionally opened on a view, universe or franchise. */
  function openFromWelcome(target: WelcomeTarget) {
    enter(target.medium);
    setView(target.view ?? 'cards');
    setDecade(target.decade ?? null);
    if (target.universe) { setUniverse(target.universe); setFranchise('All'); }
    if (target.franchise) { setFranchise(target.franchise); setUniverse(''); }
  }

  /** Switch catalogue: filters of the other catalogue no longer apply, and a hidden view falls back to cards. */
  function switchMedium(next: Catalogue) {
    if (next === medium) return;
    setMedium(next);
    setFranchise('All'); setCompany(''); setUniverse(''); setSetting('All'); setCity(''); setPlatform(''); setDeveloper(''); setGamePublisher(''); setPublisher(''); setTag(''); setPerson(''); setFormat('All');
    setSeq(''); setAt(''); setAxis(false); setSelected('');
    if (!VIEWS_BY_MEDIUM[next].includes(view)) setView('cards');
  }
  /** Open a work from an adaptation link, in whichever catalogue it lives. */
  function openAdaptation(id: string) {
    const target = dataset?.worksById.get(id);
    if (!target) return;
    if (!inCatalogue(target.medium, medium)) switchMedium(includeMedium(medium, target.medium));
    setWelcome(false);
    setSelected(id);
  }
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  // One company tree for every catalogue: films and series hang from it by franchise, comics and manga by publisher.
  const companyNode = company ? dataset?.companies.get(company) : undefined;
  const companyName = companyNode?.name;
  const family = dataset?.families.find(entry => entry.id === universe);
  const companyWorks = useMemo(() => companyNode ? new Set(companyNode.subtreeWorkIds) : null, [companyNode]);
  // Read's publisher filter is a company id from work_company_credits (original_publisher).
  const publisherWorks = useMemo(() => {
    const entry = dataset?.publishers.find(candidate => candidate.id === publisher);
    return entry ? new Set(entry.workIds) : null;
  }, [dataset, publisher]);
  const publisherName = dataset?.publishers.find(entry => entry.id === publisher)?.name;
  const publisherOptions = useMemo(() => dataset && inCatalogue('text', medium) ? publisherFacets(dataset.publishers, dataset.works, medium) : [], [dataset, medium]);

  // Common filters are shared by results and game facets; each game facet then
  // excludes only its own selection so alternatives remain visible.
  const baseFiltered = useMemo(() => {
    if (!dataset) return [] as Work[];
    const needle = query.trim().toLowerCase();
    return dataset.works
      .filter(work =>
        inCatalogue(work.medium, medium) &&
        (decade === null || (work.year !== null && work.year >= decade && work.year < decade + 10)) &&
        (franchise === 'All' || work.memberships.some(m => m.franchise === franchise)) &&
        (!family || work.memberships.some(m => family.franchiseIds.includes(m.franchiseId))) &&
        (!companyWorks || companyWorks.has(work.id)) &&
        (!publisherWorks || matchesPublisher(work, publisherWorks)) &&
        matchesFormat(work, format) &&
        matchesSetting(work, setting) &&
        (!city || placesOf(work.id).some(place => place.id === city)) &&
        (!tag || dataset.workTags.get(work.id)?.includes(tag)) &&
        (!person || hasPerson(work, Number(person))) &&
        (!needle || searchText(work).includes(needle)))
      .sort((a, b) => {
        if (sort === 'title') return a.title.localeCompare(b.title);
        if (sort === 'titleDesc') return b.title.localeCompare(a.title);
        if (a.year === null && b.year === null) return a.title.localeCompare(b.title);
        if (a.year === null) return 1;
        if (b.year === null) return -1;
        return sort === 'releaseDesc' ? b.year - a.year : a.year - b.year;
      });
  }, [dataset, medium, query, franchise, family, companyWorks, publisherWorks, format, setting, city, tag, person, decade, sort]);
  const filtered = useMemo(() => baseFiltered.filter(work => (!platform || work.platforms?.includes(platform)) && (!developer || work.gameDevelopers?.includes(developer)) && (!gamePublisher || work.gamePublishers?.includes(gamePublisher))), [baseFiltered, platform, developer, gamePublisher]);

  // Universes as pills: families (Marvel, DC, Disney / Pixar) first, then every other franchise, largest first.
  // In All a franchise counts its manga or comic and its anime or films together.
  const universePills = useMemo(() => {
    if (!dataset) return [];
    const inCat = dataset.works.filter(work => inCatalogue(work.medium, medium));
    const count = (ids: string[]) => inCat.filter(work => work.memberships.some(m => ids.includes(m.franchiseId))).length;
    const inFamily = new Set(dataset.families.flatMap(entry => entry.franchiseIds));
    const families = dataset.families.map(entry => ({kind: 'family' as const, id: entry.id, name: entry.name, count: count(entry.franchiseIds)}));
    const singles = dataset.franchises.filter(entry => !inFamily.has(entry.id)).map(entry => ({kind: 'franchise' as const, id: entry.id, name: entry.name, count: count([entry.id])}));
    return [...families, ...singles.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))].filter(entry => entry.count > 0);
  }, [dataset, medium]);
  const [allUniverses, setAllUniverses] = useState(false);
  // Media groups for the narrow screen, where the sidebar rail has no room for their list.
  const groupPills = useMemo(() => {
    if (!dataset) return [];
    const shown = new Set(dataset.works.filter(work => inCatalogue(work.medium, medium)).map(work => work.id));
    return dataset.roots.map(id => dataset.companies.get(id)!).filter(Boolean)
      .map(node => ({id: node.id, name: node.name, count: node.subtreeWorkIds.filter(id => shown.has(id)).length}))
      .filter(entry => entry.count > 0).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [dataset, medium]);
  const [allGroups, setAllGroups] = useState(false);

  const formatPills = useMemo(() => dataset ? facetLists(dataset.works, medium, format, franchise, family?.franchiseIds ?? null).formats : [], [dataset, medium, format, franchise, family]);
  const gameOptions = useMemo(() => gameFacetCounts(baseFiltered, {platform, developer, publisher: gamePublisher}), [baseFiltered, platform, developer, gamePublisher]);
  const platformOptions = gameOptions.platforms;
  const [allPlatforms, setAllPlatforms] = useState(false);
  const gameCompanyOptions = gameOptions;

  // How many works of this catalogue fall under each setting (labels of the filter).
  const settingTotals = useMemo(() => settingCounts((dataset?.works ?? []).filter(work => inCatalogue(work.medium, medium))), [dataset, medium]);
  const cityOptions = useMemo(() => {
    const options = new Map<string, ReturnType<typeof placesOf>[number] & {count: number}>();
    for (const work of dataset?.works ?? []) {
      if (!inCatalogue(work.medium, medium) || !matchesSetting(work, setting)) continue;
      for (const place of placesOf(work.id)) {
        const previous = options.get(place.id);
        options.set(place.id, {...place, count: (previous?.count ?? 0) + 1});
      }
    }
    return [...options.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [dataset, medium, setting]);

  const tagOptions = useMemo(() => {
    if (!dataset) return [];
    const inMedium = [...dataset.workTags.entries()].filter(([id]) => { const work = dataset.worksById.get(id); return !!work && inCatalogue(work.medium, medium); }).map(([, list]) => list);
    return dataset.tags
      .map(entry => ({...entry, count: inMedium.filter(list => list.includes(entry.id)).length}))
      .filter(entry => entry.count > 0);
  }, [dataset, medium]);
  const links = useMemo(() => {
    if (!selected || !dataset) return {asSource: [], asAdapted: []};
    const found = adaptationsFor(selected, dataset.adaptations, id => dataset.worksById.has(id));
    const view = (link: (typeof dataset.adaptations)[number], other: string) => {
      const work = dataset.worksById.get(other)!;
      return {workId: other, title: work.title, year: work.year, kind: link.kind, certainty: link.certainty};
    };
    return {
      asSource: found.asSource.map(link => view(link, link.adaptedId)),
      asAdapted: found.asAdapted.map(link => view(link, link.sourceId)),
    };
  }, [selected, dataset]);

  const selectedWork = selected && dataset ? dataset.worksById.get(selected) : undefined;
  const selectedUniverse = useMemo(() => {
    if (!selectedWork || !dataset) return [];
    return dataset.sequences.flatMap(sequence => {
      const index = sequence.items.findIndex(item => item.workId === selectedWork.id);
      if (index < 0) return [];
      const near = (offset: number) => {
        const work = dataset.worksById.get(sequence.items[index + offset]?.workId ?? '');
        return work ? {id: work.id, title: work.title} : undefined;
      };
      return [{
        id: sequence.id,
        label: `${sequence.franchise} / ${settings.language === 'es' ? sequence.continuityEs ?? sequence.continuity : sequence.continuity}`,
        position: index + 1,
        total: sequence.items.length,
        prev: near(-1),
        next: near(1),
      }];
    });
  }, [selectedWork, dataset, settings.language]);
  const selectedTags = selectedWork && dataset
    ? dataset.tags.filter(entry => dataset.workTags.get(selectedWork.id)?.includes(entry.id))
    : [];
  const selectedGroups = useMemo(() => {
    if (!selectedWork || !dataset) return [];
    return franchiseGroups(selectedWork, dataset.works);
  }, [selectedWork, dataset]);

  function pickFranchise(name: string) {
    setFranchise(name === franchise ? 'All' : name);
    // a franchise outside the chosen universe replaces it; one inside keeps it
    const id = dataset?.franchises.find(entry => entry.name === name)?.id;
    if (!dataset?.families.some(entry => entry.id === universe && id && entry.franchiseIds.includes(id))) setUniverse('');
    setCompany('');
    setDeveloper(''); setGamePublisher(''); setPlatform(''); setPublisher('');
    setView('cards');
    setSelected('');
    setWelcome(false);
  }

  function pickCompany(id: string) {
    setCompany(id === company ? '' : id);
    setFranchise('All'); setUniverse('');
    setDeveloper(''); setGamePublisher(''); setPlatform(''); setPublisher('');
    setView('cards');
    setSelected('');
  }

  /** Show the whole franchise, including both Watch and Read, without stale filters. */
  function openFranchise(name: string) {
    setWelcome(false); setMedium('all'); setFranchise(name); setCompany(''); setUniverse('');
    setQuery(''); setSetting('All'); setCity(''); setPlatform(''); setDeveloper(''); setGamePublisher(''); setPublisher(''); setTag(''); setPerson(''); setFormat('All');
    setDecade(null); setSeq(''); setAt(''); setAxis(false); setView('cards'); setSelected('');
    window.scrollTo({top: 0});
  }

  return <div className={`app ${welcome ? 'is-welcome' : ''}`}>
    {!welcome && <Sidebar
      dataset={dataset ?? {works: [], worksById: new Map(), people: new Map(), calendars: new Map(), families: [], adaptations: [], textSources: [], chronologySources: [], franchises: [], companies: new Map(), roots: [], sequences: [], tags: [], workTags: new Map(), publishers: [], stats: {films: 0, series: 0, textWorks: 0, franchises: 0, companies: 0}}}
      t={t}
      medium={medium}
      onMedium={enter}
      company={company}
      onCompany={pickCompany}
      onHome={goHome}
      franchise={franchise}
      onFranchise={pickFranchise}
    />}
    <main>
      <header className="topbar">
        <div className="crumb">
          {welcome && <a className="brand top-brand" href={BASE} onClick={event => { event.preventDefault(); goHome(); }}><span className="brand-icon">✳</span> FRAME<span className="brand-dot">.</span></a>}
          {!welcome && <button onClick={goHome}>Atlas</button>}
          {!welcome && <>
            <span>/</span>
            <button onClick={() => { setFranchise('All'); setUniverse(''); setCompany(''); setView('cards'); }}>{t(`media.${medium}`)}</button>
            <span>/</span>
            <strong>{showTv ? t('tv.entry') : developer || gamePublisher || companyName || publisherName || (franchise === 'All' ? (family?.name ?? t('nav.explore')) : franchise)}</strong>
          </>}
        </div>
        {/* Search lives in the top bar, on every page: typing on the welcome page opens the results. */}
        {!showTv && <label className="search top-search">
          <span aria-hidden="true">⌕</span>
          <input ref={searchRef} type="search" aria-label={t('search.label')} placeholder={t('search.placeholder')} value={query}
            onChange={event => { setQuery(event.target.value); if (welcome && event.target.value) { setWelcome(false); setView('cards'); setSelected(''); } }}/>
          {query && <button type="button" className="search-clear" aria-label={t('search.clear')} onClick={() => { setQuery(''); searchRef.current?.focus(); }}>✕</button>}
          <kbd aria-hidden="true">/</kbd>
        </label>}
        <div className="top-actions">
          <span className="top-note">{t('top.note')} <b>✳</b></span>
          <button className="icon-button settings-button" aria-label={t('nav.settings')} title={t('nav.settings')} onClick={() => setSettingsOpen(true)}>⚙</button>
        </div>
      </header>
      {!welcome && <MobileCatalogueNav medium={medium} onMedium={enter} onHome={goHome} t={t}/>}

      <div className="content">
        {error
          ? <div className="state"><p>{t('common.error')}</p><button onClick={() => setAttempt(value => value + 1)}>{t('common.retry')}</button></div>
          : !dataset
            ? <div className="state"><p>{t('common.loading')}</p></div>
            : <>
              {welcome ? <Welcome dataset={dataset} posters={posters} t={t} onEnter={openFromWelcome}
                onWork={id => { const work = dataset.worksById.get(id); if (work) { enter(work.medium); setDecade(null); setSelected(id); } }}/> : showTv ? <TvCatalogue embedded t={t} language={settings.language} onLanguage={language => settings.set({language})} onHome={() => setShowTv(false)} posters={posters} cardStyle={settings.cardStyle} onCardStyle={cardStyle => settings.set({cardStyle})}/> : <section className="collection">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow"><span/>{t(`media.${medium}`).toUpperCase()} · {t('collection.eyebrow')}</div>
                    <h2>{developer || gamePublisher || companyName || publisherName || (franchise === 'All' ? (family?.name ?? t('collection.title')) : franchise)}</h2>
                    <p aria-live="polite">{filtered.length ? [
                      qty(t, filtered.length, 'noun.work', 'noun.works'),
                      ...(medium === 'game' ? [`${filtered.length} ${t('format.Video game')}`] : medium === 'text'
                        ? FORMATS.text.map(option => `${filtered.filter(work => work.format === option).length} ${t(`format.${option}`)}`)
                        : [
                          ...(inCatalogue('video', medium) ? [
                          qty(t, filtered.filter(work => work.format === 'Film').length, 'noun.film', 'noun.films'),
                          qty(t, filtered.filter(work => work.format === 'Series').length, 'noun.seriesOne', 'noun.seriesMany'),
                          ...(filtered.some(work => work.format === 'Short film') ? [qty(t, filtered.filter(work => work.format === 'Short film').length, 'noun.short', 'noun.shorts')] : []),
                          ] : []),
                          ...(inCatalogue('text', medium) ? [`${filtered.filter(work => work.medium === 'text').length} ${t('stats.textWorks').toLowerCase()}`] : []),
                          ...(inCatalogue('game', medium) ? [`${filtered.filter(work => work.medium === 'game').length} ${t('format.Video game')}`] : []),
                        ]),
                    ].join(' · ') : t('collection.body')}</p>
                  </div>
                </div>

                {inCatalogue('video', medium) && remasterCount > 0 && <div className="toolbar">
                  <button className={`chip ${settings.remasters ? 'active' : ''}`} aria-pressed={settings.remasters} title={t('remaster.hint')} onClick={() => settings.set({remasters: !settings.remasters})}>
                    {t('remaster.label')}: {t(settings.remasters ? 'remaster.on' : 'remaster.off')} ({remasterCount})
                  </button>
                </div>}

                <div className="pill-row" role="group" aria-label={t('filter.setting')}>
                  <span className="pill-label">{t('filter.setting')}</span>
                  {SETTINGS.filter(option => settingTotals[option] > 0 || setting === option).map(option => <button key={option} className={`chip ${setting === option ? 'active' : ''}`} aria-pressed={setting === option} onClick={() => { setSetting(setting === option ? 'All' : option); setCity(''); }}>
                    {t(`setting.${option}`)} <span>{settingTotals[option]}</span>
                  </button>)}
                </div>
                {cityOptions.length > 0 && <div className="pill-row" role="group" aria-label={t('filter.city')}>
                  <span className="pill-label" title={t('city.note')}>{t('filter.city')}</span>
                  {cityOptions.map(place => <button key={place.id} className={`chip ${city === place.id ? 'active' : ''}`} aria-pressed={city === place.id} title={t('city.note')} onClick={() => setCity(city === place.id ? '' : place.id)}>
                    {settings.language === 'es' ? place.nameEs : place.name}{place.fictional && ` · ${t('city.fictional')}`} <span>{place.count}</span>
                  </button>)}
                  <small className="muted">{t('city.note')}</small>
                </div>}

                {/* Format lives here, not in the sidebar; counts follow the chosen universe or franchise. */}
                <div className="pill-row" role="group" aria-label={t('filter.format')}>
                  <span className="pill-label">{t('filter.format')}</span>
                  {formatPills.map(entry => <button key={entry.id} className={`chip ${format === entry.id ? 'active' : ''}`} aria-pressed={format === entry.id} onClick={() => setFormat(format === entry.id ? 'All' : entry.id as Format)}>
                    {t(`format.${entry.id}` as 'format.Manga')} <span>{entry.count}</span>
                  </button>)}
                  {inCatalogue('video', medium) && <button className="chip" onClick={openTv}>▣ {t('tv.entry')} <span>{TV_FORMATS.reduce((total, entry) => total + entry.versions.length, 0)}</span></button>}
                </div>
                {platformOptions.length > 0 && <div className="pill-row" role="group" aria-label={t('filter.platform')}>
                  <span className="pill-label" title={t('game.metadataNote')}>{t('filter.platform')}</span>
                  {platformOptions.filter((entry, index) => allPlatforms || index < 10 || entry.name === platform).map(entry => <button key={entry.name} className={`chip ${platform === entry.name ? 'active' : ''}`} aria-pressed={platform === entry.name} title={t('game.metadataNote')} onClick={() => setPlatform(platform === entry.name ? '' : entry.name)}>{entry.name} <span>{entry.count}</span></button>)}
                  {platformOptions.length > 10 && <button className="chip" aria-expanded={allPlatforms} onClick={() => setAllPlatforms(value => !value)}>{allPlatforms ? t('pills.fewer') : t('pills.more', {n: platformOptions.length - 10})}</button>}
                </div>}
                {(gameCompanyOptions.developers.length > 0 || gameCompanyOptions.publishers.length > 0 || developer || gamePublisher) && <div className="game-company-filters" title={t('game.metadataNote')}>
                  {(gameCompanyOptions.developers.length > 0 || developer) && <label>{t('nav.gameDevelopers')} <select value={developer} onChange={event => setDeveloper(event.target.value)}><option value="">{t('filter.all')}</option>{developer && !gameCompanyOptions.developers.some(entry => entry.name === developer) && <option value={developer}>{developer} (0)</option>}{gameCompanyOptions.developers.map(entry => <option key={entry.name} value={entry.name}>{entry.name} ({entry.count})</option>)}</select></label>}
                  {(gameCompanyOptions.publishers.length > 0 || gamePublisher) && <label>{t('nav.gamePublishers')} <select value={gamePublisher} onChange={event => setGamePublisher(event.target.value)}><option value="">{t('filter.all')}</option>{gamePublisher && !gameCompanyOptions.publishers.some(entry => entry.name === gamePublisher) && <option value={gamePublisher}>{gamePublisher} (0)</option>}{gameCompanyOptions.publishers.map(entry => <option key={entry.name} value={entry.name}>{entry.name} ({entry.count})</option>)}</select></label>}
                </div>}

                {/* Universes: families first, then the largest; the rest behind "+N more". */}
                {universePills.length > 0 && <div className="pill-row universe-pills" role="group" aria-label={t('nav.universes')}>
                  <span className="pill-label">{t('nav.universes')}</span>
                  {(allUniverses ? universePills : universePills.filter((entry, index) => index < 16 || entry.id === universe || entry.name === franchise)).map(entry => {
                    const active = entry.kind === 'family' ? universe === entry.id && franchise === 'All' : franchise === entry.name;
                    return <button key={`${entry.kind}:${entry.id}`} className={`chip ${entry.kind === 'family' ? 'family' : ''} ${active ? 'active' : ''}`} aria-pressed={active}
                      onClick={() => entry.kind === 'family'
                        ? (setUniverse(active ? '' : entry.id), setFranchise('All'), setCompany(''))
                        : pickFranchise(entry.name)}>
                      {entry.name} <span>{entry.count}</span>
                    </button>;
                  })}
                  {universePills.length > 16 && <button className="chip" aria-expanded={allUniverses} onClick={() => setAllUniverses(value => !value)}>{allUniverses ? t('pills.fewer') : t('pills.more', {n: universePills.length - 16})}</button>}
                </div>}

                {groupPills.length > 0 && <div className="pill-row narrow-only" role="group" aria-label={t('nav.groups')}>
                  <span className="pill-label">{t('nav.groups')}</span>
                  {groupPills.filter((entry, index) => allGroups || index < 10 || entry.id === company).map(entry => <button key={entry.id} className={`chip ${company === entry.id ? 'active' : ''}`} aria-pressed={company === entry.id} onClick={() => pickCompany(entry.id)}>
                    {entry.name} <span>{entry.count}</span>
                  </button>)}
                  {groupPills.length > 10 && <button className="chip" aria-expanded={allGroups} onClick={() => setAllGroups(value => !value)}>{allGroups ? t('pills.fewer') : t('pills.more', {n: groupPills.length - 10})}</button>}
                </div>}

                {publisherOptions.length > 0 && <div className="pill-row" role="group" aria-label={t('nav.publishers')}>
                  <span className="pill-label">{t('nav.publishers')}</span>
                  {publisherOptions.map(entry => <button key={entry.id} className={`chip ${publisher === entry.id ? 'active' : ''}`} aria-pressed={publisher === entry.id} onClick={() => setPublisher(publisher === entry.id ? '' : entry.id)}>
                    {entry.name} <span>{entry.count}</span>
                  </button>)}
                </div>}

                {tagOptions.length > 0 && <div className="pill-row" role="group" aria-label={t('nav.collections')}>
                  <span className="pill-label">{t('nav.collections')}</span>
                  {tagOptions.map(entry => <button key={entry.id} className={`chip ${tag === entry.id ? 'active' : ''}`} aria-pressed={tag === entry.id} onClick={() => setTag(tag === entry.id ? '' : entry.id)}>
                    {entry.name} <span>{entry.count}</span>
                  </button>)}
                </div>}

                {(companyName || family || franchise !== 'All' || city || platform || developer || gamePublisher || tag || publisher || person || decade !== null) && <div className="active-filters">
                  {gamePublisher && <button className="chip active" onClick={() => setGamePublisher('')}>{gamePublisher} ✕</button>}
                  {platform && <button className="chip active" onClick={() => setPlatform('')}>{platform} ✕</button>}
                  {developer && <button className="chip active" onClick={() => setDeveloper('')}>{developer} ✕</button>}
                  {city && <button className="chip active" onClick={() => setCity('')}>{cityOptions.find(place => place.id === city)?.[settings.language === 'es' ? 'nameEs' : 'name'] ?? city} ✕</button>}
                  {decade !== null && <button className="chip active" onClick={() => setDecade(null)}>{t('filter.decade', {decade})} ✕</button>}
                  {family && <button className="chip active" onClick={() => setUniverse('')}>{family.name} ✕</button>}
                  {companyName && <button className="chip active" onClick={() => setCompany('')}>{companyName} ✕</button>}
                  {franchise !== 'All' && <button className="chip active" onClick={() => setFranchise('All')}>{franchise} ✕</button>}
                  {tag && <button className="chip active" onClick={() => setTag('')}>{tagOptions.find(entry => entry.id === tag)?.name ?? tag} ✕</button>}
                  {publisherName && <button className="chip active" onClick={() => setPublisher('')}>{publisherName} ✕</button>}
                  {person && <button className="chip active" onClick={() => setPerson('')}>{dataset.people.get(Number(person)) ?? person} ✕</button>}
                </div>}

                <div className="viewbar">
                  <div className="views">
                    {VIEWS_BY_MEDIUM[medium].map(option => <button key={option} className={view === option ? 'selected' : ''} aria-pressed={view === option} onClick={() => setView(option)}>
                      {t(`view.${option}`)}
                    </button>)}
                  </div>
                  <div className="view-controls">
                    <div className="control-group" role="group" aria-label={t('control.display')}>
                      <span className="pill-label">{t('control.display')}</span>
                      <div className="segmented">
                        {(['poster', 'text'] as const).map(option => <button key={option} className={settings.cardStyle === option ? 'selected' : ''} aria-pressed={settings.cardStyle === option} onClick={() => settings.set({cardStyle: option})}>
                          {t(`card.${option}`)}
                        </button>)}
                      </div>
                    </div>
                    <div className="control-group" role="group" aria-label={t('filter.sort')}>
                      <span className="pill-label">{t('filter.sort')}</span>
                      <div className="segmented sort-switch">
                        {SORT_KEYS.map(option => {
                          const active = sort === option.up || sort === option.down;
                          const down = sort === option.down;
                          return <button key={option.key} className={active ? 'selected' : ''} aria-pressed={active}
                            title={t(`sort.${option.key}Hint`)}
                            onClick={() => setSort(active ? (down ? option.up : option.down) : option.up)}>
                            {t(`sort.${option.key}`)} <i aria-label={t(down ? 'sort.descending' : 'sort.ascending')}>{active ? (down ? '↓' : '↑') : '↕'}</i>
                          </button>;
                        })}
                      </div>
                    </div>
                  </div>
                </div>
                {view !== 'hierarchy' && <ResultsCount shown={filtered.length} total={dataset.works.filter(work => inCatalogue(work.medium, medium)).length} t={t}/>}

                {filtered.length === 0
                  ? <div className="empty">{t('common.empty')}</div>
                  : view === 'cards'
                    ? <div className={`grid ${settings.cardStyle === 'text' ? 'text-style' : ''}`}>{filtered.map(work => <WorkCard key={work.id} work={work} t={t} posters={posters} onSelect={setSelected}/>)}</div>
                    : view === 'timeline'
                      ? <TimelineView works={filtered} t={t} posters={posters} onSelect={setSelected}/>
                      : view === 'sequence'
                        ? <SequenceView dataset={dataset} works={filtered} t={t} posters={posters} medium={medium} onSelect={setSelected} openId={seq} focusWork={at}
                          axis={axis} onAxis={setAxis}/>
                        : <HierarchyView dataset={dataset} t={t} onFranchise={pickFranchise} focusCompany={company}/>}
              </section>}

              <footer className="site-footer">
                <div className="footer-compact"><a href="https://github.com/MediaHub-Org/visual-atlas" target="_blank" rel="noreferrer">FRAME · {t('footer.code')}</a><span>{t('footer.warning')}</span></div>
                <details className="footer-details"><summary>{t('footer.credits')}</summary>
                <div className="footer-credits">
                  <p><a href="https://github.com/MediaHub-Org/visual-atlas" target="_blank" rel="noreferrer">{t('footer.source')}</a> · MediaHub Org / David7ce</p>
                  {/* Wikis grouped by licence: Memory Alpha is CC BY-NC, the others CC BY-SA. */}
                  {inCatalogue('video', medium) && dataset.chronologySources.length > 0 && <span>{t('inworld.footer')} {[...new Set(dataset.chronologySources.map(source => source.licence))].map((licence, group) => <span key={licence}>
                    {group > 0 && '; '}{dataset.chronologySources.filter(source => source.licence === licence).map((source, index) => <span key={source.name}>
                      {index > 0 && ', '}<a href={source.licenceUrl || undefined} target="_blank" rel="noreferrer">{source.name}</a>
                    </span>)} ({licence})
                  </span>)}</span>}
                  {inCatalogue('text', medium) && dataset.textSources.map(source => <span key={source}><a href={source === 'anilist' ? 'https://anilist.co/' : 'https://comicvine.gamespot.com/'} target="_blank" rel="noreferrer">{t(`textSource.${source}`)}</a></span>)}
                  {inCatalogue('game', medium) && dataset.works.some(work => work.gameMetadataImported) && <span>{t('game.metadataAttribution')} <a href="https://www.igdb.com/" target="_blank" rel="noreferrer">IGDB</a>.</span>}
                  {inCatalogue('text', medium) && Object.values(posters.urls ?? {}).some(url => url.startsWith('https://covers.openlibrary.org/')) && <span>{t('reading.coverAttribution')} <a href="https://openlibrary.org/" target="_blank" rel="noreferrer">Open Library</a>.</span>}
                  <span className="footer-tmdb"><a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer"><img src={`${BASE}tmdb-logo.svg`} alt="TMDB" width="44"/></a> {t('poster.attribution')}</span>
                </div></details>
              </footer>
            </>}
      </div>
    </main>

    {selectedWork && <DetailPanel
      work={selectedWork}
      t={t}
      tags={selectedTags}
      onPerson={id => { setPerson(String(id)); setSelected(''); setView('cards'); }}
      universe={selectedUniverse}
      franchiseGroups={selectedGroups}
      onFranchise={openFranchise}
      calendar={selectedWork?.inWorld ? dataset?.calendars.get(selectedWork.inWorld.calendarId) : undefined}
      onOpenOrder={openOrder}
      onWork={setSelected}
      remasterOriginal={selectedWork.remasterOf ? dataset?.worksById.get(selectedWork.remasterOf) : undefined}
      links={links}
      onAdaptation={openAdaptation}
      posters={posters}
      onPosterSaved={refreshPosters}
      onReviewSaved={() => setAttempt(value => value + 1)}
      onClose={closeDetail}
    />}
    {settingsOpen && <SettingsPanel onClose={closeSettings} posterCount={posters.ids.size} configured={tmdbConfigured} available={new Set(dataset?.worksById.keys() ?? [])} onWork={id => { setSettingsOpen(false); setSelected(id); }}/>}
  </div>;
}
