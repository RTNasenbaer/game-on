// Game On! – liest Auslosung, Spielplan und Ergebnisse der Darts-WM aus Wikipedia
// und schreibt sie in Supabase.
//
//   node sync/sync.mjs --dry          -> zeigt nur, was erkannt wurde
//   SUPABASE_URL=… SUPABASE_SERVICE_KEY=… node sync/sync.mjs
//
// Wikipedia-Seite über WIKI_PAGE änderbar (Standard: aktuelle WM).

// Läuft unter Node (GitHub Actions, lokal) und unter Deno (Supabase Edge Function).
const env = (k) => globalThis.Deno?.env.get(k) ?? globalThis.process?.env[k];
const SUPABASE_URL = () => env('SUPABASE_URL');
const SERVICE_KEY = () => env('SUPABASE_SERVICE_KEY') ?? env('SUPABASE_SERVICE_ROLE_KEY');
const WIKI_PAGE = env('WIKI_PAGE') || '2027_PDC_World_Darts_Championship';
const UA = 'GameOnTippspiel/1.0 (private hobby project; github.com/rtnasenbaer)';
const DRY = !!globalThis.process?.argv?.includes('--dry');

const BEST_OF = { 1: 5, 2: 5, 3: 7, 4: 7, 5: 9, 6: 11, 7: 13 };
const ROUND_CODES = { 1: 1, 2: 2, 3: 3, 4: 4, QF: 5, SF: 6, F: 7 };
const MONTHS = { January: 0, February: 1, March: 2, April: 3, May: 4, June: 5, July: 6, August: 7, September: 8, October: 9, November: 10, December: 11 };

export const slug = (name) =>
  name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const pad = (n) => String(n).padStart(2, '0');
export const matchId = (round, slot) => `R${round}-${pad(slot)}`;

async function wikiGet(params) {
  const url = 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`Wikipedia ${res.status}`);
  return res.json();
}

// ---------- Wikitext-Helfer ----------

/** Findet das Ende einer Vorlage ab Position `start` (zeigt auf "{{"). */
function templateEnd(text, start) {
  let depth = 0;
  for (let i = start; i < text.length - 1; i++) {
    if (text[i] === '{' && text[i + 1] === '{') { depth++; i++; }
    else if (text[i] === '}' && text[i + 1] === '}') { depth--; i++; if (depth === 0) return i + 1; }
  }
  return text.length;
}

/** Teilt einen Vorlageninhalt an "|" auf oberster Ebene. */
function splitTop(body) {
  const parts = []; let depth = 0; let cur = '';
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2);
    if (two === '{{' || two === '[[') { depth++; cur += two; i++; continue; }
    if (two === '}}' || two === ']]') { depth--; cur += two; i++; continue; }
    if (body[i] === '|' && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += body[i];
  }
  parts.push(cur);
  return parts;
}

function templateParams(tpl) {
  const inner = tpl.replace(/^\{\{/, '').replace(/\}\}$/, '');
  const parts = splitTop(inner);
  const pos = []; const named = {};
  for (const p of parts.slice(1)) {
    const eq = p.indexOf('=');
    const key = eq > -1 ? p.slice(0, eq).trim() : '';
    if (eq > -1 && /^[\w -]+$/.test(key)) named[key] = p.slice(eq + 1).trim();
    else pos.push(p.trim());
  }
  return { name: parts[0].trim(), pos, named };
}

