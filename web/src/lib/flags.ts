// Wikipedia-/IOC-Ländercodes -> flag-icons-Codes
const MAP: Record<string, string> = {
  ENG: 'gb-eng', SCO: 'gb-sct', WAL: 'gb-wls', NIR: 'gb-nir', NED: 'nl', GER: 'de', BEL: 'be', AUS: 'au',
  POL: 'pl', IRL: 'ie', ESP: 'es', SWE: 'se', CZE: 'cz', AUT: 'at', HKG: 'hk', JPN: 'jp', PHI: 'ph', PHL: 'ph',
  CAN: 'ca', USA: 'us', NZL: 'nz', RSA: 'za', LAT: 'lv', LVA: 'lv', LTU: 'lt', DEN: 'dk', FIN: 'fi', NOR: 'no',
  SUI: 'ch', FRA: 'fr', ITA: 'it', POR: 'pt', HUN: 'hu', CRO: 'hr', BRA: 'br', ARG: 'ar', CHN: 'cn', IND: 'in',
  THA: 'th', SGP: 'sg', MAS: 'my', KOR: 'kr', TPE: 'tw', BHR: 'bh', UAE: 'ae', KSA: 'sa', GRE: 'gr', EST: 'ee',
  SVK: 'sk', SLO: 'si', SRB: 'rs', BUL: 'bg', ROU: 'ro', UKR: 'ua', ISR: 'il', TUR: 'tr', MEX: 'mx', GUY: 'gy',
  KEN: 'ke', MAC: 'mo', ISL: 'is', GIB: 'gi', LUX: 'lu', BAH: 'bs', JAM: 'jm', TRI: 'tt', CHI: 'cl', COL: 'co',
}
const UK: Record<string, [string, string]> = {
  ENG: ['England', 'England'], SCO: ['Schottland', 'Scotland'], WAL: ['Wales', 'Wales'], NIR: ['Nordirland', 'Northern Ireland'],
}
export const flagCode = (c: string | null) => (c ? MAP[c] ?? null : null)
export function countryName(c: string | null, lang: 'de' | 'en') {
  if (!c) return ''
  if (UK[c]) return UK[c][lang === 'de' ? 0 : 1]
  const iso = MAP[c]
  if (!iso || iso.includes('-')) return c
  try { return new Intl.DisplayNames([lang], { type: 'region' }).of(iso.toUpperCase()) ?? c } catch { return c }
}
