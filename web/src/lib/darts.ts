import type { Match, Picks, Tip } from './types'
import type { Key, T } from './i18n'

export const roundKey = (r: number) => `round.${r}` as Key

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

export type PickState = 'ok' | 'no' | 'out' | null

/** Alle Spieler, die schon ein Spiel verloren haben. */
export function eliminated(matches: Map<string, Match>): Set<string> {
  const out = new Set<string>()
  for (const m of matches.values()) if (m.winner) for (const p of [m.p1, m.p2]) if (p && p !== m.winner) out.add(p)
  return out
}

/**
 * Stand eines Baum-Tipps „pid gewinnt Spiel id“. Punkte gibt es, wenn pid dieses Spiel
 * gewinnt, egal gegen wen.
 * ok = gewonnen, no = verloren, out = schon vorher ausgeschieden (kann nicht mehr punkten),
 * null = noch offen
 */
export function pickState(matches: Map<string, Match>, out: Set<string>, id: string, pid: string | null | undefined): PickState {
  if (!pid) return null
  const m = matches.get(id)
  if (m?.winner) return m.winner === pid ? 'ok' : 'no'
  return out.has(pid) ? 'out' : null
}

/** Hat pid das Spiel (round, slot) wirklich erreicht? true = ja, false = sicher nicht, null = noch offen. */
export function reached(matches: Map<string, Match>, out: Set<string>, round: number, slot: number, pid: string | null | undefined): boolean | null {
  if (!pid) return null
  if (round === 1) return true
  const m = matches.get(matchId(round, slot))
  if (m && (m.p1 === pid || m.p2 === pid)) return true
  return out.has(pid) ? false : null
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

export const fmtDay = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { weekday: 'short', day: '2-digit', month: '2-digit' }).format(new Date(iso))
export const fmtTime = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
export const dayKey = (iso: string) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function fmtCountdown(iso: string, t: T, now = Date.now()) {
  const ms = new Date(iso).getTime() - now
  if (ms <= 0) return t('cd.locked')
  const h = Math.floor(ms / 3.6e6)
  const m = Math.floor((ms % 3.6e6) / 6e4)
  if (h >= 48) return t('cd.days', { d: Math.floor(h / 24) })
  if (h >= 1) return t('cd.hours', { h, m })
  return t('cd.minutes', { m })
}

export const shortName = (name: string) => {
  const parts = name.split(' ')
  if (parts.length < 2) return name
  // "Gian van Veen" -> "van Veen", "Luke Littler" -> "Littler"
  const lower = parts.findIndex((p, i) => i > 0 && /^(van|de|der|den|von|da|di)$/.test(p))
  return lower > 0 ? parts.slice(lower).join(' ') : parts.slice(1).join(' ')
}