/** "[[Joe Cullen (darts player)|Joe Cullen]]" -> {name, link} */
function parseLink(s) {
  s = s.replace(/'''?/g, '').replace(/<[^>]+>/g, '').trim();
  const m = s.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
  if (m) return { name: (m[2] || m[1]).trim(), link: m[1].trim() };
  return { name: s.replace(/\{\{[^}]*\}\}/g, '').trim(), link: null };
}

/** Ergebnis aus „3–1“ oder der Vorlage {{dart score|3|1}}. */
const parseScore = (s) => {
  const t = (s || '').match(/\{\{\s*dart score\s*\|\s*(\d+)\s*\|\s*(\d+)/i);
  if (t) return [+t[1], +t[2]];
  const c = clean(s).match(/(\d+)\s*[–-]\s*(\d+)/);
  return c ? [+c[1], +c[2]] : null;
};
/** Spielerzelle im Spielplan, z. B. „'''[[Joe Cullen (darts player)|Joe Cullen]]''' 96.96“ oder „Greg Ritchie 93.94“. */
const parsePlayerCell = (s) => {
  s = (s || '').replace(/^\s*style="[^"]*"\s*\|/, '');
  // Neueres Format: {{PDCFlag|Name|avg=96.96|b=1}}, Name und Average stehen in der Vorlage
  if (/\{\{PDCFlag/.test(s)) { const t = parseTeam(s); return { name: t?.name || null, avg: t?.avg ?? null }; }
  const avg = (s || '').replace(/'''?/g, '').match(/\s(\d{2,3}\.\d{1,2})\s*$/);
  const { name } = parseLink((s || '').replace(/\s\d{2,3}\.\d{1,2}\s*$/, ''));
  return { name: name || null, avg: avg ? +avg[1] : null };
};

const clean = (s) => (s || '').replace(/'''?/g, '').replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, '').trim();
const toInt = (s) => { const n = parseInt(clean(s), 10); return Number.isFinite(n) ? n : null; };
const toNum = (s) => { const n = parseFloat(clean(s)); return Number.isFinite(n) ? n : null; };

// ---------- Parser ----------

export function parseQualifiers(text) {
  const out = new Map();
  const re = /\{\{flagathlete\|([^|{}]*(?:\[\[[^\]]+\]\])?[^|{}]*)\|([A-Z]{3})/g;
  let m;
  while ((m = re.exec(text))) {
    const { name, link } = parseLink(m[1]);
    if (name) out.set(slug(name), { name, link, country: m[2] });
  }
  return out;
}

/** Liest alle 16er-Brackets (Sektionen 1–8) aus. */
export function parseBrackets(text) {
  const sections = [];
  let idx = 0;
  while ((idx = text.indexOf('{{#invoke:bracket|16TeamBracket', idx)) > -1) {
    const end = templateEnd(text, idx);
    const { named } = templateParams(text.slice(idx, end));
    const rounds = {};
    for (const [k, v] of Object.entries(named)) {
      const km = k.match(/^RD(\d)-(team|score|seed)(\d+)$/);
      if (!km) continue;
      const [, r, field, n] = km;
      rounds[r] ??= {};
      rounds[r][+n] ??= {};
      rounds[r][+n][field] = v;
    }
    sections.push(rounds);
    idx = end;
  }
  return sections;
}

function parseTeam(raw) {
  if (!raw) return null;
  const t = raw.match(/\{\{PDCFlag[^]*\}\}/);
  if (!t) { const { name } = parseLink(raw); return name ? { name } : null; }
  const { pos, named } = templateParams(t[0]);
  // Name als Text oder, falls jemand ihn verlinkt hat, als [[Link]]
  const { name, link } = parseLink(clean(named.txt || pos[0] || ''));
  if (!name) return null;
  return { name, link, flag: named.flag || null, avg: toNum(named.avg) };
}

/** Tabellenzeile an „||“ trennen, aber nicht innerhalb von {{…}} oder [[…]] (dort kommt „||“ als Tippfehler vor). */
export function splitCells(row) {
  const out = []; let depth = 0; let cur = '';
  for (let i = 0; i < row.length; i++) {
    const two = row.slice(i, i + 2);
    if (two === '{{' || two === '[[') { depth++; cur += two; i++; continue; }
    if ((two === '}}' || two === ']]') && depth > 0) { depth--; cur += two; i++; continue; }
    if (two === '||' && depth === 0) { out.push(cur.trim()); cur = ''; i++; continue; }
    cur += row[i];
  }
  out.push(cur.trim());
  return out;
}

/** Spielplan: Datum, Sessionzeit, Runde, Spieler, Ergebnis, Sätze. */
export function parseSchedule(text) {
  const start = text.indexOf('==Schedule==');
  if (start < 0) return [];
  const end = text.indexOf('\n==', start + 12);
  const lines = text.slice(start, end < 0 ? undefined : end).split('\n');
  const rows = [];
  let date = null; let time = null; let round = null;
  for (const line of lines) {
    const d = line.match(/title=\w+,\s*(\d{1,2}) (\w+) (\d{4})/);
    if (d) { date = [+d[3], MONTHS[d[2]], +d[1]]; continue; }
    // „(19:00 GMT)“ oder „(19:00 [[Greenwich Mean Time|GMT]])“
    const s = line.match(/\((\d{1,2}):(\d{2})\s*(?:\[\[[^\]|]*\|)?GMT(?:\]\])?\)/);
    if (s) { time = [+s[1], +s[2]]; continue; }
    const r = line.match(/^\|\s*'''(\d+)'''\s*\|\|(.*)$/);
    if (!r || !date || !time) continue;
    let cols = splitCells(r[2]);
    const rc = cols[0].replace(/^rowspan="\d+"\s*\|/, '').replace(/'''/g, '').trim();
    if (/^(\d|QF|SF|F)$/i.test(rc)) { round = ROUND_CODES[rc.toUpperCase()]; cols = cols.slice(1); }
    if (!round) continue;
    const [p1, score, p2, ...sets] = cols;
    const sc = parseScore(score);
    const a = parsePlayerCell(p1); const b = parsePlayerCell(p2);
    rows.push({
      no: +r[1], round,
      start: new Date(Date.UTC(date[0], date[1], date[2], time[0], time[1])).toISOString(),
      p1: a.name, p2: b.name, avg1: a.avg, avg2: b.avg,
      s1: sc ? sc[0] : null, s2: sc ? sc[1] : null,
      sets: sets.map(parseScore).filter(Boolean),
    });
  }
  return rows;
}

