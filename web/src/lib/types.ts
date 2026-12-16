export type Player = {
  id: string
  name: string
  country: string | null
  seed: number | null
  qualifier: boolean
  photo_url: string | null
  photo_page: string | null
  photo_author: string | null
  photo_license: string | null
  photo_license_url: string | null
}

export type Match = {
  id: string
  round: number
  slot: number
  best_of: number
  p1: string | null
  p2: string | null
  s1: number | null
  s2: number | null
  avg1: number | null
  avg2: number | null
  sets: [number, number][] | null
  start_time: string | null
  start_estimated: boolean
  match_no: number | null
  winner: string | null
}

export type Tip = { match_id: string; winner: string; s1: number | null; s2: number | null }

export type Picks = Record<string, string>

export type Group = {
  id: string; name: string; invite_code: string; owner: string
  scoring: Partial<import('./darts').Scoring> | null
  scoring_updated_at: string | null
}

export type LeaderRow = {
  user_id: string
  display_name: string
  points: number
  match_points: number
  bracket_points: number
  correct: number
  exact: number
  near: number
  tipped: number
}
