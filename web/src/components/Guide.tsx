import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LATEST } from '../lib/changelog'
import { hintSeen, initGuide, markHint, markReleaseSeen, setOnboarding, type Onboarding } from '../lib/guide'
import { useI18n } from '../lib/i18n'

type L = { de: string; en: string }
const useL = () => { const { lang } = useI18n(); return (l: L) => l[lang] }

// ---------- Inhalte ----------

const TOUR: { to: string; title: L; text: L }[] = [
  { to: '/', title: { de: 'Spiele tippen', en: 'Tip the matches' },
    text: { de: 'Tipp auf jede Karte: wer gewinnt und, wenn du magst, das Satzergebnis. Bis die Session beginnt, kannst du alles ändern. Je länger das Spiel, desto mehr Punkte.', en: 'Tap any card: pick the winner and, if you like, the set score. You can change it until the session starts. The longer the match, the more points.' } },
  { to: '/baum', title: { de: 'Dein Tipp-Baum', en: 'Your bracket' },
    text: { de: 'Vor dem Turnier hat jeder seinen Weg bis zum Weltmeister getippt. Grün heißt richtig, rot heißt raus. Im Spieldetail siehst du, wen du dort weiter getippt hast.', en: 'Before the tournament everyone picked a path to the champion. Green means right, red means out. Match details show who you picked there.' } },
  { to: '/rangliste', title: { de: 'Rangliste', en: 'Standings' },
    text: { de: 'Hier siehst du, wer vorne liegt, für alle und für jede Gruppe. Unter „Punkteregeln“ steht, wie gerechnet wird.', en: 'See who is ahead, overall and in each group. “Scoring rules” shows how points are counted.' } },
  { to: '/gruppen', title: { de: 'Gruppen', en: 'Groups' },
    text: { de: 'Gründe eine Gruppe für Freunde, Familie oder Büro und teile den Link. Als Gründer legst du sogar eigene Punkteregeln fest.', en: 'Start a group for friends, family or work and share the link. As the creator you can even set your own scoring rules.' } },
  { to: '/druck', title: { de: 'Drucken', en: 'Print' },
    text: { de: 'Den Turnierbaum gibt es zum Ausdrucken oder als PDF, leer für die Wand oder mit deinen Tipps.', en: 'Print the bracket or save it as PDF, blank for the wall or with your picks.' } },
  { to: '/hilfe', title: { de: 'Game shot!', en: 'Game shot!' },
    text: { de: 'Das war’s. Alles Weitere steht hier unter Hilfe, erreichbar über das ? oben. Viel Glück am Oche!', en: 'That’s it. Everything else is here under Help, via the ? at the top. Good luck at the oche!' } },
]

const HINTS: Record<string, L> = {
  '/': { de: 'Tipp auf eine Karte, um zu tippen. „Termin offen“ heißt: Wikipedia kennt die Session noch nicht, getippt werden kann trotzdem.', en: 'Tap a card to tip. “Not scheduled” means Wikipedia doesn’t know the session yet, but you can already tip.' },
  '/baum': { de: 'Dein Baum ist seit Turnierstart gesperrt. Es zählt nur, ob dein Spieler sein Spiel gewinnt, egal gegen wen.', en: 'Your bracket is locked since the tournament started. All that counts is whether your player wins, whoever the opponent.' },
  '/rangliste': { de: 'Oben wählst du „Alle“ oder eine Gruppe. „Punkteregeln“ zeigt, was in dieser Rangliste zählt.', en: 'Pick “All” or a group at the top. “Scoring rules” shows what counts in these standings.' },
  '/gruppen': { de: 'Mit dem Einladungslink kommen Freunde direkt in deine Gruppe. Gründer finden hier die Punkteregeln.', en: 'Friends join your group straight from the invite link. Creators find the scoring rules here.' },
  '/druck': { de: 'A3 passt am besten an die Wand. Mit deinen Tipps siehst du sofort, was schon aufgegangen ist.', en: 'A3 fits a wall best. With your picks you can see at a glance what has come true.' },
}

// ---------- Zustand ----------

type Ctx = { onboarding: Onboarding; step: number | null; startTour: () => void }
const GuideCtx = createContext<Ctx>({ onboarding: 'done', step: null, startTour: () => {} })
export const useGuide = () => useContext(GuideCtx)