// ---------- Zusammenbauen ----------

export function build(text) {
  const quals = parseQualifiers(text);
  const sections = parseBrackets(text);
  if (sections.length !== 8) throw new Error(`Erwartet 8 Bracket-Sektionen, gefunden: ${sections.length}`);
  const schedule = parseSchedule(text);

  const players = new Map();
  const addPlayer = (team, seedRaw) => {
    if (!team?.name) return null;
    const id = slug(team.name);
    const q = quals.get(id);
    const prev = players.get(id);
    const seedTxt = clean(seedRaw || '');
    players.set(id, {
      id, name: team.name,
      country: q?.country || team.flag || prev?.country || null,
      seed: prev?.seed ?? (/^\d+$/.test(seedTxt) ? +seedTxt : null),
      qualifier: prev?.qualifier || seedTxt === 'Q',
      wiki_title: q?.link || team.link || prev?.wiki_title || null,
    });
    return id;
  };

  const matches = new Map();
  for (let r = 1; r <= 7; r++) {
    const count = 64 >> (r - 1);
    for (let s = 1; s <= count; s++) {
      matches.set(matchId(r, s), { id: matchId(r, s), round: r, slot: s, best_of: BEST_OF[r],
        p1: null, p2: null, s1: null, s2: null, avg1: null, avg2: null, sets: null,
        start_time: null, start_estimated: false, match_no: null, winner: null });
    }
  }

  const lastName = (n) => n.split(' ').at(-1).toLowerCase();
  const feederPlayer = (team, feeder) => {
    if (!team?.name || !feeder) return null;
    const cands = [feeder.p1, feeder.p2].filter(Boolean);
    const id = slug(team.name);
    if (cands.includes(id)) return id;
    const same = cands.filter((c) => lastName(players.get(c).name) === lastName(team.name));
    return same.length === 1 ? same[0] : null;
  };

  // Runden 1–4 aus den Sektions-Brackets
  sections.forEach((rounds, secIdx) => {
    for (let r = 1; r <= 4; r++) {
      const teams = rounds[r] || {};
      const perSec = 8 >> (r - 1);
      for (let m = 1; m <= perSec; m++) {
        const a = teams[2 * m - 1] || {}; const b = teams[2 * m] || {};
        const ta = parseTeam(a.team); const tb = parseTeam(b.team);
        const slot = secIdx * perSec + m;
        const match = matches.get(matchId(r, slot));
        if (r === 1) { match.p1 = addPlayer(ta, a.seed); match.p2 = addPlayer(tb, b.seed); }
        else {
          // Ab Runde 2 kann nur ein Spieler aus dem Vorrundenspiel dastehen. Abweichende
          // Schreibweisen („Robert Owen“ statt „Rob Owen“) über den Nachnamen zuordnen.
          match.p1 = feederPlayer(ta, matches.get(matchId(r - 1, 2 * slot - 1)));
          match.p2 = feederPlayer(tb, matches.get(matchId(r - 1, 2 * slot)));
        }
        match.s1 = toInt(a.score); match.s2 = toInt(b.score);
        match.avg1 = ta?.avg ?? null; match.avg2 = tb?.avg ?? null;
      }
    }
  });

  // Spielplan zuordnen (Paarung beider Spieler in derselben Runde)
  const pairKey = (a, b) => [a, b].sort().join('|');
  const byPair = new Map();
  for (const m of matches.values()) if (m.p1 && m.p2) byPair.set(`${m.round}:${pairKey(m.p1, m.p2)}`, m);

  const need = (m) => (m.best_of + 1) / 2;
  const resolve = () => {
    for (let r = 1; r <= 7; r++) {
      for (const m of [...matches.values()].filter((x) => x.round === r)) {
        if (r > 1) {
          const wa = matches.get(matchId(r - 1, 2 * m.slot - 1)).winner;
          const wb = matches.get(matchId(r - 1, 2 * m.slot)).winner;
          if (wa) m.p1 = wa;
          if (wb) m.p2 = wb;
        }
        if (m.p1 && m.p2) byPair.set(`${m.round}:${pairKey(m.p1, m.p2)}`, m);
        const row = schedule.find((x) => x.round === r && m.p1 && m.p2 && x.p1 && x.p2 && pairKey(slug(x.p1), slug(x.p2)) === pairKey(m.p1, m.p2));
        if (row) {
          m.start_time = row.start; m.match_no = row.no;
          const flip = slug(row.p1) !== m.p1;
          if (m.s1 == null && row.s1 != null) { m.s1 = flip ? row.s2 : row.s1; m.s2 = flip ? row.s1 : row.s2; }
          if (m.avg1 == null && row.avg1 != null) m.avg1 = flip ? row.avg2 : row.avg1;
          if (m.avg2 == null && row.avg2 != null) m.avg2 = flip ? row.avg1 : row.avg2;
          if (row.sets.length) m.sets = row.sets.map(([x, y]) => (flip ? [y, x] : [x, y]));
        }
        m.winner = m.s1 === need(m) ? m.p1 : m.s2 === need(m) ? m.p2 : null;
      }
    }
  };
  resolve();

  estimateStartTimes(matches, schedule);

  for (const p of quals.values()) {
    const id = slug(p.name);
    if (players.has(id) && !players.get(id).wiki_title) players.get(id).wiki_title = p.link;
  }
  return { players: [...players.values()], matches: [...matches.values()], scheduleRows: schedule.length };
}

