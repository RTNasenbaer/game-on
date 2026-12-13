import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { inviteLink, useGroups } from '../lib/useGroups'
import { useI18n } from '../lib/i18n'
import { GroupRules } from '../components/Rules'

export default function Groups() {
  const { session } = useStore()
  const { groups, reload } = useGroups()
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [openRules, setOpenRules] = useState<string | null>(null)

  if (!session) {
    return (
      <div>
        <h1 className="mb-4 font-display text-5xl leading-none font-black">{t('groups.title')}</h1>
        <p className="rounded-2xl bg-board p-6 text-wire"><Link to="/konto" className="font-semibold text-treble underline">{t('groups.loginLink')}</Link>{t('groups.loginRest')}</p>
      </div>
    )
  }

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.rpc('create_group', { group_name: name })
    setMsg(error ? { ok: false, text: t('groups.createFail') } : { ok: true, text: t('groups.created', { name }) })
    if (!error) { setName(''); reload() }
  }
  const join = async (e: React.FormEvent) => {
    e.preventDefault()
    const { data, error } = await supabase.rpc('join_group', { code })
    setMsg(error ? { ok: false, text: t('groups.joinFail') } : { ok: true, text: t('groups.joined', { name: data.name }) })
    if (!error) { setCode(''); reload() }
  }
  const share = async (c: string, gname: string) => {
    const url = inviteLink(c)
    if (navigator.share) { try { await navigator.share({ title: 'Game On!', text: t('groups.shareText', { name: gname }), url }); return } catch { /* abgebrochen */ } }
    await navigator.clipboard.writeText(url)
    setCopied(c)
  }
  const leave = async (id: string) => {
    await supabase.from('group_members').delete().eq('group_id', id).eq('user_id', session.user.id)
    reload()
  }

  const input = 'w-full rounded-xl bg-board px-4 py-3 ring-1 ring-white/10 placeholder:text-wire/60 focus:ring-bull outline-none'
  return (
    <div className="max-w-2xl">
      <h1 className="mb-2 font-display text-5xl leading-none font-black">{t('groups.title')}</h1>
      <p className="mb-6 text-wire">{t('groups.intro')}</p>

      {groups.length > 0 && (
        <ul className="mb-8 space-y-3">
          {groups.map((g) => (
            <li key={g.id} className="rounded-2xl bg-board p-4">
              <div className="flex items-center justify-between gap-3">
                <b className="font-display text-2xl font-extrabold">{g.name}</b>
                <span className="text-sm text-wire">{t('groups.code')} <b className="font-mono text-chalk">{g.invite_code}</b></span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => share(g.invite_code, g.name)} className="rounded-xl bg-treble px-4 py-2 text-sm font-bold text-white">
                  {copied === g.invite_code ? t('groups.copied') : t('groups.share')}
                </button>
                <button onClick={() => setOpenRules(openRules === g.id ? null : g.id)} aria-expanded={openRules === g.id} aria-controls={`rules-${g.id}`}
                  className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ring-1 ring-white/15">
                  {t('groups.rules')}
                  <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${g.scoring ? 'bg-bull text-felt' : 'bg-board-2 text-chalk'}`}>{g.scoring ? t('groups.rulesCustom') : t('groups.rulesDefault')}</span>
                  <svg aria-hidden viewBox="0 0 12 12" className={`size-3 transition-transform ${openRules === g.id ? 'rotate-180' : ''}`}><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
                {g.owner !== session.user.id && <button onClick={() => leave(g.id)} className="rounded-xl px-4 py-2 text-sm text-wire ring-1 ring-wire/40">{t('groups.leave')}</button>}
              </div>
              {openRules === g.id && (
                <div id={`rules-${g.id}`} className="mt-4 border-t hairline pt-4">
                  <GroupRules group={g} isOwner={g.owner === session.user.id} onSaved={reload} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <form onSubmit={create} className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold">{t('groups.create')}</h2>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('groups.namePh')} maxLength={40} required minLength={2} />
          <button className="rounded-xl bg-chalk px-4 py-2.5 font-bold text-felt">{t('groups.create')}</button>
        </form>
        <form onSubmit={join} className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold">{t('groups.join')}</h2>
          <input className={input} value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('groups.codePh')} required />
          <button className="rounded-xl bg-chalk px-4 py-2.5 font-bold text-felt">{t('groups.joinBtn')}</button>
        </form>
      </div>
      {msg && <p role="status" className={`mt-4 font-semibold ${msg.ok ? 'text-double' : 'text-miss'}`}>{msg.text}</p>}
    </div>
  )
}
