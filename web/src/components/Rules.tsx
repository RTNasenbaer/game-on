import { useId, useState } from 'react'
import { supabase } from '../lib/supabase'
import { BEST_OF, DEFAULT_SCORING, FACTORS, maxPoints, pointsFor, roundKey, sameScoring, scoringOf, type Scoring } from '../lib/darts'
import type { Group } from '../lib/types'
import { useI18n } from '../lib/i18n'

const ROUNDS = [1, 2, 3, 4, 5, 6, 7]

/** Punktetabelle pro Runde für beliebige Regeln (Konto-Seite, Gruppen, Editor-Vorschau). */
export function RulesTable({ scoring, caption }: { scoring: Scoring; caption?: string }) {
  const { t } = useI18n()
  const s = scoring
  const cell = 'py-1.5 pr-3 text-right'
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption ?? t('rules.caption')}</caption>
        <thead>
          <tr className="text-chalk">
            <th scope="col" className="py-1.5 pr-3 font-semibold">{t('rules.round')}</th>
            <th scope="col" className={`${cell} font-semibold`}>{t('rules.bestOf')}</th>
            {s.matches && <>
              <th scope="col" className={`${cell} font-semibold`}>{t('rules.winner')}</th>
              <th scope="col" className={`${cell} font-semibold`}>{t('rules.exact')}</th>
              {s.near > 0 && <th scope="col" className={`${cell} font-semibold`}>{t('rules.near')}</th>}
            </>}
            {s.bracket && <th scope="col" className={`${cell} font-semibold`}>{t('rules.bracketCol')}</th>}
          </tr>
        </thead>
        <tbody className="tabular">
          {ROUNDS.map((r) => {
            const p = pointsFor(s, BEST_OF[r])
            return (
              <tr key={r} className="border-t hairline">
                <th scope="row" className="py-1.5 pr-3 font-normal">{t(roundKey(r))}</th>
                <td className={cell}>{BEST_OF[r]}</td>
                {s.matches && <>
                  <td className={`${cell} font-semibold text-chalk`}>{p.winner}</td>
                  <td className={cell}>+{p.exact}</td>
                  {s.near > 0 && <td className={cell}>+{p.near}</td>}
                </>}
                {s.bracket && <td className={cell}>{s.bracket_points[r - 1]}</td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function MaxLine({ scoring }: { scoring: Scoring }) {
  const { t } = useI18n()
  const m = maxPoints(scoring)
  const key = !scoring.bracket ? 'rules.maxMatches' : !scoring.matches ? 'rules.maxBracket' : 'rules.max'
  return <p className="text-xs text-wire">{t(key, { m: m.matches, b: m.bracket })}</p>
}

/** Barrierefreier Schalter (role=switch) mit Beschriftung und Hinweis. */
function Switch({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <span id={`${id}-l`} className="block font-semibold text-chalk">{label}</span>
        {hint && <span id={`${id}-h`} className="block text-xs text-wire">{hint}</span>}
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={`${id}-l`} aria-describedby={hint ? `${id}-h` : undefined}
        disabled={disabled} onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bull disabled:cursor-not-allowed disabled:opacity-50 ${checked ? 'bg-double' : 'bg-board-2 ring-1 ring-white/15'}`}>
        <span aria-hidden className={`absolute top-1 left-1 size-5 rounded-full bg-chalk shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  )
}

/** Zahlenfeld mit −/+ (große Touch-Ziele) und echtem <input type=number> für Tastatur und Screenreader. */
function NumberField({ label, hint, value, onChange, min = 0, max }: { label: string; hint?: string; value: number; onChange: (v: number) => void; min?: number; max: number }) {
  const id = useId()
  const set = (v: number) => onChange(Math.max(min, Math.min(max, Math.round(Number.isFinite(v) ? v : min))))
  const btn = 'grid size-9 place-items-center rounded-lg bg-board-2 text-lg font-bold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-bull'
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-semibold text-chalk">{label}</label>
        {hint && <span id={`${id}-h`} className="block text-xs text-wire">{hint}</span>}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button type="button" className={btn} onClick={() => set(value - 1)} disabled={value <= min} aria-label={`${label} −1`}>−</button>
        <input id={id} type="number" inputMode="numeric" min={min} max={max} step={1} value={value}
          aria-describedby={hint ? `${id}-h` : undefined}
          onChange={(e) => set(e.target.valueAsNumber)}
          className="w-14 rounded-lg bg-board px-2 py-1.5 text-center font-display text-lg font-black tabular ring-1 ring-white/10 outline-none focus:ring-bull" />
        <button type="button" className={btn} onClick={() => set(value + 1)} disabled={value >= max} aria-label={`${label} +1`}>+</button>
      </div>
    </div>
  )
}

/** Regeln einer Gruppe: Gründer bearbeitet, Mitglieder sehen sie nur an. */
export function GroupRules({ group, isOwner, onSaved }: { group: Group; isOwner: boolean; onSaved: () => void }) {
  const { t } = useI18n()
  const saved = scoringOf(group.scoring)
  const [draft, setDraft] = useState<Scoring>(saved)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const custom = group.scoring != null
  const dirty = !sameScoring(draft, saved)
  const isDefault = sameScoring(draft, DEFAULT_SCORING)
  const upd = (patch: Partial<Scoring>) => { setDraft((d) => ({ ...d, ...patch })); setMsg(null) }

  const save = async (rules: Scoring | null) => {
    setBusy(true)
    const { error } = await supabase.rpc('set_group_scoring', { grp: group.id, rules })
    setBusy(false)
    if (error) { setMsg({ ok: false, text: t('groups.rFail', { e: error.message.replace(/^scoring: /, '') }) }); return }
    if (rules === null) setDraft(DEFAULT_SCORING)
    setMsg({ ok: true, text: t('groups.rSaved') })
    onSaved()
  }

  if (!isOwner) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-wire">{t('groups.rulesMemberHint')}</p>
        <RulesTable scoring={saved} />
        <MaxLine scoring={saved} />
        {!custom && <p className="text-xs text-wire">{t('groups.rulesDefault')}</p>}
      </div>
    )
  }

  const box = 'space-y-4 rounded-xl bg-felt/60 p-4 ring-1 ring-white/5'
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(isDefault ? null : draft) }}>
      <p className="text-sm text-wire">{t('groups.rulesOwnerHint')}</p>

      <fieldset className={box}>
        <legend className="sr-only">{t('groups.rMatches')}</legend>
        <Switch label={t('groups.rMatches')} hint={t('groups.rMatchesHint')} checked={draft.matches}
          disabled={draft.matches && !draft.bracket} onChange={(v) => upd({ matches: v })} />
        {draft.matches && <>
          <NumberField label={t('groups.rWinner')} value={draft.winner} max={20} onChange={(v) => upd({ winner: v })} />
          <NumberField label={t('groups.rExact')} value={draft.exact} max={20} onChange={(v) => upd({ exact: v })} />
          <NumberField label={t('groups.rNear')} hint={t('groups.rNearHint')} value={draft.near} max={20} onChange={(v) => upd({ near: v })} />
          <div className="border-t hairline pt-4">
            <Switch label={t('groups.rIncremental')} hint={t('groups.rIncrementalHint')} checked={draft.incremental} onChange={(v) => upd({ incremental: v })} />
          </div>
          {draft.incremental && (
            <FactorSelect value={draft.factor} onChange={(v) => upd({ factor: v })} />
          )}
        </>}
      </fieldset>

      <fieldset className={box}>
        <legend className="sr-only">{t('groups.rBracket')}</legend>
        <Switch label={t('groups.rBracket')} hint={t('groups.rBracketHint')} checked={draft.bracket}
          disabled={draft.bracket && !draft.matches} onChange={(v) => upd({ bracket: v })} />
        {draft.bracket && (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-chalk">{t('groups.rBracketPts')}</legend>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
              {ROUNDS.map((r) => (
                <BracketInput key={r} label={t(roundKey(r))} value={draft.bracket_points[r - 1]}
                  onChange={(v) => upd({ bracket_points: draft.bracket_points.map((x, i) => (i === r - 1 ? v : x)) })} />
              ))}
            </div>
          </fieldset>
        )}
      </fieldset>
      {(!draft.matches || !draft.bracket) && <p className="text-xs text-wire">{t('groups.rOneOn')}</p>}

      <section aria-label={t('groups.rPreview')} className="space-y-2">
        <h4 className="font-display text-lg font-extrabold">{t('groups.rPreview')}</h4>
        <RulesTable scoring={draft} caption={t('groups.rPreview')} />
        <MaxLine scoring={draft} />
      </section>

      <p className="rounded-xl bg-bull/10 p-3 text-xs text-chalk ring-1 ring-bull/30">{t('groups.rulesRetro')}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={busy || !dirty} className="rounded-xl bg-chalk px-4 py-2.5 font-bold text-felt disabled:opacity-40">{t('groups.rSave')}</button>
        <button type="button" disabled={busy || (!custom && isDefault)}
          onClick={() => (custom ? save(null) : upd(DEFAULT_SCORING))}
          className="rounded-xl px-4 py-2.5 text-sm font-semibold text-wire ring-1 ring-wire/40 disabled:opacity-40">{t('groups.rReset')}</button>
        {dirty && <span className="text-xs font-semibold text-bull">{t('groups.rUnsaved')}</span>}
      </div>
      {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? 'text-double' : 'text-miss'}`}>{msg.text}</p>}
    </form>
  )
}

function FactorSelect({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { t } = useI18n()
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="text-sm font-semibold text-chalk">{t('groups.rFactor')}</label>
      <select id={id} value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="rounded-lg bg-board px-3 py-2 font-semibold ring-1 ring-white/10 outline-none focus:ring-bull">
        {FACTORS.map((f) => <option key={f} value={f}>{t('groups.rFactorOpt', { p: f * 100 })}</option>)}
      </select>
    </div>
  )
}

function BracketInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={id} className="text-sm text-wire">{label}</label>
      <input id={id} type="number" inputMode="numeric" min={0} max={50} step={1} value={value}
        onChange={(e) => { const v = e.target.valueAsNumber; onChange(Number.isFinite(v) ? Math.max(0, Math.min(50, Math.round(v))) : 0) }}
        className="w-14 rounded-lg bg-board px-2 py-1.5 text-center font-semibold tabular ring-1 ring-white/10 outline-none focus:ring-bull" />
    </div>
  )
}
