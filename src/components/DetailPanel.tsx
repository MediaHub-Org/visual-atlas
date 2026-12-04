import {useEffect, useRef, useState} from 'react';
import type {Work} from '../data';
import type {TFn} from '../i18n';
import {MiniWork, posterUrl, type PosterLookup} from './WorkCard';
import {formatSpan, type Calendar} from '../chronology';
import {BASE, DEV} from '../base';
import {placesOf} from '../locations';
import {useSettings} from '../settings';
import {formatRuntime} from '../runtime';
import {posterSource} from '../poster';
import {posterId} from '../poster-id';
import {linkFromSource, mergeOriginLinks, sourceUrl} from '../source-link';

export type AdaptationLink = {workId: string; title: string; year: number | null; kind: string; certainty: 'unknown' | 'estimated' | 'confirmed'};

export function DetailPanel({work, t, tags, onPerson, calendar, universe, franchiseGroups, onFranchise, onOpenOrder, onWork, links, onAdaptation, posters, remasterOriginal, onPosterSaved, onReviewSaved, onClose}: {
  work: Work;
  t: TFn;
  tags: {id: string; name: string}[];
  onPerson: (id: number) => void;
  calendar?: Calendar;
  universe: {id: string; label: string; position: number; total: number; prev?: {id: string; title: string}; next?: {id: string; title: string}}[];
  franchiseGroups: {id: string; name: string; works: Work[]}[];
  onFranchise: (name: string) => void;
  onOpenOrder: (sequenceId: string, workId: string) => void;
  onWork: (id: string) => void;
  links: {asSource: AdaptationLink[]; asAdapted: AdaptationLink[]};
  onAdaptation: (id: string) => void;
  posters: PosterLookup;
  /** The film or series this work re-releases, when it is a remaster. */
  remasterOriginal?: Work;
  onPosterSaved: () => void;
  onReviewSaved?: () => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const panel = closeRef.current?.closest('.detail') as HTMLElement | null;
      if (!panel) return;
      const focusable = [...panel.querySelectorAll<HTMLElement>('button, a[href], input, textarea, select, summary, [tabindex]:not([tabindex="-1"])')]
        .filter(element => !element.hasAttribute('disabled'));
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('locked');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('locked');
      previous?.focus();
    };
  }, [onClose]);

  const posterUrlValue = posterUrl(work, posters);
  const [failedPoster, setFailedPoster] = useState<string | null>(null);
  const poster = posterUrlValue === failedPoster ? null : posterUrlValue;
  const source = poster ? posterSource(work, posters) : null;
  const imageId = poster && posterId(work, posters.ids);
  const creditsUrl = work.credits ? sourceUrl('tmdb', work.credits.tmdbId, work.credits.kind === 'tv' ? 'series' : 'film') : null;
  const origins = mergeOriginLinks(work.originLinks ?? [], linkFromSource(source), creditsUrl ? {provider: 'TMDB', label: 'TMDB', url: creditsUrl} : null);
  const {language} = useSettings();
  const places = placesOf(work.id);
  return <div className="overlay" onClick={onClose}>
    <aside className="detail" role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={event => event.stopPropagation()}>
      <button ref={closeRef} className="close" aria-label={t('detail.close')} onClick={onClose}>✕</button>
      <div className={`detail-art ${poster ? 'has-poster' : ''}`} style={{'--poster': work.color} as React.CSSProperties}>
        {/* The poster twice: blurred as the backdrop, and whole (portrait, uncropped) beside the title. */}
        {poster && <img className="detail-poster" src={poster} alt="" decoding="async" referrerPolicy="no-referrer"/>}
        {poster && <img className="detail-portrait" src={poster} alt={work.title} decoding="async" referrerPolicy="no-referrer" onError={() => setFailedPoster(poster)}/>}
        <div className="detail-art-text">
          <span>FRAME / {work.format.toUpperCase()}</span>
          <strong>{work.title}</strong>
        </div>
        {DEV && (work.medium === 'text' || work.medium === 'game') && <CoverUpload work={work} t={t} onSaved={onPosterSaved}/>}
      </div>
      <div className="detail-body">
        <span className="eyebrow">{t('detail.collection')} / {t('detail.seed')}</span>
        <h2 id="detail-title">{work.title}</h2>
        {work.databaseOnly && <p className="muted">{t('detail.databaseOnly')}</p>}
        {work.sourceTitle && work.sourceTitle !== work.title && <p className="muted">{t('title.catalogue')}: {work.sourceTitle} · {t('title.imported')}</p>}
        <p className="detail-meta">
          {work.year ?? t('detail.yearUnknown')} · {t(`format.${work.format}`)}{work.gameKind && ` · ${t('game.expansion')}`}{work.anime && ` · ${t('format.Anime')}`}{work.cartoon && ` · ${t('format.Cartoon')}`}
          {work.runtime && <> · {formatRuntime(work.runtime)}</>}
        </p>
        {work.runtime && <p className="muted">{t('runtime.source')}</p>}
        {origins.length > 0 && <p className="muted detail-origin" title={t('detail.originHint')}>
          {t('detail.origin')}: {origins.map((link, index) => <span key={link.url}>{index > 0 && ' · '}<a href={link.url} target="_blank" rel="noreferrer">{link.label}</a></span>)}
        </p>}
        {work.releaseNote?.[language] && <p className="muted">{work.releaseNote[language]}</p>}
        {work.databaseReleases && work.databaseReleases.length > 0 && <section className="database-releases">
          <h3>{t('release.records')}</h3>
          <p className="muted">{t('release.provisional')}</p>
          <ul>{work.databaseReleases.map((release, index) => {
            const date = [release.year, release.month, release.day].filter(value => value !== null).map((value, part) => part ? String(value).padStart(2, '0') : String(value)).join('-');
            const sourceUrl = release.source_url && /^https:\/\//i.test(release.source_url) ? release.source_url : null;
            return <li key={index}>{date}{release.territory && ` · ${release.territory}`}{release.kind && ` · ${release.kind}`} · {release.source_title ? (sourceUrl ? <a href={sourceUrl} target="_blank" rel="noreferrer">{release.source_title}</a> : release.source_title) : t('release.noSource')}</li>;
          })}</ul>
        </section>}
        {poster && work.medium === 'text' && <p className="muted">{t('cover.editionNote')}</p>}
        {source && <p className="muted">{t('cover.source')}: {source.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.name}</a> : source.name}. {t('cover.rightsUnknown')}</p>}
        {DEV && imageId && <ImageProvenance key={`${imageId}:${posters.version}`} id={imageId} ext={posters.types?.[imageId] ?? 'jpg'} t={t}/>}
        {work.format !== 'Film' && work.format !== 'Short film' && work.format !== 'Motion comic' && work.format !== 'Graphic novel' && work.format !== 'Novel' && work.format !== 'Story collection' && work.format !== 'Video game' && <p className="muted">{t('card.finish')}: {work.finish ? <><a href={work.finish.source} target="_blank" rel="noreferrer">{work.finish.year}</a> ({t('card.finishSource')})</> : work.announced ? t('card.pending') : t('card.unknown')}</p>}
        {places.length > 0 && <p className="muted">{t('filter.city')}: {places.map((place, index) => <span key={place.id}>{index > 0 && ', '}<a href={place.url} target="_blank" rel="noreferrer">{language === 'es' ? place.nameEs : place.name}</a>{place.fictional && ` (${t('city.fictional')})`}</span>)}</p>}
        {work.remasterKind && <p className="muted">{t(`remaster.${work.remasterKind}`)}{remasterOriginal && <> · {t('remaster.of')} <button className="linklike" onClick={() => onWork(remasterOriginal.id)}>{remasterOriginal.title}</button></>}. {t('remaster.hint')}</p>}
        {work.announced && <p className="muted"><span className="mark">{t('status.announced')}</span> {t('status.announcedHint')}</p>}
        {work.yearImported && <p className="muted">{t(work.yearImportedGame ? 'detail.yearImportedGame' : work.medium === 'text' ? 'detail.yearImportedText' : 'detail.yearImported')}</p>}
        {work.yearFromDatabase && <p className="muted">{t('detail.yearDatabase')}</p>}
        {work.medium === 'text' && !work.creators.startsWith('Not supplied') && <p className="muted">{t('detail.creators')}: {work.creators}</p>}
        {work.publisher && <p className="muted">{t('detail.publisher')}: {work.publisher}</p>}
        {work.developer && <p className="muted">{t('detail.developer')}: {work.developer}</p>}
        {work.gamePublishers && <p className="muted">{t('detail.gamePublishers')}: {work.gamePublishers.join(' · ')}</p>}
        {work.platforms && work.platforms.length > 0 && <p className="muted">{t('detail.platforms')}: {work.platforms.join(' · ')}</p>}
        {work.gameMetadataImported && <p className="muted">{t('detail.gameMetadataSource')}</p>}
        {work.editorialSource && <p className="muted"><a href={work.editorialSource} target="_blank" rel="noreferrer">{t('detail.editorialSource')}</a></p>}
        {franchiseGroups.length > 0 && <section className="detail-groups">
          <h3>{t('detail.franchises')}</h3>
          {franchiseGroups.map(group => <div className="detail-group" key={group.id}>
            <div className="detail-group-head"><strong>{group.name}</strong><span className="muted">{t('detail.groupCount', {n: group.works.length})}</span></div>
            <div className="detail-group-preview">{group.works.slice(0, 4).map(item => <MiniWork key={item.id} work={item} t={t} posters={posters} onSelect={onWork} focus={item.id === work.id}/>)}</div>
            <button className="chip detail-group-open" onClick={() => onFranchise(group.name)}>{t('detail.openFranchise', {name: group.name})} →</button>
          </div>)}
          <p className="muted">{t('detail.groupsNote')}</p>
        </section>}
        {work.inWorld && calendar && <InWorldDates work={work} calendar={calendar} t={t}/>}
        {universe.length > 0 && <section className="universe">
          <h3>{t('universe.title')}</h3>
          {universe.map(entry => <div className="universe-row" key={entry.id}>
            <strong>{entry.label}</strong>
            <span className="muted">{t('universe.position', {n: entry.position, total: entry.total})}</span>
            <div className="universe-nav">
              <button disabled={!entry.prev} onClick={() => entry.prev && onWork(entry.prev.id)} title={entry.prev?.title}>← {t('universe.prev')}</button>
              <button disabled={!entry.next} onClick={() => entry.next && onWork(entry.next.id)} title={entry.next?.title}>{t('universe.next')} →</button>
              <button className="primary" onClick={() => onOpenOrder(entry.id, work.id)}>{t('universe.open')}</button>
            </div>
          </div>)}
          <p className="muted">{t('universe.note')}</p>
        </section>}
        <Adaptations work={work} links={links} t={t} onOpen={onAdaptation}/>
        <h3>{t('detail.story')}</h3>
        <p>{work.description}</p>
        {work.medium === 'video' && <Credits work={work} t={t} onPerson={onPerson}/>}
        {tags.length > 0 && <>
          <h3>{t('detail.tags')}</h3>
          <div className="franchise-chips">{tags.map(entry => <span className="chip" key={entry.id}>{entry.name}</span>)}</div>
          <p className="muted">{t('detail.tagsNote')}</p>
        </>}
        <h3>{t('detail.note')}</h3>
        <p>{t('detail.noteBody')}</p>
        {DEV && <LocalReview key={work.id} workId={work.id} t={t} onSaved={onReviewSaved}/>}
      </div>
    </aside>
  </div>;
}

