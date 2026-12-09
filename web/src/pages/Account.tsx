import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { BRACKET_POINTS } from '../lib/darts'
import { useI18n } from '../lib/i18n'

const input = 'w-full rounded-xl bg-board px-4 py-3 ring-1 ring-white/10 placeholder:text-wire/60 focus:ring-bull outline-none'

function Rules() {
  const { t } = useI18n()
  return (
    <section className="mt-10 max-w-xl">
      <h2 className="mb-3 font-display text-3xl font-extrabold">{t('rules.title')}</h2>
      <div className="space-y-4 text-sm text-wire">
        <p><b className="text-chalk">{t('rules.matchTitle')}</b> {t('rules.match')}</p>
        <table className="w-full text-left">
          <thead><tr className="text-chalk"><th className="py-1 font-semibold">{t('rules.round')}</th><th className="font-semibold">{t('rules.winner')}</th><th className="font-semibold">{t('rules.exact')}</th></tr></thead>
          <tbody className="tabular">
            <tr className="border-t hairline"><td className="py-1">{t('rules.r13')}</td><td>2</td><td>+3</td></tr>
            <tr className="border-t hairline"><td className="py-1">{t('rules.r45')}</td><td>4</td><td>+6</td></tr>
            <tr className="border-t hairline"><td className="py-1">{t('rules.r67')}</td><td>6</td><td>+9</td></tr>
          </tbody>
        </table>
        <p><b className="text-chalk">{t('rules.bracketTitle')}</b> {t('rules.bracket', { pts: BRACKET_POINTS.slice(1).join(', ') })}</p>
        <p>{t('rules.hidden')}</p>
      </div>
    </section>
  )
}

function Security() {
  const { t } = useI18n()
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const change = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false); setPw('')
    setMsg(error ? { ok: false, text: t('acc.pwFailed') } : { ok: true, text: t('acc.pwChanged') })
  }
  const remove = async () => {
    if (!confirm(t('acc.deleteConfirm'))) return
    const { error } = await supabase.rpc('delete_my_account')
    if (error) { setMsg({ ok: false, text: t('acc.deleteFailed') }); return }
    localStorage.removeItem('pendingInvite')
    await supabase.auth.signOut({ scope: 'local' })
  }
  return (
    <section className="mt-10 max-w-sm">
      <h2 className="mb-3 font-display text-3xl font-extrabold">{t('acc.security')}</h2>
      <form onSubmit={change} className="space-y-3">
        <input className={input} type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder={t('acc.newPw')} minLength={8} required autoComplete="new-password" />
        <button disabled={busy} className="rounded-xl bg-board px-4 py-2.5 font-bold ring-1 ring-white/10 disabled:opacity-50">{t('acc.changePw')}</button>
      </form>
      {msg && <p role="status" className={`mt-3 text-sm font-semibold ${msg.ok ? 'text-double' : 'text-miss'}`}>{msg.text}</p>}
      <p className="mt-6 text-sm text-wire">{t('acc.deleteHint')}</p>
      <button onClick={remove} className="mt-3 rounded-xl px-4 py-2.5 font-bold text-miss ring-1 ring-miss/50">{t('acc.delete')}</button>
    </section>
  )
}

function Privacy() {
  const { t } = useI18n()
  return (
    <section className="mt-10 max-w-xl">
      <h2 className="mb-3 font-display text-3xl font-extrabold">{t('acc.privacyTitle')}</h2>
      <p className="text-sm text-wire">{t('acc.privacy')}</p>
    </section>
  )
}

function LanguageChoice() {
  const { lang, setLang, t } = useI18n()
  return (
    <div className="mt-8">
      <div className="mb-2 text-sm text-wire">{t('acc.language')}</div>
      <div className="flex gap-2" role="radiogroup" aria-label={t('acc.language')}>
        {([['de', 'Deutsch'], ['en', 'English']] as const).map(([l, label]) => (
          <button key={l} role="radio" aria-checked={lang === l} onClick={() => setLang(l)}
            className={`rounded-xl px-3.5 py-2 text-sm font-semibold ${lang === l ? 'bg-chalk text-felt' : 'bg-board'}`}>{label}</button>
        ))}
      </div>
    </div>
  )
}

