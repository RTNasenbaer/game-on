import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { inviteLink, useGroups } from '../lib/useGroups'

export default function Groups() {
  const { session } = useStore()
  const { groups, reload } = useGroups()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  if (!session) {
    return (
      <div>
        <h1 className="mb-4 font-display text-5xl leading-none font-black">Gruppen</h1>
        <p className="rounded-2xl bg-board p-6 text-wire"><Link to="/konto" className="font-semibold text-treble underline">Melde dich an</Link>, um eine Tippgruppe zu gründen oder beizutreten.</p>
      </div>
    )
  }

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.rpc('create_group', { group_name: name })
    setMsg(error ? { ok: false, text: 'Gruppe nicht erstellt. Der Name braucht 2 bis 40 Zeichen.' } : { ok: true, text: `Gruppe „${name}“ erstellt. Teile jetzt den Einladungslink.` })
    if (!error) { setName(''); reload() }
  }
  const join = async (e: React.FormEvent) => {
    e.preventDefault()
    const { data, error } = await supabase.rpc('join_group', { code })
    setMsg(error ? { ok: false, text: 'Diesen Einladungscode gibt es nicht. Prüfe die Schreibweise.' } : { ok: true, text: `Du bist jetzt in „${data.name}“.` })
    if (!error) { setCode(''); reload() }
  }
  const share = async (c: string, gname: string) => {
    const url = inviteLink(c)
    if (navigator.share) { try { await navigator.share({ title: 'Game On!', text: `Tipp mit uns die Darts-WM in „${gname}“`, url }); return } catch { /* abgebrochen */ } }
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
      <h1 className="mb-2 font-display text-5xl leading-none font-black">Gruppen</h1>
      <p className="mb-6 text-wire">In einer Gruppe seht ihr eine eigene Rangliste. Nach Spielbeginn seht ihr auch die Tipps der anderen.</p>

      {groups.length > 0 && (
        <ul className="mb-8 space-y-3">
          {groups.map((g) => (
            <li key={g.id} className="rounded-2xl bg-board p-4">
              <div className="flex items-center justify-between gap-3">
                <b className="font-display text-2xl font-extrabold">{g.name}</b>
                <span className="text-sm text-wire">Code <b className="font-mono text-chalk">{g.invite_code}</b></span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => share(g.invite_code, g.name)} className="rounded-xl bg-treble px-4 py-2 text-sm font-bold text-white">
                  {copied === g.invite_code ? 'Link kopiert' : 'Einladungslink teilen'}
                </button>
                {g.owner !== session.user.id && <button onClick={() => leave(g.id)} className="rounded-xl px-4 py-2 text-sm text-wire ring-1 ring-wire/40">Gruppe verlassen</button>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <form onSubmit={create} className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold">Gruppe gründen</h2>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Stammtisch Ally Pally" maxLength={40} required minLength={2} />
          <button className="rounded-xl bg-chalk px-4 py-2.5 font-bold text-felt">Gruppe gründen</button>
        </form>
        <form onSubmit={join} className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold">Gruppe beitreten</h2>
          <input className={input} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Einladungscode" required />
          <button className="rounded-xl bg-chalk px-4 py-2.5 font-bold text-felt">Beitreten</button>
        </form>
      </div>
      {msg && <p role="status" className={`mt-4 font-semibold ${msg.ok ? 'text-double' : 'text-miss'}`}>{msg.text}</p>}
    </div>
  )
}
