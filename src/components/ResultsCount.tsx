import type {TFn} from '../i18n';

/** Counts matching works, not cards currently expanded in a grouped view. */
export function ResultsCount({shown, total, t}: {shown: number; total: number; t: TFn}) {
  return <p className="results-count" role="status">{t('results.count', {shown, total})}</p>;
}