export function GuideProvider({ children }: { children: ReactNode }) {
  const init = useMemo(() => initGuide(), [])
  const [onboarding, setOb] = useState<Onboarding>(init.onboarding === 'touring' ? 'exploring' : init.onboarding)
  const [whatsNew, setWhatsNew] = useState(init.showWhatsNew)
  const [step, setStep] = useState<number | null>(null)
  const nav = useNavigate()
  const ob = useCallback((o: Onboarding) => { setOnboarding(o); setOb(o) }, [])
  const go = useCallback((i: number) => { setStep(i); nav(TOUR[i].to) }, [nav])
  const startTour = useCallback(() => { ob('touring'); setWhatsNew(false); go(0) }, [ob, go])
  const endTour = (finished: boolean) => { setStep(null); ob(finished ? 'done' : 'exploring') }

  return (
    <GuideCtx.Provider value={{ onboarding, step, startTour }}>
      {children}
      {onboarding === 'new' && <Welcome onTour={startTour} onSkip={() => ob('exploring')} />}
      {step !== null && <TourBar step={step} onGo={go} onEnd={endTour} />}
      {whatsNew && step === null && <WhatsNew onClose={() => { markReleaseSeen(); setWhatsNew(false) }} />}
    </GuideCtx.Provider>
  )
}

// ---------- Bausteine ----------

/** Drei Darts pro Aufnahme: Fortschritt der Tour als Pfeile. */
function Darts({ n, of }: { n: number; of: number }) {
  return (
    <span className="flex gap-1" aria-hidden>
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} viewBox="0 0 24 8" className={`h-2 w-6 transition-colors ${i <= n ? 'text-treble' : 'text-white/15'}`}>
          <path d="M5 4h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M17 2l6 2-6 2z" fill="currentColor" />
          <path d="M1 1l5 3-5 3z" fill="currentColor" />
        </svg>
      ))}
    </span>
  )
}

/** Board mit einschlagendem Pfeil, für Pop-up und Ziel der Tour. */
function Bullseye({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden>
      <circle cx="40" cy="40" r="36" fill="#0D3426" stroke="#F3F0E4" strokeOpacity=".2" />
      <circle cx="40" cy="40" r="27" fill="#185239" />
      <circle cx="40" cy="40" r="18" fill="#D7263D" />
      <circle cx="40" cy="40" r="10" fill="#45C48B" />
      <circle cx="40" cy="40" r="4" fill="#D7263D" />
      <g className="dart-in">
        <path d="M41 39 L70 10" stroke="#F3F0E4" strokeWidth="3" strokeLinecap="round" />
        <path d="M66 8 l10 -4 -4 10z" fill="#E7B94C" />
      </g>
    </svg>
  )
}

/** Fokus im Dialog halten, Esc schließt, Fokus kehrt danach zurück. */
function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    // Fokus ohne Scrollen: sonst springt ein langes Pop-up auf kleinen Bildschirmen ans Ende
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab' || !ref.current) return
      const f = [...ref.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')]
      if (!f.length) return
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1)!.focus() }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); before?.focus?.() }
  }, [onClose])
  return ref
}

