import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useStore } from './store'
import type { Group } from './types'

export function useGroups() {
  const { session } = useStore()
  const [groups, setGroups] = useState<Group[]>([])
  const reload = useCallback(async () => {
    if (!session) { setGroups([]); return }
    const { data } = await supabase.from('groups').select('id,name,invite_code,owner,scoring,scoring_updated_at').order('created_at')
    setGroups((data as Group[]) ?? [])
  }, [session])
  useEffect(() => { reload() }, [reload])
  return { groups, reload }
}

export const inviteLink = (code: string) => `${location.origin}${location.pathname}#/beitreten/${code}`
