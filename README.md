# Einsatzleiter-Trainer

Übungs-Web-App für Feuerwehr-Gruppenführer: Fragenmodus (NLBK-Fragenkataloge, vorerst nur eine Musterfrage) und Einsatzmodus (Planspiel; bis Phase 4 als Text-UI, danach 360°). Design und Plan: [docs/design.md](docs/design.md), [docs/plan.md](docs/plan.md).

## Cloudflare Pages

| Einstellung | Wert |
|---|---|
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | *(leer)* |
| Node-Version | aus `.nvmrc` (22) – Cloudflare liest die Datei automatisch |

Jeder Push auf einen Branch erzeugt eine Vorschau-URL, Pushes auf `main` die Produktion.

## Lokal (optional)

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

```bash
npm test
```