/**
 * Wikipedia führt alle Sessions bis zum Finale, trägt die Spieler aber erst spät ein. Ein Spiel
 * ohne eigene Spielplanzeile bekommt deshalb den frühesten freien Termin seiner Runde, der nach
 * seinen beiden Vorrunden-Spielen liegt (start_estimated). Das echte Spiel kann nicht früher
 * stattfinden, also sperren Tipps nie zu spät. Steht die Paarung später im Spielplan, gilt deren Zeit.
 */
export function estimateStartTimes(matches, schedule) {
  const used = new Set([...matches.values()].filter((m) => m.match_no).map((m) => m.match_no));
  for (let r = 2; r <= 7; r++) {
    const free = schedule.filter((x) => x.round === r && !used.has(x.no)).sort((a, b) => a.start.localeCompare(b.start));
    if (!free.length) continue;
    for (const m of [...matches.values()].filter((x) => x.round === r && !x.start_time)) {
      const feeders = [2 * m.slot - 1, 2 * m.slot].map((s) => matches.get(matchId(r - 1, s))?.start_time).filter(Boolean).sort();
      const after = feeders.at(-1);
      const slot = free.find((x) => !after || x.start > after) ?? free[0];
      m.start_time = slot.start;
      m.start_estimated = true;
    }
  }
}

