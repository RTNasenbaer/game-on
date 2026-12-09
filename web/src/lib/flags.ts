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
const NAMES: Record<string, string> = {
  ENG: 'England', SCO: 'Schottland', WAL: 'Wales', NIR: 'Nordirland', NED: 'Niederlande', GER: 'Deutschland',
  BEL: 'Belgien', AUS: 'Australien', POL: 'Polen', IRL: 'Irland', ESP: 'Spanien', SWE: 'Schweden', CZE: 'Tschechien',
  AUT: 'Österreich', HKG: 'Hongkong', JPN: 'Japan', PHI: 'Philippinen', PHL: 'Philippinen', CAN: 'Kanada', USA: 'USA',
  NZL: 'Neuseeland', RSA: 'Südafrika', LVA: 'Lettland', LAT: 'Lettland', LTU: 'Litauen', NOR: 'Norwegen', KEN: 'Kenia',
  TUR: 'Türkei', IND: 'Indien', POR: 'Portugal', ARG: 'Argentinien', HUN: 'Ungarn', MAC: 'Macau', CHN: 'China',
}
export const flagCode = (c: string | null) => (c ? MAP[c] ?? null : null)
export const countryName = (c: string | null) => (c ? NAMES[c] ?? c : '')
