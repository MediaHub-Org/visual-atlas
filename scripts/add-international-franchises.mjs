// A small, source-linked editorial starter set. Dates and memberships need review.
import {readFile, writeFile} from 'node:fs/promises';

const path = 'public/data/media_atlas_seed.json';
const seed = JSON.parse(await readFile(path, 'utf8'));
const groups = [
  {id: 'torrente', name: 'Torrente', source: 'https://www.lacartelera.com/es/saga/torrente/', works: [
    ['Torrente, el brazo tonto de la ley', 1998], ['Torrente 2: Misión en Marbella', 2001], ['Torrente 3: El protector', 2005], ['Torrente 4: Lethal Crisis', 2011], ['Torrente 5: Operación Eurovegas', 2014], ['Torrente Presidente', 2026],
  ]},
  {id: 'ip-man-donnie-yen', name: 'Ip Man (Donnie Yen)', source: 'https://en.wikipedia.org/wiki/Ip_Man_(film_series)', works: [
    ['Ip Man', 2008], ['Ip Man 2', 2010], ['Ip Man 3', 2015], ['Master Z: Ip Man Legacy', 2018], ['Ip Man 4: The Finale', 2019],
  ]},
  {id: 'golmaal', name: 'Golmaal', source: 'https://en.wikipedia.org/wiki/Golmaal_(film_series)', works: [
    ['Golmaal: Fun Unlimited', 2006], ['Golmaal Returns', 2008], ['Golmaal 3', 2010], ['Golmaal Again', 2017],
  ]},
  {id: 'fack-ju-gohte', name: 'Fack ju Göhte', source: 'https://www.joyn.de/bts/themen/filme/fack-ju-goehte3-laeuft-heute-in-sat1-so-schaust-du-die-comedy-filme-in-der-richtigen-reihenfolge-6500', works: [
    ['Fack ju Göhte', 2013], ['Fack ju Göhte 2', 2015], ['Fack ju Göhte 3', 2017], ['Chantal im Märchenland', 2024],
  ]},
  {id: 'turma-da-monica', name: 'Turma da Mônica', source: 'https://www.cnnbrasil.com.br/pop/cinema/confira-a-ordem-cronologica-dos-filmes-e-series-da-turma-da-monica/', works: [
    ['Turma da Mônica: Laços', 2019], ['Turma da Mônica: Lições', 2021], ['Turma da Mônica – A Série', 2022, 'series'], ['Turma da Mônica: Origens', 2024, 'series'], ['Turma da Mônica Jovem: Reflexos do Medo', 2024],
  ]},
  {id: 'jenifa', name: 'Jenifa', source: 'https://en.wikipedia.org/wiki/Jenifa_(film_series)', works: [
    ['Jenifa', 2008], ['The Return of Jenifa', null], ["Jenifa's Diary", 2015, 'series'], ['Everybody Loves Jenifa', 2024],
  ]},
  {id: 'huevos', name: 'Huevos', animation: true, source: 'https://en.wikipedia.org/wiki/Huevos_(film_series)', works: [
    ['Una película de huevos', 2006], ['Otra película de huevos y un pollo', 2009], ['Un gallo con muchos huevos', 2015], ['Un rescate de huevitos', 2021], ['Huevitos congelados', 2022],
  ]},
  {id: 'rec', name: '[REC]', source: 'https://www.ecartelera.com/noticias/la-saga-rec-de-peor-a-mejor-70925/', works: [
    ['[REC]', 2007], ['[REC] 2', 2009], ['[REC] 3: Génesis', 2012], ['[REC] 4: Apocalipsis', 2014],
  ]},
  {id: 'padre-no-hay-mas-que-uno', name: 'Padre no hay más que uno', source: 'https://www.atresmedia.com/prensa/notas/cine/padre-hay-mas-que-uno-5-ultima-entrega-saga-santiago-segura-estrena-cines-jueves-26-junio_2025062368593e1af68fe227a84715bd.html', works: [
    ['Padre no hay más que uno', 2019], ['Padre no hay más que uno 2: La llegada de la suegra', 2020], ['Padre no hay más que uno 3', 2022], ['Padre no hay más que uno 4: Campanas de boda', 2024], ['Padre no hay más que uno 5: Nido repleto', 2025],
  ]},
  {id: 'tadeo-jones', name: 'Tadeo Jones', animation: true, source: 'https://www.ecartelera.com/sagas/tadeo-jones/', works: [
    ['Tadeo Jones', 2004, 'short_film'], ['Tadeo Jones y el sótano maldito', null, 'short_film'], ['Las aventuras de Tadeo Jones', 2012], ['Tadeo Jones 2: El secreto del rey Midas', 2017], ['Tadeo Jones 3: La tabla esmeralda', 2022], ['Tadeo Jones y la lámpara maravillosa', 2026],
  ]},
];

for (const group of groups) {
  if (seed.franchises.some(row => row.id === group.id)) continue;
  const source = `source--${group.id}`;
  seed.sources.push({id: source, source_type: 'website', title: `${group.name}: source`, url: group.source, retrieved_at: null, verification_status: 'needs_review'});
  seed.franchises.push({id: group.id, name: group.name, review_status: 'needs_review', source_ids: [source], description: null});
  for (const [title, year, format = 'film'] of group.works) {
    const slug = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const id = `${format === 'short_film' ? 'short' : format}--${group.id}--${slug}--${year ?? 'undated'}`;
    if (seed.works.some(row => row.id === id)) throw new Error(`Duplicate work: ${id}`);
    seed.works.push({id, title, format, release_year: year, release_date: null, release_precision: year === null ? null : 'year', release_calendar: 'gregory', release_territory: null, original_title: null, review_status: 'needs_review', source_ids: [source], animation_classification: group.animation ? 'animation' : null, synopsis: null, artwork: null, episode_count: null, external_ids: {}});
    seed.memberships.push({id: `${group.id}--${id}`, work_id: id, franchise_id: group.id, continuity_id: null, membership_type: 'included', notes: 'Franchise membership; continuity not asserted.', review_status: 'needs_review', source_ids: [source]});
  }
}
await writeFile(path, `${JSON.stringify(seed, null, 2)}\n`);
