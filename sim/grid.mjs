// Rastersuche über Regelvarianten:  node sim/grid.mjs [Turniere]  (GROUP=friends für ausgeglichene Runde)
import { evaluate } from './balance.mjs'

const out = []
for (const W of [2, 3, 4])
  for (const E of [0, 1, 2, 3])
    for (const f of [0, 0.25, 0.5, 0.75, 1])
      for (const exactScale of [true, false])
        for (const NEAR of [0, 1])
          for (const bScale of [0.5, 1, 1.5]) {
            if (E === 0 && (!exactScale || NEAR)) continue
            const rule = { matches: true, bracket: true, W, E, f, scale: 'length', exactScale, NEAR, bScale }
            out.push({ rule, ...evaluate(rule) })
          }
out.push({ rule: { name: 'bisher' }, ...evaluate({ matches: true, bracket: true, W: 2, E: 3, scale: 'round' }) })

// Zielkorridor: Exakt ist Bonus, nicht Hauptsache; letzte Woche zählt spürbar; Baum gewichtig, nicht dominant
const ok = (e) => e.exactOfMatch >= 0.1 && e.exactOfMatch <= 0.22 && e.lateShare >= 0.09 && e.lateShare <= 0.2 && e.bracketShare >= 0.22 && e.bracketShare <= 0.38 && e.leadChange >= 0.25
const pct = (x) => (x * 100).toFixed(1) + '%'
const show = (list) => list.forEach((e) => console.log(JSON.stringify(e.rule).padEnd(110), 'Wissen', e.skill.toFixed(3), 'Experte', pct(e.best), 'Exakt', pct(e.exactOfMatch), 'Baum', pct(e.bracketShare), 'abVF', pct(e.lateShare), 'Wechsel', pct(e.leadChange)))
console.log('--- bisher'); show(out.filter((e) => e.rule.name))
console.log('--- im Zielkorridor, sortiert nach Wissen→Rang'); show(out.filter(ok).sort((a, b) => b.skill - a.skill).slice(0, 25))
console.log('--- beste insgesamt (ohne Korridor)'); show([...out].sort((a, b) => b.skill - a.skill).slice(0, 8))
console.log(`${out.length} Varianten, im Korridor: ${out.filter(ok).length}`)
