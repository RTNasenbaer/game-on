// Claude tippt mit:  node --env-file=.env.local sim/claude/tip.mjs bracket|<runde>
// Liest pro Runde NUR Paarungen (id, p1, p2, best_of) – keine Ergebnisse, Averages oder Sieger.
import { createClient } from '../../web/node_modules/@supabase/supabase-js/dist/index.mjs'
import { readFileSync } from 'node:fs'
const ME = '836f2f3a-4d01-4fae-bb57-daf3d14faca1'
const R = JSON.parse(readFileSync(new URL('./ratings.json', import.meta.url)))
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, { auth: { persistSession: false } })
const { data: players } = await db.from('players').select('id,name')
const name = new Map(players.map((p) => [p.id, p.name]))
// Namen ohne Akzente und Apostroph-Varianten vergleichen (Wikipedia schreibt mal „Suljović“, mal „Suljovic“)
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[’']/g, "'").toLowerCase()
const RN = new Map(Object.entries(R).map(([k, v]) => [norm(k), v]))
const rating = (id) => { const r = RN.get(norm(name.get(id))); if (r == null) throw new Error('kein Rating: ' + name.get(id)); return r }
const pSet = (a, b) => 1 / (1 + Math.exp(-(rating(a) - rating(b)) / 18))
const binom = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - 1 + i)) / i; return c }
/** Satzergebnis mit höchstem Erwartungswert: exakt +2, knapp (±1) +1 */
function bestScore(p, need) {
  const P = Array.from({ length: need }, (_, k) => binom(need, k) * p ** need * (1 - p) ** k)
  let best = 0, ev = -1
  for (let k = 0; k < need; k++) { const v = 2 * P[k] + (P[k - 1] ?? 0) + (P[k + 1] ?? 0); if (v > ev) { ev = v; best = k } }
  return best
}
const arg = process.argv[2]
if (arg === 'bracket') {
  const { data: r1 } = await db.from('matches').select('id,slot,p1,p2').eq('round', 1).order('slot')
  const picks = {}; let field = r1.flatMap((m) => [m.p1, m.p2])
  for (let r = 1; r <= 7; r++) {
    const next = []
    for (let s = 0; s < field.length / 2; s++) {
      const a = field[2 * s], b = field[2 * s + 1], w = rating(a) >= rating(b) ? a : b
      picks[`R${r}-${String(s + 1).padStart(2, '0')}`] = w; next.push(w)
    }
    field = next
  }
  const { error } = await db.from('brackets').upsert({ user_id: ME, picks })
  console.log(error ?? `Baum gespeichert (${Object.keys(picks).length} Picks). Weltmeister-Tipp: ${name.get(picks['R7-01'])}, Finale gegen ${name.get(picks['R6-01'] === picks['R7-01'] ? picks['R6-02'] : picks['R6-01'])}`)
} else {
  const round = Number(arg)
  const { data: ms } = await db.from('matches').select('id,p1,p2,best_of').eq('round', round).not('p1', 'is', null).not('p2', 'is', null).order('slot')
  // Nur Spiele ohne bisherigen Tipp: bereits abgegebene Tipps werden nie nachträglich geändert
  const { data: mine } = await db.from('tips').select('match_id').eq('user_id', ME)
  const done = new Set(mine.map((t) => t.match_id))
  const rows = ms.filter((m) => !done.has(m.id)).map((m) => {
    const p = pSet(m.p1, m.p2), fav = p >= 0.5, need = (m.best_of + 1) / 2, k = bestScore(fav ? p : 1 - p, need)
    console.log(`${m.id}  ${name.get(fav ? m.p1 : m.p2)} ${need}:${k} gegen ${name.get(fav ? m.p2 : m.p1)}  (Satz-p ${(fav ? p : 1 - p).toFixed(2)})`)
    return { user_id: ME, match_id: m.id, winner: fav ? m.p1 : m.p2, s1: fav ? need : k, s2: fav ? k : need }
  })
  const { error } = rows.length ? await db.from('tips').insert(rows) : { error: null }
  console.log(error ?? `${rows.length} neue Tipps für Runde ${round} gespeichert (${done.size} schon vorher)`)
}
