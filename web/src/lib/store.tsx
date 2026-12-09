import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Match, Picks, Player, Tip } from './types'

type Store = {
  ready: boolean
  error: string | null
  session: Session | null
  displayName: string | null
  players: Map<string, Player>
  matches: Map<string, Match>
  tips: Map<string, Tip>
  picks: Picks
  bracketLock: string | null
  now: number
  saveTip: (t: Tip) => Promise<string | null>
  deleteTip: (matchId: string) => Promise<string | null>
  savePicks: (p: Picks) => Promise<string | null>
  refreshProfile: () => Promise<void>
}

const Ctx = createContext<Store | null>(null)

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider fehlt')
  return s
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [displayName, setDisplayName] = useState<string | null>(null)
  const [players, setPlayers] = useState(new Map<string, Player>())
  const [matches, setMatches] = useState(new Map<string, Match>())
  const [tips, setTips] = useState(new Map<string, Tip>())
  const [picks, setPicks] = useState<Picks>({})
  const [bracketLock, setBracketLock] = useState<string | null>(null)
  const [now, setNow] = useState(Date.now())

  const loadMatches = useCallback(async () => {
    const { data, error } = await supabase.from('matches').select('*').order('id')
    if (error) { setError('Spiele konnten nicht geladen werden. Prüfe deine Internetverbindung.'); return }
    setMatches(new Map((data as Match[]).map((m) => [m.id, m])))
  }, [])

  // Turnierdaten (öffentlich)
  useEffect(() => {
    let alive = true
    ;(async () => {
      const [p, , s] = await Promise.all([
        supabase.from('players').select('id,name,country,seed,qualifier,photo_url,photo_page'),
        loadMatches(),
        supabase.from('app_settings').select('value').eq('key', 'bracket_lock').maybeSingle(),
      ])
      if (!alive) return
      if (p.error) setError('Spieler konnten nicht geladen werden. Prüfe deine Internetverbindung.')
      else setPlayers(new Map((p.data as Player[]).map((x) => [x.id, x])))
      if (s.data) setBracketLock(s.data.value as string)
      setReady(true)
    })()

    const channel = supabase
      .channel('matches')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, (payload) => {
        const m = payload.new as Match
        if (m?.id) setMatches((prev) => new Map(prev).set(m.id, m))
      })
      .subscribe()

    const tick = setInterval(() => setNow(Date.now()), 30_000)
    const poll = setInterval(loadMatches, 120_000)
    const onVisible = () => { if (document.visibilityState === 'visible') { setNow(Date.now()); loadMatches() } }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      supabase.removeChannel(channel)
      clearInterval(tick); clearInterval(poll)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [loadMatches])

  // Anmeldung
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!session) { setDisplayName(null); return }
    const { data } = await supabase.from('profiles').select('display_name').eq('id', session.user.id).maybeSingle()
    setDisplayName(data?.display_name ?? null)
  }, [session])

  // Eigene Tipps und Tipp-Baum
  useEffect(() => {
    if (!session) { setTips(new Map()); setPicks({}); setDisplayName(null); return }
    const uid = session.user.id
    refreshProfile()
    supabase.from('tips').select('match_id,winner,s1,s2').eq('user_id', uid).then(({ data }) => {
      setTips(new Map((data as Tip[] | null ?? []).map((t) => [t.match_id, t])))
    })
    supabase.from('brackets').select('picks').eq('user_id', uid).maybeSingle().then(({ data }) => {
      setPicks((data?.picks as Picks) ?? {})
    })
  }, [session, refreshProfile])

  const saveTip = useCallback(async (t: Tip) => {
    if (!session) return 'Bitte zuerst anmelden.'
    const prev = tips.get(t.match_id)
    setTips((m) => new Map(m).set(t.match_id, t))
    const { error } = await supabase.from('tips').upsert({ ...t, user_id: session.user.id })
    if (error) {
      setTips((m) => { const n = new Map(m); if (prev) n.set(t.match_id, prev); else n.delete(t.match_id); return n })
      return error.code === '42501' ? 'Tippen ist für dieses Spiel nicht mehr möglich.' : 'Tipp nicht gespeichert. Versuch es noch einmal.'
    }
    return null
  }, [session, tips])

  const deleteTip = useCallback(async (matchId: string) => {
    if (!session) return 'Bitte zuerst anmelden.'
    const { error } = await supabase.from('tips').delete().eq('user_id', session.user.id).eq('match_id', matchId)
    if (error) return 'Tipp konnte nicht entfernt werden.'
    setTips((m) => { const n = new Map(m); n.delete(matchId); return n })
    return null
  }, [session])

  const savePicks = useCallback(async (p: Picks) => {
    if (!session) return 'Bitte zuerst anmelden.'
    const prev = picks
    setPicks(p)
    const { error } = await supabase.from('brackets').upsert({ user_id: session.user.id, picks: p })
    if (error) { setPicks(prev); return 'Der Tipp-Baum ist gesperrt oder konnte nicht gespeichert werden.' }
    return null
  }, [session, picks])

  const value = useMemo<Store>(() => ({
    ready, error, session, displayName, players, matches, tips, picks, bracketLock, now,
    saveTip, deleteTip, savePicks, refreshProfile,
  }), [ready, error, session, displayName, players, matches, tips, picks, bracketLock, now, saveTip, deleteTip, savePicks, refreshProfile])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
