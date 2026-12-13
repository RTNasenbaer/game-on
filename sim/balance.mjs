// Game On! – Balance-Simulation für das Punktesystem.
//
//   node sim/balance.mjs [Turniere=20000]
//
// Simuliert viele komplette WM-Turniere (128 Spieler, echte Best-of-Längen) und eine
// Tipprunde aus 12 Leuten mit unterschiedlich viel Darts-Wissen. Jede Regelvariante wird
// auf denselben Turnieren ausgewertet (gleiche Zufallszahlen), damit Unterschiede nur von
// den Regeln kommen.

const T = +process.argv[2] || 20000
const BEST_OF = [5, 5, 7, 7, 9, 11, 13]            // Runde 1 … Finale
const NEED = BEST_OF.map((b) => (b + 1) / 2)       // 3,3,4,4,5,6,7 Sätze zum Sieg
const MATCHES = [64, 32, 16, 8, 4, 2, 1]

// ---------- Zufall (reproduzierbar) ----------
let seed = 20261213
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }

// ---------- Darts-Modell ----------
// Stärke: Gesetzte 1–32 klar vorne, Rest gestreut. Satzgewinn-Wahrscheinlichkeit logistisch.
// Kalibriert: Nr. 1 gegen Durchschnitts-Qualifikant ≈ 90 % im Best of 5,
// Nr. 32 gegen Ungesetzten ≈ 60–65 % (die WM ist bekannt für Überraschungen).
const K = 1.1
const pSet = (a, b) => 1 / (1 + Math.exp(-K * (a - b)))
function drawField() {
  const r = []
  for (let s = 1; s <= 32; s++) r.push(1.2 - 0.025 * (s - 1) + 0.12 * gauss())
  for (let i = 0; i < 96; i++) r.push(0.2 + 0.25 * gauss())
  return r
}
// Reihenfolge im Baum: gesetzte Spieler verteilt, Ungesetzte zufällig (wie die echte Auslosung)
function drawBracket() {
  const unseeded = Array.from({ length: 96 }, (_, i) => 32 + i).sort(() => rnd() - 0.5)
  const order = []
  // 32 Gesetzte spielen in Runde 2 gegen Sieger aus Ungesetzten-Duellen: Slot-Paare (S, U) + (U, U)
  for (let s = 0; s < 32; s++) order.push(s, unseeded.pop(), unseeded.pop(), unseeded.pop())
  return order
}
/** Wahrscheinlichkeit für n:k (Sieger n Sätze, Verlierer k), Satz-Wahrscheinlichkeit p. */
const binom = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - 1 + i)) / i; return c }
const pScore = (p, n, k) => binom(n, k) * p ** n * (1 - p) ** k
function playMatch(ra, rb, n) {
  const p = pSet(ra + 0.15 * gauss(), rb + 0.15 * gauss()) // Tagesform
  let a = 0, b = 0
  while (a < n && b < n) rnd() < p ? a++ : b++
  return a === n ? { aWins: true, k: b } : { aWins: false, k: a }
}

// ---------- Tipper ----------
// sigma = wie stark die Einschätzung eines Tippers von der wahren Stärke abweicht.
// Sortiert vom Experten (0) bis zum reinen Zufallstipper (11).
// GROUP=friends: ausgeglichene Freundesrunde (alle ähnlich viel Ahnung), dort entscheidet mehr das Glück.
const SIGMA = process.env.GROUP === 'friends'
  ? [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.9]
  : [0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0, 1.5, Infinity]
const N = SIGMA.length
const MIDDLE = process.env.MIDDLE === '1'
const CASUAL = (s) => s >= 0.8 // Gelegenheitstipper wählen das Satzergebnis oft aus dem Bauch

