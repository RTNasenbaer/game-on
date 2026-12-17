import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import type { Match, Player } from '../lib/types'
import { eliminated, fmtCountdown, fmtDay, fmtTime, DEFAULT_SCORING, matchState, pickState, pointsFor, roundKey, scoreOptions, tipPoints } from '../lib/darts'
import { useI18n } from '../lib/i18n'
import { countryName } from '../lib/flags'
import { Avatar } from './Avatar'
import { pushBackHandler } from '../lib/native'

/**
 * Was der eigene Tipp-Baum für dieses Spiel vorhersagt. Fälle: Spieler steht im Spiel (offen,
 * gewonnen, verloren), Spieler ist schon vorher ausgeschieden, Spieler kann das Spiel noch
 * erreichen (Paarung offen). Kein Baum-Tipp: nichts anzeigen.
 */
function BracketLine({ m, pick, winner }: { m: Match; pick: string; winner: string | null }) {
  const { players, matches } = useStore()
  const { t } = useI18n()
  const name = players.get(pick)?.name ?? '?'
  const state = pickState(matches, eliminated(matches), m.id, pick)
  const plays = pick === m.p1 || pick === m.p2
  const [text, tone] =
    state === 'ok' ? [t('sheet.bracketWon', { name, pts: DEFAULT_SCORING.bracket_points[m.round - 1] }), 'bg-double/15 text-chalk ring-double/40']
    : state === 'no' ? [t(plays ? 'sheet.bracketLost' : 'sheet.bracketOut', { name }), 'bg-miss/10 text-chalk ring-miss/40']
    : state === 'out' ? [t('sheet.bracketOut', { name }), 'bg-miss/10 text-chalk ring-miss/40']
    : [t(plays || !m.p1 || !m.p2 ? 'sheet.bracketPick' : 'sheet.bracketOut', { name }), 'bg-board text-chalk ring-white/10']
  const differs = !m.winner && plays && winner != null && winner !== pick
  return (
    <div className={`mx-5 mb-4 rounded-xl px-4 py-2.5 text-sm ring-1 ${tone}`}>
      <span className="text-wire">{t('sheet.bracketLabel')} </span>{text}
      {differs && <span className="block text-xs text-wire">{t('sheet.bracketDiffers')}</span>}
    </div>
  )
}

type OtherTip = { user_id: string; winner: string; s1: number | null; s2: number | null; name: string }

function PlayerHead({ p, score, win }: { p: Player | undefined; score: number | null; win: boolean }) {
  const { t, lang } = useI18n()
  return (
    <div className="flex flex-1 flex-col items-center gap-2 text-center">
      <Avatar player={p} size="lg" />
      <div>
        <div className={`font-semibold leading-tight ${win ? 'text-bull' : ''}`}>{p?.name ?? t('card.tbdPlayer')}</div>
        <div className="text-xs text-wire">
          {p ? countryName(p.country, lang) : ''}{p?.seed ? ` · ${t('sheet.seed', { n: p.seed })}` : p?.qualifier ? ` · ${t('sheet.qualifier')}` : ''}
        </div>
      </div>
      {score != null && <div className="font-display text-6xl leading-none font-black tabular">{score}</div>}
    </div>
  )
}