type ImageNotes = {sha256: string; revision: number; attribution: string; licence: string; sourceUrl: string};

/** Local notes are attached to the image's content hash, never to an unrelated replacement. */
function ImageProvenance({id, ext, t}: {id: string; ext: string; t: TFn}) {
  const [notes, setNotes] = useState<ImageNotes | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const url = `${BASE}api/posters/provenance?workId=${encodeURIComponent(id)}&ext=${encodeURIComponent(ext)}`;
  useEffect(() => {
    const controller = new AbortController();
    fetch(url, {signal: controller.signal}).then(response => { if (!response.ok) throw new Error(); return response.json(); })
      .then(setNotes).catch(() => { if (!controller.signal.aborted) setError(t('imageNotes.error')); });
    return () => controller.abort();
  }, [url, t]);
  async function save() {
    if (!notes) return;
    setSaving(true); setError('');
    try {
      const response = await fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(notes)});
      if (response.status === 409) { setError(t('imageNotes.conflict')); return; }
      if (!response.ok) throw new Error();
      setNotes(await response.json()); setError(t('imageNotes.saved'));
    } catch { setError(t('imageNotes.error')); } finally { setSaving(false); }
  }
  return <details className="image-notes">
    <summary>{t('imageNotes.title')}</summary>
    <p className="muted">{t('imageNotes.note')}</p>
    {notes && <div className="review-form">
      <label>{t('imageNotes.source')}<input type="url" maxLength={2000} value={notes.sourceUrl} placeholder="https://" onChange={event => setNotes({...notes, sourceUrl: event.target.value})}/></label>
      <label>{t('imageNotes.attribution')}<input maxLength={1000} value={notes.attribution} onChange={event => setNotes({...notes, attribution: event.target.value})}/></label>
      <label>{t('imageNotes.licence')}<input maxLength={1000} value={notes.licence} onChange={event => setNotes({...notes, licence: event.target.value})}/></label>
      <div><button type="button" className="chip" disabled={saving} onClick={() => void save()}>{t('imageNotes.save')}</button></div>
    </div>}
    {error && <p role="status">{error}</p>}
  </details>;
}

