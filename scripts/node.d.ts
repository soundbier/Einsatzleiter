// Minimale Node-Typen für die Prüfskripte (statt zusätzlicher Abhängigkeit @types/node).
declare module 'node:fs' {
  export function readFileSync(pfad: string, kodierung: 'utf8'): string;
  export function readdirSync(pfad: string, optionen: { withFileTypes: true }): { name: string; isDirectory(): boolean }[];
}
declare const process: { argv: string[]; exit(code: number): never; env: Record<string, string | undefined>; };
