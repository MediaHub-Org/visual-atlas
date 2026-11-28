import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {loadAtlas, type Dataset, type Work} from './data';
import {useSettings} from './settings';
import {qty} from './i18n';
import {adaptationsFor, catalogueFranchises, clampFormat, facetLists, clampView, FORMATS_BY_MEDIUM, matchesFormat, matchesSetting, parseMedium, parseSetting, settingCounts, withoutRemasters, type Medium, type SettingFilter} from './medium';
import {Sidebar} from './components/Sidebar';
import {Welcome, type WelcomeTarget} from './components/Welcome';
import {WorkCard, type PosterLookup} from './components/WorkCard';
import {TimelineView} from './components/TimelineView';
import {HierarchyView, SequenceView} from './components/Views';
import {DetailPanel} from './components/DetailPanel';
import {BASE, DEV} from './base';
import {SettingsPanel} from './components/SettingsPanel';

type View = 'cards' | 'hierarchy' | 'sequence' | 'timeline';
type Sort = 'releaseAsc' | 'releaseDesc' | 'title' | 'titleDesc';
type Format = 'All' | 'Film' | 'Series' | 'Anime' | 'Cartoon' | 'Comic' | 'Manga' | 'Graphic novel';
const FORMATS = FORMATS_BY_MEDIUM as Record<Medium, Exclude<Format, 'All'>[]>;
/** Tabs per catalogue: text media has no in-world order yet. */
const VIEWS_BY_MEDIUM: Record<Medium, View[]> = {video: ['cards', 'sequence', 'timeline'], text: ['cards', 'sequence', 'timeline']};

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
  const media = parseMedium(params.get('media'));
  return {
    // A bare address is the welcome page; any parameter (the dashboard always writes media=) opens a catalogue.
    welcome: params.size === 0,
    query: params.get('q') ?? '',
    franchise: params.get('franchise') ?? 'All',
    company: params.get('company') ?? '',
    universe: params.get('universe') ?? '',
    setting: parseSetting(params.get('setting')),
    tag: params.get('tag') ?? '',
    person: params.get('person') ?? '',
    seq: params.get('seq') ?? '',
    at: params.get('at') ?? '',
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
  return `${work.title} ${work.memberships.map(m => m.franchise).join(' ')} ${people.join(' ')}`.toLowerCase();
}

