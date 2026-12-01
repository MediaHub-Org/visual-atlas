import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {TV_FORMATS, TV_SUMMARIES, findTvVersion, tvVersionId, versionCountries, type TvFormat, type TvVersion} from '../tv-formats';
import type {TFn, Language} from '../i18n';
import {qty} from '../i18n';
import {TvIcon} from './TvIcon';
import {posterUrl, type PosterLookup} from '../poster';
import {BASE, DEV} from '../base';
import {tvCounts, type TvDetail} from '../tv-details';
import type {CardStyle} from '../settings';

function Artwork({id, kind, posters, className}: {id: string; kind: TvFormat['kind']; posters: PosterLookup; className: string}) {
  const url = posterUrl({id}, posters);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return <span className={className}>
    {url && url !== failedUrl ? <img src={url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailedUrl(url)}/> : <TvIcon kind={kind}/>}
  </span>;
}

function TvDetailPanel({format, version, counts, posters, language, t, onClose, onSelect}: {
  format: TvFormat; version: TvVersion; counts: ReturnType<typeof tvCounts>; posters: PosterLookup;
  language: Language; t: TFn; onClose: () => void; onSelect: (id: string) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const panel = closeRef.current?.closest('.detail');
      const elements = [...(panel?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, select, [tabindex]:not([tabindex="-1"])') ?? [])];
      if (!elements.length) return;
      if (event.shiftKey && document.activeElement === elements[0]) { event.preventDefault(); elements[elements.length - 1].focus(); }
      else if (!event.shiftKey && document.activeElement === elements[elements.length - 1]) { event.preventDefault(); elements[0].focus(); }
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('locked');
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('locked'); previous?.focus(); };
  }, [onClose]);
  const id = tvVersionId(format.id, version.country, version.variant);
  const summary = format.summary ?? TV_SUMMARIES[format.id];
  return <div className="overlay" onClick={onClose}>
    <aside className="detail" role="dialog" aria-modal="true" aria-labelledby="tv-detail-title" onClick={event => event.stopPropagation()}>
      <button ref={closeRef} className="close" aria-label={t('detail.close')} onClick={onClose}>✕</button>
      <div className="detail-art has-poster tv-detail-head"><Artwork key={id} id={id} kind={format.kind} posters={posters} className="tv-detail-art"/><div className="detail-art-text"><span>FRAME / TV</span><strong>{version.title}</strong></div></div>
      <div className="detail-body">
        <span className="eyebrow">{t('tv.title')} · {t('detail.seed')}</span>
        <h2 id="tv-detail-title">{version.title}</h2>
        <p className="detail-meta">{language === 'es' ? version.countryEs : version.country} · {version.year ?? t('detail.yearUnknown')} · {t(`tv.${format.kind}`)}{version.spinoff && ` · ${t('tv.spinoff')}`}</p>
        {(counts.seasons || counts.episodes) && <><p>{[counts.seasons && qty(t, counts.seasons, 'tv.season', 'tv.seasons'), counts.episodes && qty(t, counts.episodes, 'tv.episode', 'tv.episodes')].filter(Boolean).join(' · ')}</p><p className="muted">{t('tv.countsSource')}</p></>}
        <h3>{t('tv.formats')}</h3>
        <p>{language === 'es' ? format.titleEs ?? format.title : format.title} · {t('tv.origin')}: {language === 'es' ? format.originEs : format.origin}</p>
        {format.originNote && <p className="muted">{format.originNote[language]}</p>}
        {summary && <><h3>{t('tv.aboutFormat')}</h3><p>{summary[language]}</p></>}
        {format.versions.length > 1 && <><h3>{t('tv.related')}</h3><div className="tv-detail-related">{format.versions.filter(item => tvVersionId(format.id, item.country, item.variant) !== id).map(item => <button key={tvVersionId(format.id, item.country, item.variant)} className="chip" onClick={() => onSelect(tvVersionId(format.id, item.country, item.variant))}>{item.title} · {language === 'es' ? item.countryEs : item.country}</button>)}</div></>}
        <p className="muted">{t('tv.note')}</p>
      </div>
    </aside>
  </div>;
}

