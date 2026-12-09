import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { BRACKET_POINTS } from '../lib/darts'

const input = 'w-full rounded-xl bg-board px-4 py-3 ring-1 ring-white/10 placeholder:text-wire/60 focus:ring-bull outline-none'

function Rules() {
  return (
    <section className="mt-10 max-w-xl">
      <h2 className="mb-3 font-display text-3xl font-extrabold">So gibt's Punkte</h2>
      <div className="space-y-4 text-sm text-wire">
        <p><b className="text-chalk">Spieltipp.</b> Tippe vor jeder Session Sieger und auf Wunsch das Satzergebnis. Bis zum Beginn der Session kannst du alles ändern, danach ist der Tipp gesperrt.</p>
        <table className="w-full text-left">
          <thead><tr className="text-chalk"><th className="py-1 font-semibold">Runde</th><th className="font-semibold">Sieger</th><th className="font-semibold">Exakt extra</th></tr></thead>
          <tbody className="tabular">
            <tr className="border-t hairline"><td className="py-1">1. bis 3. Runde</td><td>2</td><td>+3</td></tr>
            <tr className="border-t hairline"><td className="py-1">Achtel- und Viertelfinale</td><td>4</td><td>+6</td></tr>
            <tr className="border-t hairline"><td className="py-1">Halbfinale und Finale</td><td>6</td><td>+9</td></tr>
          </tbody>
        </table>
        <p><b className="text-chalk">Tipp-Baum.</b> Fülle vor Turnierstart den ganzen Baum bis zum Weltmeister aus. Für jeden richtig vorhergesagten Sieger gibt es je nach Runde {BRACKET_POINTS.slice(1).join(', ')} Punkte. Der richtige Weltmeister bringt also 12.</p>
        <p>Die Tipps der anderen siehst du erst, wenn das Spiel gesperrt ist. So kann niemand abschreiben.</p>
      </div>
    </section>
  )
}

export default function Account() {
  const { session, displayName, refreshProfile } = useStore()
  const nav = useNavigate()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => { if (displayName) setName(displayName) }, [displayName])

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
      if (error) setMsg({ ok: false, text: error.message.includes('registered') ? 'Diese E-Mail ist schon registriert. Melde dich an.' : error.message.includes('Password') ? 'Das Passwort braucht mindestens 6 Zeichen.' : 'Registrierung fehlgeschlagen. Prüfe deine Angaben.' })
      else afterLogin()
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      setBusy(false)
      if (error) setMsg({ ok: false, text: 'E-Mail oder Passwort stimmt nicht.' })
      else afterLogin()
    }
  }

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('profiles').update({ display_name: name.trim() }).eq('id', session!.user.id)
    setMsg(error ? { ok: false, text: 'Der Name braucht 2 bis 24 Zeichen.' } : { ok: true, text: 'Name gespeichert' })
    refreshProfile()
  }

  if (session) {
    return (
      <div>
        <h1 className="mb-6 font-display text-5xl leading-none font-black">Konto</h1>
        <form onSubmit={saveName} className="max-w-sm space-y-3">
          <label className="block text-sm text-wire" htmlFor="dn">Dein Name in der Rangliste</label>
          <input id="dn" className={input} value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={24} required />
          <div className="flex gap-2">
            <button className="rounded-xl bg-chalk px-4 py-2.5 font-bold text-felt">Name speichern</button>
            <button type="button" onClick={() => supabase.auth.signOut()} className="rounded-xl px-4 py-2.5 text-wire ring-1 ring-wire/40">Abmelden</button>
          </div>
          <p className="text-xs text-wire">Angemeldet als {session.user.email}</p>
          {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? 'text-double' : 'text-miss'}`}>{msg.text}</p>}
        </form>
        <Rules />
      </div>
    )
  }

  return (
    <div>
      <h1 className="mb-2 font-display text-5xl leading-none font-black">{mode === 'login' ? 'Anmelden' : 'Registrieren'}</h1>
      <p className="mb-6 text-wire">{mode === 'login' ? 'Schön, dass du wieder da bist.' : 'Ein Konto reicht für Website und App.'}</p>
      <form onSubmit={submit} className="max-w-sm space-y-3">
        {mode === 'signup' && (
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Name in der Rangliste" minLength={2} maxLength={24} required autoComplete="nickname" />
        )}
        <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-Mail" required autoComplete="email" />
        <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Passwort (mind. 6 Zeichen)" minLength={6} required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        <button disabled={busy} className="w-full rounded-xl bg-treble px-5 py-3 font-bold text-white disabled:opacity-50">
          {busy ? 'Moment …' : mode === 'login' ? 'Anmelden' : 'Konto erstellen'}
        </button>
        {msg && <p role="alert" className={`text-sm font-semibold ${msg.ok ? 'text-double' : 'text-miss'}`}>{msg.text}</p>}
        <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMsg(null) }} className="text-sm text-wire underline">
          {mode === 'login' ? 'Noch kein Konto? Jetzt registrieren' : 'Schon ein Konto? Anmelden'}
        </button>
      </form>
      <Rules />
    </div>
  )
}
