import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { RELEASES } from '../lib/changelog'
import { DEFAULT_SCORING } from '../lib/darts'
import { useI18n } from '../lib/i18n'
import { useGuide } from '../components/Guide'
import { MaxLine, RulesTable } from '../components/Rules'

type L = { de: string; en: string }
const FEATURES: { id: string; icon: string; title: L; text: L; link?: { to: string; label: L } }[] = [
  { id: 'tippen', icon: '🎯', title: { de: 'Spiele tippen', en: 'Tipping matches' },
    text: { de: 'Unter „Spiele“ tippst du auf eine Karte und wählst den Sieger, wenn du magst auch das Satzergebnis. Ändern geht bis zum Beginn der Session, danach ist der Tipp gesperrt. Oben siehst du, wie viele offene Spiele dir noch fehlen.', en: 'On “Matches”, tap a card and pick the winner, plus the set score if you like. You can change it until the session starts; then it is locked. The top shows how many open matches you still have to tip.' },
    link: { to: '/', label: { de: 'Zu den Spielen', en: 'Go to matches' } } },
  { id: 'termin', icon: '🗓️', title: { de: 'Termin offen und Tippschluss', en: 'Not scheduled and tip deadline' },
    text: { de: 'Steht eine Paarung fest, aber Wikipedia kennt die Session noch nicht, steht das Spiel unter „Termin offen“. Getippt werden kann trotzdem. Im Spieldetail steht der späteste Tippschluss: die erste Session der Runde. Sobald die echte Zeit bekannt ist, rutscht das Spiel automatisch auf seinen Spieltag.', en: 'When a pairing is set but Wikipedia doesn’t know the session yet, the match is under “Not scheduled”. You can still tip. Match details show the latest deadline: the first session of the round. Once the real time is known, the match moves to its day automatically.' } },
  { id: 'andere', icon: '👀', title: { de: 'Tipps der anderen', en: 'Other people’s tips' },
    text: { de: 'Sobald ein Spiel gesperrt ist, siehst du im Spieldetail, wie alle getippt haben, mit Verteilung in Prozent. Vorher sieht niemand fremde Tipps, so kann keiner abschreiben.', en: 'Once a match is locked, match details show how everyone tipped, with the split in percent. Before that nobody sees other tips, so nobody can copy.' } },
  { id: 'live', icon: '⚡', title: { de: 'Ergebnisse live', en: 'Live results' },
    text: { de: 'Ergebnisse, Satzstände, Averages und Spielplan kommen alle 5 Minuten automatisch aus der Wikipedia. Deine Punkte stehen sofort danach in der Rangliste.', en: 'Results, set scores, averages and the schedule come from Wikipedia automatically every 5 minutes. Your points show up in the standings right after.' } },
  { id: 'baum', icon: '🌳', title: { de: 'Tipp-Baum', en: 'Bracket' },
    text: { de: 'Vor dem Turnierstart (11.12.) hat jeder den ganzen Baum bis zum Weltmeister getippt. Jetzt ist er gesperrt und zeigt deine Bilanz: grün richtig, rot verloren oder schon ausgeschieden, durchgestrichen hat die Runde nicht erreicht. Punkte gibt es, wenn dein Spieler sein Spiel gewinnt, egal gegen wen.', en: 'Before the tournament started (11 Dec) everyone filled in the whole bracket up to the champion. It is locked now and shows your record: green right, red lost or already out, struck through didn’t reach that round. You score when your player wins the match, whoever the opponent.' },
    link: { to: '/baum', label: { de: 'Zum Baum', en: 'Go to bracket' } } },
  { id: 'baum-spiel', icon: '🔗', title: { de: 'Dein Baum im Spieldetail', en: 'Your bracket in match details' },
    text: { de: 'Im Spieldetail steht „Dein Baum: …“: wen du dort weiter getippt hast und ob es aufgegangen ist. Der Spieler trägt das Abzeichen „im Baum“. Spieltipp und Baum zählen getrennt, du darfst also auch anders tippen.', en: 'Match details say “Your bracket: …”: who you picked there and whether it came true. That player gets an “in bracket” tag. Match tip and bracket count separately, so you may tip differently.' } },
  { id: 'rangliste', icon: '🏆', title: { de: 'Rangliste und Punkteregeln', en: 'Standings and scoring rules' },
    text: { de: 'Oben wählst du „Alle“ oder eine deiner Gruppen. „Punkteregeln“ klappt die Tabelle auf, nach der genau diese Rangliste rechnet. Unter jedem Namen stehen richtige Sieger, exakte und knappe Treffer und die Baum-Punkte.', en: 'Pick “All” or one of your groups at the top. “Scoring rules” opens the table these standings use. Under each name you see right winners, exact and close hits and bracket points.' },
    link: { to: '/rangliste', label: { de: 'Zur Rangliste', en: 'Go to standings' } } },
  { id: 'gruppen', icon: '👥', title: { de: 'Gruppen', en: 'Groups' },
    text: { de: 'Gründe eine Gruppe und teile den Einladungslink. Wer ihn öffnet, ist nach der Anmeldung direkt drin. Jede Gruppe hat ihre eigene Rangliste. Gründer legen unter „Punkteregeln“ fest, was zählt: Spieltipps und Baum an oder aus, Punkte für Sieger, exakt und knapp, Aufschlag für lange Spiele, Baum-Punkte pro Runde. Änderungen gelten rückwirkend.', en: 'Create a group and share the invite link; whoever opens it is in after logging in. Every group has its own standings. Creators set what counts under “Scoring rules”: match tips and bracket on or off, points for winner, exact and close, bonus for long matches, bracket points per round. Changes apply retroactively.' },
    link: { to: '/gruppen', label: { de: 'Zu den Gruppen', en: 'Go to groups' } } },
  { id: 'druck', icon: '🖨️', title: { de: 'Drucken und PDF', en: 'Print and PDF' },
    text: { de: 'Den Turnierbaum gibt es in A4 oder A3, leer zum Ausfüllen oder mit deinen Tipps samt Farben. Drucken oder als PDF speichern.', en: 'The bracket comes in A4 or A3, blank to fill in or with your colour-coded picks. Print it or save it as PDF.' },
    link: { to: '/druck', label: { de: 'Zum Drucken', en: 'Go to print' } } },
  { id: 'app', icon: '📱', title: { de: 'Android-App', en: 'Android app' },
    text: { de: 'Game On! gibt es als Android-App. Sie zeigt dieselbe Seite und ist immer aktuell. Den Download-Hinweis siehst du auf Android im Browser über den Spielen.', en: 'Game On! is also an Android app. It shows the same site and is always up to date. Android browsers show the download note above the matches.' } },
  { id: 'sprache', icon: '🌍', title: { de: 'Deutsch oder Englisch', en: 'German or English' },
    text: { de: 'Oben rechts wechselst du die Sprache. Die Wahl merkt sich dein Gerät.', en: 'Switch the language at the top right. Your device remembers it.' } },
  { id: 'konto', icon: '🔒', title: { de: 'Konto und Datenschutz', en: 'Account and privacy' },
    text: { de: 'Unter „Konto“ änderst du Anzeigenamen und Passwort oder löschst dein Konto samt allen Tipps. Keine Cookies, keine Werbung, keine Tracker. Die Daten liegen in Frankfurt.', en: 'Under “Account” you change your display name and password or delete your account with all tips. No cookies, no ads, no trackers. Data is stored in Frankfurt.' },
    link: { to: '/rechtliches?s=datenschutz', label: { de: 'Datenschutz', en: 'Privacy' } } },
]

