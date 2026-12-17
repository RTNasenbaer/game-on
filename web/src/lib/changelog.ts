// Neuigkeiten. Neueste zuerst. Das Pop-up zeigt nur RELEASES[0] (einmal pro Gerät).
// Neuer Eintrag = neue id (Datum) oben anfügen; "highlights" sind die 3–4 Punkte fürs Pop-up.

type L = { de: string; en: string }
export type Release = { id: string; title: L; highlights: { icon: string; text: L }[]; details: L[] }

export const RELEASES: Release[] = [
  {
    id: '2026-12-17',
    title: { de: 'Neues Punktesystem, dein Baum im Spiel und eine Tour', en: 'New scoring, your bracket in every match, and a tour' },
    highlights: [
      { icon: '🎯', text: { de: 'Längere Spiele bringen mehr Punkte: das Finale zählt fünfmal so viel wie Runde 1. Liegst du beim Satzergebnis nur einen Satz daneben, gibt es einen kleinen Bonus.', en: 'Longer matches earn more: the final counts five times as much as round 1. Miss the set score by just one set and you still get a small bonus.' } },
      { icon: '🌳', text: { de: 'Im Spieldetail siehst du jetzt, wen du in deinem Tipp-Baum weiter getippt hast.', en: 'Match details now show who you picked in your bracket.' } },
      { icon: '👥', text: { de: 'Gruppen können eigene Punkteregeln festlegen. Die Regeln jeder Rangliste klappst du dort unter „Punkteregeln“ auf.', en: 'Groups can set their own scoring rules. Open “Scoring rules” on the standings to see them.' } },
      { icon: '🗓️', text: { de: 'Spiele ohne festen Termin stehen unter „Termin offen“, mit dem spätesten Tippschluss.', en: 'Matches without a fixed time are under “Not scheduled”, with the latest tip deadline.' } },
    ],
    details: [
      { de: 'Punkte pro Spiel: Sieger 2 · exaktes Ergebnis +2 · einen Satz daneben +1, mal Faktor nach Spiellänge (Best of 5 ×1, 7 ×2, 9 ×3, 11 ×4, 13 ×5). Die Werte kommen aus einer Simulation mit 20 000 Turnieren: Wissen zählt jetzt mehr als Glück.', en: 'Points per match: winner 2 · exact score +2 · one set off +1, times a length factor (best of 5 ×1, 7 ×2, 9 ×3, 11 ×4, 13 ×5). The values come from a simulation of 20,000 tournaments: knowledge now counts more than luck.' },
      { de: 'Gruppengründer stellen ein, was in ihrer Gruppe zählt: Spieltipps und Tipp-Baum an oder aus, Punkte, Aufschlag für lange Spiele.', en: 'Group creators choose what counts in their group: match tips and bracket on or off, points, bonus for long matches.' },
      { de: 'Spieldetail: „Dein Baum: … kommt weiter“, mit Abzeichen „im Baum“ am Spieler, und ob der Baum-Tipp aufgegangen ist.', en: 'Match details: “Your bracket: … goes through”, an “in bracket” tag on the player, and whether the pick came true.' },
      { de: 'Wikipedia trägt Paarungen oft erst spät ein. Bis dahin sperrt ein Spiel spätestens zur ersten Session seiner Runde, danach gilt automatisch die echte Zeit.', en: 'Wikipedia often adds pairings late. Until then a match locks at the first session of its round at the latest; then the real time applies automatically.' },
      { de: 'Neu: Hilfe-Seite mit allen Funktionen, eine kurze Tour und Tipps beim ersten Besuch jeder Seite.', en: 'New: a help page covering every feature, a short tour, and tips on your first visit to each page.' },
    ],
  },
  {
    id: '2026-12-12',
    title: { de: 'Ergebnisse alle 5 Minuten', en: 'Results every 5 minutes' },
    highlights: [],
    details: [
      { de: 'Ergebnisse, Spielplan und Averages kommen jetzt zuverlässig alle 5 Minuten, auch wenn Wikipedia das Format ändert.', en: 'Results, schedule and averages now arrive reliably every 5 minutes, even when Wikipedia changes its format.' },
    ],
  },
  {
    id: '2026-12-09',
    title: { de: 'Game On! startet', en: 'Game On! launches' },
    highlights: [],
    details: [
      { de: 'Jedes Spiel tippen: Sieger und Satzergebnis, bis zum Beginn der Session. Danach siehst du die Tipps der anderen.', en: 'Tip every match: winner and set score, until the session starts. Then you see everyone else’s tips.' },
      { de: 'Tipp-Baum bis zum Weltmeister, mit Farben: grün richtig, rot falsch oder ausgeschieden.', en: 'Bracket up to the champion, colour-coded: green right, red wrong or out.' },
      { de: 'Rangliste für alle und private Gruppen mit Einladungslink.', en: 'Standings for everyone and private groups with an invite link.' },
      { de: 'Turnierbaum drucken oder als PDF speichern, leer oder mit deinen Tipps (A4/A3).', en: 'Print the bracket or save it as PDF, blank or with your picks (A4/A3).' },
      { de: 'Deutsch und Englisch, Android-App, keine Cookies, Konto jederzeit löschbar.', en: 'German and English, Android app, no cookies, delete your account any time.' },
    ],
  },
]

export const LATEST = RELEASES[0]
