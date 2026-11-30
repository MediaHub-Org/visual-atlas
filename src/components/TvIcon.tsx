import type {TvFormat} from '../tv-formats';

/** Decorative icons for the kind of show, not broadcaster or programme logos. */
export function TvIcon({kind, className = ''}: {kind: TvFormat['kind']; className?: string}) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {kind === 'reality' && <><path d="M2.5 12s3.5-5.5 9.5-5.5 9.5 5.5 9.5 5.5-3.5 5.5-9.5 5.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.5"/></>}
    {kind === 'talent' && <><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5V21M9 21h6"/></>}
    {kind === 'cooking' && <><path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18M17 3c-2 3-2 6-2 9h3V3Zm1 9v9"/></>}
    {kind === 'dating' && <path d="M20.3 5.8a4.8 4.8 0 0 0-6.8 0L12 7.3l-1.5-1.5a4.8 4.8 0 1 0-6.8 6.8l1.5 1.5L12 21l6.8-6.9 1.5-1.5a4.8 4.8 0 0 0 0-6.8Z"/>}
    {kind === 'quiz' && <><circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.7 2.7 0 0 1 5.3.6c0 1.8-2.7 2-2.7 4M12 17h.01"/></>}
  </svg>;
}
