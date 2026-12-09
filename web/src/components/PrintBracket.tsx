import { forwardRef } from 'react'
import type { Match, Picks, Player } from '../lib/types'
import { eliminated, matchId, pickState, roundKey, shortName } from '../lib/darts'
import { useI18n } from '../lib/i18n'

export type PrintMode = 'empty' | 'results' | 'picks'

type Props = {
  mode: PrintMode
  matches: Map<string, Match>
  players: Map<string, Player>
  picks: Picks
  ownerName?: string | null
}

// Alle Maße in Millimetern auf A3 quer (420 × 297). A4 quer hat dasselbe
// Seitenverhältnis und wird einfach skaliert.
const W = 420
const H = 297
const M = 10
const COL_W = [36, 28, 28, 28, 28, 28]
const TOP = 30
const BOTTOM = H - 9
const LINE_H = (BOTTOM - TOP) / 64
const FONT = 'Public Sans Variable, Public Sans, Helvetica, Arial, sans-serif'
const DISPLAY = 'Big Shoulders Display, Helvetica, Arial, sans-serif'
const INK = '#111111'
const MUTED = '#6b6b6b'
const RED = '#C41E3A'
const GREEN = '#1E7F4F'

const colStart = (c: number) => M + COL_W.slice(0, c).reduce((a, b) => a + b, 0)
const colEnd = (c: number) => colStart(c) + COL_W[c]
const CENTER_L = colEnd(5)
const CENTER_R = W - CENTER_L

// Abstand zwischen Spielerlinien und nächster Spalte, darin sitzt der Winkel-Verbinder
const GAP = 3.5

/** Mitte von Spiel `k` (pro Seite) in Spalte `c`: mittig zwischen den beiden Zubringer-Spielen. */
function matchY(c: number, k: number): number {
  if (c === 0) return TOP + (2 * k + 1) * LINE_H
  return (matchY(c - 1, 2 * k) + matchY(c - 1, 2 * k + 1)) / 2
}

/** y-Position der Linie `j` (pro Seite) in Spalte `c`: beide Spieler eines Spiels stehen eng als Paar. */
function lineY(c: number, j: number): number {
  return matchY(c, j >> 1) + (j % 2 === 0 ? -0.5 : 0.5) * LINE_H
}

/** Spieler auf Linie (c, global g): Teilnehmer von Runde c+1. */
function slotInfo(c: number, g: number) {
  const round = c + 1
  return { id: matchId(round, Math.floor(g / 2) + 1), first: g % 2 === 0, round }
}

const fit = (name: string, width: number, size: number) => (name.length * size * 0.52 > width ? shortName(name) : name)

