import {useMemo, useState} from 'react';
import type {Dataset} from '../data';
import {BASE} from '../base';
import type {TFn} from '../i18n';
import {inCatalogue, type Catalogue} from '../medium';

/** Icon of each catalogue, shown alone on the narrow sidebar rail. */
export const MEDIUM_ICON: Record<Catalogue, string> = {all: '✳', video: '▶', text: '❏', game: '🎮'};
const CATALOGUES: Catalogue[] = ['all', 'video', 'text', 'game'];
/** How many media groups the sidebar lists before "More". */
const SHORT_LIST = 10;

/** All | Watch | Read catalogue switch. It lives only in the sidebar and on the welcome page. */
export function MediaSwitch({medium, onMedium, t}: {medium: Catalogue | null; onMedium: (medium: Catalogue) => void; t: TFn}) {
  return <div className="segmented media-switch" role="group" aria-label={t('media.label')}>
    {CATALOGUES.map(option => <button key={option} className={medium === option ? 'selected' : ''} aria-pressed={medium === option} aria-label={t(`media.${option}`)} title={t(`media.${option}Hint`)} onClick={() => onMedium(option)}>
      <i aria-hidden="true">{MEDIUM_ICON[option]}</i><b>{t(`media.${option}`)}</b>
    </button>)}
  </div>;
}

/**
 * The sidebar is a short list: the catalogue switch and the media groups (Disney, Warner Bros., Sony,
 * Hitotsubashi...) that own the works on show, largest first. A group opens to its companies (studios and
 * publishers); universes are pills on the dashboard, not a sidebar list.
 */
