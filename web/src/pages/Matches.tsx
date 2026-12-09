import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { dayKey, fmtDay, matchState, ROUND_NAMES } from '../lib/darts'
import type { Match } from '../lib/types'
import { MatchCard } from '../components/MatchCard'
import { MatchSheet } from '../components/MatchSheet'

export default function Matches() {
  const { matches, players, tips, now, session } = useStore()
  const [openId, setOpenId] = useState<string | null>(null)

  const { days, unscheduled } = useMemo(() => {
    const byDay = new Map<string, Match[]>()
    const rest: Match[] = []
    for (const m of matches.values()) {
      if (m.start_time) {
        const k = dayKey(m.start_time)
        byDay.set(k, [...(byDay.get(k) ?? []), m])
      } else if (m.p1 || m.p2) rest.push(m)
    }
    for (const list of byDay.values()) list.sort((a, b) => a.start_time!.localeCompare(b.start_time!) || (a.match_no ?? 0) - (b.match_no ?? 0))
    return { days: [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)), unscheduled: rest.sort((a, b) => a.round - b.round || a.slot - b.slot) }
  }, [matches])

  const today = dayKey(new Date(now).toISOString())
  const defaultDay = days.find(([k]) => k >= today)?.[0] ?? days.at(-1)?.[0] ?? null
  const [day, setDay] = useState<string | null>(null)
  const active = day ?? defaultDay
  const list = active === 'offen' ? unscheduled : days.find(([k]) => k === active)?.[1] ?? []
  const openCount = [...matches.values()].filter((m) => matchState(m, now) === 'open' && !tips.has(m.id)).length
  const openMatch = openId ? matches.get(openId) : null

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <h1 className="font-display text-5xl leading-none font-black">Spiele</h1>
        {session && openCount > 0 && <p className="text-sm text-wire">{openCount} offene Spiele ohne Tipp</p>}
      </div>

      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Spieltag">
        {days.map(([k, ms]) => (
          <button key={k} role="tab" aria-selected={active === k} onClick={() => setDay(k)}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${active === k ? 'bg-chalk text-felt' : 'bg-board text-chalk'}`}>
            {k === today ? 'Heute' : fmtDay(ms[0].start_time!)}
          </button>
        ))}
        {unscheduled.length > 0 && (
          <button role="tab" aria-selected={active === 'offen'} onClick={() => setDay('offen')}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold ${active === 'offen' ? 'bg-chalk text-felt' : 'bg-board text-chalk'}`}>
            Termin offen
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl bg-board p-6 text-wire">An diesem Tag stehen keine Spiele an.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((m, i) => {
            const head = i === 0 || list[i - 1].start_time !== m.start_time || list[i - 1].round !== m.round
            return (
              <div key={m.id} className="contents">
                {head && active !== 'offen' && (
                  <h2 className="col-span-full mt-2 font-display text-xl font-extrabold text-wire">
                    {new Date(m.start_time!).getHours() < 17 ? 'Nachmittag' : 'Abend'} · {ROUND_NAMES[m.round]}
                  </h2>
                )}
                <MatchCard m={m} players={players} tip={tips.get(m.id)} now={now} onOpen={() => setOpenId(m.id)} />
              </div>
            )
          })}
        </div>
      )}
      {openMatch && <MatchSheet match={openMatch} onClose={() => setOpenId(null)} />}
    </div>
  )
}