function tipFor(est, a, b, n, sigma) {
  if (!Number.isFinite(sigma)) return { aWins: rnd() < 0.5, k: Math.floor(rnd() * n) }
  const p = pSet(est[a], est[b])
  const aWins = p >= 0.5
  const pw = aWins ? p : 1 - p
  let k = 0, best = -1
  for (let j = 0; j < n; j++) { const q = pScore(pw, n, j); if (q > best) { best = q; k = j } }
  if (CASUAL(sigma) && rnd() < 0.4) k = Math.floor(rnd() * n)
  // MIDDLE=1: Trick-Strategie „immer das mittlere Ergebnis“ (für Tipper 2) zum Prüfen von Ausnutzbarkeit
  if (MIDDLE && sigma === SIGMA[2]) k = Math.floor((n - 1) / 2)
  return { aWins, k }
}

// ---------- Simulation: Zähler pro Turnier, Tipper und Runde ----------
// win[r]   richtiger Sieger    exact[r] richtiges Ergebnis    near[r] Verlierer-Sätze um 1 daneben
// brk[r]   richtiger Sieger im Tipp-Baum (Spiel der Runde r)
const SZ = T * N * 7
const win = new Uint8Array(SZ), exact = new Uint8Array(SZ), near = new Uint8Array(SZ), brk = new Uint8Array(SZ)
const at = (t, i, r) => (t * N + i) * 7 + r

for (let t = 0; t < T; t++) {
  const rating = drawField()
  const order = drawBracket()
  const est = SIGMA.map((s) => rating.map((x) => (Number.isFinite(s) ? x + s * gauss() : 0)))
  // Tipp-Bäume vor dem Turnier
  const picks = SIGMA.map((s, i) => {
    const rounds = []; let field = order
    for (let r = 0; r < 7; r++) {
      const next = []
      for (let m = 0; m < field.length; m += 2) {
        const a = field[m], b = field[m + 1]
        next.push(Number.isFinite(s) ? (est[i][a] >= est[i][b] ? a : b) : (rnd() < 0.5 ? a : b))
      }
      rounds.push(next); field = next
    }
    return rounds
  })
  // echtes Turnier
  let field = order
  for (let r = 0; r < 7; r++) {
    const next = []
    for (let m = 0; m < field.length; m += 2) {
      const a = field[m], b = field[m + 1], n = NEED[r]
      const res = playMatch(rating[a], rating[b], n)
      const w = res.aWins ? a : b
      next.push(w)
      for (let i = 0; i < N; i++) {
        const tip = tipFor(est[i], a, b, n, SIGMA[i])
        const o = at(t, i, r)
        if (tip.aWins === res.aWins) {
          win[o]++
          if (tip.k === res.k) exact[o]++
          else if (Math.abs(tip.k - res.k) === 1) near[o]++
        }
        if (picks[i][r][m / 2] === w) brk[o]++
      }
    }
    field = next
  }
}