type LocalReviewRecord = {title: string; synopsis: string | null; review_status: 'needs_review' | 'reviewed' | 'rejected'; reviewed_at: string | null; reviewed_by: string | null; editorial_source_url: string | null; editorial_revision: number};

/** Inspect the local editorial record without treating its contents as verified. */
function LocalReview({workId, t, onSaved}: {workId: string; t: TFn; onSaved?: () => void}) {
  const [result, setResult] = useState<{work: LocalReviewRecord | null; database: boolean} | 'error' | null>(null);
  const [title, setTitle] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [source, setSource] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    fetch(`${BASE}api/atlas/work?id=${encodeURIComponent(workId)}`, {signal: controller.signal})
      .then(response => { if (!response.ok) throw new Error(); return response.json(); })
      .then(data => { setResult(data); if (data.work) { setTitle(data.work.title); setSynopsis(data.work.synopsis ?? ''); setSource(data.work.editorial_source_url ?? ''); } })
      .catch(() => { if (!controller.signal.aborted) setResult('error'); });
    return () => controller.abort();
  }, [workId]);
  async function save(status: 'needs_review' | 'reviewed') {
    if (!result || result === 'error' || !result.work) return;
    if (!title.trim() || (status === 'reviewed' && !source.trim())) { setMessage(t('review.required')); return; }
    setSaving(true); setMessage('');
    try {
      const response = await fetch(`${BASE}api/atlas/work?id=${encodeURIComponent(workId)}`, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({title, synopsis, source, status, revision: result.work.editorial_revision}),
      });
      if (response.status === 409) { setMessage(t('review.conflict')); return; }
      if (!response.ok) throw new Error();
      const updated = await fetch(`${BASE}api/atlas/work?id=${encodeURIComponent(workId)}`);
      if (!updated.ok) throw new Error();
      setResult(await updated.json());
      setMessage(t('review.saved'));
      onSaved?.();
    } catch { setMessage(t('review.saveError')); }
    finally { setSaving(false); }
  }
  let savedSource: string | null = null;
  if (result && result !== 'error' && result.work?.editorial_source_url) {
    try { const url = new URL(result.work.editorial_source_url); if (url.protocol === 'https:') savedSource = url.href; } catch { /* Invalid legacy reference. */ }
  }
  return <section className="local-review" aria-live="polite">
    <h3>{t('review.title')}</h3>
    {result === null ? <p className="muted">{t('review.loading')}</p>
      : result === 'error' ? <p className="muted">{t('review.error')}</p>
      : !result.database ? <p className="muted">{t('review.noDatabase')}</p>
      : !result.work ? <p className="muted">{t('review.noRecord')}</p>
      : <>
        <p><strong>{t('review.state')}:</strong> {t(`review.${result.work.review_status}`)}</p>
        <p className="muted">{t('review.explanation')}</p>
        <div className="review-form">
          <label>{t('review.databaseTitle')}<input value={title} maxLength={500} onChange={event => setTitle(event.target.value)}/></label>
          <label>{t('review.databaseSynopsis')}<textarea value={synopsis} maxLength={10000} rows={4} onChange={event => setSynopsis(event.target.value)}/></label>
          <label>{t('review.source')}<input type="url" value={source} maxLength={2000} placeholder="https://" onChange={event => setSource(event.target.value)}/></label>
          {savedSource && <a href={savedSource} target="_blank" rel="noreferrer">{t('review.openSource')}</a>}
          <p className="muted">{t('review.sourceNote')}</p>
          <div className="review-actions">
            <button type="button" className="chip" disabled={saving} onClick={() => void save('needs_review')}>{t('review.saveDraft')}</button>
            <button type="button" className="chip" disabled={saving} onClick={() => void save('reviewed')}>{t('review.markReviewed')}</button>
          </div>
          {message && <p role="status">{message}</p>}
        </div>
        {result.work.reviewed_at && <p className="muted">{t('review.date')}: {result.work.reviewed_at}{result.work.reviewed_by && ` · ${result.work.reviewed_by}`}</p>}
      </>}
  </section>;
}

