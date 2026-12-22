export type Route = 'start' | 'fragen' | 'einsatz' | 'alarm';

const ROUTES: Record<string, Route> = {
  '': 'start',
  '#': 'start',
  '#/': 'start',
  '#/fragen': 'fragen',
  '#/einsatz': 'einsatz',
  '#/alarm': 'alarm',
};

/** Ordnet einen location.hash einer Route zu; Unbekanntes führt zur Startseite. */
export function parseRoute(hash: string): Route {
  return ROUTES[hash.replace(/\/+$/, '')] ?? ROUTES[hash] ?? 'start';
}

export function routeHref(route: Route): string {
  return route === 'start' ? '#/' : `#/${route}`;
}
