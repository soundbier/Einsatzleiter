// Funkton (Web Audio) und Sprachausgabe (speechSynthesis) für Meldungen im Einsatz; beides abschaltbar.
import { speicher } from './speicher.ts';

export const TON_SCHLUESSEL = 'elt.ton.v1';
export interface TonWahl {
  ton: boolean;
  sprache: boolean;
}

export const spracheMoeglich = (): boolean => 'speechSynthesis' in globalThis;

export function ladeTon(): TonWahl {
  try {
    const roh = JSON.parse(speicher.getItem(TON_SCHLUESSEL) ?? '{}') as Partial<TonWahl> | null;
    return { ton: roh?.ton !== false, sprache: roh?.sprache === true };
  } catch {
    return { ton: true, sprache: false };
  }
}

export const speichereTon = (t: TonWahl): void => speicher.setItem(TON_SCHLUESSEL, JSON.stringify(t));

let audio: AudioContext | undefined;

/** Zwei kurze Töne wie beim Öffnen eines Funkkanals. */
export function funkton(): void {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    const start = audio.currentTime + 0.01;
    for (const [i, hz] of [1060, 1400].entries()) {
      const schwingung = audio.createOscillator();
      const pegel = audio.createGain();
      const t = start + i * 0.09;
      schwingung.frequency.value = hz;
      pegel.gain.setValueAtTime(0, t);
      pegel.gain.linearRampToValueAtTime(0.06, t + 0.01);
      pegel.gain.linearRampToValueAtTime(0, t + 0.08);
      schwingung.connect(pegel).connect(audio.destination);
      schwingung.start(t);
      schwingung.stop(t + 0.09);
    }
  } catch (e) {
    console.warn('Funkton nicht möglich:', e);
  }
}

/** Höchstens so viele Ansagen warten; ältere wären beim Vorlesen schon überholt */
const WARTEND_MAX = 3;
let wartend = 0;

export function sprich(text: string): void {
  if (!spracheMoeglich() || wartend >= WARTEND_MAX) return;
  const s = new SpeechSynthesisUtterance(text);
  s.lang = 'de-DE';
  s.rate = 1.1;
  wartend++;
  s.onend = s.onerror = () => void (wartend = Math.max(0, wartend - 1));
  speechSynthesis.speak(s);
}

export function schweige(): void {
  wartend = 0;
  if (spracheMoeglich()) speechSynthesis.cancel();
}