export default function App() {
  const settings = useSettings();
  const {t} = settings;
  const [loaded, setDataset] = useState<Dataset | null>(null);
  // Remasters are separate works; the user's switch decides whether every list, count and view sees them.
  const dataset = useMemo(() => loaded && {...loaded, works: withoutRemasters(loaded.works, settings.remasters)}, [loaded, settings.remasters]);
  const remasterCount = useMemo(() => loaded?.works.filter(work => work.remasterOf).length ?? 0, [loaded]);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const initial = useMemo(readUrl, []);
  const [welcome, setWelcome] = useState(initial.welcome);
  const [query, setQuery] = useState(initial.query);
  const [franchise, setFranchise] = useState(initial.franchise);
  const [company, setCompany] = useState(initial.company);
  const [universe, setUniverse] = useState(initial.universe);
  const [setting, setSetting] = useState<SettingFilter>(initial.setting);
  const [tag, setTag] = useState(initial.tag);
  const [person, setPerson] = useState(initial.person);
  const [seq, setSeq] = useState(initial.seq);
  const [at, setAt] = useState(initial.at);
  const [axis, setAxis] = useState(initial.axis);
  const [medium, setMedium] = useState<Medium>(initial.media);
  const [format, setFormat] = useState<Format>(initial.format);
  const [sort, setSort] = useState<Sort>(initial.sort);
  const [view, setView] = useState<View>(initial.view);
  const [allCompanies, setAllCompanies] = useState(false);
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
        setPosters({ids: new Set<string>(data.posters), types: data.types ?? {}, version: Date.now()});
        setTmdbConfigured(data.configured);
      })
      .catch(() => {});
  }, []);
  useEffect(refreshPosters, [refreshPosters]);

  // Entering or leaving the welcome page is a new history entry, so Back returns to it; filters replace.
  const lastWelcome = useRef(welcome);
  useEffect(() => {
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
    if (tag) params.set('tag', tag);
    if (person) params.set('person', person);
    if (seq) params.set('seq', seq);
    if (at) params.set('at', at);
    if (axis) params.set('axis', '1');
    if (format !== 'All') params.set('format', format);
    if (sort !== 'releaseAsc') params.set('sort', sort);
    if (view !== 'cards') params.set('view', view);
    if (selected) params.set('work', selected);
    const next = `${location.pathname}${params.size ? `?${params}` : ''}`;
    if (next !== `${location.pathname}${location.search}`) history[page](null, '', next);
  }, [welcome, query, franchise, company, universe, setting, tag, person, seq, at, axis, medium, format, sort, view, selected]);

  useEffect(() => {
    const onPop = () => {
      const next = readUrl();
      lastWelcome.current = next.welcome;
      setWelcome(next.welcome); setQuery(next.query); setFranchise(next.franchise); setCompany(next.company); setUniverse(next.universe); setSetting(next.setting); setTag(next.tag); setPerson(next.person); setSeq(next.seq); setAt(next.at); setAxis(next.axis);
      setMedium(next.media); setFormat(next.format); setSort(next.sort); setView(next.view);
      setSelected(next.work);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const closeDetail = useCallback(() => setSelected(''), []);

  /** Open one universe's in-world order at a work, clearing filters that would hide part of it. */
  function openOrder(sequenceId: string, workId: string) {
    setWelcome(false); setMedium('video'); setSeq(sequenceId); setAt(workId); setAxis(false); setView('sequence'); setSelected('');
    setQuery(''); setFranchise('All'); setCompany(''); setUniverse(''); setSetting('All'); setTag(''); setPerson(''); setFormat('All');
  }
  // A link or reload can name a work or franchise of the other catalogue: follow the work's medium
  // and drop a franchise this catalogue does not have, once the data is known.
  useEffect(() => {
    if (!dataset) return;
    const work = selected ? dataset.worksById.get(selected) : undefined;
    const next = work ? work.medium : medium;
    if (next !== medium) setMedium(next);
    if (franchise !== 'All' && !catalogueFranchises(dataset.franchises, dataset.works, next).some(entry => entry.name === franchise)) setFranchise('All');
    setView(current => clampView(current, next) as View);
  }, [dataset, selected]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The brand link: back to the welcome page, as a fresh visit (no filters). */
  function goHome() {
    setWelcome(true);
    setMedium('video'); setQuery(''); setFranchise('All'); setCompany(''); setUniverse(''); setSetting('All'); setTag(''); setPerson(''); setFormat('All');
    setSeq(''); setAt(''); setAxis(false); setSort('releaseAsc'); setView('cards'); setSelected('');
    setSettingsOpen(false);
    window.scrollTo({top: 0});
  }

  /** Open a catalogue's dashboard (from the welcome page or the sidebar switch). */
  function enter(next: Medium) {
    setWelcome(false);
    switchMedium(next);
    window.scrollTo({top: 0});
  }

  /** A welcome-page link: a catalogue, optionally opened on a view, universe or franchise. */
  function openFromWelcome(target: WelcomeTarget) {
    enter(target.medium);
    setView(target.view ?? 'cards');
    if (target.universe) { setUniverse(target.universe); setFranchise('All'); }
    if (target.franchise) { setFranchise(target.franchise); setUniverse(''); }
  }

  /** Switch catalogue: filters of the other catalogue no longer apply, and a hidden view falls back to cards. */
  function switchMedium(next: Medium) {
    if (next === medium) return;
    setMedium(next);
    setFranchise('All'); setCompany(''); setUniverse(''); setTag(''); setPerson(''); setFormat('All');
    setSeq(''); setAt(''); setAxis(false); setSelected('');
    if (!VIEWS_BY_MEDIUM[next].includes(view)) setView('cards');
  }
  /** Open a work from an adaptation link, in whichever catalogue it lives. */
  function openAdaptation(id: string) {
    const target = dataset?.worksById.get(id);
    if (!target) return;
    if (target.medium !== medium) switchMedium(target.medium);
    setWelcome(false);
    setSelected(id);
  }
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  // Watch filters by the company tree (owners of franchises); Read by a comic or manga's original publisher.
  const companyNode = company && medium === 'video' ? dataset?.companies.get(company) : undefined;
  const publisher = company && medium === 'text' ? dataset?.publishers.find(entry => entry.id === company) : undefined;
  const companyName = companyNode?.name ?? publisher?.name;
  const family = dataset?.families.find(entry => entry.id === universe);
  const allowedFranchises = useMemo(() => companyNode ? new Set(companyNode.subtreeFranchiseIds) : null, [companyNode]);

  const filtered = useMemo(() => {
    if (!dataset) return [] as Work[];
    const needle = query.trim().toLowerCase();
    return dataset.works
      .filter(work =>
        work.medium === medium &&
        (franchise === 'All' || work.memberships.some(m => m.franchise === franchise)) &&
        (!family || work.memberships.some(m => family.franchiseIds.includes(m.franchiseId))) &&
        (!allowedFranchises || work.memberships.some(m => allowedFranchises.has(m.franchiseId))) &&
        (!publisher || publisher.workIds.includes(work.id)) &&
        matchesFormat(work, format) &&
        matchesSetting(work, setting) &&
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
  }, [dataset, medium, query, franchise, family, allowedFranchises, format, setting, tag, person, sort, publisher]);

  // Universe families as pills: the sidebar list is hidden on narrow screens (see .narrow-only).
  const universePills = useMemo(() => {
    if (!dataset) return [];
    return dataset.families.map(entry => ({id: entry.id, name: entry.name, count: dataset.works.filter(work => work.medium === medium && work.memberships.some(m => entry.franchiseIds.includes(m.franchiseId))).length})).filter(entry => entry.count > 0);
  }, [dataset, medium]);

  const formatPills = useMemo(() => dataset ? facetLists(dataset.works, medium, format, franchise, family?.franchiseIds ?? null).formats : [], [dataset, medium, format, franchise, family]);

  // How many works of this catalogue fall under each setting (labels of the filter).
  const settingTotals = useMemo(() => settingCounts((dataset?.works ?? []).filter(work => work.medium === medium)), [dataset, medium]);

  // Companies: in Watch the top-level owners, each with the number of works under it; in Read the publishers.
  const companyPills = useMemo(() => {
    if (!dataset) return [];
    if (medium === 'text') return dataset.publishers.map(entry => ({id: entry.id, name: entry.name, count: entry.workIds.length}));
    return dataset.roots.map(id => dataset.companies.get(id)).filter(Boolean).map(node => {
      const ids = new Set(node!.subtreeFranchiseIds);
      return {id: node!.id, name: node!.name, count: dataset.works.filter(work => work.medium === 'video' && work.memberships.some(m => ids.has(m.franchiseId))).length};
    }).filter(entry => entry.count > 0).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [dataset, medium]);

  const tagOptions = useMemo(() => {
    if (!dataset) return [];
    const inMedium = [...dataset.workTags.entries()].filter(([id]) => dataset.worksById.get(id)?.medium === medium).map(([, list]) => list);
    return dataset.tags
      .map(entry => ({...entry, count: inMedium.filter(list => list.includes(entry.id)).length}))
      .filter(entry => entry.count > 0);
  }, [dataset, medium]);
  const franchiseOptions = useMemo(() => dataset ? catalogueFranchises(dataset.franchises, dataset.works, medium) : [], [dataset, medium]);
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
        label: `${sequence.franchise} / ${sequence.continuity}`,
        position: index + 1,
        total: sequence.items.length,
        prev: near(-1),
        next: near(1),
      }];
    });
  }, [selectedWork, dataset]);
  const selectedTags = selectedWork && dataset
    ? dataset.tags.filter(entry => dataset.workTags.get(selectedWork.id)?.includes(entry.id))
    : [];
  // Counts for the welcome page's two doors.
  const doorCounts = useMemo(() => {
    const works = dataset?.works ?? [];
    return {video: works.filter(work => work.medium === 'video').length, text: works.filter(work => work.medium === 'text').length};
  }, [dataset]);

  function pickFranchise(name: string) {
    setFranchise(name === franchise ? 'All' : name);
    // a franchise outside the chosen universe replaces it; one inside keeps it
    const id = dataset?.franchises.find(entry => entry.name === name)?.id;
    if (!dataset?.families.some(entry => entry.id === universe && id && entry.franchiseIds.includes(id))) setUniverse('');
    setCompany('');
    setView('cards');
    setSelected('');
    setWelcome(false);
  }

  function pickCompany(id: string) {
    setCompany(id === company ? '' : id);
    setFranchise('All'); setUniverse('');
    setView('cards');
    setSelected('');
  }

  return <div className={`app ${welcome ? 'is-welcome' : ''}`}>
    {!welcome && <Sidebar
      dataset={dataset ?? {works: [], worksById: new Map(), people: new Map(), calendars: new Map(), families: [], adaptations: [], textSources: [], chronologySources: [], franchises: [], companies: new Map(), roots: [], sequences: [], tags: [], workTags: new Map(), publishers: [], stats: {films: 0, series: 0, textWorks: 0, franchises: 0, companies: 0}}}
      t={t}
      franchise={franchise}
      universe={universe}
      onUniverse={id => { setWelcome(false); setUniverse(id); setFranchise('All'); setCompany(''); setView('cards'); setSelected(''); }}
      medium={medium}
      welcome={welcome}
      onMedium={enter}
      format={format}
      onHome={goHome}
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
            <strong>{companyName ?? (franchise === 'All' ? (family?.name ?? t('nav.explore')) : franchise)}</strong>
          </>}
        </div>
        <div className="top-actions">
          <span className="top-note">{t('top.note')} <b>✳</b></span>
          <button className="icon-button settings-button" aria-label={t('nav.settings')} title={t('nav.settings')} onClick={() => setSettingsOpen(true)}>⚙</button>
        </div>
      </header>

      <div className="content">
        {error
          ? <div className="state"><p>{t('common.error')}</p><button onClick={() => setAttempt(value => value + 1)}>{t('common.retry')}</button></div>
          : !dataset
            ? <div className="state"><p>{t('common.loading')}</p></div>
            : <>
              {welcome ? <Welcome dataset={dataset} posters={posters} t={t} onEnter={openFromWelcome}
                onWork={id => { const work = dataset.worksById.get(id); if (work) { enter(work.medium); setSelected(id); } }}/> :               <section className="collection">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow"><span/>{t(`media.${medium}`).toUpperCase()} · {t('collection.eyebrow')}</div>
                    <h2>{companyName ?? (franchise === 'All' ? (family?.name ?? t('collection.title')) : franchise)}</h2>
                    <p aria-live="polite">{filtered.length ? [
                      qty(t, filtered.length, 'noun.work', 'noun.works'),
                      ...(medium === 'text'
                        ? FORMATS.text.map(option => `${filtered.filter(work => work.format === option).length} ${t(`format.${option}`)}`)
                        : [
                          qty(t, filtered.filter(work => work.format === 'Film').length, 'noun.film', 'noun.films'),
                          qty(t, filtered.filter(work => work.format === 'Series').length, 'noun.seriesOne', 'noun.seriesMany'),
                        ]),
                    ].join(' · ') : t('collection.body')}</p>
                  </div>
                </div>

                <div className="toolbar">
                  <label className="search">⌕
                    <input aria-label={t('search.label')} placeholder={t('search.placeholder')} value={query} onChange={event => setQuery(event.target.value)}/>
                  </label>
                  {medium === 'video' && remasterCount > 0 && <button className={`chip ${settings.remasters ? 'active' : ''}`} aria-pressed={settings.remasters} title={t('remaster.hint')} onClick={() => settings.set({remasters: !settings.remasters})}>
                    {t('remaster.label')}: {t(settings.remasters ? 'remaster.on' : 'remaster.off')} ({remasterCount})
                  </button>}
                </div>

                <div className="pill-row" role="group" aria-label={t('filter.setting')}>
                  <span className="pill-label">{t('filter.setting')}</span>
                  {SETTINGS.filter(option => settingTotals[option] > 0).map(option => <button key={option} className={`chip ${setting === option ? 'active' : ''}`} aria-pressed={setting === option} onClick={() => setSetting(setting === option ? 'All' : option)}>
                    {t(`setting.${option}`)} <span>{settingTotals[option]}</span>
                  </button>)}
                </div>

                {/* Format lives here, not in the sidebar; counts follow the chosen universe or franchise. */}
                <div className="pill-row" role="group" aria-label={t('filter.format')}>
                  <span className="pill-label">{t('filter.format')}</span>
                  {formatPills.map(entry => <button key={entry.id} className={`chip ${format === entry.id ? 'active' : ''}`} aria-pressed={format === entry.id} onClick={() => setFormat(format === entry.id ? 'All' : entry.id as Format)}>
                    {t(`format.${entry.id}` as 'format.Manga')} <span>{entry.count}</span>
                  </button>)}
                </div>

                {/* The narrow sidebar rail has no labelled lists: Universes come here as pills. */}

                {universePills.length > 0 && <div className="pill-row narrow-only" role="group" aria-label={t('nav.universes')}>
                  <span className="pill-label">{t('nav.universes')}</span>
                  {universePills.map(entry => <button key={entry.id} className={`chip ${universe === entry.id ? 'active' : ''}`} aria-pressed={universe === entry.id} onClick={() => { setUniverse(universe === entry.id ? '' : entry.id); setFranchise('All'); setCompany(''); }}>
                    {entry.name} <span>{entry.count}</span>
                  </button>)}
                </div>}

                {companyPills.length > 0 && <div className="pill-row" role="group" aria-label={t(medium === 'text' ? 'nav.publishers' : 'nav.companies')}>
                  <span className="pill-label">{t(medium === 'text' ? 'nav.publishers' : 'nav.companies')}</span>
                  {(allCompanies ? companyPills : companyPills.filter((entry, index) => index < 12 || entry.id === company)).map(entry => <button key={entry.id} className={`chip ${company === entry.id ? 'active' : ''}`} aria-pressed={company === entry.id} onClick={() => pickCompany(entry.id)}>
                    {entry.name} <span>{entry.count}</span>
                  </button>)}
                  {companyPills.length > 12 && <button className="chip" aria-expanded={allCompanies} onClick={() => setAllCompanies(value => !value)}>{allCompanies ? t('pills.fewer') : t('pills.more', {n: companyPills.length - 12})}</button>}
                </div>}

                {tagOptions.length > 0 && <div className="pill-row" role="group" aria-label={t('nav.collections')}>
                  <span className="pill-label">{t('nav.collections')}</span>
                  {tagOptions.map(entry => <button key={entry.id} className={`chip ${tag === entry.id ? 'active' : ''}`} aria-pressed={tag === entry.id} onClick={() => setTag(tag === entry.id ? '' : entry.id)}>
                    {entry.name} <span>{entry.count}</span>
                  </button>)}
                </div>}

                {(companyName || family || franchise !== 'All' || tag || person) && <div className="active-filters">
                  {family && <button className="chip active" onClick={() => setUniverse('')}>{family.name} ✕</button>}
                  {companyName && <button className="chip active" onClick={() => setCompany('')}>{companyName} ✕</button>}
                  {franchise !== 'All' && <button className="chip active" onClick={() => setFranchise('All')}>{franchise} ✕</button>}
                  {tag && <button className="chip active" onClick={() => setTag('')}>{tagOptions.find(entry => entry.id === tag)?.name ?? tag} ✕</button>}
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

              {/* Two lines: whose project it is, then where the data comes from (TMDB asks for its notice). */}
              <footer className="site-footer">
                <p className="footer-main">
                  <span className="footer-brand">✳ FRAME</span>
                  <span>{t('footer.pre')} <a className="footer-org" href="https://github.com/MediaHub-Org" target="_blank" rel="noreferrer">MediaHub Org</a> {t('footer.mid')} <a className="footer-org" href="https://github.com/David7ce" target="_blank" rel="noreferrer">David7ce</a></span>
                  <a href="https://github.com/MediaHub-Org/visual-atlas" target="_blank" rel="noreferrer">{t('footer.source')}</a>
                  <span className="footer-warning">{t('footer.warning')}</span>
                </p>
                <p className="footer-credits">
                  {/* Wikis grouped by licence: Memory Alpha is CC BY-NC, the others CC BY-SA. */}
                  {medium === 'video' && dataset.chronologySources.length > 0 && <span>{t('inworld.footer')} {[...new Set(dataset.chronologySources.map(source => source.licence))].map((licence, group) => <span key={licence}>
                    {group > 0 && '; '}{dataset.chronologySources.filter(source => source.licence === licence).map((source, index) => <span key={source.name}>
                      {index > 0 && ', '}<a href={source.licenceUrl || undefined} target="_blank" rel="noreferrer">{source.name}</a>
                    </span>)} ({licence})
                  </span>)}</span>}
                  {medium === 'text' && dataset.textSources.map(source => <span key={source}><a href={source === 'anilist' ? 'https://anilist.co/' : 'https://comicvine.gamespot.com/'} target="_blank" rel="noreferrer">{t(`textSource.${source}`)}</a></span>)}
                  <span className="footer-tmdb"><a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer"><img src={`${BASE}tmdb-logo.svg`} alt="TMDB" width="44"/></a> {t('poster.attribution')}</span>
                </p>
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
      calendar={selectedWork?.inWorld ? dataset?.calendars.get(selectedWork.inWorld.calendarId) : undefined}
      onOpenOrder={openOrder}
      onWork={setSelected}
      remasterOriginal={selectedWork.remasterOf ? loaded?.worksById.get(selectedWork.remasterOf) : undefined}
      links={links}
      onAdaptation={openAdaptation}
      posters={posters}
      onPosterSaved={refreshPosters}
      onClose={closeDetail}
    />}
    {settingsOpen && <SettingsPanel onClose={closeSettings} posterCount={posters.ids.size} configured={tmdbConfigured}/>}
  </div>;
}
