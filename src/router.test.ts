import { describe, expect, it } from 'vitest';
import { fragenIds, parseRoute, routeHref } from './router.ts';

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
  it('liest vorgeschlagene Fragen aus der Adresse', () => {
    expect(parseRoute('#/fragen?ids=GF1-001,GF2-002')).toBe('fragen');
    expect(fragenIds('#/fragen?ids=GF1-001,GF2-002')).toEqual(['GF1-001', 'GF2-002']);
    expect(fragenIds('#/fragen')).toEqual([]);
  });
  it('erzeugt passende Links', () => {
    for (const r of ['start', 'fragen', 'pruefung', 'einsatz', 'alarm', 'ueber', 'impressum', 'datenschutz'] as const) {
      expect(parseRoute(routeHref(r))).toBe(r);
    }
  });
});
