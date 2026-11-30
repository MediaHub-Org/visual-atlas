// The 1960s–70s films are compilations; no claim of shared continuity is made.
import {readFile, writeFile} from 'node:fs/promises';
const path = 'public/data/media_atlas_seed.json';
const seed = JSON.parse(await readFile(path, 'utf8'));
const source = 'source--mortadelo-classics';
if (!seed.sources.some(row => row.id === source)) seed.sources.push({id: source, source_type: 'website', title: 'ICAA: El armario del tiempo', url: 'https://sede.mcu.gob.es/CatalogoICAA/es-es/Peliculas/Detalle?Pelicula=345350', verification_status: 'needs_review'});
const festivalsSource = 'source--mortadelo-festivals';
if (!seed.sources.some(row => row.id === festivalsSource)) seed.sources.push({id: festivalsSource, source_type: 'website', title: 'Mortadelo y Filemón: animated adaptations', url: 'https://radixanimacion.com/articulos/mortadelo-filemon-donde-ver-adaptaciones-animadas/', verification_status: 'needs_review'});
const entries = [
  ['film--mortadelo-primer-festival--undated', 'Festival de Mortadelo y Filemón', null],
  ['film--mortadelo-segundo-festival--1970', 'Segundo festival de Mortadelo y Filemón', 1970],
  ['film--mortadelo-el-armario-del-tiempo--1971', 'El armario del tiempo', 1971],
];
for (const [id, title, year] of entries) {
  if (seed.works.some(row => row.id === id)) continue;
  const sourceId = id.includes('armario') ? source : festivalsSource;
  seed.works.push({id, title, format: 'film', release_year: year, release_date: null, release_precision: year === null ? null : 'year', release_calendar: 'gregory', release_territory: null, original_title: null, review_status: 'needs_review', source_ids: [sourceId], animation_classification: 'animation', synopsis: null, artwork: null, episode_count: null, external_ids: {}});
  seed.memberships.push({id: `mortadelo-y-filemon--${id}`, work_id: id, franchise_id: 'mortadelo-y-filemon', continuity_id: null, membership_type: 'included', notes: 'Compilation of animated shorts; continuity not asserted.', review_status: 'needs_review', source_ids: [sourceId]});
}
await writeFile(path, `${JSON.stringify(seed, null, 2)}\n`);
