import type { Match, Player, Tip } from '../lib/types'
import { fmtCountdown, fmtTime, matchState, ROUND_NAMES, tipPoints } from '../lib/darts'
import { Avatar } from './Avatar'

function Row({ p, seed, score, avg, lose, picked }: { p: Player | undefined; seed: number | null | undefined; score: number | null; avg: number | null; lose: boolean; picked: boolean }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-2 ${lose ? 'opacity-50' : ''}`}>
      <span className="w-5 font-display text-sm font-extrabold text-bull">{seed ?? ''}</span>
      <Avatar player={p} size="sm" />
      <span className="min-w-0 flex-1">
        <span className={`block truncate font-semibold ${picked ? 'text-bull' : ''}`}>{p?.name ?? 'Noch offen'}</span>
        {avg != null && <span className="block text-xs text-wire">Avg {avg.toFixed(2).replace('.', ',')}</span>}
      </span>
      {score != null && <span className="w-7 text-right font-display text-[34px] leading-none font-black tabular">{score}</span>}
    </div>
  )
}

export function MatchCard({ m, players, tip, now, onOpen }: { m: Match; players: Map<string, Player>; tip?: Tip; now: number; onOpen: () => void }) {
  const st = matchState(m, now)
  const p1 = m.p1 ? players.get(m.p1) : undefined
  const p2 = m.p2 ? players.get(m.p2) : undefined
  const res = tipPoints(m, tip)
  const tipName = tip ? players.get(tip.winner)?.name.split(' ').slice(-1)[0] : null
  const tipText = tip ? `${tipName}${tip.s1 != null ? ` ${Math.max(tip.s1, tip.s2!)}:${Math.min(tip.s1, tip.s2!)}` : ''}` : null

  return (
    <button onClick={onOpen} className="w-full overflow-hidden rounded-2xl border hairline bg-board text-left transition-colors hover:bg-[#15483a]">
      <div className="flex items-center justify-between border-b hairline px-4 py-2 text-[13px] text-wire">
        <span>{ROUND_NAMES[m.round]} · Best of {m.best_of}</span>
        {st === 'live' || st === 'locked' ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-treble px-2 py-0.5 text-xs font-bold text-white">
            <span className="live-dot size-1.5 rounded-full bg-white" />{st === 'live' ? 'Live' : 'Gleich'}
          </span>
        ) : m.start_time ? <span>{fmtTime(m.start_time)} Uhr</span> : <span>Termin offen</span>}
      </div>
      <Row p={p1} seed={p1?.seed} score={m.s1} avg={m.avg1} lose={!!m.winner && m.winner !== m.p1} picked={tip?.winner === m.p1 && st !== 'done'} />
      <Row p={p2} seed={p2?.seed} score={m.s2} avg={m.avg2} lose={!!m.winner && m.winner !== m.p2} picked={tip?.winner === m.p2 && st !== 'done'} />
      <div className="flex items-center gap-2 bg-black/15 px-4 py-2.5 text-sm">
        {st === 'done' && res ? (
          <>
            <span className={res.correct ? 'font-bold text-double' : 'font-bold text-miss'}>
              {res.exact ? '✓ Exakt richtig' : res.correct ? '✓ Sieger richtig' : '✗ Daneben'}
            </span>
            <span className="truncate text-wire">{tipText}</span>
            <span className={`ml-auto font-display text-[22px] font-black ${res.pts ? 'text-bull' : 'text-wire'}`}>{res.pts ? `+${res.pts}` : '0'}</span>
          </>
        ) : st === 'done' ? (
          <span className="text-wire">Nicht getippt</span>
        ) : st === 'open' ? (
          tip ? (<><span className="text-wire">Dein Tipp:</span><b>{tipText}</b><span className="ml-auto text-xs text-wire">{m.start_time ? fmtCountdown(m.start_time, now) : ''}</span></>)
            : (<><span className="font-semibold text-treble">Jetzt tippen</span><span className="ml-auto text-xs text-wire">{m.start_time ? fmtCountdown(m.start_time, now) : ''}</span></>)
        ) : st === 'waiting' ? (
          <span className="text-wire">Wartet auf die Vorrunde</span>
        ) : (
          <><span className="text-wire">Dein Tipp:</span><b>{tipText ?? '–'}</b><span className="ml-auto text-xs text-wire">gesperrt</span></>
        )}
      </div>
    </button>
  )
}