export const PrintBracket = forwardRef<SVGSVGElement, Props>(function PrintBracket({ mode, matches, players, picks, ownerName }, ref) {
  const { t, locale } = useI18n()
  const els: React.ReactNode[] = []
  const out = eliminated(matches)
  const stateOf = (id: string, pid: string) => { const s = pickState(matches, out, id, pid); return s === 'out' ? 'no' as const : s }

  const playerOn = (c: number, g: number): { name: string; seed?: number | null; score?: number | null; state?: 'ok' | 'no' | null } | null => {
    const { id, first, round } = slotInfo(c, g)
    const m = matches.get(id)
    if (!m) return null
    if (round === 1 || mode === 'results') {
      const pid = first ? m.p1 : m.p2
      if (!pid) return null
      if (mode === 'empty' && round > 1) return null
      const p = players.get(pid)
      return { name: p?.name ?? '', seed: round === 1 ? p?.seed : null, score: mode === 'results' ? (first ? m.s1 : m.s2) : null }
    }
    if (mode === 'picks') {
      // Teilnehmer von Runde c+1 im Tipp-Baum = Pick des Vorrundenspiels
      const prevId = matchId(round - 1, g + 1)
      const pid = picks[prevId]
      if (!pid) return null
      return { name: players.get(pid)?.name ?? '', state: stateOf(prevId, pid) }
    }
    return null
  }

  const drawName = (x1: number, x2: number, y: number, side: 0 | 1, info: ReturnType<typeof playerOn>, key: string, size = 2.5) => {
    if (!info) return
    const width = Math.abs(x2 - x1) - 6
    const label = (info.seed ? `(${info.seed}) ` : '') + fit(info.name, width, size)
    const color = info.state === 'ok' ? GREEN : info.state === 'no' ? RED : INK
    const outer = side === 0 ? Math.min(x1, x2) + 0.8 : Math.max(x1, x2) - 0.8
    els.push(
      <text key={`t${key}`} x={outer} y={y - 0.7} fontSize={size} fontFamily={FONT} fill={color}
        textAnchor={side === 0 ? 'start' : 'end'} fontWeight={info.state === 'ok' ? 700 : 400}>{label}</text>,
    )
    if (info.state === 'no') {
      const len = Math.min(label.length * size * 0.5, width)
      const sx = side === 0 ? outer : outer - len
      els.push(<line key={`x${key}`} x1={sx} x2={sx + len} y1={y - 1.5} y2={y - 1.5} stroke={RED} strokeWidth={0.2} />)
    }
    if (info.score != null) {
      const inner = side === 0 ? Math.max(x1, x2) - 0.8 : Math.min(x1, x2) + 0.8
      els.push(
        <text key={`s${key}`} x={inner} y={y - 0.7} fontSize={size} fontFamily={FONT} fontWeight={700} fill={INK}
          textAnchor={side === 0 ? 'end' : 'start'}>{info.score}</text>,
      )
    }
  }

  for (const side of [0, 1] as const) {
    const mx = (x: number) => (side === 0 ? x : W - x)
    for (let c = 0; c < 6; c++) {
      const perSide = 64 >> c
      const x1 = mx(colStart(c))
      const x2 = mx(colEnd(c) - GAP)
      const xMid = mx(colEnd(c) - GAP / 2)
      const xNext = mx(colEnd(c))
      const S = { stroke: INK, strokeWidth: 0.18 }
      for (let j = 0; j < perSide; j++) {
        const y = lineY(c, j)
        els.push(<line key={`l${side}-${c}-${j}`} x1={x1} x2={x2} y1={y} y2={y} {...S} />)
        if (j % 2 === 1) {
          // Klammer um das Paar, dann Winkel zur Linie des Siegers in der nächsten Runde
          const k = j >> 1
          const cy = matchY(c, k)
          const target = c < 5 ? lineY(c + 1, k) : cy
          els.push(<line key={`v${side}-${c}-${j}`} x1={x2} x2={x2} y1={lineY(c, j - 1)} y2={y} {...S} />)
          els.push(<polyline key={`e${side}-${c}-${j}`} points={`${x2},${cy} ${xMid},${cy} ${xMid},${target} ${xNext},${target}`} fill="none" {...S} />)
        }
        drawName(x1, x2, y, side, playerOn(c, side * perSide + j), `${side}-${c}-${j}`)
      }
      // Rundenname über der Spalte
      els.push(
        <text key={`h${side}-${c}`} x={(x1 + x2) / 2} y={TOP - 3} fontSize={3.4} fontFamily={DISPLAY} fontWeight={800}
          textAnchor="middle" fill={INK}>{t(roundKey(c + 1))}</text>,
      )
    }
  }

  // Finale in der Mitte
  const finalY = matchY(5, 0)
  const fl = CENTER_L, fr = CENTER_R, mid = W / 2
  els.push(<line key="fL" x1={fl} x2={mid - 2} y1={finalY} y2={finalY} stroke={INK} strokeWidth={0.25} />)
  els.push(<line key="fR" x1={mid + 2} x2={fr} y1={finalY} y2={finalY} stroke={INK} strokeWidth={0.25} />)
  els.push(<text key="fH" x={mid} y={finalY - 9} fontSize={4.2} fontFamily={DISPLAY} fontWeight={800} textAnchor="middle" fill={INK}>{t('round.7')}</text>)
  els.push(<text key="fB" x={mid} y={finalY - 5.5} fontSize={2.2} fontFamily={FONT} textAnchor="middle" fill={MUTED}>{t('sheetp.finalInfo')}</text>)
  const finalInfo = (g: 0 | 1) => {
    if (mode === 'empty') return null
    const m = matches.get('R7-01')
    if (mode === 'results') {
      const pid = g === 0 ? m?.p1 : m?.p2
      return pid ? { name: players.get(pid)?.name ?? '', score: g === 0 ? m?.s1 : m?.s2 } : null
    }
    const prevId = matchId(6, g + 1)
    const pid = picks[prevId]
    return pid ? { name: players.get(pid)?.name ?? '', state: stateOf(prevId, pid) } : null
  }
  drawName(fl, mid - 2, finalY, 0, finalInfo(0), 'f0', 2.6)
  drawName(fr, mid + 2, finalY, 1, finalInfo(1), 'f1', 2.6)

  // Weltmeister-Box
  const champId = mode === 'results' ? matches.get('R7-01')?.winner : mode === 'picks' ? picks['R7-01'] : null
  const champ = champId ? players.get(champId)?.name : null
  const boxY = finalY + 10
  els.push(<rect key="cb" x={fl + 2} y={boxY} width={fr - fl - 4} height={16} rx={2} fill="none" stroke={RED} strokeWidth={0.5} />)
  els.push(<text key="ch" x={mid} y={boxY + 5} fontSize={3.2} fontFamily={DISPLAY} fontWeight={800} textAnchor="middle" fill={RED}>{t('bracket.champion')}</text>)
  const champState = mode === 'picks' && champId ? stateOf('R7-01', champId) : null
  if (champ) {
    const label = fit(champ, fr - fl - 8, 4)
    els.push(<text key="cn" x={mid} y={boxY + 11.5} fontSize={4} fontFamily={FONT} fontWeight={700} textAnchor="middle"
      fill={champState === 'ok' ? GREEN : champState === 'no' ? RED : INK}>{label}</text>)
    if (champState === 'no') {
      const len = label.length * 4 * 0.5
      els.push(<line key="cx" x1={mid - len / 2} x2={mid + len / 2} y1={boxY + 10.2} y2={boxY + 10.2} stroke={RED} strokeWidth={0.3} />)
    }
  }

  // Kopf
  const subtitle = mode === 'empty' ? t('sheetp.empty') : mode === 'results' ? t('sheetp.results', { d: new Date().toLocaleDateString(locale) }) : t('sheetp.picks')

  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width={`${W}mm`} height={`${H}mm`} className="print-svg">
      <rect x={0} y={0} width={W} height={H} fill="#ffffff" />
      {/* Logo */}
      <g transform={`translate(${M} ${M - 1}) scale(0.16)`}>
        <circle cx="32" cy="32" r="30" fill="#ffffff" stroke={INK} strokeWidth="3" />
        <circle cx="32" cy="32" r="21" fill="none" stroke={RED} strokeWidth="5" />
        <circle cx="32" cy="32" r="6" fill={INK} />
      </g>
      <text x={M + 13} y={M + 6} fontSize={8} fontFamily={DISPLAY} fontWeight={900} fill={INK}>Game On!</text>
      <text x={M + 13} y={M + 10.5} fontSize={3} fontFamily={FONT} fill={MUTED}>{t('sheetp.event')} · {subtitle}</text>
      <text x={W - M} y={M + 6} fontSize={3.2} fontFamily={FONT} textAnchor="end" fill={INK}>
        {mode === 'picks' && ownerName ? t('sheetp.by', { n: ownerName }) : t('sheetp.name')}
      </text>
      {mode === 'picks' && (
        <text x={W - M} y={M + 10.5} fontSize={2.4} fontFamily={FONT} textAnchor="end" fill={MUTED}>
          {t('sheetp.legend')}
        </text>
      )}
      {els}
      <text x={mid} y={H - 3.5} fontSize={2.2} fontFamily={FONT} textAnchor="middle" fill={MUTED}>
        rtnasenbaer.github.io/game-on · {t('sheetp.data')}
      </text>
    </svg>
  )
})
