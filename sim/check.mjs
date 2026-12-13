// Ausgewählte Regeln vergleichen:  node sim/check.mjs [Turniere]   (GROUP=friends, MIDDLE=1)
import { evaluate, T, N, win, exact, near, brk, at, table } from './balance.mjs'

export const RULES = {
  'bisher (2/+3, Runden-Faktor)': { matches: true, bracket: true, W: 2, E: 3, scale: 'round' },
  'exakt +1, kein Faktor': { matches: true, bracket: true, W: 2, E: 1, f: 0, scale: 'length' },
  'exakt +1, Faktor 1': { matches: true, bracket: true, W: 2, E: 1, f: 1, scale: 'length' },
  'exakt +2, Faktor 1': { matches: true, bracket: true, W: 2, E: 2, f: 1, scale: 'length' },
  'exakt +2, knapp +1, Faktor 1': { matches: true, bracket: true, W: 2, E: 2, NEAR: 1, f: 1, scale: 'length' },
  'exakt +1, knapp 0, Faktor 1, Baum ×1': { matches: true, bracket: true, W: 2, E: 1, f: 1, scale: 'length' },
  'exakt +3, Faktor 1': { matches: true, bracket: true, W: 2, E: 3, f: 1, scale: 'length' },
  'exakt +2, Faktor 0.5': { matches: true, bracket: true, W: 2, E: 2, f: 0.5, scale: 'length' },
}
const pct = (x) => (x * 100).toFixed(1).padStart(5) + '%'
for (const [name, rule] of Object.entries(RULES)) {
  const e = evaluate(rule)
  // Durchschnittspunkte von Tipper 2 (gut, mit MIDDLE=1 Trick-Strategie)
  let p2 = 0; const tab = table(rule)
  for (let t = 0; t < T; t++) for (let r = 0; r < 7; r++) { const o = at(t, 2, r); p2 += win[o] * tab[r].w + exact[o] * tab[r].e + near[o] * tab[r].n + brk[o] * tab[r].b }
  console.log(`${name.padEnd(38)} Wissen ${e.skill.toFixed(3)} | Experte ${pct(e.best)} | Exakt ${pct(e.exactOfMatch)} | Baum ${pct(e.bracketShare)} | abVF ${pct(e.lateShare)} | Wechsel ${pct(e.leadChange)} | Tipper2 Ø ${(p2 / T).toFixed(1)}`)
}
