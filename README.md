<div align="center">

# 🎯 Game On!

**Das Tippspiel zur PDC-Darts-WM 2026/27 – für dich und deine Freunde.**

Spiele tippen, den ganzen Turnierbaum vorhersagen, in Gruppen gegeneinander antreten.
Ergebnisse kommen automatisch, Punkte werden live verteilt.

[**Zur Website**](https://rtnasenbaer.github.io/game-on/) · [**Android-App herunterladen**](https://github.com/RTNasenbaer/game-on/releases/latest/download/game-on.apk) · Deutsch & English

<img src="docs/desktop-spiele.jpg" alt="Spieleübersicht am Desktop" width="780">

</div>

---

## Inhalt

- [Was kann Game On!?](#was-kann-game-on)
- [Punkte](#punkte)
- [So funktioniert es](#so-funktioniert-es)
- [Sicherheit & Datenschutz](#sicherheit--datenschutz)
- [Betrieb: was du als Admin wissen musst](#betrieb-was-du-als-admin-wissen-musst)
- [Entwickeln](#entwickeln)
- [Projektaufbau](#projektaufbau)
- [Rechtliches](#rechtliches)
- [Quellen & Lizenzen](#quellen--lizenzen)

## Was kann Game On!?

| | |
|---|---|
| 🎯 **Spieltipps** | Für jedes Spiel den Sieger und auf Wunsch das genaue Satzergebnis tippen. Getippt werden kann bis zum Beginn der Session. |
| 🌳 **Tipp-Baum** | Alle 127 Spiele bis zum Weltmeister vorhersagen, Klick für Klick. Gesperrt mit dem ersten Spiel des Turniers. |
| ✅ **Automatische Auswertung** | Ergebnisse werden alle 5 Minuten abgeglichen. Richtige Tipps leuchten grün, falsche rot, die Rangliste aktualisiert sich live. |
| 👥 **Gruppen** | Eigene Tipprunde gründen, Einladungslink teilen, eigene Rangliste nur für die Gruppe. |
| 🔍 **Spieldetails** | Spielerfotos, Länder, Setzplätze, Satzverlauf, Averages und was die anderen getippt haben (erst nach Spielbeginn sichtbar). |
| 🖨️ **Drucken & PDF** | Turnierbaum auf A3 oder A4: leer zum Ausfüllen mit Stift, mit echten Ergebnissen oder mit deinem eigenen Tipp-Baum. |
| 📱 **Überall** | Handy, Tablet und PC. Dazu eine Android-App, die sich mit jedem Website-Update automatisch aktualisiert. |
| 🌍 **Zweisprachig** | Deutsch und Englisch, je nach Geräteeinstellung oder per Umschalter. |
| 💡 **Hilfe & Neuigkeiten** | Hilfe-Seite (das **?** oben) mit allen Funktionen und dem Changelog. Neue Spieler bekommen eine freiwillige Tour oder Tipps beim ersten Besuch jeder Seite, bekannte Spieler einmal das neueste Update als Pop-up. |

**Neues Update ankündigen:** oben in [`web/src/lib/changelog.ts`](web/src/lib/changelog.ts) einen Eintrag mit neuer `id` (Datum) und 3–4 `highlights` einfügen. Jeder Spieler sieht dann beim nächsten Öffnen genau dieses eine Pop-up, ältere nie.

<table>
<tr>
<td width="50%"><img src="docs/desktop-tipp.jpg" alt="Spieldetail mit Fotos"></td>
<td width="50%"><img src="docs/desktop-baum.jpg" alt="Turnierbaum"></td>
</tr>
</table>

<p align="center">
<img src="docs/handy-spiele.jpg" alt="Android-App: Spiele" width="240">
&nbsp;&nbsp;
<img src="docs/handy-baum.jpg" alt="Android-App: Tipp-Baum" width="240">
</p>

## Punkte

**Spieltipps.** Je länger das Spiel, desto schwerer der Tipp und desto mehr Punkte. Grundwert × (1 + Sätze zum Sieg − 3): Best of 5 zählt einfach, Best of 13 fünffach.

| Runde | Best of | Richtiger Sieger | Exaktes Ergebnis, extra | Einen Satz daneben, extra |
|---|---:|---:|---:|---:|
| 1. und 2. Runde | 5 | 2 | +2 | +1 |
| 3. Runde, Achtelfinale | 7 | 4 | +4 | +2 |
| Viertelfinale | 9 | 6 | +6 | +3 |
| Halbfinale | 11 | 8 | +8 | +4 |
| Finale | 13 | 10 | +10 | +5 |

„Einen Satz daneben“ heißt: Sieger richtig, Verlierer hat genau einen Satz mehr oder weniger (3:1 getippt, 3:2 gespielt).

**Tipp-Baum.** Für jeden Spieler, den du richtig in die nächste Runde getippt hast:

| Runde 1 | Runde 2 | Runde 3 | Achtelfinale | Viertelfinale | Halbfinale | Finale |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 2 | 3 | 4 | 6 | 8 | 12 |

Ein perfekter Baum bringt 64 + 64 + 48 + 32 + 24 + 16 + 12 = **260 Punkte**.

**Eigene Regeln pro Gruppe.** Der Gründer einer Gruppe kann unter *Gruppen → Punkteregeln* festlegen, was zählt: Spieltipps und Tipp-Baum an oder aus, Punkte für Sieger, exaktes und knappes Ergebnis, den Aufschlag für längere Spiele (+25 % bis +200 % pro Satz oder ganz aus) und die Baum-Punkte pro Runde. Die Datenbank prüft jede Eingabe ([`set_group_scoring`](supabase/schema.sql)), nur der Gründer darf ändern, und die Rangliste der Gruppe rechnet sofort und rückwirkend neu. Die globale Rangliste nutzt immer die Standardregeln.

### Warum diese Werte

Die Standardregeln kommen aus einer Simulation ([`sim/`](sim/)): 20 000 komplette WMs mit 128 Spielern, echten Best-of-Längen und Überraschungen, getippt von 12 Leuten vom Experten bis zum Zufallstipper. Jede Variante läuft auf denselben Turnieren, also zeigen Unterschiede nur die Regeln. 586 Varianten im Raster, die besten dann einzeln geprüft.

| | Bisher (2 / +3, Faktor nach Runde) | Jetzt |
|---|---:|---:|
| Anteil exakter Ergebnisse an den Spielpunkten | 33 % | 21 % |
| Wie gut Wissen den Endstand vorhersagt (Rangkorrelation) | 0,837 | 0,854 |
| Bester Tipper gewinnt die Runde | 34 % | 36 % |
| … in einer ausgeglichenen Freundesrunde (Rangkorrelation) | 0,546 | 0,574 |
| Punkte ab dem Viertelfinale | 8 % | 11 % |
| Sieger nach dem Achtelfinale ≠ Endsieger | 30 % | 32 % |

Exakte Ergebnisse sind jetzt ein Bonus statt der halben Miete, Wissen zählt mehr als Glück, die letzte Turnierwoche bleibt spannend. Der „Knapp daneben“-Bonus belohnt eine gute Einschätzung, auch wenn ein Satz anders lief. Getestet wurde auch die Trick-Strategie „immer das mittlere Ergebnis tippen“: Sie bringt keinen Vorteil.

```bash
node sim/balance.mjs 20000          # einzelne Regeln
node sim/check.mjs 20000            # Kandidaten im Vergleich (GROUP=friends, MIDDLE=1)
node sim/grid.mjs 12000             # Rastersuche
```

## So funktioniert es

```mermaid
flowchart LR
  W[("Wikipedia<br/>Auslosung, Spielplan,<br/>Ergebnisse")] -->|alle 5 Min.| S["Sync<br/>(Supabase Edge Function)"]
  S -->|prüft & schreibt| DB[("Supabase<br/>Postgres + Login")]
  DB <-->|Tipps, live| WEB["Website<br/>(GitHub Pages)"]
  WEB --- APP["Android-App<br/>(lädt die Website)"]
  WEB -->|PDF| P["Druck A3/A4"]
```

1. **Daten holen.** Alle 5 Minuten liest ein Skript ([`sync/sync.mjs`](sync/sync.mjs)) die englische Wikipedia-Seite zur WM: Auslosung, Spielplan mit Uhrzeiten, Ergebnisse, Satzverläufe und Averages. Fotos kommen nur frei lizenziert von Wikimedia Commons.
2. **Prüfen.** Bevor etwas in die Datenbank geht, prüft das Skript die Daten (siehe [Schutz vor falschen Daten](#schutz-vor-falschen-daten)).
3. **Speichern.** Spiele und Spieler landen in einer Postgres-Datenbank bei Supabase. Dort liegen auch Konten, Tipps, Tipp-Bäume und Gruppen.
4. **Anzeigen.** Die Website ist eine reine Browser-App, gehostet auf GitHub Pages. Sie spricht direkt mit Supabase und bekommt Ergebnisse per Live-Verbindung, ohne Neuladen.
5. **Punkte.** Die Rangliste rechnet die Datenbank selbst aus ([`leaderboard()`](supabase/schema.sql)). So kann niemand im Browser Punkte schummeln.
6. **App.** Die Android-App ist eine dünne Hülle (Capacitor) um die Website, mit echter Zurück-Taste, nativem Teilen-Menü für PDFs und einer Offline-Seite. Jede Änderung an der Website ist sofort auch in der App.

**Alles kostenlos:** GitHub Pages, GitHub Actions (öffentliches Repo) und der Gratis-Tarif von Supabase reichen für ein Tippspiel unter Freunden locker.

## Sicherheit & Datenschutz

### Wer darf was?

Die Website ist öffentlich, die Datenbank auch. Geschützt wird nicht über versteckte Adressen, sondern über **Regeln direkt in der Datenbank** (Postgres Row Level Security). Selbst wer den Code der Website umschreibt oder die Datenbank direkt anspricht, kommt nicht an diesen Regeln vorbei.

| | Gast | Angemeldet | Sync-Skript |
|---|:---:|:---:|:---:|
| Spiele, Spieler, Ergebnisse lesen | ✅ | ✅ | ✅ |
| Ergebnisse ändern | ❌ | ❌ | ✅ |
| Eigene Tipps anlegen, ändern, löschen | ❌ | ✅ bis Sessionbeginn | – |
| Tipps anderer sehen | ❌ | erst ab Sessionbeginn | – |
| Fremde Tipps ändern | ❌ | ❌ | – |
| Tipp-Baum ändern | ❌ | ✅ bis zum ersten WM-Spiel | – |
| Gruppen-Rangliste sehen | ❌ | nur als Mitglied | – |
| E-Mail-Adressen anderer sehen | ❌ | ❌ | – |

Im Einzelnen:

- **Tipps sperren zur richtigen Zeit.** Ab Beginn der Session gilt ein Tipp als abgegeben. Das prüft die Datenbank anhand der Startzeit, nicht der Browser. Eine falsch eingestellte Uhr am Handy hilft also nicht.
- **Kein Abschreiben.** Fremde Tipps gibt die Datenbank erst heraus, wenn das Spiel gesperrt ist.
- **Nur gültige Tipps.** Ergebnisse wie 3:3 oder 4:0 in einem Best of 5 lehnt die Datenbank ab ([`tip_valid`](supabase/schema.sql)).
- **Minimale Rechte.** Gäste dürfen nur drei Tabellen lesen. Angemeldete dürfen nur genau die Aktionen, die die App braucht. Gefährliche Rechte wie `TRUNCATE`, die neue Supabase-Projekte standardmäßig vergeben, sind entzogen.
- **Geheime Schlüssel bleiben geheim.** Die Website enthält nur den öffentlichen Schlüssel, der allein nichts darf. Der Admin-Schlüssel liegt nur als GitHub-Secret beim Sync-Skript und lokal in `.env.local` (nicht im Repo).
- **Getestet.** [`supabase/rls-test.sql`](supabase/rls-test.sql) spielt Angriffe durch: fremden Tipp lesen, fremden Tipp ändern, nach Sperre tippen, ungültiges Ergebnis und weitere. Alle werden abgewiesen.

### Schutz vor falschen Daten

Wikipedia kann jeder bearbeiten. Damit ein Witzbold oder Tippfehler nicht die Rangliste durcheinanderbringt:

- **Keine Ergebnisse für zukünftige Spiele.** Steht ein Ergebnis bei einem Spiel, das laut Spielplan noch nicht begonnen hat, wird es verworfen.
- **Keine Massenänderungen.** Würde ein Lauf mehr als 3 bereits feststehende Sieger ändern, bricht er ab und schreibt nichts. Einzelne Korrekturen gehen durch und werden im Log vermerkt.
- **Nur vollständige Daten.** Fehlen Spiele oder Spieler (z. B. weil die Seite gerade umgebaut wird), wird nichts geschrieben.
- **Gesperrt bleibt gesperrt.** Hat eine Session begonnen, kann eine spätere Änderung der Startzeit das Spiel nicht wieder zum Tippen öffnen. Das sichert ein Trigger in der Datenbank ab.

### Konten

- Anmeldung mit E-Mail und Passwort (mindestens 8 Zeichen), Passwörter speichert Supabase nur als Hash.
- Es werden **keine E-Mails verschickt**, deshalb muss auch keine Adresse bestätigt werden. Die E-Mail dient nur als Benutzername.
- Unter **Konto → Sicherheit** kann jeder sein Passwort ändern oder sein **Konto samt aller Daten löschen**.
- Passwort vergessen? Siehe [Betrieb](#passwort-zurücksetzen).

### Datenschutz

- Gespeichert werden nur E-Mail, Anzeigename, Tipps, Tipp-Baum und Gruppen.
- Andere sehen nur deinen Anzeigenamen und deine Tipps (nach Spielbeginn), nie deine E-Mail.
- Keine Werbung, kein Tracking, keine Analyse-Tools, keine Cookies. Im Browser gespeichert werden nur die Anmeldung und die Spracheinstellung.
- Die Datenbank liegt bei Supabase in **Frankfurt (EU)**. Die Website liefert GitHub aus.
- **Spielerfotos werden selbst gehostet.** Der Sync kopiert sie von Wikimedia Commons in den Supabase-Speicher. Besucher bauen keine Verbindung zu Wikimedia auf (das würde IP-Adressen übertragen und Cookies setzen).

## Betrieb: was du als Admin wissen musst

Während der WM läuft alles von allein. Für die seltenen Fälle:

### Passwort zurücksetzen

Hat jemand sein Passwort vergessen, erzeugst du ein neues:

```bash
node --env-file=.env.local admin/reset-password.mjs freund@example.com
```

Das Skript gibt ein Zufallspasswort aus. Schick es der Person, sie kann es danach unter Konto → Sicherheit selbst ändern.

### Wie der Sync getaktet ist

Ein Cronjob in der Datenbank ([`supabase/cron.sql`](supabase/cron.sql)) ruft alle 5 Minuten die Edge Function [`sync`](supabase/functions/sync/index.ts) auf. Sie führt dasselbe Skript aus wie lokal. Der GitHub-Workflow läuft zusätzlich als Reserve, aber GitHub startet geplante Läufe oft erst nach Stunden. Darauf allein ist kein Verlass.

Function neu deployen (nach Änderungen an `sync/sync.mjs`):

```bash
npx supabase functions deploy sync --project-ref pbfywfvzhkqgjfqrgzkx --no-verify-jwt --use-api
```

Logs: Supabase-Dashboard → Edge Functions → sync → Logs.

### Sync sofort laufen lassen

Unter [Actions → Ergebnisse abgleichen](https://github.com/RTNasenbaer/game-on/actions/workflows/sync.yml) auf **Run workflow** klicken. Bricht der Sync wegen einer verdächtigen Änderung ab, steht der Grund im Log. Dann die Wikipedia-Seite prüfen: Ist die Änderung echt, einfach erneut starten, sobald Wikipedia stimmt.

### Neue Version der Android-App

Nur nötig, wenn sich etwas an der App-Hülle selbst ändert (Icon, Plugins), nicht bei Website-Änderungen:

```bash
cd web && npm run build && npx cap sync android
cd android && ./gradlew assembleRelease
```

Danach `app/build/outputs/apk/release/app-release.apk` als `game-on.apk` an ein neues GitHub-Release hängen. Der Signaturschlüssel liegt unter `~/.config/game-on/` und **muss gesichert werden**: Ohne ihn lassen sich Updates nicht über die alte App installieren.

## Entwickeln

```bash
cd web
npm install
npm run dev          # http://localhost:5173
```

`web/.env` braucht:

```
VITE_SUPABASE_URL=https://<projekt>.supabase.co
VITE_SUPABASE_ANON_KEY=<öffentlicher Schlüssel>
```

Datenbank einrichten: [`supabase/schema.sql`](supabase/schema.sql) im SQL-Editor von Supabase ausführen. Das Skript kann beliebig oft laufen.

Sync lokal testen, ohne zu schreiben:

```bash
node sync/sync.mjs --dry
```

Jeder Push auf `main` baut die Website und veröffentlicht sie auf GitHub Pages ([`deploy.yml`](.github/workflows/deploy.yml)).

**Technik:** Vite · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Realtime) · Capacitor 9 · jsPDF + svg2pdf.js

## Projektaufbau

```
├── web/                    Website und Android-App
│   ├── src/pages/          Spiele, Baum, Rangliste, Gruppen, Drucken, Konto, Rechtliches
│   ├── src/components/     Spielkarte, Spieldetail, Druck-Baum, Avatar …
│   ├── src/lib/            Datenstore, Punkte-Logik, Übersetzungen, PDF, App-Funktionen
│   └── android/            Capacitor-Projekt
├── sync/                   Wikipedia → Supabase (+ Tests)
├── supabase/               Datenbankschema mit Sicherheitsregeln, Sicherheitstest
├── sim/                    Balance-Simulation für das Punktesystem
├── admin/                  Admin-Skripte (Passwort zurücksetzen)
├── design/                 Design-Sheet
└── .github/workflows/      Website-Deploy, Reserve-Sync
```

## Rechtliches

Die Website hat unter **Impressum · Datenschutz · Bildnachweise** (Footer jeder Seite, [`web/src/pages/Legal.tsx`](web/src/pages/Legal.tsx)):

- **Impressum** nach § 5 DDG und § 18 MStV, weil die Seite öffentlich ist und jeder sich registrieren kann.
- **Datenschutzerklärung** nach Art. 13 DSGVO: Verantwortlicher, verarbeitete Daten, Rechtsgrundlagen, GitHub Pages und Supabase als Dienstleister, Speicherdauer, Rechte, Aufsichtsbehörde (BayLDA).
- **Bildnachweise** mit Urheber, Lizenz und Quelle jedes Fotos, wie es die CC-Lizenzen verlangen. Kurz auch direkt im Spieldetail.
- **Kein Cookie-Banner nötig:** keine Cookies, nur technisch notwendige Einträge im lokalen Speicher (§ 25 Abs. 2 Nr. 2 TDDDG).
- **Kein Glücksspiel:** keine Einsätze, keine Gewinne.

Ändern sich Kontaktdaten oder kommen neue Dienste dazu (z. B. ein E-Mail-Versand), müssen Impressum bzw. Datenschutzerklärung angepasst werden.

## Lizenz

Der Code steht unter der [MIT-Lizenz](LICENSE). Daten, Fotos und Schriften behalten ihre eigenen Lizenzen (siehe unten).

## Quellen & Lizenzen

- **Turnierdaten:** [Wikipedia](https://en.wikipedia.org/wiki/2027_PDC_World_Darts_Championship), CC BY-SA 4.0
- **Spielerfotos:** Wikimedia Commons, nur frei lizenzierte Bilder (CC BY, CC BY-SA, CC0). Urheber und Lizenz stehen im Spieldetail und unter Bildnachweise.
- **Flaggen:** [flag-icons](https://github.com/lipis/flag-icons), MIT
- **Schriften:** Big Shoulders Display, Public Sans (SIL Open Font License)

Game On! ist ein privates Fanprojekt und steht in keiner Verbindung zur PDC.
