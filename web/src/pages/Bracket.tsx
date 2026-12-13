import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { applyPick, bracketPlayers, DEFAULT_SCORING, eliminated, fmtCountdown, matchId, pickState, reached, roundKey, type PickState } from '../lib/darts'
import { useI18n, type Key } from '../lib/i18n'
import type { Match, Player } from '../lib/types'
import { Avatar } from '../components/Avatar'
import { MatchSheet } from '../components/MatchSheet'

const TABS: Key[] = ['bracket.q1', 'bracket.q2', 'bracket.q3', 'bracket.q4', 'bracket.finals']

/** Welche Runden/Slots ein Tab zeigt. */
function columns(tab: number): { round: number; slots: number[] }[] {
  if (tab === 4) return [5, 6, 7].map((r) => ({ round: r, slots: range(1, 64 >> (r - 1)) }))
  return [1, 2, 3, 4, 5].map((r) => {
    const per = 16 >> (r - 1)
    return { round: r, slots: range(tab * per + 1, tab * per + per) }
  })
}
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const lastName = (p?: Player) => (p ? p.name.split(' ').slice(-1)[0] : '')

type RowProps = { p?: Player; score?: number | null; win?: boolean; lose?: boolean; mark?: PickState; gone?: boolean; mine?: boolean; onPick?: () => void; picked?: boolean }

function Row({ p, score, win, lose, mark, gone, mine, onPick, picked }: RowProps) {
  const { t } = useI18n()
  const body = (
    <>
      <Avatar player={p} size="xs" />
      <span className={`min-w-0 flex-1 truncate ${p ? '' : 'text-wire'} ${win ? 'font-bold' : ''} ${gone ? 'line-through decoration-2' : ''}`}
        title={gone ? t('bracket.notReached') : undefined}>{p ? p.name : t('bracket.open')}</span>
      {mark === 'ok' && <span className="text-double" aria-label={t('bracket.right')}>✓</span>}
      {mark === 'no' && <span className="text-miss" aria-label={t('bracket.wrong')}>✗</span>}
      {mark === 'out' && <span className="text-miss" title={t('bracket.out')} aria-label={t('bracket.out')}>✗</span>}
      {score != null && <span className="font-display text-lg font-extrabold tabular">{score}</span>}
    </>
  )
  const cls = `relative flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[13px] ${lose || gone ? 'opacity-50' : ''} ${mine ? 'shadow-[inset_3px_0_0_var(--color-bull)]' : ''}`
  if (onPick) {
    return (
      <button disabled={!p} onClick={onPick} aria-pressed={picked}
        className={`${cls} transition-colors ${picked ? (mark === 'ok' ? 'bg-double text-felt' : mark === 'no' || mark === 'out' ? 'bg-treble text-white' : 'bg-chalk text-felt') : 'hover:bg-board-2'} disabled:cursor-default`}>
        {body}
      </button>
    )
  }
  return <div className={cls}>{body}</div>
}

