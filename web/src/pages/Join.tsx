import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { useI18n } from '../lib/i18n'

export default function Join() {
  const { code } = useParams()
  const { session } = useStore()
  const nav = useNavigate()
  const { t } = useI18n()
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (code) localStorage.setItem('pendingInvite', code)
    if (!session || !code) return
    supabase.rpc('join_group', { code }).then(({ error }) => {
      if (error) { localStorage.removeItem('pendingInvite'); setErr(t('join.notFound')) }
      else { localStorage.removeItem('pendingInvite'); nav('/rangliste') }
    })
  }, [session, code, nav, t])

  return (
    <div className="max-w-md">
      <h1 className="mb-4 font-display text-5xl leading-none font-black">{t('join.title')}</h1>
      {err ? <p className="text-miss">{err}</p> : session ? <p className="text-wire">{t('join.joining')}</p> : (
        <p className="text-wire">{t('join.invited')} <Link to="/konto" className="font-semibold text-treble underline">{t('join.link')}</Link>{t('join.rest')}</p>
      )}
    </div>
  )
}