/** "Add cover": the owner picks an image file for a comic or manga; the local server stores it. */
function CoverUpload({work, t, onSaved}: {work: Work; t: TFn; onSaved: () => void}) {
  const [message, setMessage] = useState('');
  async function upload(file: File | undefined) {
    if (!file) return;
    setMessage('');
    try {
      const response = await fetch(`/api/posters/upload?workId=${encodeURIComponent(work.id)}`, {method: 'POST', headers: {'Content-Type': file.type}, body: file});
      if (!response.ok) throw new Error();
      onSaved();
    } catch {
      setMessage(t('cover.error'));
    }
  }
  return <label className="poster-jump cover-upload">{t('cover.add')}
    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { void upload(event.target.files?.[0]); event.target.value = ''; }}/>
    {message && <small role="alert">{message}</small>}
  </label>;
}

/** "Adapted as" / "Based on": links between a text work and a video work, both ways. */
function Adaptations({work, links, t, onOpen}: {work: Work; links: {asSource: AdaptationLink[]; asAdapted: AdaptationLink[]}; t: TFn; onOpen: (id: string) => void}) {
  const groups = [
    {key: 'adapt.adaptedAs' as const, items: links.asSource},
    {key: 'adapt.basedOn' as const, items: links.asAdapted},
  ].filter(group => group.items.length > 0);
  if (groups.length === 0) return work.medium === 'text' ? <section className="adaptations"><h3>{t('adapt.title')}</h3><p className="muted">{t('adapt.none')}</p></section> : null;
  return <section className="adaptations">
    <h3>{t('adapt.title')}</h3>
    {groups.map(group => <div key={group.key}>
      <strong>{t(group.key)}</strong>
      <div className="group-items">{group.items.map(link => <button key={`${group.key}:${link.workId}:${link.kind}`} onClick={() => onOpen(link.workId)}>
        {link.title} <small>({link.year ?? t('detail.yearUnknown')}) · {t(`adapt.kind.${link.kind}` as 'adapt.kind.other')}</small>
        <span className={`badge ${link.certainty === 'unknown' ? 'proposal' : ''}`} title={t('sequence.badgeHint')}>{t(`adapt.certainty.${link.certainty}`)}</span>
      </button>)}</div>
    </div>)}
  </section>;
}

