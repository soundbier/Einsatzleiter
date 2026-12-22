import { describe, expect, it } from 'vitest';
import { parseRoute, routeHref } from './router.ts';

describe('parseRoute', () => {
  it('erkennt die Startseite', () => {
    expect(parseRoute('')).toBe('start');
    expect(parseRoute('#/')).toBe('start');
  });
  it('erkennt Fragen- und Einsatzmodus, auch mit Schrägstrich am Ende', () => {
    expect(parseRoute('#/fragen')).toBe('fragen');
    expect(parseRoute('#/einsatz/')).toBe('einsatz');
  });
  it('führt unbekannte Adressen zur Startseite', () => {
    expect(parseRoute('#/gibtsnicht')).toBe('start');
  });
  it('erzeugt passende Links', () => {
    for (const r of ['start', 'fragen', 'einsatz', 'alarm'] as const) {
      expect(parseRoute(routeHref(r))).toBe(r);
    }
  });
});