export function TvCatalogue({t, language, onLanguage, onHome, posters, cardStyle, onCardStyle, embedded = false}: {t: TFn; language: Language; onLanguage: (language: Language) => void; onHome: () => void; posters: PosterLookup; cardStyle: CardStyle; onCardStyle: (style: CardStyle) => void; embedded?: boolean}) {
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState('');
  const [kind, setKind] = useState('');
  const [origin, setOrigin] = useState('');
  const [versionCountry, setVersionCountry] = useState('');
  const [selectedId, setSelectedId] = useState(() => new URLSearchParams(location.search).get('tvwork') ?? '');
  const [details, setDetails] = useState<Record<string, TvDetail>>({});
  useEffect(() => {
    if (!DEV) return;
    let alive = true;
    fetch(`${BASE}data/tmdb_tv_details.json`).then(response => response.ok && response.headers.get('content-type')?.includes('json') ? response.json() : null)
      .then(data => { if (alive && data?.entries && typeof data.entries === 'object') setDetails(data.entries); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const origins = useMemo(() => [...new Map(TV_FORMATS.map(format => [format.origin, format.originEs])).entries()].sort((a, b) => a[1].localeCompare(b[1])), []);
  const countries = useMemo(() => {
    const all = new Map<string, string>();
    for (const format of TV_FORMATS) for (const version of format.versions) {
      const labels = version.countryEs.split(' / ');
      versionCountries(version).forEach((country, index) => all.set(country, labels[index] ?? country));
    }
    return [...all.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, []);
  const matches = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return TV_FORMATS.filter(format => (!family || family === format.id) && (!kind || kind === format.kind) && (!origin || origin === format.origin)).map(format => ({
      ...format,
      versions: format.versions.filter(version => (!versionCountry || versionCountries(version).includes(versionCountry)) && (!needle || `${format.title} ${format.titleEs ?? ''} ${format.origin} ${format.originEs} ${version.title} ${version.country} ${version.countryEs}`.toLocaleLowerCase().includes(needle))),
    })).filter(format => format.versions.length > 0);
  }, [query, family, kind, origin, versionCountry]);
  useEffect(() => {
    const onPop = () => setSelectedId(new URLSearchParams(location.search).get('tvwork') ?? '');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const openDetail = useCallback((id: string) => {
    const params = new URLSearchParams(location.search);
    if (params.get('media') !== 'tv') params.set('section', 'tv');
    params.set('tvwork', id);
    history.pushState(null, '', `${location.pathname}?${params}`);
    setSelectedId(id);
  }, []);
  const closeDetail = useCallback(() => {
    const params = new URLSearchParams(location.search);
    params.delete('tvwork');
    history.replaceState(null, '', `${location.pathname}?${params}`);
    setSelectedId('');
  }, []);
  const selection = findTvVersion(selectedId);
  const Root = embedded ? 'div' : 'main';
  return <Root className={`tv-page${embedded ? ' tv-embedded' : ''}`}>
    {!embedded && <header className="tv-header"><button className="brand" onClick={onHome}><span className="brand-icon">✳</span> FRAME<span className="brand-dot">.</span></button><div className="tv-header-actions"><button className="chip" aria-label={t('tv.language')} onClick={() => onLanguage(language === 'es' ? 'en' : 'es')}>{language === 'es' ? 'ES / EN' : 'EN / ES'}</button><button className="chip" onClick={onHome}>← {t('tv.back')}</button></div></header>}
    <section className="tv-content">
      {embedded && <button className="chip" onClick={onHome}>← {t('tv.back')}</button>}
      <div className="eyebrow"><span/> {t('tv.eyebrow')}</div>
      <h1>{t('tv.title')}</h1>
      <p className="tv-intro">{t('tv.intro')}</p>
      <label className="search tv-search"><span aria-hidden="true">⌕</span><input type="search" aria-label={t('tv.search')} placeholder={t('tv.search')} value={query} onChange={event => setQuery(event.target.value)}/></label>
      <div className="pill-row" role="group" aria-label={t('tv.formats')}><span className="pill-label">{t('tv.formats')}</span>{TV_FORMATS.map(format => <button key={format.id} className={`chip ${family === format.id ? 'active' : ''}`} aria-pressed={family === format.id} onClick={() => setFamily(family === format.id ? '' : format.id)}><Artwork id={`tv--${format.id}--logo`} kind={format.kind} posters={posters} className="tv-chip-art"/>{language === 'es' ? format.titleEs ?? format.title : format.title}</button>)}</div>
      <div className="pill-row" role="group" aria-label={t('tv.type')}><span className="pill-label">{t('tv.type')}</span>{(['reality', 'talent', 'cooking', 'dating', 'quiz'] as const).map(value => <button key={value} className={`chip ${kind === value ? 'active' : ''}`} aria-pressed={kind === value} onClick={() => setKind(kind === value ? '' : value)}><TvIcon kind={value} className="tv-chip-icon"/>{t(`tv.${value}`)}</button>)}</div>
      <div className="tv-country-filters">
        <label>{t('tv.originFilter')} <select value={origin} onChange={event => setOrigin(event.target.value)}><option value="">{t('filter.all')}</option>{origins.map(([value, es]) => <option key={value} value={value}>{language === 'es' ? es : value}</option>)}</select></label>
        <label>{t('tv.versionCountryFilter')} <select value={versionCountry} onChange={event => setVersionCountry(event.target.value)}><option value="">{t('filter.all')}</option>{countries.map(([value, es]) => <option key={value} value={value}>{language === 'es' ? es : value}</option>)}</select></label>
      </div>
      <div className="tv-display control-group" role="group" aria-label={t('control.display')}><span className="pill-label">{t('control.display')}</span><div className="segmented">{(['poster', 'text'] as const).map(style => <button key={style} className={cardStyle === style ? 'selected' : ''} aria-pressed={cardStyle === style} onClick={() => onCardStyle(style)}>{t(`card.${style}`)}</button>)}</div></div>
      <p className="results-count" role="status">{t('results.tvCount', {shown: matches.reduce((sum, format) => sum + format.versions.length, 0), total: TV_FORMATS.reduce((sum, format) => sum + format.versions.length, 0)})}</p>
      {matches.length === 0 && <p className="empty">{t('common.empty')}</p>}
      {matches.map(format => <section className="tv-family" key={format.id}>
        <div className="tv-family-header"><div className="tv-family-heading"><Artwork id={`tv--${format.id}--logo`} kind={format.kind} posters={posters} className="tv-family-icon"/><div><h2>{language === 'es' ? format.titleEs ?? format.title : format.title}</h2><span className="muted">{t(`tv.${format.kind}`)} · {t('tv.versions', {n: format.versions.length})} · {t('tv.origin')}: {language === 'es' ? format.originEs : format.origin}</span>{format.originNote && <div className="muted">{format.originNote[language]}</div>}{(format.summary ?? TV_SUMMARIES[format.id]) && <p className="tv-summary">{(format.summary ?? TV_SUMMARIES[format.id])[language]}</p>}</div></div></div>
        <div className={`grid tv-grid ${cardStyle === 'text' ? 'text-style' : ''}`}>{format.versions.map(version => { const id = tvVersionId(format.id, version.country, version.variant); const counts = tvCounts(details[id]); return <button type="button" className={`card tv-card ${cardStyle === 'text' ? 'text-card' : ''}`} key={id} onClick={() => openDetail(id)} aria-label={t('tv.openDetail', {title: version.title, country: language === 'es' ? version.countryEs : version.country})}>
          {cardStyle !== 'text' && <Artwork id={id} kind={format.kind} posters={posters} className="poster tv-card-art"/>}
          <strong className="card-title">{version.title}</strong><span className="card-format">{t(`tv.${format.kind}`)}{version.spinoff && ` · ${t('tv.spinoff')}`}</span><span className="card-dates">{t('card.release')}: {version.year ?? t('detail.yearUnknown')}</span><span className="text-franchise">{language === 'es' ? version.countryEs : version.country}</span>
          {(counts.seasons || counts.episodes) && <small className="tv-counts" title={t('tv.countsSource')}>{[counts.seasons && qty(t, counts.seasons, 'tv.season', 'tv.seasons'), counts.episodes && qty(t, counts.episodes, 'tv.episode', 'tv.episodes')].filter(Boolean).join(' · ')}</small>}
        </button>; })}</div>
      </section>)}
      <p className="muted tv-footnote">{t('tv.note')}</p>
      {!embedded && <p className="muted footer-tmdb"><img src={`${BASE}tmdb-logo.svg`} alt="TMDB" width="44"/> {t('poster.attribution')}</p>}
    </section>
    {selection && <TvDetailPanel format={selection.format} version={selection.version} counts={tvCounts(details[selectedId])} posters={posters} language={language} t={t} onClose={closeDetail} onSelect={openDetail}/>}
  </Root>;
}