const QUALIFIER_KEYS = {
  circa: 'inworld.circa', open_after: 'inworld.openAfter', days_before: 'inworld.daysBefore',
} as const;

function InWorldDates({work, calendar, t}: {work: Work; calendar: Calendar; t: TFn}) {
  const inWorld = work.inWorld!;
  return <section className="inworld">
    <h3>{t('inworld.title')}</h3>
    <ul>{inWorld.periods.map((period, index) => <li key={index}>
      <strong>{formatSpan(period, calendar)}</strong>
      {period.qualifier !== 'exact' && <small> · {t(QUALIFIER_KEYS[period.qualifier])}</small>}
      {period.label && <small> · {period.label}</small>}
    </li>)}</ul>
    <p className="muted">{t('inworld.source')} <a href={inWorld.url} target="_blank" rel="noreferrer">{inWorld.page}</a>{inWorld.licence && ` (${inWorld.licence})`}</p>
  </section>;
}

function PersonLinks({people, t, onPerson}: {people: {id: number; name: string; character?: string | null}[]; t: TFn; onPerson: (id: number) => void}) {
  return <>{people.map((entry, index) => <span key={entry.id}>
    {index > 0 && ', '}
    <button className="person" title={t('credits.filter', {name: entry.name})} onClick={() => onPerson(entry.id)}>{entry.name}</button>
    {entry.character && <small> {t('credits.as')} {entry.character}</small>}
  </span>)}</>;
}

function Credits({work, t, onPerson}: {work: Work; t: TFn; onPerson: (id: number) => void}) {
  const credits = work.credits;
  if (!credits) return <>
    <h3>{t('detail.credits')}</h3>
    <p className="muted">{t('credits.none')}</p>
  </>;
  const creators = credits.kind === 'tv';
  return <>
    <h3>{t('detail.credits')}</h3>
    <dl className="credits">
      {credits.directors.length > 0 && <><dt>{t('credits.director')}</dt><dd><PersonLinks people={credits.directors} t={t} onPerson={onPerson}/></dd></>}
      {credits.writers.length > 0 && <><dt>{creators ? t('credits.creator') : t('credits.writer')}</dt><dd><PersonLinks people={credits.writers} t={t} onPerson={onPerson}/></dd></>}
      {credits.cast.length > 0 && <><dt>{t('credits.cast')}</dt><dd><PersonLinks people={credits.cast} t={t} onPerson={onPerson}/></dd></>}
    </dl>
    <p className="muted">{t('credits.source')} <a href={`https://www.themoviedb.org/${credits.kind}/${credits.tmdbId}`} target="_blank" rel="noreferrer">TMDB #{credits.tmdbId}</a></p>
  </>;
}