function WhatsNew({ onClose }: { onClose: () => void }) {
  const { lang, locale } = useI18n()
  const tx = useL()
  const ref = useDialog(onClose)
  const en = lang === 'en'
  const date = new Date(LATEST.id).toLocaleDateString(locale, { day: 'numeric', month: 'long' })
  return (
    <div className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-black/60 sm:items-center sm:p-6" onClick={onClose}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="wn-title" onClick={(e) => e.stopPropagation()}
        className="sheet-in pb-safe max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border hairline bg-felt p-6 sm:rounded-3xl">
        <div className="flex items-start gap-4">
          <Bullseye className="size-16 shrink-0" />
          <div>
            <span className="rounded-md bg-bull px-2 py-0.5 text-xs font-bold text-felt">{en ? `New · ${date}` : `Neu · ${date}`}</span>
            <h2 id="wn-title" className="mt-2 font-display text-3xl leading-none font-black">{tx(LATEST.title)}</h2>
          </div>
        </div>
        <ul className="mt-5 space-y-3">
          {LATEST.highlights.map((h, i) => (
            <li key={i} className="flex gap-3 rounded-xl bg-board p-3 text-sm">
              <span aria-hidden className="text-xl leading-none">{h.icon}</span><span>{tx(h.text)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button data-autofocus onClick={onClose} className="rounded-xl bg-treble px-5 py-3 font-bold text-white">{en ? 'Game on!' : 'Weiter tippen'}</button>
          <Link to="/hilfe?s=neu" onClick={onClose} className="rounded-xl px-4 py-3 text-sm font-semibold ring-1 ring-white/15">{en ? 'All changes' : 'Alle Neuigkeiten'}</Link>
        </div>
      </div>
    </div>
  )
}

function Welcome({ onTour, onSkip }: { onTour: () => void; onSkip: () => void }) {
  const { lang } = useI18n()
  const en = lang === 'en'
  return (
    <aside aria-labelledby="welcome-title"
      className="no-print sheet-in fixed inset-x-3 bottom-[76px] z-40 mx-auto max-w-md rounded-2xl border border-bull/40 bg-board p-4 shadow-2xl md:bottom-6">
      <div className="flex items-center gap-3">
        <Bullseye className="size-12 shrink-0" />
        <div>
          <h2 id="welcome-title" className="font-display text-2xl leading-none font-black">{en ? 'Welcome to the oche!' : 'Willkommen am Oche!'}</h2>
          <p className="mt-1 text-sm text-wire">{en ? 'New here? We’ll show you everything in 60 seconds.' : 'Neu hier? Wir zeigen dir alles in 60 Sekunden.'}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={onTour} className="rounded-xl bg-treble px-4 py-2.5 text-sm font-bold text-white">{en ? 'Start the tour' : 'Tour starten'}</button>
        <button onClick={onSkip} className="rounded-xl px-4 py-2.5 text-sm font-semibold ring-1 ring-white/15">{en ? 'I’ll explore myself' : 'Lieber selbst entdecken'}</button>
      </div>
    </aside>
  )
}

function TourBar({ step, onGo, onEnd }: { step: number; onGo: (i: number) => void; onEnd: (finished: boolean) => void }) {
  const { lang } = useI18n()
  const tx = useL()
  const en = lang === 'en'
  const s = TOUR[step]
  const last = step === TOUR.length - 1
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => { next.current?.focus() }, [step])
  return (
    <section aria-label={en ? 'Tour' : 'Tour'} className="no-print fixed inset-x-3 bottom-[76px] z-40 mx-auto max-w-md rounded-2xl border border-treble/50 bg-board p-4 shadow-2xl md:bottom-6">
      <div className="flex items-center justify-between gap-3">
        <Darts n={step} of={TOUR.length} />
        <span className="text-xs text-wire">{en ? `Step ${step + 1} of ${TOUR.length}` : `Schritt ${step + 1} von ${TOUR.length}`}</span>
        <button onClick={() => onEnd(false)} aria-label={en ? 'End tour' : 'Tour beenden'} className="grid size-8 place-items-center rounded-full text-wire hover:bg-white/10">×</button>
      </div>
      <div aria-live="polite">
        <h2 className={`mt-2 font-display font-black leading-none ${last ? 'text-3xl text-bull' : 'text-2xl'}`}>{last && '🎯 '}{tx(s.title)}</h2>
        <p className="mt-1.5 text-sm">{tx(s.text)}</p>
      </div>
      <div className="mt-3 flex gap-2">
        {step > 0 && <button onClick={() => onGo(step - 1)} className="rounded-xl px-4 py-2 text-sm font-semibold ring-1 ring-white/15">{en ? 'Back' : 'Zurück'}</button>}
        <button ref={next} onClick={() => (last ? onEnd(true) : onGo(step + 1))} className="rounded-xl bg-treble px-4 py-2 text-sm font-bold text-white">
          {last ? (en ? 'Let’s play' : 'Los geht’s') : (en ? 'Next' : 'Weiter')}
        </button>
      </div>
    </section>
  )
}

/** Tipp beim ersten Besuch einer Seite, nur für Neulinge, die lieber selbst entdecken. */
export function PageHint() {
  const { onboarding, step } = useGuide()
  const { pathname } = useLocation()
  const { lang } = useI18n()
  const tx = useL()
  const [, bump] = useState(0)
  const hint = HINTS[pathname]
  if (onboarding !== 'exploring' || step !== null || !hint || hintSeen(pathname)) return null
  const en = lang === 'en'
  const close = (all: boolean) => {
    if (all) { Object.keys(HINTS).forEach(markHint); setOnboarding('done') } else markHint(pathname)
    bump((x) => x + 1)
  }
  return (
    <aside aria-label={en ? 'Tip' : 'Tipp'} className="no-print sheet-in mb-5 flex items-start gap-3 rounded-2xl border border-bull/30 bg-bull/10 p-4 text-sm">
      <span aria-hidden className="text-xl leading-none">💡</span>
      <div className="flex-1">
        <p>{tx(hint)}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <button onClick={() => close(false)} className="font-semibold text-chalk underline underline-offset-2">{en ? 'Got it' : 'Verstanden'}</button>
          <button onClick={() => close(true)} className="text-wire underline underline-offset-2">{en ? 'Hide all tips' : 'Keine Tipps mehr'}</button>
        </div>
      </div>
    </aside>
  )
}
