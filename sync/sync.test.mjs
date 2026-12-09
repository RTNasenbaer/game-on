import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from './sync.mjs';

const text = JSON.parse(readFileSync(process.env.WIKI_JSON, 'utf8')).parse.wikitext;

test('Auslosung: 128 Spieler, 127 Spiele, alle mit Land, R1 komplett terminiert', () => {
  const { players, matches } = build(text);
  assert.equal(players.length, 128);
  assert.equal(matches.length, 127);
  assert.deepEqual(players.filter((p) => !p.country).map((p) => p.name), []);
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
  assert.equal(m.avg1, 104.5);
  assert.equal(matches.find((x) => x.id === 'R2-01').p1, 'luke-littler');
});