export default function Account() {
  const { session, displayName, refreshProfile } = useStore()
  const { t } = useI18n()
  const nav = useNavigate()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => { if (displayName) setName(displayName) }, [displayName])
  useEffect(() => { if (!session) { setMode('login'); setPassword('') } }, [session])

  const afterLogin = () => {
    const invite = localStorage.getItem('pendingInvite')
    nav(invite ? `/beitreten/${invite}` : '/')
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setMsg(null)
    if (mode === 'signup') {
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: name.trim() } } })
      setBusy(false)
      if (error) setMsg({ ok: false, text: error.message.includes('registered') ? t('acc.emailTaken') : error.message.includes('Password') ? t('acc.pwShort') : t('acc.signupFailed') })
      else afterLogin()
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      setBusy(false)
      if (error) setMsg({ ok: false, text: t('acc.loginFailed') })
      else afterLogin()
    }
  }

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('profiles').update({ display_name: name.trim() }).eq('id', session!.user.id)
    setMsg(error ? { ok: false, text: t('acc.nameInvalid') } : { ok: true, text: t('acc.nameSaved') })
    refreshProfile()
  }

  if (session) {
    return (
      <div>
        <h1 className="mb-6 font-display text-5xl leading-none font-black">{t('acc.title')}</h1>
        <form onSubmit={saveName} className="max-w-sm space-y-3">
          <label className="block text-sm text-wire" htmlFor="dn">{t('acc.nameLabel')}</label>
          <input id="dn" className={input} value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={24} required />
          <div className="flex gap-2">
            <button className="rounded-xl bg-chalk px-4 py-2.5 font-bold text-felt">{t('acc.saveName')}</button>
            <button type="button" onClick={() => supabase.auth.signOut()} className="rounded-xl px-4 py-2.5 text-wire ring-1 ring-wire/40">{t('acc.logout')}</button>
          </div>
          <p className="text-xs text-wire">{t('acc.loggedInAs', { email: session.user.email ?? '' })}</p>
          {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? 'text-double' : 'text-miss'}`}>{msg.text}</p>}
        </form>
        <LanguageChoice />
        <Security />
        <Rules />
        <Privacy />
      </div>
    )
  }

  return (
    <div>
      <h1 className="mb-2 font-display text-5xl leading-none font-black">{mode === 'login' ? t('acc.login') : t('acc.signup')}</h1>
      <p className="mb-6 text-wire">{mode === 'login' ? t('acc.welcomeBack') : t('acc.oneAccount')}</p>
      <form onSubmit={submit} className="max-w-sm space-y-3">
        {mode === 'signup' && (
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('acc.namePh')} minLength={2} maxLength={24} required autoComplete="nickname" />
        )}
        <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('acc.email')} required autoComplete="email" />
        <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('acc.passwordPh')} minLength={mode === 'signup' ? 8 : 6} required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        <button disabled={busy} className="w-full rounded-xl bg-treble px-5 py-3 font-bold text-white disabled:opacity-50">
          {busy ? t('acc.wait') : mode === 'login' ? t('acc.login') : t('acc.create')}
        </button>
        {msg && <p role="alert" className={`text-sm font-semibold ${msg.ok ? 'text-double' : 'text-miss'}`}>{msg.text}</p>}
        <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMsg(null) }} className="text-sm text-wire underline">
          {mode === 'login' ? t('acc.toSignup') : t('acc.toLogin')}
        </button>
        {mode === 'login' && <p className="text-xs text-wire">{t('acc.forgot')}</p>}
        {mode === 'signup' && (() => { const [a, b] = t('acc.privacyNote').split('{link}'); return (
          <p className="text-xs text-wire">{a}<Link className="underline" to="/rechtliches?s=datenschutz">{t('acc.privacyLink')}</Link>{b}</p>
        ) })()}
      </form>
      <LanguageChoice />
      <Rules />
      <Privacy />
    </div>
  )
}