/** Freie Fotos (Wikimedia Commons) über die Wikipedia-PageImages-API, mit Urheber und Lizenz. */
async function attachPhotos(players) {
  const withTitle = players.filter((p) => p.wiki_title);
  for (let i = 0; i < withTitle.length; i += 50) {
    const batch = withTitle.slice(i, i + 50);
    const data = await wikiGet({ action: 'query', prop: 'pageimages', piprop: 'thumbnail|name', pithumbsize: '240',
      pilicense: 'free', redirects: '1', titles: batch.map((p) => p.wiki_title).join('|') });
    const redirect = new Map((data.query?.redirects || []).map((r) => [r.to, r.from]));
    const normal = new Map((data.query?.normalized || []).map((r) => [r.to, r.from]));
    for (const page of data.query?.pages || []) {
      if (!page.thumbnail) continue;
      let t = page.title; t = redirect.get(t) || t; t = normal.get(t) || t;
      const p = batch.find((x) => x.wiki_title === t || x.wiki_title === page.title);
      if (p) {
        p.photo_src = page.thumbnail.source;
        p.photo_file = page.pageimage || null;
        p.photo_page = page.pageimage ? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(page.pageimage)}` : null;
      }
    }
  }
  // Urheber und Lizenz der Bilddateien
  const files = players.filter((p) => p.photo_file);
  const strip = (h) => h?.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim() || null;
  for (let i = 0; i < files.length; i += 50) {
    const batch = files.slice(i, i + 50);
    const data = await wikiGet({ action: 'query', prop: 'imageinfo', iiprop: 'extmetadata', iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl',
      titles: batch.map((p) => `File:${p.photo_file}`).join('|') });
    const normal = new Map((data.query?.normalized || []).map((r) => [r.to, r.from]));
    for (const page of data.query?.pages || []) {
      const meta = page.imageinfo?.[0]?.extmetadata || {};
      const title = normal.get(page.title) || page.title;
      for (const p of batch.filter((x) => `File:${x.photo_file}` === title || `File:${x.photo_file.replace(/_/g, ' ')}` === page.title)) {
        p.photo_author = strip(meta.Artist?.value);
        p.photo_license = strip(meta.LicenseShortName?.value);
        p.photo_license_url = meta.LicenseUrl?.value || null;
      }
    }
  }
}

/** Lädt neue oder geänderte Fotos in den Supabase-Storage. Besucher laden Fotos nur von dort. */
async function hostPhotos(players) {
  const key = SERVICE_KEY();
  const known = new Map((await rest('players?select=id,photo_src,photo_url')).map((p) => [p.id, p]));
  let uploaded = 0;
  for (const p of players) {
    if (!p.photo_src) { p.photo_url = null; continue; }
    const prev = known.get(p.id);
    const stored = `${SUPABASE_URL()}/storage/v1/object/public/photos/${p.id}.jpg`;
    if (prev?.photo_src === p.photo_src && prev?.photo_url?.startsWith(stored)) { p.photo_url = prev.photo_url; continue; }
    const img = await fetch(p.photo_src, { headers: { 'User-Agent': UA } });
    if (!img.ok) { console.warn(`Foto ${p.id}: ${img.status}`); p.photo_url = null; continue; }
    const res = await fetch(`${SUPABASE_URL()}/storage/v1/object/photos/${p.id}.jpg`, {
      method: 'POST', body: new Uint8Array(await img.arrayBuffer()),
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': img.headers.get('content-type') || 'image/jpeg', 'x-upsert': 'true', 'Cache-Control': 'max-age=604800' },
    });
    if (!res.ok) throw new Error(`Upload ${p.id}: ${res.status} ${await res.text()}`);
    p.photo_url = `${stored}?v=${Date.now().toString(36)}`; // neue Version umgeht den Browser-Cache
    uploaded++;
  }
  console.log(`Fotos hochgeladen: ${uploaded}`);
}

const MAX_CHANGED_WINNERS = 3;

async function rest(path) {
  const key = SERVICE_KEY();
  const res = await fetch(`${SUPABASE_URL()}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

async function upsert(table, rows) {
  const url = `${SUPABASE_URL()}/rest/v1/${table}?on_conflict=id`;
  const key = SERVICE_KEY();
  const res = await fetch(url, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
}

export async function main() {
  const data = await wikiGet({ action: 'parse', page: WIKI_PAGE, prop: 'wikitext' });
  const { players, matches, scheduleRows } = build(data.parse.wikitext);
  await attachPhotos(players);
  const now = new Date().toISOString();
  players.forEach((p) => {
    delete p.photo_file;
    for (const k of ['photo_src', 'photo_page', 'photo_author', 'photo_license', 'photo_license_url']) p[k] ??= null;
    p.updated_at = now;
  });
  matches.forEach((m) => { m.updated_at = now; });

  // Plausibilität: nur vollständige Daten schreiben. Fehlt der Spielplan, hat sich meist das
  // Format der Wikipedia-Seite geändert: dann lieber abbrechen (der Lauf wird rot) als Termine löschen.
  const r1Scheduled = matches.filter((m) => m.round === 1 && m.start_time).length;
  if (matches.length !== 127 || players.length < 128 || matches.some((m) => m.round === 1 && (!m.p1 || !m.p2)) || r1Scheduled < 64)
    throw new Error(`Daten unvollständig (Spiele ${matches.length}, Spieler ${players.length}, R1 mit Termin ${r1Scheduled}/64), nichts geschrieben. Format der Wikipedia-Seite prüfen.`);
  // Ergebnisse für Spiele, die laut Spielplan noch nicht begonnen haben, sind Vandalismus oder Tippfehler
  for (const m of matches) {
    if ((m.s1 || m.s2 || m.winner) && (!m.start_time || m.start_time > now)) {
      console.warn(`Ignoriere Ergebnis für ${m.id}: Spiel hat noch nicht begonnen`);
      m.s1 = m.s2 = m.winner = null; m.sets = null;
    }
  }

  const finished = matches.filter((m) => m.winner).length;
  const scheduled = matches.filter((m) => m.start_time).length;
  console.log(`Spieler: ${players.length} (mit Foto: ${players.filter((p) => p.photo_src).length}, davon mit Urheber: ${players.filter((p) => p.photo_author).length})`);
  console.log(`Spiele: ${matches.length}, mit Termin: ${scheduled}, beendet: ${finished}, Spielplanzeilen: ${scheduleRows}`);

  if (DRY) { console.log(JSON.stringify({ players: players.slice(0, 3), matches: matches.slice(0, 3) }, null, 2)); return; }
  if (!SUPABASE_URL() || !SERVICE_KEY()) throw new Error('SUPABASE_URL und SUPABASE_SERVICE_KEY fehlen');
  // Massenänderung an bereits feststehenden Siegern: lieber abbrechen und manuell prüfen
  const current = await rest('matches?select=id,winner');
  const before = new Map(current.map((m) => [m.id, m.winner]));
  const changed = matches.filter((m) => before.get(m.id) && before.get(m.id) !== m.winner);
  if (changed.length > MAX_CHANGED_WINNERS)
    throw new Error(`${changed.length} feststehende Sieger würden sich ändern (${changed.map((m) => m.id).join(', ')}). Abbruch, bitte Wikipedia prüfen.`);
  if (changed.length) console.warn(`Korrigierte Sieger: ${changed.map((m) => m.id).join(', ')}`);
  // Fehlt auf Wikipedia ein Ländercode (z. B. {{PDCFlag|Name}} ohne Land), bekannten Wert behalten
  const known = new Map((await rest('players?select=id,country')).map((p) => [p.id, p.country]));
  for (const p of players) p.country ??= known.get(p.id) ?? null;
  await hostPhotos(players);
  await upsert('players', players);
  await upsert('matches', matches);
  console.log('Supabase aktualisiert.');
}

if (globalThis.process?.argv && import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
