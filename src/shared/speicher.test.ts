import { describe, expect, it, vi } from 'vitest';
import { bewerte, fachVon, ladeLernstand, speichereLernstand } from '../fragen/lernstand.ts';
import { sichererSpeicher } from './speicher.ts';

describe('sichererSpeicher', () => {
  it('behält den Lernstand für die Sitzung, wenn der Speicher voll oder gesperrt ist', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const voll = sichererSpeicher(() => ({ getItem: () => null, setItem: () => { throw new Error('voll'); } }));
    const gesperrt = sichererSpeicher(() => { throw new Error('gesperrt'); });
    for (const s of [voll, gesperrt]) {
      expect(ladeLernstand(s)).toEqual({});
      speichereLernstand(s, bewerte({}, 'x', true));
      expect(fachVon(ladeLernstand(s), 'x')).toBe(2);
    }
    warn.mockRestore();
  });
});
