import {useMemo} from 'react';
import type {Dataset, Work} from '../data';
import type {TFn} from '../i18n';
import type {Catalogue} from '../medium';
import {posterUrl, type PosterLookup} from './WorkCard';
import {MEDIUM_ICON} from './Sidebar';
import {buildBlocks} from '../families';

export type WelcomeTarget = {medium: Catalogue; view?: 'cards' | 'sequence' | 'timeline'; universe?: string; franchise?: string; decade?: number};

/** `count` items spread evenly over `list` (first and last included), so a sample spans the whole range. */
function spread<T>(list: T[], count: number): T[] {
  if (list.length <= count) return list;
  return Array.from({length: count}, (_, index) => list[Math.round(index * (list.length - 1) / (count - 1))]);
}

const released = (work: Work) => work.year !== null && !work.announced;
const byYear = (a: Work, b: Work) => (a.year ?? 0) - (b.year ?? 0) || a.title.localeCompare(b.title);

/** A cover, or the work's own colour with its initials when there is none. */
function Cover({work, posters, className = ''}: {work: Work; posters: PosterLookup; className?: string}) {
  const src = posterUrl(work, posters);
  return <span className={`w-cover ${className}`} style={{'--poster': work.color} as React.CSSProperties} title={`${work.title}${work.year ? ` (${work.year})` : ''}`}>
    <span>{work.title.slice(0, 2)}</span>
    {src && <img key={src} src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true; }}/>}
  </span>;
}

