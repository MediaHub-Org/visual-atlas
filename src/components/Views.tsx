import {useEffect, useState} from 'react';
import type {Dataset, Work} from '../data';
import {qty, type TFn} from '../i18n';
import {CompanyTree} from './CompanyTree';
import {AxisView} from './AxisView';
import {publicationOrder, type Catalogue} from '../medium';
import {buildBlocks} from '../families';
import {formatSpan, primaryOf} from '../chronology';
import {MiniWork, type PosterLookup} from './WorkCard';
import {useSettings} from '../settings';

export function SequenceView({dataset, works, t, posters, medium = 'video', onSelect, openId = '', focusWork = '', axis = false, onAxis}: {
  dataset: Dataset;
  works: Work[];
  t: TFn;
  posters: PosterLookup;
  /** Read mode has no in-world order yet: it lists works grouped by series, unordered. */
  medium?: Catalogue;
  onSelect: (id: string) => void;
  /** Show each universe on its own calendar axis instead of the editorial lists. */
  axis?: boolean;
  onAxis?: (axis: boolean) => void;
  /** The one sequence to show open (arriving from a work's card); none opens by default. */
  openId?: string;
  focusWork?: string;
}) {
  const {language} = useSettings();
  useEffect(() => {
    if (!openId) return;
    document.getElementById(`seq-${openId}`)?.scrollIntoView({block: 'start'});
    document.getElementById(`seq-${openId}-${focusWork}`)?.scrollIntoView({block: 'center'});
  }, [openId, focusWork]);
  const visible = new Set(works.map(work => work.id));
  const sequences = dataset.sequences
    .map(sequence => ({...sequence, items: sequence.items.filter(item => visible.has(item.workId))}))
    .filter(sequence => sequence.items.length > 0);
  const placed = new Set(sequences.flatMap(sequence => sequence.items.map(item => item.workId)));
  const calendars = [...dataset.calendars.values()];
  const read = medium === 'text';
  const showAxis = axis && calendars.length > 0 && !read;
  const franchiseOf = new Map(dataset.franchises.map(franchise => [franchise.id, franchise]));
  const continuityLabel = new Map(dataset.sequences.map(sequence => [sequence.continuityId, `${sequence.franchise} / ${sequence.continuity}`]));

  // One block per family (Marvel, DC) or franchise; one lane per continuity. Blocks
  // with no visible work are not shown, and lanes are never merged.
  const blocks = buildBlocks(dataset.franchises, dataset.families).map(block => {
    const ids = new Set(block.franchiseIds);
    const lanes = block.franchiseIds.flatMap(id => sequences.filter(sequence => sequence.franchiseId === id));
    const blockPlaced = new Set(lanes.flatMap(sequence => sequence.items.map(item => item.workId)));
    const members = works.filter(work => work.memberships.some(m => ids.has(m.franchiseId)));
    // Comics and manga have no story order: they get a publication-order line, in Read and in All alike.
    const printed = members.filter(work => work.medium === 'text');
    const games = members.filter(work => !blockPlaced.has(work.id) && work.medium === 'game');
    const unplaced = members.filter(work => !blockPlaced.has(work.id) && work.medium !== 'text' && work.medium !== 'game');
    const calendar = calendars.find(entry => block.franchiseIds.some(id => franchiseOf.get(id)?.name === entry.franchise));
    const notes = new Map((dataset.families.find(family => family.id === block.id)?.sameWorld ?? []).map(note => [note.continuityId, note.asContinuityId]));
    return {...block, lanes, members, unplaced, printed, games, calendar, notes};
  }).filter(block => block.members.length > 0 || block.lanes.length > 0);
  const orphans = works.filter(work => work.medium !== 'text' && !placed.has(work.id) && !blocks.some(block => block.members.includes(work)));
  const openByDefault = blocks.length <= 3;
  const hasDates = calendars.some(calendar => works.some(work => work.inWorld?.calendarId === calendar.id));
  // When the story happens, in the universe's own calendar; absent when no source dates it.
  const inWorldOf = (work: Work) => {
    const calendar = work.inWorld && dataset.calendars.get(work.inWorld.calendarId);
    const period = work.inWorld && primaryOf(work.inWorld.periods);
    const span = calendar && period ? `${period.qualifier === 'circa' ? 'c. ' : ''}${formatSpan(period, calendar)}` : '';
    // An alternate Earth (Fantastic Four: Earth-828) says so: it is not on the main timeline.
    return span && period?.start !== null ? (period?.label ? `${span} · ${period.label}` : span) : undefined;
  };
  // Undated works go last; ties keep the release order.
  const byInWorldStart = (list: Work[]) => [...list].sort((a, b) =>
    (primaryOf(a.inWorld?.periods ?? [])?.start ?? Infinity) - (primaryOf(b.inWorld?.periods ?? [])?.start ?? Infinity) || (a.year ?? 0) - (b.year ?? 0));
  // The same cards as the release timeline; a lane card carries its position.
  const card = (work: Work | undefined, key: string, sequenceId = '', position?: number, extra = '') => work && <MiniWork key={key}
    work={work} t={t} posters={posters} onSelect={onSelect}
    id={sequenceId ? `seq-${sequenceId}-${work.id}` : undefined}
    focus={work.id === focusWork && sequenceId === openId}
    badge={position} when={inWorldOf(work)} yearInNote note={`${work.year ?? t('detail.yearUnknown')} · ${t(`format.${work.format}`)}${extra}`}/>;

  return <div className="groups universe-blocks">
    <p>{t(read ? 'universe.readNote' : 'sequence.note')}</p>
    {showAxis && !hasDates && <div className="empty">{t('axis.none')}</div>}
    {blocks.map(block => {
      const onAxisNow = showAxis && block.calendar !== undefined;
      return <details key={`${block.id}:${openId}`} id={`block-${block.id}`} className="universe-block"
        open={openByDefault || block.lanes.some(lane => lane.id === openId) || onAxisNow}>
        <summary>
          <strong>{block.name}</strong>
          <small className="basis">{!read && block.lanes.length > 0 ? `${block.lanes.length} ${t(block.lanes.length === 1 ? 'universe.laneOne' : 'universe.lanesCount')} · ` : ''}{qty(t, block.members.length, 'noun.work', 'noun.works')}</small>
          {block.family && (dataset.families.find(family => family.id === block.id)?.theory
            ? <span className="badge proposal" title={t('universe.theoryHint')}>{t('universe.theory')}</span>
            : <span className="badge" title={t('universe.familyHint')}>{t('universe.family')}</span>)}
          {!read && block.lanes.length > 0 && <span className="badge proposal" title={t('sequence.badgeHint')}>{t('sequence.badge')}</span>}
        </summary>
        {/* Only a universe with in-world dates (its own calendar) can switch; elsewhere there is nothing to switch to. */}
        {block.calendar && onAxis && !read && <div className="axis-switch">
          <div className="segmented" role="group" aria-label={t('view.sequence')}>
            <button className={!onAxisNow ? 'selected' : ''} aria-pressed={!onAxisNow} onClick={() => onAxis(false)}>{t('universe.lanes')}</button>
            <button className={onAxisNow ? 'selected' : ''} aria-pressed={onAxisNow} onClick={() => onAxis(true)}>{t('view.axis')}</button>
          </div>
          <span className="muted">{t('axis.toggleHint', {calendar: block.calendar.name})}</span>
        </div>}
        {onAxisNow && block.calendar && <AxisView dataset={dataset} works={works} calendarId={block.calendar.id} posters={posters} t={t} onSelect={onSelect}/>}
        {!onAxisNow && <>
          {!block.calendar && !read && <p className="lane-note">{t('universe.noDates')}</p>}
          <div className="lanes">
            {block.lanes.map(lane => {
              const same = block.notes.get(lane.continuityId);
              return <section key={lane.id} id={`seq-${lane.id}`} className={`lane ${lane.id === openId ? 'open' : ''}`}>
                <h4>{block.franchiseIds.length > 1 && <small>{lane.franchise}</small>}{language === 'es' ? lane.continuityEs ?? lane.continuity : lane.continuity}
                  <small className="basis">{lane.sourceUrl ? t('sequence.badge') : lane.basis.replace(/_/g, ' ')} · {lane.items.length}</small></h4>
                {same && <p className="lane-note">{t('universe.sameWorld')} {continuityLabel.get(same) ?? same}</p>}
                {lane.sourceUrl && <p className="lane-note"><a href={lane.sourceUrl} target="_blank" rel="noreferrer">{t('sequence.source')}</a></p>}
                <div className="lane-works">{lane.items.map(item => card(dataset.worksById.get(item.workId), item.workId, lane.id, item.position))}</div>
              </section>;
            })}
          </div>
          {/* Read has no story order: one line per universe in publication order (first year of each series). */}
          {block.printed.length > 0 && <section className="lane open">
            <h4>{t('universe.publicationOrder')}<small className="basis plain">{t('universe.publicationBasis')} · {block.printed.length}</small></h4>
            <div className="lane-works">{publicationOrder(block.printed).map((work, index) => card(work, work.id, '', work.year === null ? undefined : index + 1))}</div>
          </section>}
          {block.games.length > 0 && <section className="lane open">
            <h4>{t('game.storyUnknown')}<small className="basis plain">{t('game.releaseNotStory')} · {block.games.length}</small></h4>
            <div className="lane-works wide">{publicationOrder(block.games).map(work => card(work, work.id))}</div>
          </section>}
          {/* Works with no story-line position (series, mostly): in a universe with in-world dates they are
              shown open, ordered by when they happen; elsewhere they stay folded away. */}
          {!read && block.unplaced.length > 0 && <details open={block.calendar !== undefined}>
            <summary>{t(block.calendar ? 'sequence.unpositionedDated' : 'sequence.unpositioned')} · {block.unplaced.length}</summary>
            <div className="lane-works wide">{(block.calendar ? byInWorldStart(block.unplaced) : block.unplaced).map(work => card(work, work.id, '', undefined, block.calendar ? '' : ` · ${t('sequence.positionUnknown')}`))}</div>
          </details>}
        </>}
      </details>;
    })}
    {orphans.length > 0 && <details>
      <summary>{t('sequence.unpositioned')} · {orphans.length}</summary>
      <div className="lane-works wide">{orphans.map(work => card(work, work.id, '', undefined, ` · ${t('sequence.positionUnknown')}`))}</div>
    </details>}
  </div>;
}

export function HierarchyView({dataset, t, onFranchise, focusCompany}: {
  dataset: Dataset;
  t: TFn;
  onFranchise: (name: string) => void;
  focusCompany?: string;
}) {
  const [mode, setMode] = useState<'corporate' | 'studio'>('corporate');
  return <section className="hierarchy">
    <div className="hierarchy-head">
      <div className="segmented" role="group" aria-label={t('hierarchy.groupBy')}>
        <button className={mode === 'corporate' ? 'selected' : ''} aria-pressed={mode === 'corporate'} onClick={() => setMode('corporate')}>{t('hierarchy.corporate')}</button>
        <button className={mode === 'studio' ? 'selected' : ''} aria-pressed={mode === 'studio'} onClick={() => setMode('studio')}>{t('hierarchy.studioAssociations')}</button>
      </div>
      <p>{t('hierarchy.note')}</p>
      {mode === 'studio' && <p>{t('hierarchy.modeNote')}</p>}
    </div>
    <CompanyTree dataset={dataset} mode={mode} t={t} onFranchise={onFranchise} focusId={focusCompany}/>
  </section>;
}