export default function Help() {
  const { lang, locale } = useI18n()
  const { startTour, step } = useGuide()
  const [params] = useSearchParams()
  const en = lang === 'en'
  const tx = (l: L) => l[lang]
  useEffect(() => {
    if (params.get('s') === 'neu') document.getElementById('neu')?.scrollIntoView({ block: 'start' })
  }, [params])

  return (
    <div className="max-w-3xl">
      <h1 className="mb-2 font-display text-5xl leading-none font-black">{en ? 'Help & news' : 'Hilfe & Neuigkeiten'}</h1>
      <p className="mb-5 text-wire">{en ? 'Everything Game On! can do, and what changed lately.' : 'Alles, was Game On! kann, und was zuletzt neu ist.'}</p>
      <div className="mb-8 flex flex-wrap gap-2">
        {step === null && <button onClick={startTour} className="rounded-xl bg-treble px-4 py-2.5 text-sm font-bold text-white">{en ? '🎯 Start the tour' : '🎯 Tour starten'}</button>}
        <a href="#neu" onClick={(e) => { e.preventDefault(); document.getElementById('neu')?.scrollIntoView({ behavior: 'smooth' }) }}
          className="rounded-xl px-4 py-2.5 text-sm font-semibold ring-1 ring-white/15">{en ? 'What’s new' : 'Neuigkeiten'}</a>
      </div>

      <section aria-labelledby="h-features">
        <h2 id="h-features" className="mb-4 font-display text-3xl font-extrabold">{en ? 'How it works' : 'So funktioniert’s'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <article key={f.id} id={f.id} className="rounded-2xl bg-board p-4">
              <h3 className="flex items-center gap-2 font-display text-xl font-extrabold"><span aria-hidden>{f.icon}</span>{tx(f.title)}</h3>
              <p className="mt-1.5 text-sm text-wire">{tx(f.text)}</p>
              {f.link && <Link to={f.link.to} className="mt-2 inline-block text-sm font-semibold text-chalk underline underline-offset-2">{tx(f.link.label)} →</Link>}
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="h-points" className="mt-10">
        <h2 id="h-points" className="mb-2 font-display text-3xl font-extrabold">{en ? 'Points (default)' : 'Punkte (Standard)'}</h2>
        <p className="mb-3 text-sm text-wire">{en
          ? 'Right winner, plus a bonus for the exact set score or for being one set off. Longer matches multiply everything. Groups may use their own rules.'
          : 'Richtiger Sieger, dazu ein Bonus für das exakte Satzergebnis oder für einen Satz daneben. Längere Spiele vervielfachen alles. Gruppen können eigene Regeln haben.'}</p>
        <div className="rounded-2xl bg-board p-4"><RulesTable scoring={DEFAULT_SCORING} /><div className="mt-2"><MaxLine scoring={DEFAULT_SCORING} /></div></div>
      </section>

      <section id="neu" aria-labelledby="h-news" className="mt-10 scroll-mt-24">
        <h2 id="h-news" className="mb-4 font-display text-3xl font-extrabold">{en ? 'What’s new' : 'Neuigkeiten'}</h2>
        <ol className="space-y-4">
          {RELEASES.map((r, i) => (
            <li key={r.id} className={`rounded-2xl p-4 ${i === 0 ? 'bg-board ring-1 ring-bull/40' : 'bg-board/60'}`}>
              <div className="flex flex-wrap items-baseline gap-x-3">
                <time dateTime={r.id} className="text-sm font-semibold text-bull">{new Date(r.id).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })}</time>
                <h3 className="font-display text-xl font-extrabold">{tx(r.title)}</h3>
              </div>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-wire marker:text-treble">
                {r.details.map((d, j) => <li key={j}>{tx(d)}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
