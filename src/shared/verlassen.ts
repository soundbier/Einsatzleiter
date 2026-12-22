// Schutz vor versehentlichem Verlassen eines laufenden Einsatzes (Link, Zurück-Taste, Neuladen).
let frage: string | null = null;

const beimEntladen = (e: BeforeUnloadEvent) => e.preventDefault();

/** Setzt die Rückfrage; `null` hebt den Schutz auf. */
export function schuetzeVorVerlassen(text: string | null): void {
  frage = text;
  if (text) window.addEventListener('beforeunload', beimEntladen);
  else window.removeEventListener('beforeunload', beimEntladen);
}

export const darfVerlassen = (): boolean => frage === null || window.confirm(frage);