export function Sidebar({dataset, t, medium, onMedium, company, onCompany, onHome, onTv}: {
  dataset: Dataset;
  t: TFn;
  medium: Catalogue;
  onMedium: (medium: Catalogue) => void;
  /** Selected company id, or '' for none. */
  company: string;
  onCompany: (id: string) => void;
  onHome: () => void;
  onTv: () => void;
}) {
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<string>('');
  // Works of the open catalogue, to count each company's share.
  const shown = useMemo(() => new Set(dataset.works.filter(work => inCatalogue(work.medium, medium)).map(work => work.id)), [dataset, medium]);
  const count = (id: string) => (dataset.companies.get(id)?.subtreeWorkIds ?? []).filter(workId => shown.has(workId)).length;
  // Groups covering exactly the same works are one row: Pokemon is co-owned by Nintendo, The Pokemon Company,
  // Game Freak and Creatures, and none owns the others, so four identical rows would only repeat each other.
  const groups = useMemo(() => {
    const rows = new Map<string, {id: string; ids: string[]; names: string[]; count: number; franchises: number}>();
    for (const id of dataset.roots) {
      const works = (dataset.companies.get(id)?.subtreeWorkIds ?? []).filter(workId => shown.has(workId)).sort();
      if (works.length === 0) continue;
      const key = works.join('|');
      const row = rows.get(key) ?? {id, ids: [], names: [], count: works.length, franchises: new Set(works.flatMap(workId => dataset.worksById.get(workId)?.memberships.map(m => m.franchiseId) ?? [])).size};
      row.ids.push(id);
      row.names.push(dataset.companies.get(id)?.name ?? id);
      rows.set(key, row);
    }
    return [...rows.values()]
      .map(row => ({...row, name: row.names.join(' · ')}))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [dataset, shown]);
  // A media group spans two or more franchises (Comcast: Jurassic Park, Fast & Furious, Shrek...). A company
  // tied to one franchise is its producer or rights holder (Amblin for Jurassic Park, Danjaq for James Bond), even
  // with a label of its own: it already counts under the studio that owns the franchise, so it sits in a folded list.
  const majors = groups.filter(group => group.franchises >= 2);
  const producers = groups.filter(group => group.franchises < 2);
  const [showProducers, setShowProducers] = useState(false);
  // The group holding the selected company stays visible and open.
  const rootOf = (id: string): string => {
    let current = dataset.companies.get(id);
    while (current?.parentId && dataset.companies.has(current.parentId)) current = dataset.companies.get(current.parentId);
    return current?.id ?? id;
  };
  const selectedRoot = company ? rootOf(company) : '';
  const visible = more ? majors : majors.filter((entry, index) => index < SHORT_LIST || entry.ids.includes(selectedRoot));
  const producersOpen = showProducers || producers.some(entry => entry.ids.includes(selectedRoot));
  // A chain of single holding companies (Comcast > NBCUniversal) is skipped down to where it branches, so a group
  // opens straight onto its studios (Universal Pictures, Illumination, DreamWorks Animation).
  const children = (id: string): {id: string; name: string; count: number}[] => {
    const direct = directChildren(id);
    return direct.length === 1 && directChildren(direct[0].id).length > 1 ? children(direct[0].id) : direct;
  };
  const directChildren = (id: string) => (dataset.companies.get(id)?.childIds ?? [])
    .map(child => ({id: child, name: dataset.companies.get(child)?.name ?? child, count: count(child)}))
    .filter(entry => entry.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return <aside className="sidebar">
    <a className="brand" href={BASE} aria-label={t('nav.home')} onClick={event => { event.preventDefault(); onHome(); }}><span className="brand-icon">✳</span> FRAME<span className="brand-dot">.</span></a>
    <div className="sidebar-label">{t('brand.sub')}</div>

    <div className="side-scroll">
      <MediaSwitch medium={medium} onMedium={onMedium} t={t}/>
      <button className="chip tv-side-entry" title={t('tv.entry')} aria-label={t('tv.entry')} onClick={onTv}><span aria-hidden="true">▣</span><b>{t('tv.entry')}</b></button>

      <div className="side-filters">
        <div className="side-section">{t('nav.groups')}</div>
        {/* The only part of the sidebar that scrolls. */}
        <div className="side-list">
          {visible.map(group => {
            const kids = group.ids.length === 1 ? children(group.id) : [];
            const expanded = open === group.id || group.ids.includes(selectedRoot);
            return <div key={group.id}>
              <button className={`side-link side-family ${group.ids.includes(company) ? 'current' : ''}`} title={group.ids.length > 1 ? t('nav.groupShared') : undefined} aria-expanded={kids.length ? expanded : undefined}
                onClick={() => { onCompany(group.id); setOpen(expanded && company === group.id ? '' : group.id); }}>
                {kids.length > 0 ? <span className={`chevron small ${expanded ? 'open' : ''}`} aria-hidden="true"/> : <span className="chevron-space" aria-hidden="true"/>}
                <span>{group.name}</span><small className="side-count">{group.count}</small>
              </button>
              {expanded && kids.map(kid => <button key={kid.id} className={`side-link side-child ${company === kid.id ? 'current' : ''}`} onClick={() => onCompany(kid.id)}>
                <span>{kid.name}</span><small className="side-count">{kid.count}</small>
              </button>)}
            </div>;
          })}
          {majors.length > SHORT_LIST && <button className="side-link side-more" aria-expanded={more} onClick={() => setMore(value => !value)}>
            <span>{more ? t('pills.fewer') : t('pills.more', {n: majors.length - SHORT_LIST})}</span>
          </button>}
          {producers.length > 0 && <>
            <button className="side-section side-fold" aria-expanded={producersOpen} onClick={() => setShowProducers(value => !value)}>
              <span className={`chevron small ${producersOpen ? 'open' : ''}`} aria-hidden="true"/> {t('nav.producers')} · {producers.length}
            </button>
            {producersOpen && producers.map(entry => <button key={entry.id} className={`side-link side-child ${entry.ids.includes(company) ? 'current' : ''}`} title={entry.ids.length > 1 ? t('nav.groupShared') : undefined} onClick={() => onCompany(entry.id)}>
              <span>{entry.name}</span><small className="side-count">{entry.count}</small>
            </button>)}
          </>}
        </div>
        {company && <button className="side-link clear" onClick={() => onCompany(company)}>✕ <span>{dataset.companies.get(company)?.name ?? company}</span></button>}
      </div>
    </div>
  </aside>;
}