export function Welcome({dataset, posters, t, onEnter, onWork, onTv}: {
  dataset: Dataset;
  posters: PosterLookup;
  t: TFn;
  onEnter: (target: WelcomeTarget) => void;
  onWork: (id: string) => void;
  onTv: () => void;
}) {
  const data = useMemo(() => {
    const withCover = (work: Work) => posterUrl(work, posters) !== null;
    const video = dataset.works.filter(work => work.medium === 'video' && !work.remasterOf);
    const text = dataset.works.filter(work => work.medium === 'text');
    const game = dataset.works.filter(work => work.medium === 'game');
    const worldWorks = dataset.works.filter(work => !work.remasterOf);
    const presentFranchises = new Set(dataset.works.flatMap(work => work.memberships.map(m => m.franchiseId)));
    const universeCount = buildBlocks(dataset.franchises.filter(franchise => presentFranchises.has(franchise.id)), dataset.families).length;
    // The hero collage: one cover per stretch of the catalogue, oldest to newest.
    const sorted = video.filter(released).sort(byYear);
    const collage = spread(sorted.filter(withCover).length >= 12 ? sorted.filter(withCover) : sorted, 12);
    const fan = (list: Work[]) => {
      const dated = list.filter(released).sort(byYear);
      const pool = dated.length >= 3 ? dated : [...dated, ...list.filter(work => !released(work))];
      return spread(pool.filter(withCover).length >= 3 ? pool.filter(withCover) : pool, 3);
    };
    // Universes: families (Marvel, DC...) and the franchises outside them, the largest first.
    const inFamily = new Set(dataset.families.flatMap(family => family.franchiseIds));
    const universes = [
      ...dataset.families.map(family => ({key: `family:${family.id}`, name: family.name, target: {medium: 'all' as const, universe: family.id},
        works: worldWorks.filter(work => work.memberships.some(m => family.franchiseIds.includes(m.franchiseId)))})),
      ...dataset.franchises.filter(franchise => !inFamily.has(franchise.id)).map(franchise => ({key: `franchise:${franchise.id}`, name: franchise.name, target: {medium: 'all' as const, franchise: franchise.name},
        works: worldWorks.filter(work => work.memberships.some(m => m.franchiseId === franchise.id))})),
    ].filter(entry => entry.works.length > 0)
      .sort((a, b) => b.works.length - a.works.length || a.name.localeCompare(b.name))
      .slice(0, 8)
      .map(entry => {
        const dated = entry.works.filter(released).sort(byYear);
        const pool = dated.length >= 4 ? dated : [...dated, ...entry.works.filter(work => !released(work))];
        const years = dated.map(work => work.year!);
        return {...entry, covers: spread(pool.filter(withCover).length >= 4 ? pool.filter(withCover) : pool, 4), from: years[0], to: years[years.length - 1]};
      });
    // Works per decade, both catalogues.
    const all = dataset.works.filter(work => released(work) && !work.remasterOf);
    const years = all.map(work => work.year!);
    const first = Math.floor(Math.min(...years) / 10) * 10;
    const last = Math.floor(Math.max(...years) / 10) * 10;
    const decades = [];
    for (let decade = first; decade <= last; decade += 10) {
      const inDecade = all.filter(work => work.year! >= decade && work.year! < decade + 10);
      decades.push({decade, video: inDecade.filter(work => work.medium === 'video').length, text: inDecade.filter(work => work.medium === 'text').length, game: inDecade.filter(work => work.medium === 'game').length});
    }
    const peak = Math.max(...decades.map(entry => entry.video + entry.text + entry.game), 1);
    return {
      collage, universes, decades, peak, universeCount,
      fans: {video: fan(video), text: fan(text), game: fan(game)},
      stats: [
        {value: video.filter(work => work.format === 'Film').length, label: t('stats.films')},
        {value: video.filter(work => work.format === 'Series').length, label: t('stats.series')},
        {value: video.filter(work => work.anime).length, label: t('format.Anime')},
        {value: text.length, label: t('stats.textWorks')},
        {value: game.length, label: t('media.game')},
        {value: universeCount, label: t('stats.worlds')},
        {value: `${Math.min(...years)}–${Math.max(...years)}`, label: t('welcome.span')},
      ],
    };
  }, [dataset, posters, t]);

  return <section className="welcome">
    <div className="w-hero">
      <div className="w-hero-text">
        <div className="eyebrow"><span/>{t('hero.eyebrow')}</div>
        <h1>{t('hero.title')}<br/><em>{t('hero.titleEm')}</em></h1>
        <p>{t('welcome.body')}</p>
        <button className="w-btn" onClick={() => onEnter({medium: 'all'})}>{t('welcome.universeCount', {n: data.universeCount})} →</button>
        <div className="w-cta">
          {(['all', 'video', 'text', 'game'] as const).map(option => <button key={option} className={option === 'all' ? 'w-btn primary' : 'w-btn'} onClick={() => onEnter({medium: option})}>
            <i aria-hidden="true">{MEDIUM_ICON[option]}</i> {t(`media.${option}`)}
          </button>)}
        </div>
      </div>
      <div className="w-collage">
        {data.collage.map(work => <button key={work.id} className="w-collage-item" aria-label={work.title} onClick={() => onWork(work.id)}><Cover work={work} posters={posters}/></button>)}
      </div>
    </div>

    <div className="w-stats">
      {data.stats.map(stat => <div key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></div>)}
    </div>

    <div className="doors">
      {(['video', 'text', 'game'] as const).map(option => <button key={option} className="door" onClick={() => onEnter({medium: option})}>
        <span className="door-fan" aria-hidden="true">
          {data.fans[option].map(work => <Cover key={work.id} work={work} posters={posters}/>)}
        </span>
        <span className="door-body">
          <span className="door-icon" aria-hidden="true">{MEDIUM_ICON[option]}</span>
          <strong>{t(`media.${option}`)}</strong>
          <span className="door-hint">{t(`media.${option}Hint`)}</span>
          <span className="door-go">{t('welcome.enter')} →</span>
        </span>
      </button>)}
    </div>

    <div className="w-section">
      <div className="eyebrow"><span/>{t('welcome.universesEyebrow')}</div>
      <h2>{t('welcome.universesTitle')}</h2>
      <div className="w-universes">
        {data.universes.map(entry => <button key={entry.key} className="w-universe" onClick={() => onEnter(entry.target)}>
          <span className="w-mosaic" aria-hidden="true">{entry.covers.map(work => <Cover key={work.id} work={work} posters={posters}/>)}</span>
          <strong>{entry.name}</strong>
          <small>{t('welcome.universeMeta', {n: entry.works.length, from: entry.from ?? '—', to: entry.to ?? '—'})}</small>
        </button>)}
      </div>
    </div>

    <div className="w-section">
      <div className="eyebrow"><span/>{t('welcome.waysEyebrow')}</div>
      <h2>{t('welcome.waysTitle')}</h2>
      <div className="w-ways">
        {([['cards', '◈'], ['sequence', '↝'], ['timeline', '◷']] as const).map(([view, icon]) => <button key={view} className="w-way" onClick={() => onEnter({medium: 'all', view})}>
          <span className="w-way-icon" aria-hidden="true">{icon}</span>
          <strong>{t(`view.${view}`)}</strong>
          <span>{t(`welcome.way.${view}`)}</span>
        </button>)}
      </div>
    </div>

    <div className="w-section">
      <div className="eyebrow"><span/>{t('welcome.decadesEyebrow')}</div>
      <h2>{t('welcome.decadesTitle')}</h2>
      <div className="w-decades" role="img" aria-label={t('welcome.decadesTitle')}>
        {data.decades.map(entry => <button key={entry.decade} className="w-decade" title={`${entry.decade}s · ${t('media.video')} ${entry.video} · ${t('media.text')} ${entry.text} · ${t('media.game')} ${entry.game}`} aria-label={`${t('welcome.decadeLabel', {decade: entry.decade, video: entry.video, text: entry.text})} · ${t('media.game')} ${entry.game}`} onClick={() => onEnter({medium: 'all', view: 'timeline', decade: entry.decade})}>
          <span className="w-bar" style={{height: `${(entry.video + entry.text + entry.game) / data.peak * 100}%`}}>
            <span className="w-bar-game" style={{height: `${entry.game / Math.max(entry.video + entry.text + entry.game, 1) * 100}%`}}/>
            <span className="w-bar-text" style={{height: `${entry.text / Math.max(entry.video + entry.text + entry.game, 1) * 100}%`}}/>
          </span>
          <small>{String(entry.decade).slice(2)}s</small>
        </button>)}
      </div>
      <div className="w-legend"><span className="video"/>{t('media.video')} <span className="text"/>{t('media.text')} <span className="game"/>{t('media.game')}</div>
    </div>

  </section>;
}
