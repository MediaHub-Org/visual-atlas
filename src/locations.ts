/** A small sourced pilot: absence means not researched, not that a work has no locations. */
export type Place = {id: string; name: string; nameEs: string; fictional: boolean; url: string};
const PLACES: Record<string, Omit<Place, 'url'>> = {
  toronto: {id: 'toronto', name: 'Toronto', nameEs: 'Toronto', fictional: false},
  paris: {id: 'paris', name: 'Paris', nameEs: 'París', fictional: false},
  'new-york': {id: 'new-york', name: 'New York', nameEs: 'Nueva York', fictional: false},
  gotham: {id: 'gotham', name: 'Gotham City', nameEs: 'Gotham City', fictional: true},
  portorosso: {id: 'portorosso', name: 'Portorosso', nameEs: 'Portorosso', fictional: true},
  'radiator-springs': {id: 'radiator-springs', name: 'Radiator Springs', nameEs: 'Radiator Springs', fictional: true},
};
const CLAIMS: Record<string, {id: string; url: string}[]> = {
  'film--turning-red--2022': [{id: 'toronto', url: 'https://www.pixar.com/turning-red'}],
  'film--ratatouille--2007': [{id: 'paris', url: 'https://www.pixar.com/ratatouille'}],
  'film--soul--2020': [{id: 'new-york', url: 'https://www.pixar.com/soul'}],
  'film--batman-begins--2005': [{id: 'gotham', url: 'https://www.dc.com/movies/batman-begins-2005'}],
  'film--luca--2021': [{id: 'portorosso', url: 'https://www.pixar.com/luca'}],
  'film--cars--2006': [{id: 'radiator-springs', url: 'https://www.pixar.com/cars'}],
};

export function placesOf(workId: string): Place[] {
  return (CLAIMS[workId] ?? []).map(claim => ({...PLACES[claim.id], url: claim.url}));
}
