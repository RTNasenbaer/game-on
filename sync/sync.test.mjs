import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build, parseSchedule, splitCells } from './sync.mjs';

const text = JSON.parse(readFileSync(process.env.WIKI_JSON, 'utf8')).parse.wikitext;

test('Auslosung: 128 Spieler, 127 Spiele, alle mit Land, R1 komplett terminiert', () => {
  const { players, matches } = build(text);
  assert.equal(players.length, 128);
  assert.equal(matches.length, 127);
  // Wikipedia führt einzelne Spieler nur als {{PDCFlag|Name}} ohne Land; die Datenbank behält dann den bekannten Wert
  assert.ok(players.filter((p) => !p.country).length <= 2, players.filter((p) => !p.country).map((p) => p.name).join());
  assert.equal(matches.filter((m) => m.round === 1 && m.start_time).length, 64);
  assert.equal(players.filter((p) => p.seed).length, 32);
});

test('Ergebnis: Sieger wird erkannt und rückt in Runde 2 vor', () => {
  const t = text
    .replace(/(RD1-team01 = \{\{PDCFlag\|Luke Littler\|avg=)\}\}\n\| RD1-score01=/, "$1104.5}}\n| RD1-score01='''3'''")
    .replace(/(RD1-team02 = \{\{PDCFlag\|Christian Kist\|avg=)\}\}\n\| RD1-score02=/, '$191.2}}\n| RD1-score02=1');
  const { matches } = build(t);
  const m = matches.find((x) => x.id === 'R1-01');
  assert.equal(m.winner, 'luke-littler');
  assert.ok(m.avg1 > 80, 'Average des Siegers gelesen'); // 104.5 vor Turnierbeginn, sonst der echte Wert
  assert.equal(matches.find((x) => x.id === 'R2-01').p1, 'luke-littler');
});

test('Spielplan: Format mit verlinktem GMT und {{dart score}} (seit 12.12.2026)', async () => {
  const { parseSchedule } = await import('./sync.mjs');
  const snippet = `==Schedule==
{{hidden begin|titlestyle=text-align:center;|title=Friday, 11 December 2026}}
{| class="wikitable"
|+ '''Evening session (19:00 [[Greenwich Mean Time|GMT]])'''
|-
| '''01''' || rowspan="4" | 1 || '''[[Joe Cullen (darts player)|Joe Cullen]]''' 96.96 || {{dart score|3|1}} || [[Tommy Morris]] 91.54 || {{dart score|3|2}} || {{dart score|3|0}} || {{dart score|1|3}} || {{dart score|3|0}} || {{n/a}}
|-
| '''02''' || '''[[Max Hopp]]''' 97.73 || {{dart score|3|2}} || Greg Ritchie 93.94 || {{dart score|1|3}} || {{dart score|3|1}} || {{dart score|1|3}} || {{dart score|3|1}} || {{dart score|3|0}}
|}
{{hidden end}}
{{hidden begin|title=Saturday, 12 December 2026}}
|+ '''Afternoon session (12:30 GMT)'''
| '''05''' || rowspan="4" | 1 || [[Scott Williams (darts player)|Scott Williams]] ||  || [[Jeffrey de Zwaan]] ||  ||  ||  ||  ||
==Draw==`;
  const rows = parseSchedule(snippet);
  assert.equal(rows.length, 3);
  assert.deepEqual([rows[0].p1, rows[0].avg1, rows[0].s1, rows[0].s2, rows[0].p2, rows[0].avg2], ['Joe Cullen', 96.96, 3, 1, 'Tommy Morris', 91.54]);
  assert.equal(rows[0].sets.length, 4);
  assert.equal(rows[0].start, '2026-12-11T19:00:00.000Z');
  assert.deepEqual([rows[1].p2, rows[1].avg2, rows[1].sets.length], ['Greg Ritchie', 93.94, 5]);
  assert.deepEqual([rows[2].p1, rows[2].s1, rows[2].start], ['Scott Williams', null, '2026-12-12T12:30:00.000Z']);
});

