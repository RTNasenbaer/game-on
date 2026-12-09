import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'

export default function Join() {
  const { code } = useParams()
  const { session } = useStore()
  const nav = useNavigate()
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (code) localStorage.setItem('pendingInvite', code)
    if (!session || !code) return
    supabase.rpc('join_group', { code }).then(({ error }) => {
      if (error) setErr('Diesen Einladungslink gibt es nicht (mehr).')
      else { localStorage.removeItem('pendingInvite'); nav('/rangliste') }
    })
  }, [session, code, nav])

  return (
    <div className="max-w-md">
      <h1 className="mb-4 font-display text-5xl leading-none font-black">Einladung</h1>
      {err ? <p className="text-miss">{err}</p> : session ? <p className="text-wire">Trete Gruppe bei …</p> : (
        <p className="text-wire">Du wurdest in eine Tippgruppe eingeladen. <Link to="/konto" className="font-semibold text-treble underline">Melde dich an oder registriere dich</Link>, danach bist du automatisch dabei.</p>
      )}
    </div>
  )
}
