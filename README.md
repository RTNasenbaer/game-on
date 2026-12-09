# Game On! – Darts-WM-Tippspiel

Tippspiel zur PDC-Darts-WM 2026/27 für Freunde: Spieltipps mit Satzergebnis, kompletter Tipp-Baum, Gruppen mit eigener Rangliste.

- `web/` – Website (Vite, React, TypeScript, Tailwind), gehostet auf GitHub Pages
- `sync/` – liest Auslosung, Spielplan und Ergebnisse aus Wikipedia und schreibt sie in Supabase (läuft alle 10 Minuten als GitHub Action)
- `supabase/schema.sql` – Datenbank inkl. Sicherheitsregeln (Tipps sperren bei Sessionbeginn, fremde Tipps erst danach sichtbar)
- `design/` – Design-Sheet

## Lokal entwickeln

```bash
cd web && npm install && npm run dev
```

`web/.env` braucht `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY`.

## Daten

Turnierdaten: Wikipedia (CC BY-SA). Spielerfotos: Wikimedia Commons, nur frei lizenzierte Bilder, Quelle im Spiel-Detail verlinkt.
