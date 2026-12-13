import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { useGroups } from '../lib/useGroups'
import type { LeaderRow } from '../lib/types'
import { useI18n } from '../lib/i18n'
import { scoringOf } from '../lib/darts'

export default function Leaderboard() {
  const { session, matches } = useStore()
  const { groups } = useGroups()
  const { t } = useI18n()
  const [grp, setGrp] = useState<string | null>(null)
  const [rows, setRows] = useState<LeaderRow[] | null>(null)
  const finished = [...matches.values()].filter((m) => m.winner).length
  const group = groups.find((g) => g.id === grp)
  const rules = scoringOf(group?.scoring)

  useEffect(() => {
    if (!session) return
    setRows(null)
    supabase.rpc('leaderboard', { grp }).then(({ data }) => setRows((data as LeaderRow[]) ?? []))
  }, [session, grp, finished])

  if (!session) {
    return (
      <div>
        <h1 className="mb-4 font-display text-5xl leading-none font-black">{t('lb.title')}</h1>
        <p className="rounded-2xl bg-board p-6 text-wire"><Link to="/konto" className="font-semibold text-treble underline">{t('lb.loginLink')}</Link>{t('lb.loginRest')}</p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 font-display text-5xl leading-none font-black">{t('lb.title')}</h1>
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4">
        <div className="flex gap-2" role="tablist" aria-label={t('lb.choose')}>
        <button role="tab" aria-selected={grp === null} onClick={() => setGrp(null)}
          className={`shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold ${grp === null ? 'bg-chalk text-felt' : 'bg-board'}`}>{t('lb.all')}</button>
        {groups.map((g) => (
          <button key={g.id} role="tab" aria-selected={grp === g.id} onClick={() => setGrp(g.id)}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold ${grp === g.id ? 'bg-chalk text-felt' : 'bg-board'}`}>{g.name}</button>
        ))}
        </div>
        <Link to="/gruppen" className="shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold text-wire ring-1 ring-wire/40">{t('lb.addGroup')}</Link>
      </div>
      <p className="mb-3 text-sm text-wire">{t('lb.played', { n: finished })}</p>
      {group?.scoring && (
        <p className="mb-3 text-sm text-wire">{t('lb.customRules')} <Link to="/gruppen" className="font-semibold text-chalk underline">{t('lb.seeRules')}</Link></p>
      )}
      {rows === null ? <p className="text-wire">{t('app.loading')}</p> : rows.length === 0 ? <p className="text-wire">{t('lb.nobody')}</p> : (
        <ol>
          {rows.map((r, i) => {
            const rank = i > 0 && rows[i - 1].points === r.points ? null : i + 1
            const me = r.user_id === session.user.id
            return (
              <li key={r.user_id} className={`flex items-center gap-4 border-t hairline px-2 py-3 ${me ? 'rounded-xl bg-white/5' : ''}`}>
                <span className={`w-8 font-display text-3xl font-black ${i === 0 ? 'text-bull' : 'text-wire'}`}>{rank ?? ''}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{r.display_name}{me && <span className="text-wire"> {t('lb.you')}</span>}</span>
                  <span className="block text-xs text-wire">
                    {[rules.matches && t('lb.stats', { c: r.correct, t: r.tipped, e: r.exact, n: r.near }), rules.bracket && r.bracket_points ? t('lb.bracketPts', { n: r.bracket_points }) : ''].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <span className="font-display text-3xl font-black tabular">{r.points}</span>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
