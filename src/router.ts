export type Route = 'start' | 'fragen' | 'pruefung' | 'einsatz' | 'alarm' | 'ueber' | 'impressum' | 'datenschutz';

const ROUTES: Record<string, Route> = {
  '': 'start',
  '#': 'start',
  '#/': 'start',
  '#/fragen': 'fragen',
  '#/pruefung': 'pruefung',
  '#/einsatz': 'einsatz',
  '#/alarm': 'alarm',
  '#/ueber': 'ueber',
  '#/impressum': 'impressum',
  '#/datenschutz': 'datenschutz',
};

/** Ordnet einen location.hash einer Route zu (ohne `?…`); Unbekanntes führt zur Startseite. */
export function parseRoute(roh: string): Route {
  const hash = roh.split('?')[0];
  return ROUTES[hash.replace(/\/+$/, '')] ?? ROUTES[hash] ?? 'start';
}

/** Fragen-IDs aus `#/fragen?ids=a,b`; leer ohne Angabe. */
export const fragenIds = (hash: string): string[] =>
  (new URLSearchParams(hash.split('?')[1] ?? '').get('ids') ?? '').split(',').filter(Boolean);

export function routeHref(route: Route): string {
  return route === 'start' ? '#/' : `#/${route}`;
}
