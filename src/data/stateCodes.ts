import type { StateCodeEntry } from '../types/identifier';

/**
 * MCA CIN state and union territory codes (positions 7–8).
 *
 * Categorization:
 * - `current`: Active or corroborated primary codes used in MCA master data.
 * - `historical`: Legacy codes still present on existing incorporated companies
 *   (e.g., OR for Odisha, UR/UA for Uttarakhand, DD/DN prior to the 2020 UT merger).
 * - `alternate`: Variant abbreviations cited in government/secondary documentation
 *   alongside another corroborated MCA code (e.g., OD vs OR, CG vs CT, TS vs TG, UK/UT vs UR).
 *
 * Uncorroborated sub-jurisdiction aliases mentioned only in isolated third-party
 * blogs (such as PN, TZ, PD, DC, WR, ME, MR) are intentionally omitted here and
 * documented in docs/research.md. If encountered, they are surfaced as `uncertain`
 * rather than silently accepted or falsely rejected as malformed.
 */
export const STATE_CODES: Readonly<Record<string, StateCodeEntry>> = {
  AN: { code: 'AN', name: 'Andaman and Nicobar Islands', status: 'current' },
  AP: {
    code: 'AP',
    name: 'Andhra Pradesh',
    status: 'current',
    note: 'Pre-2014 registrations in undivided Andhra Pradesh also carry AP.',
  },
  AR: {
    code: 'AR',
    name: 'Arunachal Pradesh',
    status: 'current',
    note: 'Corroborated in published MCA records (e.g. U14107AR1991SGC003531).',
  },
  AS: { code: 'AS', name: 'Assam', status: 'current' },
  BR: { code: 'BR', name: 'Bihar', status: 'current' },
  CG: {
    code: 'CG',
    name: 'Chhattisgarh',
    status: 'alternate',
    note: 'Common Chhattisgarh abbreviation; verified MCA records also use CT.',
  },
  CH: { code: 'CH', name: 'Chandigarh', status: 'current' },
  CT: {
    code: 'CT',
    name: 'Chhattisgarh',
    status: 'current',
    note: 'Corroborated in published MCA corporate records (e.g. U40108CT2003SGC015820).',
  },
  DD: {
    code: 'DD',
    name: 'Daman and Diu',
    status: 'historical',
    note: 'Merged with Dadra and Nagar Haveli into a single UT in January 2020; legacy CINs retain DD.',
  },
  DL: { code: 'DL', name: 'Delhi', status: 'current' },
  DN: {
    code: 'DN',
    name: 'Dadra and Nagar Haveli',
    status: 'historical',
    note: 'Merged with Daman and Diu into a single UT in January 2020; legacy CINs retain DN.',
  },
  GA: { code: 'GA', name: 'Goa', status: 'current' },
  GJ: { code: 'GJ', name: 'Gujarat', status: 'current' },
  HP: { code: 'HP', name: 'Himachal Pradesh', status: 'current' },
  HR: { code: 'HR', name: 'Haryana', status: 'current' },
  JH: { code: 'JH', name: 'Jharkhand', status: 'current' },
  JK: { code: 'JK', name: 'Jammu and Kashmir', status: 'current' },
  KA: { code: 'KA', name: 'Karnataka', status: 'current' },
  KL: { code: 'KL', name: 'Kerala', status: 'current' },
  LA: {
    code: 'LA',
    name: 'Ladakh',
    status: 'current',
    note: 'Union territory formed in October 2019.',
  },
  LD: { code: 'LD', name: 'Lakshadweep', status: 'current' },
  MH: { code: 'MH', name: 'Maharashtra', status: 'current' },
  ML: {
    code: 'ML',
    name: 'Meghalaya',
    status: 'current',
    note: 'Corroborated in published MCA records (e.g. U40101ML2009SGC008374).',
  },
  MN: {
    code: 'MN',
    name: 'Manipur',
    status: 'current',
    note: 'Corroborated in published MCA records (e.g. U40101MN2013SGC008343).',
  },
  MP: { code: 'MP', name: 'Madhya Pradesh', status: 'current' },
  MZ: {
    code: 'MZ',
    name: 'Mizoram',
    status: 'current',
    note: 'Corroborated in published MCA records (e.g. U15134MZ1989SGC003379).',
  },
  NL: {
    code: 'NL',
    name: 'Nagaland',
    status: 'current',
    note: 'Corroborated in published MCA records (e.g. U75112NL1970SGC001312).',
  },
  OD: {
    code: 'OD',
    name: 'Odisha',
    status: 'alternate',
    note: 'Modern state abbreviation used after the 2011 renaming; legacy/existing MCA records also use OR.',
  },
  OR: {
    code: 'OR',
    name: 'Odisha',
    status: 'historical',
    note: 'Legacy state code (formerly Orissa), widely retained in active MCA records (e.g. U40102OR2004SGC007553).',
  },
  PB: {
    code: 'PB',
    name: 'Punjab',
    status: 'current',
    note: 'Corroborated in published MCA records (e.g. U52322PB2004PTC027232).',
  },
  PY: {
    code: 'PY',
    name: 'Puducherry',
    status: 'current',
    note: 'Corroborated in published MCA records (e.g. U40109PY1993SGC000876).',
  },
  RJ: { code: 'RJ', name: 'Rajasthan', status: 'current' },
  SK: { code: 'SK', name: 'Sikkim', status: 'current' },
  TG: {
    code: 'TG',
    name: 'Telangana',
    status: 'current',
    note: 'Corroborated in published MCA corporate records (e.g. U65923TG2014SGC095085).',
  },
  TN: { code: 'TN', name: 'Tamil Nadu', status: 'current' },
  TR: {
    code: 'TR',
    name: 'Tripura',
    status: 'current',
    note: 'Corroborated in published MCA records (e.g. U23201TR1990SGC003451).',
  },
  TS: {
    code: 'TS',
    name: 'Telangana',
    status: 'current',
    note: 'Corroborated in published MCA corporate records (e.g. U62090TS2024PTC181435); TG also appears in active records.',
  },
  UA: {
    code: 'UA',
    name: 'Uttarakhand',
    status: 'historical',
    note: 'Legacy code (formerly Uttaranchal); published MCA records also use UR.',
  },
  UK: {
    code: 'UK',
    name: 'Uttarakhand',
    status: 'alternate',
    note: 'Standard abbreviation cited in secondary guides; published MCA records also use UR.',
  },
  UP: { code: 'UP', name: 'Uttar Pradesh', status: 'current' },
  UR: {
    code: 'UR',
    name: 'Uttarakhand',
    status: 'current',
    note: 'Corroborated in published MCA corporate records (e.g. U40109UR2001SGC025867).',
  },
  UT: {
    code: 'UT',
    name: 'Uttarakhand',
    status: 'alternate',
    note: 'Alternate Uttarakhand code cited in some MCA state-code guides; UR also appears in records.',
  },
  WB: { code: 'WB', name: 'West Bengal', status: 'current' },
};

export function lookupStateCode(code: string): StateCodeEntry | null {
  return Object.prototype.hasOwnProperty.call(STATE_CODES, code)
    ? (STATE_CODES[code] ?? null)
    : null;
}