// ---------- Regeln auswerten ----------
const ROUND_MULT = [1, 1, 1, 2, 2, 3, 3] // bisherige Regel
const BRACKET = [1, 2, 3, 4, 6, 8, 12]
function multOf(rule, r) {
  if (rule.scale === 'round') return ROUND_MULT[r]
  if (rule.scale === 'length') return 1 + rule.f * (NEED[r] - 3)
  return 1
}
/** Punkte pro Treffer und Runde, so wie die Datenbank sie rechnet (kaufmännisch gerundet). */
function table(rule) {
  return Array.from({ length: 7 }, (_, r) => {
    const m = multOf(rule, r)
    return {
      w: rule.matches ? Math.round(rule.W * m) : 0,
      e: rule.matches ? Math.round(rule.E * (rule.exactScale === false ? 1 : m)) : 0,
      n: rule.matches ? Math.round((rule.NEAR || 0) * m) : 0,
      b: rule.bracket ? Math.round(BRACKET[r] * (rule.bScale ?? 1)) : 0,
    }
  })
}
function evaluate(rule) {
  const tab = table(rule)
  let sumMatch = 0, sumAll = 0, sumExact = 0, sumBracket = 0, sumLate = 0, spear = 0, bestWins = 0, top3Wins = 0, randTop3 = 0, leadChange = 0, sumExpExact = 0, sumExp = 0
  const skillRank = Array.from({ length: N }, (_, i) => i)
  for (let t = 0; t < T; t++) {
    const tot = new Float64Array(N), at4 = new Float64Array(N)
    for (let i = 0; i < N; i++) {
      for (let r = 0; r < 7; r++) {
        const o = at(t, i, r)
        const e = exact[o] * tab[r].e, wpts = win[o] * tab[r].w, np = near[o] * tab[r].n, bp = brk[o] * tab[r].b
        const p = e + wpts + np + bp
        tot[i] += p; sumAll += p; sumMatch += e + wpts + np; sumExact += e; sumBracket += bp
        if (r >= 4) sumLate += p
        if (r <= 3) at4[i] += p
        if (i < 3) { sumExpExact += e; sumExp += p }
      }
    }
    // Rangkorrelation (Spearman) zwischen Wissen und Endstand
    const rank = ranks(tot.map((x) => -x))
    let d2 = 0; for (let i = 0; i < N; i++) d2 += (rank[i] - skillRank[i]) ** 2
    spear += 1 - (6 * d2) / (N * (N * N - 1))
    const top = Math.max(...tot), winners = [...tot.keys()].filter((i) => tot[i] === top)
    if (winners.includes(0)) bestWins += 1 / winners.length
    top3Wins += winners.filter((i) => i < 3).length / winners.length
    if (rank[N - 1] < 3) randTop3++
    const lead4 = Math.max(...at4), leaders4 = [...at4.keys()].filter((i) => at4[i] === lead4)
    if (!winners.some((w) => leaders4.includes(w))) leadChange++
  }
  return {
    skill: spear / T, best: bestWins / T, top3: top3Wins / T, randTop3: randTop3 / T,
    exactShare: sumExact / sumAll, exactOfMatch: sumMatch ? sumExact / sumMatch : 0, bracketShare: sumBracket / sumAll, lateShare: sumLate / sumAll,
    expertExactShare: sumExpExact / sumExp, leadChange: leadChange / T, tab,
  }
}
function ranks(v) {
  const idx = [...v.keys()].sort((a, b) => v[a] - v[b]); const r = new Array(v.length)
  for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && v[idx[j + 1]] === v[idx[i]]) j++; for (let k = i; k <= j; k++) r[idx[k]] = (i + j) / 2; i = j + 1 }
  return r
}

export { evaluate, table, T, N, SIGMA, NEED, MATCHES, win, exact, near, brk, at }

// ---------- Auswertung, wenn direkt gestartet ----------
if (import.meta.url === `file://${process.argv[1]}`) {
  const fmt = (x) => (x * 100).toFixed(1).padStart(5) + '%'
  const row = (name, rule) => {
    const e = evaluate(rule)
    console.log(`${name.padEnd(34)} Wissen→Rang ${e.skill.toFixed(3)} | Experte gewinnt ${fmt(e.best)} | Top-3 gewinnt ${fmt(e.top3)} | Zufall Top-3 ${fmt(e.randTop3)} | Exakt an Spielpkt. ${fmt(e.exactOfMatch)} | Baum ${fmt(e.bracketShare)} | ab VF ${fmt(e.lateShare)} | Führungswechsel ${fmt(e.leadChange)}`)
    return e
  }
  // Kalibrierung prüfen: wie oft gewinnt ein Tipper überhaupt?
  let w = 0, ex = 0, all = 0
  for (let t = 0; t < T; t++) for (let r = 0; r < 7; r++) { const o = at(t, 2, r); w += win[o]; ex += exact[o]; all += MATCHES[r] }
  console.log(`Kalibrierung (guter Tipper): Sieger richtig ${fmt(w / all)}, exakt richtig ${fmt(ex / all)} aller Spiele, ${T} Turniere\n`)

  row('Bisher: 2 / +3, Runden-Faktor', { matches: true, W: 2, E: 3, scale: 'round', bracket: true })
  row('Nur Sieger, Runden-Faktor', { matches: true, W: 2, E: 0, scale: 'round', bracket: true })
  row('Nur Spiele (ohne Baum), bisher', { matches: true, W: 2, E: 3, scale: 'round', bracket: false })
  row('Nur Baum', { matches: false, bracket: true })
}
