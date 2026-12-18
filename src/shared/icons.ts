// Linien-Icons aus Lucide (ISC-Lizenz, lucide.dev), als Inline-SVG: 16 px, Strich 1.5, Farbe = Textfarbe.
const PFADE = {
  pfeil: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
  schliessen: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  rueckgaengig: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
} as const;

export type IconName = keyof typeof PFADE;

export const icon = (name: IconName): string =>
  `<svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PFADE[name]}</svg>`;
