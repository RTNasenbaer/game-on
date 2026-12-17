// Kleine Gedächtnisstütze im Browser für Neuigkeiten, Tour und Seiten-Tipps (nur lokal, kein Server).
import { LATEST } from './changelog'

const K = { release: 'go.seenRelease', onboard: 'go.onboarding', hints: 'go.hintsSeen' }
const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const set = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* privater Modus */ } }

/** Wer schon einmal hier war (angemeldet, Sprache gewählt …), ist kein Neuling. */
function wasHereBefore() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) ?? ''
      if (k.startsWith('sb-') || k === 'lang' || k === 'appBannerHidden' || k === 'pendingInvite') return true
    }
  } catch { /* ignorieren */ }
  return false
}

export type Onboarding = 'new' | 'touring' | 'exploring' | 'done'

/** Einmal beim Start aufrufen: entscheidet, ob Pop-up oder Begrüßung. */
export function initGuide(): { showWhatsNew: boolean; onboarding: Onboarding } {
  let onboarding = get(K.onboard) as Onboarding | null
  const seen = get(K.release)
  if (!onboarding) {
    onboarding = wasHereBefore() || seen ? 'done' : 'new'
    set(K.onboard, onboarding)
    // Neulinge bekommen kein Neuigkeiten-Pop-up, für sie ist alles neu
    if (onboarding === 'new') set(K.release, LATEST.id)
  }
  return { showWhatsNew: onboarding === 'done' && get(K.release) !== LATEST.id, onboarding }
}

export const markReleaseSeen = () => set(K.release, LATEST.id)
export const setOnboarding = (o: Onboarding) => set(K.onboard, o)
export const hintSeen = (id: string) => (get(K.hints) ?? '').split(',').includes(id)
export const markHint = (id: string) => set(K.hints, [...new Set([...(get(K.hints) ?? '').split(',').filter(Boolean), id])].join(','))