test('Turnierbaum: verlinkter Name im PDCFlag wird bereinigt', () => {
  const t = text.replace(/RD1-team01 = \{\{PDCFlag\|Luke Littler\|/, 'RD1-team01 = {{PDCFlag|[[Luke Littler]]|');
  const { players } = build(t);
  assert.equal(players.find((p) => p.id === 'luke-littler').name, 'Luke Littler');
  assert.deepEqual(players.filter((p) => /[[\]{}|]/.test(p.name)).map((p) => p.name), []);
});

test('Spielplan ohne Spieler: jedes Spiel ab Runde 2 bekommt den frühestmöglichen Termin', () => {
  const { matches } = build(text);
  const byId = new Map(matches.map((m) => [m.id, m]));
  for (const m of matches.filter((x) => x.round > 1)) {
    assert.ok(m.start_time, `${m.id} hat einen Tippschluss`);
    for (const s of [2 * m.slot - 1, 2 * m.slot]) {
      const f = byId.get(`R${m.round - 1}-${String(s).padStart(2, '0')}`);
      assert.ok(m.start_time > f.start_time, `${m.id} liegt nach ${f.id}`);
    }
    if (m.start_estimated) assert.equal(m.match_no, null);
  }
  assert.ok(matches.filter((m) => m.round === 1).every((m) => !m.start_estimated));
});

test('Spielplan: leere Spielerzellen ergeben keine Namen', async () => {
  const { parseSchedule } = await import('./sync.mjs');
  const rows = parseSchedule(`==Schedule==
{{hidden begin|title=Sunday, 20 December 2026}}
|+ '''Afternoon session (12:30 [[Greenwich Mean Time|GMT]])'''
|-
| '''65''' || rowspan="4" | 2 || style="text-align:center;" |  ||  || style="text-align:center;" |  ||  ||  ||  ||  || 
|-
| '''66''' || style="text-align:center;" | '''[[Luke Littler]]''' 101.2 || {{dart score|3|1}} || style="text-align:center;" | [[Adam Sevada]] 88.0 || 
==Next==`);
  assert.equal(rows.length, 2);
  assert.deepEqual([rows[0].round, rows[0].p1, rows[0].p2, rows[0].start], [2, null, null, '2026-12-20T12:30:00.000Z']);
  assert.deepEqual([rows[1].p1, rows[1].p2, rows[1].s1, rows[1].s2], ['Luke Littler', 'Adam Sevada', 3, 1]);
});

test('Turnierbaum: andere Schreibweise ab Runde 2 erzeugt keinen Geister-Spieler', () => {
  const { players, matches } = build(text.replace(/(RD2-team0\d = \{\{PDCFlag\|)Rob Owen\|/, '$1Robert Owen|'));
  assert.equal(players.length, 128);
  assert.ok(!players.some((p) => p.id === 'robert-owen'));
  assert.ok(matches.some((m) => m.round === 2 && (m.p1 === 'rob-owen' || m.p2 === 'rob-owen')));
});

test('Spielplan: werden echte Paarungen eingetragen, aktualisiert das nur die bestehenden Spiele', () => {
  const before = build(text);
  const name = new Map(before.players.map((p) => [p.id, p.name]));
  // zwei bekannte Paarungen aus Runde 2, die noch geschätzt sind
  const [a, b] = before.matches.filter((m) => m.round === 2 && m.p1 && m.p2 && m.start_estimated);
  if (!b) return; // nur prüfbar, solange es geschätzte Paarungen gibt
  const fill = (t, no, m, score = '') => t.replace(
    new RegExp(`(\\n\\| '''${no}''' \\|\\|(?: rowspan="\\d+" \\| 2 \\|\\|)?) style="text-align:center;" \\|  \\|\\|  \\|\\| style="text-align:center;" \\|  \\|\\|`),
    `$1 {{PDCFlag|${name.get(m.p1)}|avg=}} || ${score} || {{PDCFlag|${name.get(m.p2)}||avg=}} ||`);
  // a und b in die ersten beiden noch leeren Zeilen der 2. Runde, so wie Wikipedia es einträgt
  // (b mit dem Tippfehler „Name||avg“, der auf der echten Seite vorkommt)
  const empty = parseSchedule(text).filter((x) => x.round === 2 && !x.p1 && !x.p2);
  const [ea, eb] = empty;
  const t2 = fill(fill(text, ea.no, a), eb.no, b);
  assert.notEqual(t2, text, 'Zeilen gefüllt');
  const after = build(t2);
  assert.equal(after.matches.length, 127, 'keine neuen Spiele');
  assert.equal(after.players.length, before.players.length, 'keine neuen Spieler');
  const A = after.matches.find((m) => m.id === a.id), B = after.matches.find((m) => m.id === b.id);
  assert.deepEqual([A.start_time, A.start_estimated, A.match_no], [ea.start, false, ea.no]);
  assert.deepEqual([B.start_time, B.start_estimated, B.match_no], [eb.start, false, eb.no]);
  assert.equal(after.matches.filter((m) => m.match_no === ea.no || m.match_no === eb.no).length, 2, 'Spielnummer nur einmal vergeben');
  // die übrigen geschätzten Spiele bleiben beim frühesten freien Termin
  const freeStart = empty.slice(2).map((x) => x.start).sort()[0];
  const rest = after.matches.filter((m) => m.round === 2 && m.start_estimated);
  assert.ok(rest.every((m) => m.start_time === freeStart), 'Rest beim frühesten freien Termin');
  // Spiele, deren Paarung im Baum, aber noch nicht im Spielplan steht, wechseln nicht die Position
  for (const m of after.matches) {
    const old = before.matches.find((x) => x.id === m.id);
    assert.deepEqual([m.p1, m.p2], [old.p1, old.p2], `${m.id} unverändert besetzt`);
  }
  // Ergebnis in der echten Zeile wird übernommen, sobald es da ist
  const t3 = fill(text, ea.no, a, '{{dart score|3|1}}');
  const C = build(t3).matches.find((m) => m.id === a.id);
  assert.deepEqual([C.s1, C.s2, C.winner], [3, 1, a.p1]);
});

test('Spielplan: Vorlagen-Format und Tippfehler „Name||avg“', () => {
  const snippet = `==Schedule==
{{hidden begin|title=Monday, 14 December 2026}}
|+ '''Evening session (19:00 [[Greenwich Mean Time|GMT]])'''
|-
| '''21''' || rowspan="4" | 1 || {{PDCFlag|Kim Huybrechts||avg=86.93}} || {{dart score|0|3}} || '''{{PDCFlag|Haruki Muramatsu|avg=92.46|b=1}}''' || {{dart score|2|3}} || {{dart score|0|3}} || {{dart score|1|3}} || colspan=2{{n/a}}
|}
==Draw==`;
  const [r] = parseSchedule(snippet);
  assert.deepEqual([r.no, r.round, r.p1, r.p2, r.avg1, r.avg2, r.s1, r.s2, r.sets.length], [21, 1, 'Kim Huybrechts', 'Haruki Muramatsu', 86.93, 92.46, 0, 3, 3]);
  assert.equal(r.start, '2026-12-14T19:00:00.000Z');
  assert.deepEqual(splitCells('a || {{X|b||c}} || [[d|e]]'), ['a', '{{X|b||c}}', '[[d|e]]']);
});
