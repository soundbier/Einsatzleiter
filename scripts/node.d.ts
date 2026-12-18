// Minimale Node-Typen für die Prüfskripte (statt zusätzlicher Abhängigkeit @types/node).
declare module 'node:fs' {
  export function readFileSync(pfad: string, kodierung: 'utf8'): string;
}
declare const process: { argv: string[]; exit(code: number): never };
