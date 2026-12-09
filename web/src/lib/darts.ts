import type { Match, Picks, Tip } from './types'

export const ROUND_NAMES: Record<number, string> = {
  1: '1. Runde', 2: '2. Runde', 3: '3. Runde', 4: 'Achtelfinale',
  5: 'Viertelfinale', 6: 'Halbfinale', 7: 'Finale',
}

export const setsToWin = (m: Pick<Match, 'best_of'>) => (m.best_of + 1) / 2
export const roundMult = (r: number) => (r <= 3 ? 1 : r <= 5 ? 2 : 3)
export const BRACKET_POINTS = [0, 1, 2, 3, 4, 6, 8, 12]

export type MatchState = 'waiting' | 'open' | 'locked' | 'live' | 'done'

export function matchState(m: Match, now = Date.now()): MatchState {
  if (m.winner) return 'done'
  if (!m.p1 || !m.p2) return 'waiting'
  const started = m.start_time ? new Date(m.start_time).getTime() <= now : false
  if (!started) return 'open'
  return m.s1 != null || m.s2 != null ? 'live' : 'locked'
}

export function tipPoints(m: Match, t: Tip | undefined) {
  if (!t || !m.winner) return null
  if (t.winner !== m.winner) return { pts: 0, exact: false, correct: false }
  const exact = t.s1 != null && t.s1 === m.s1 && t.s2 === m.s2
  const mult = roundMult(m.round)
  return { pts: 2 * mult + (exact ? 3 * mult : 0), exact, correct: true }
}

/** Mögliche Satzergebnisse aus Sicht des Siegers, z. B. [[3,0],[3,1],[3,2]] */
export function scoreOptions(m: Match): [number, number][] {
  const need = setsToWin(m)
  return Array.from({ length: need }, (_, i) => [need, i] as [number, number])
}

export const matchId = (round: number, slot: number) => `R${round}-${String(slot).padStart(2, '0')}`
export const roundSize = (round: number) => 64 >> (round - 1)

/** Spieler eines Spiels im persönlichen Tipp-Baum (Runde 1 aus der Auslosung). */
export function bracketPlayers(matches: Map<string, Match>, picks: Picks, round: number, slot: number): [string | null, string | null] {
  if (round === 1) {
    const m = matches.get(matchId(1, slot))
    return [m?.p1 ?? null, m?.p2 ?? null]
  }
  return [picks[matchId(round - 1, 2 * slot - 1)] ?? null, picks[matchId(round - 1, 2 * slot)] ?? null]
}

/** Setzt einen Pick und entfernt danach ungültig gewordene Picks in späteren Runden. */
export function applyPick(matches: Map<string, Match>, picks: Picks, round: number, slot: number, player: string): Picks {
  const next = { ...picks, [matchId(round, slot)]: player }
  for (let r = round + 1; r <= 7; r++) {
    for (let s = 1; s <= roundSize(r); s++) {
      const id = matchId(r, s)
      if (!next[id]) continue
      const [a, b] = bracketPlayers(matches, next, r, s)
      if (next[id] !== a && next[id] !== b) delete next[id]
    }
  }
  return next
}

const dayFmt = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })
const timeFmt = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' })
export const fmtDay = (iso: string) => dayFmt.format(new Date(iso))
export const fmtTime = (iso: string) => timeFmt.format(new Date(iso))
export const dayKey = (iso: string) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function fmtCountdown(iso: string, now = Date.now()) {
  const ms = new Date(iso).getTime() - now
  if (ms <= 0) return 'gesperrt'
  const h = Math.floor(ms / 3.6e6)
  const min = Math.floor((ms % 3.6e6) / 6e4)
  if (h >= 48) return `noch ${Math.floor(h / 24)} Tage`
  if (h >= 1) return `noch ${h} Std ${min} Min`
  return `noch ${min} Min`
}

export const shortName = (name: string) => {
  const parts = name.split(' ')
  if (parts.length < 2) return name
  // "Gian van Veen" -> "van Veen", "Luke Littler" -> "Littler"
  const lower = parts.findIndex((p, i) => i > 0 && /^(van|de|der|den|von|da|di)$/.test(p))
  return lower > 0 ? parts.slice(lower).join(' ') : parts.slice(1).join(' ')
}