export default function Bracket() {
  const { matches, players, tips, picks, savePicks, session, bracketLock, now } = useStore()
  const [tab, setTab] = useState(0)
  const { t } = useI18n()
  const [mode, setMode] = useState<'results' | 'picks'>('results')
  const [openId, setOpenId] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const locked = bracketLock ? new Date(bracketLock).getTime() <= now : false
  const picked = Object.keys(picks).length
  const champion = picks['R7-01'] ? players.get(picks['R7-01']) : undefined
  const pl = (id: string | null | undefined) => (id ? players.get(id) : undefined)
  const out = useMemo(() => eliminated(matches), [matches])

  const pick = async (round: number, slot: number, player: string | null) => {
    if (!player || locked) return
    setErr(await savePicks(applyPick(matches, picks, round, slot, player)))
  }

  const renderMatch = (round: number, slot: number) => {
    const id = matchId(round, slot)
    const m = matches.get(id) as Match | undefined
    if (mode === 'picks') {
      const [a, b] = bracketPlayers(matches, picks, round, slot)
      const choice = picks[id]
      const markFor = (pid: string | null) => (choice && choice === pid ? pickState(matches, out, id, pid) : null)
      const gone = (pid: string | null) => reached(matches, out, round, slot, pid) === false
      return (
        <div className="w-full overflow-hidden rounded-lg border hairline bg-board">
          <Row p={pl(a)} picked={!!a && choice === a} mark={markFor(a)} gone={gone(a)} onPick={!locked && session ? () => pick(round, slot, a) : undefined} />
          <div className="border-t hairline" />
          <Row p={pl(b)} picked={!!b && choice === b} mark={markFor(b)} gone={gone(b)} onPick={!locked && session ? () => pick(round, slot, b) : undefined} />
        </div>
      )
    }
    const tip = tips.get(id)
    return (
      <button onClick={() => m && (m.p1 || m.p2) && setOpenId(id)}
        className="w-full overflow-hidden rounded-lg border hairline bg-board text-left transition-colors hover:border-wire/40"
        aria-label={t('sheet.vs', { a: pl(m?.p1)?.name ?? t('bracket.open'), b: pl(m?.p2)?.name ?? t('bracket.open') })}>
        <Row p={pl(m?.p1)} score={m?.s1} win={!!m?.winner && m.winner === m.p1} lose={!!m?.winner && m.winner !== m.p1} mine={!!tip && tip.winner === m?.p1} />
        <div className="border-t hairline" />
        <Row p={pl(m?.p2)} score={m?.s2} win={!!m?.winner && m.winner === m.p2} lose={!!m?.winner && m.winner !== m.p2} mine={!!tip && tip.winner === m?.p2} />
      </button>
    )
  }

  const cols = columns(tab)
  const openMatch = openId ? matches.get(openId) : null

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-5xl leading-none font-black">{t('bracket.title')}</h1>
        <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl bg-board p-1 text-sm font-semibold" role="tablist" aria-label={t('bracket.view')}>
          <button role="tab" aria-selected={mode === 'results'} onClick={() => setMode('results')}
            className={`rounded-lg px-3 py-1.5 ${mode === 'results' ? 'bg-chalk text-felt' : ''}`}>{t('bracket.results')}</button>
          <button role="tab" aria-selected={mode === 'picks'} onClick={() => setMode('picks')}
            className={`rounded-lg px-3 py-1.5 ${mode === 'picks' ? 'bg-chalk text-felt' : ''}`}>{t('bracket.mine')}</button>
        </div>
        <Link to="/druck" className="flex items-center gap-2 rounded-xl bg-chalk px-3.5 py-2 text-sm font-bold text-felt">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" /></svg>
          {t('bracket.print')}
        </Link>
        </div>
      </div>

      {mode === 'picks' && (
        <div className="mb-4 rounded-2xl bg-board p-4 text-sm">
          {!session ? (
            <p><Link to="/konto" className="font-semibold text-treble underline">{t('bracket.loginLink')}</Link>{t('bracket.loginRest')}</p>
          ) : locked ? (
            <p className="text-wire">{t('bracket.locked')}</p>
          ) : (
            <p className="text-wire">
              {t('bracket.howto', { pts: DEFAULT_SCORING.bracket_points.join(' / ') })} {bracketLock && <b className="text-chalk">{t('bracket.deadline', { c: fmtCountdown(bracketLock, t, now) })}</b>}
            </p>
          )}
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span><b className="font-display text-xl">{picked}</b><span className="text-wire"> {t('bracket.pickedOf')}</span></span>
            {champion && <span className="flex items-center gap-2"><span className="text-wire">{t('bracket.yourChampion')}</span><Avatar player={champion} size="xs" /><b>{champion.name}</b></span>}
          </p>
          {picked > 0 && <p className="mt-2 text-xs text-wire">{t('bracket.legend')}</p>}
          {err && <p role="alert" className="mt-2 font-semibold text-miss">{err}</p>}
        </div>
      )}

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label={t('bracket.quarters')}>
        {TABS.map((k, i) => (
          <button key={k} role="tab" aria-selected={tab === i} onClick={() => setTab(i)}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold ${tab === i ? 'bg-chalk text-felt' : 'bg-board'}`}>{t(k)}</button>
        ))}
      </div>

      <div className="-mx-4 snap-x snap-mandatory overflow-x-auto px-4 pb-4">
        <div className="flex gap-7" style={{ minWidth: 'min-content' }}>
          {cols.map(({ round, slots }, ci) => (
            <div key={round} className="flex w-[min(72vw,220px)] shrink-0 snap-start flex-col">
              <h2 className="mb-1 font-display text-lg font-extrabold text-wire">{t(roundKey(round))}</h2>
              <div className={`br-col flex-1 ${ci < cols.length - 1 ? 'has-next' : ''} ${ci > 0 ? 'has-prev' : ''}`}>
                {slots.map((s) => <div key={s} className="br-slot">{renderMatch(round, s)}</div>)}
              </div>
            </div>
          ))}
          {tab === 4 && (
            <div className="flex w-[min(60vw,200px)] shrink-0 snap-start flex-col">
              <h2 className="mb-1 font-display text-lg font-extrabold text-bull">{t('bracket.champion')}</h2>
              <div className="flex flex-1 items-center">
                {(() => {
                  const f = matches.get('R7-01')
                  const w = mode === 'picks' ? champion : pl(f?.winner)
                  const st = mode === 'picks' ? pickState(matches, out, 'R7-01', picks['R7-01']) : null
                  const border = st === 'ok' ? 'border-double' : st ? 'border-treble' : 'border-bull/50'
                  return (
                    <div className={`flex w-full flex-col items-center gap-2 rounded-2xl border-2 ${border} bg-board p-4 text-center`}>
                      <Avatar player={w} size="lg" />
                      <b className={`font-display text-2xl font-black ${st === 'no' || st === 'out' ? 'line-through opacity-60' : ''}`}>{w ? lastName(w) : t('bracket.whoTitle')}</b>
                      {st && <span className={`text-sm font-bold ${st === 'ok' ? 'text-double' : 'text-miss'}`}>{st === 'ok' ? `✓ ${t('bracket.right')}` : st === 'out' ? `✗ ${t('bracket.out')}` : `✗ ${t('bracket.wrong')}`}</span>}
                    </div>
                  )
                })()}
              </div>
            </div>
          )}
        </div>
      </div>
      {openMatch && <MatchSheet match={openMatch} onClose={() => setOpenId(null)} />}
    </div>
  )
}