export function MatchSheet({ match, onClose }: { match: Match; onClose: () => void }) {
  const { players, tips, session, saveTip, deleteTip, now, picks } = useStore()
  const { t, lang, locale } = useI18n()
  const num = (v: number) => (lang === 'de' ? v.toFixed(2).replace('.', ',') : v.toFixed(2))
  const m = match
  const st = matchState(m, now)
  const p1 = m.p1 ? players.get(m.p1) : undefined
  const p2 = m.p2 ? players.get(m.p2) : undefined
  const mine = tips.get(m.id)
  const [winner, setWinner] = useState<string | null>(mine?.winner ?? null)
  const [score, setScore] = useState<[number, number] | null>(mine && mine.s1 != null ? [Math.max(mine.s1, mine.s2!), Math.min(mine.s1, mine.s2!)] : null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [others, setOthers] = useState<OtherTip[] | null>(null)
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    dialog.current?.focus()
    const popBack = pushBackHandler(onClose)
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; popBack() }
  }, [onClose])

  // Fremde Tipps sind erst nach Tippschluss sichtbar (wird serverseitig durchgesetzt).
  useEffect(() => {
    if (!session || st === 'open' || st === 'waiting') return
    ;(async () => {
      const { data: rows } = await supabase.from('tips').select('user_id,winner,s1,s2').eq('match_id', m.id)
      if (!rows?.length) { setOthers([]); return }
      const { data: prof } = await supabase.from('profiles').select('id,display_name').in('id', rows.map((x) => x.user_id))
      const names = new Map((prof ?? []).map((p) => [p.id, p.display_name]))
      setOthers(rows.map((x) => ({ ...x, name: names.get(x.user_id) ?? t('sheet.unknown') })))
    })()
  }, [session, st, m.id, t])

  const save = async () => {
    if (!winner) return
    setBusy(true); setMsg(null)
    const isP1 = winner === m.p1
    const err = await saveTip({ match_id: m.id, winner, s1: score ? (isP1 ? score[0] : score[1]) : null, s2: score ? (isP1 ? score[1] : score[0]) : null })
    setBusy(false)
    setMsg(err ? { ok: false, text: err } : { ok: true, text: t('sheet.saved') })
  }

  const remove = async () => {
    setBusy(true)
    const err = await deleteTip(m.id)
    setBusy(false)
    if (err) setMsg({ ok: false, text: err })
    else { setWinner(null); setScore(null); setMsg({ ok: true, text: t('sheet.removed') }) }
  }

  const res = tipPoints(m, mine)
  const pts = pointsFor(DEFAULT_SCORING, m.best_of)
  const dirty = winner !== (mine?.winner ?? null) || JSON.stringify(score) !== JSON.stringify(mine && mine.s1 != null ? [Math.max(mine.s1, mine.s2!), Math.min(mine.s1, mine.s2!)] : null)
  const share = others?.length ? Math.round((others.filter((o) => o.winner === m.p1).length / others.length) * 100) : null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-6" onClick={onClose}>
      <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('sheet.vs', { a: p1?.name ?? '?', b: p2?.name ?? '?' })}
        onClick={(e) => e.stopPropagation()}
        className="sheet-in pb-safe max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border hairline bg-felt outline-none sm:rounded-3xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b hairline bg-felt/95 px-5 py-3 backdrop-blur">
          <div className="text-sm text-wire">
            <span className="font-display text-lg font-extrabold text-chalk">{t(roundKey(m.round))}</span>
            <span> · {t('sheet.bestOfSets', { n: m.best_of })}</span>
            {m.start_time && <div className="text-xs">{t(m.start_estimated ? 'sheet.sessionEstimated' : 'sheet.session', { day: fmtDay(m.start_time, locale), time: fmtTime(m.start_time, locale) })}</div>}
          </div>
          <button onClick={onClose} className="grid size-10 place-items-center rounded-full bg-board text-xl" aria-label={t('sheet.close')}>×</button>
        </div>

        <div className="flex items-start gap-3 px-5 pt-6 pb-4">
          <PlayerHead p={p1} score={m.s1} win={m.winner === m.p1 && !!m.winner} />
          <div className="pt-7 font-display text-xl font-extrabold text-wire">vs</div>
          <PlayerHead p={p2} score={m.s2} win={m.winner === m.p2 && !!m.winner} />
        </div>

        {(m.avg1 != null || m.avg2 != null) && (
          <div className="mx-5 mb-4 grid grid-cols-3 items-center rounded-xl bg-board px-4 py-3 text-center">
            <span className="font-display text-2xl font-black tabular">{m.avg1 != null ? num(m.avg1) : '–'}</span>
            <span className="text-xs text-wire">{t('sheet.avg')}</span>
            <span className="font-display text-2xl font-black tabular">{m.avg2 != null ? num(m.avg2) : '–'}</span>
          </div>
        )}

        {m.sets && m.sets.length > 0 && (
          <div className="mx-5 mb-4 rounded-xl bg-board px-4 py-3">
            <div className="mb-2 text-xs text-wire">{t('sheet.legs')}</div>
            <div className="flex gap-2 overflow-x-auto">
              {m.sets.map(([a, b], i) => (
                <div key={i} className="min-w-11 rounded-lg bg-board-2 px-2 py-1.5 text-center">
                  <div className="text-[10px] text-wire">{t('sheet.set', { n: i + 1 })}</div>
                  <div className="font-display text-lg font-extrabold tabular"><span className={a > b ? 'text-chalk' : 'text-wire'}>{a}</span>:<span className={b > a ? 'text-chalk' : 'text-wire'}>{b}</span></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {session && picks[m.id] && <BracketLine m={m} pick={picks[m.id]} winner={st === 'open' ? winner : mine?.winner ?? null} />}

        {/* Tippen */}
        {st === 'open' && (
          session ? (
            <div className="border-t hairline px-5 py-5">
              <div className="mb-1 flex items-baseline justify-between">
                <h3 className="font-display text-2xl font-extrabold">{t('sheet.whoWins')}</h3>
                {m.start_time && <span className="text-xs text-wire">{fmtCountdown(m.start_time, t, now)}</span>}
              </div>
              <p className="mb-3 text-sm text-wire">{pts.near ? t('sheet.pointsHint', { a: pts.winner, b: pts.exact, c: pts.near }) : t('sheet.pointsHintNoNear', { a: pts.winner, b: pts.exact })}</p>
              <div className="grid grid-cols-2 gap-2">
                {[p1, p2].map((p) => p && (
                  <button key={p.id} aria-pressed={winner === p.id} onClick={() => { setWinner(p.id); setMsg(null) }}
                    className={`rounded-xl px-3 py-3 font-semibold transition-colors ${winner === p.id ? 'bg-treble text-white' : 'bg-board-2 ring-1 ring-white/10'}`}>
                    {p.name}
                    {picks[m.id] === p.id && <span className={`ml-1.5 rounded-md px-1.5 py-0.5 align-middle text-[11px] font-bold ${winner === p.id ? 'bg-white text-treble' : 'bg-felt text-chalk'}`}>{t('sheet.bracketBadge')}</span>}
                  </button>
                ))}
              </div>
              {winner && (
                <>
                  <div className="mt-4 mb-2 text-sm text-wire">{t('sheet.setScore')}</div>
                  <div className="flex flex-wrap gap-2" role="group" aria-label={t('sheet.setScore')}>
                    {scoreOptions(m).map(([a, b]) => {
                      const on = score?.[0] === a && score?.[1] === b
                      return (
                        <button key={b} aria-pressed={on} onClick={() => { setScore(on ? null : [a, b]); setMsg(null) }}
                          className={`rounded-xl px-4 py-2 font-display text-2xl font-extrabold tabular transition-colors ${on ? 'bg-treble text-white' : 'bg-board-2 ring-1 ring-white/10'}`}>
                          {a}:{b}
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
              <div className="mt-5 flex items-center gap-3">
                <button disabled={!winner || busy || !dirty} onClick={save}
                  className="rounded-xl bg-treble px-5 py-3 font-bold text-white disabled:opacity-40">
                  {busy ? t('sheet.saving') : t('sheet.save')}
                </button>
                {mine && <button onClick={remove} disabled={busy} className="rounded-xl px-4 py-3 text-sm text-wire ring-1 ring-wire/50">{t('sheet.remove')}</button>}
              </div>
              {msg && <p role="status" className={`mt-3 text-sm font-semibold ${msg.ok ? 'text-double' : 'text-miss'}`}>{msg.text}</p>}
            </div>
          ) : (
            <div className="border-t hairline px-5 py-5">
              <p className="mb-3 text-wire">{t('sheet.loginToTip')}</p>
              <Link to="/konto" onClick={onClose} className="inline-block rounded-xl bg-treble px-5 py-3 font-bold text-white">{t('nav.login')}</Link>
            </div>
          )
        )}

        {st === 'waiting' && <p className="border-t hairline px-5 py-5 text-wire">{t('sheet.waiting')}</p>}

        {(st === 'locked' || st === 'live' || st === 'done') && session && (
          <div className="border-t hairline px-5 py-5">
            <div className="flex items-center gap-2">
              <span className="text-wire">{t('card.yourTip')}</span>
              <b>{mine ? `${players.get(mine.winner)?.name ?? ''}${mine.s1 != null ? ` ${Math.max(mine.s1, mine.s2!)}:${Math.min(mine.s1, mine.s2!)}` : ''}` : t('sheet.none')}</b>
              {res && <span className={`ml-auto font-display text-2xl font-black ${res.pts ? 'text-bull' : 'text-wire'}`}>{res.pts ? `+${res.pts}` : '0'}</span>}
            </div>
            {res && <p className={`mt-1 text-sm font-semibold ${res.correct ? 'text-double' : 'text-miss'}`}>{res.exact ? t('card.exact') : res.near ? t('card.near') : res.correct ? t('card.correct') : t('card.miss')}</p>}

            {others && others.length > 0 && (
              <div className="mt-5">
                <div className="mb-2 flex justify-between text-xs text-wire">
                  <span>{p1?.name.split(' ').slice(-1)} {share}%</span>
                  <span>{t('sheet.tips', { n: others.length })}</span>
                  <span>{100 - (share ?? 0)}% {p2?.name.split(' ').slice(-1)}</span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-board-2">
                  <div className="bg-bull" style={{ width: `${share}%` }} />
                </div>
                <ul className="mt-3 divide-y divide-white/5 text-sm">
                  {others.map((o) => {
                    const r = tipPoints(m, { ...o, match_id: m.id })
                    return (
                      <li key={o.user_id} className="flex items-center gap-2 py-2">
                        <span className="flex-1 truncate">{o.name}</span>
                        <span className="text-wire">{players.get(o.winner)?.name.split(' ').slice(-1)}{o.s1 != null ? ` ${Math.max(o.s1, o.s2!)}:${Math.min(o.s1, o.s2!)}` : ''}</span>
                        {r && <span className={`w-8 text-right font-display font-black ${r.pts ? 'text-bull' : 'text-wire'}`}>{r.pts ? `+${r.pts}` : '0'}</span>}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        )}

        {(p1?.photo_page || p2?.photo_page) && (
          <p className="px-5 pb-5 text-[11px] text-wire">
            {t('sheet.photos')}{' '}{[p1, p2].filter((p) => p?.photo_page).map((p, i) => (
              <span key={p!.id}>{i > 0 && ' · '}{p!.name}:{' '}
                <a className="underline" href={p!.photo_page!} target="_blank" rel="noreferrer">{p!.photo_author || 'Wikimedia Commons'}</a>
                {p!.photo_license && <>{', '}{p!.photo_license_url ? <a className="underline" href={p!.photo_license_url} target="_blank" rel="noreferrer">{p!.photo_license}</a> : p!.photo_license}</>}
              </span>
            ))}
          </p>
        )}
      </div>
    </div>
  )
}
