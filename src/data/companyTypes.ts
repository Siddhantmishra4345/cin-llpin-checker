import type { CompanyTypeEntry } from '../types/identifier';

/**
 * Recognized 3-letter MCA CIN company classification / ownership codes (positions 13–15).
 *
 * Only codes corroborated across authoritative/multiple published sources are included.
 * Uncorroborated codes mentioned in isolated sources (such as PLN) are intentionally
 * omitted and documented in docs/research.md; if supplied, they are surfaced with
 * status `uncertain` instead of being silently accepted or falsely marked malformed.
 */
export const COMPANY_TYPES: Readonly<Record<string, CompanyTypeEntry>> = {
  PTC: {
    code: 'PTC',
    label: 'Private Limited Company',
    description: 'Company limited by shares with restrictions on share transfer and public invitation.',
  },
  PLC: {
    code: 'PLC',
    label: 'Public Limited Company',
    description: 'Public company limited by shares; may offer shares to the public subject to law.',
  },
  OPC: {
    code: 'OPC',
    label: 'One Person Company',
    description: 'Private company with a single member, introduced under the Companies Act, 2013.',
  },
  GOI: {
    code: 'GOI',
    label: 'Central Government Company',
    description: 'Government of India enterprise (majority stake held by the Central Government).',
  },
  SGC: {
    code: 'SGC',
    label: 'State Government Company',
    description: 'Company owned or controlled primarily by a State Government.',
  },
  NPL: {
    code: 'NPL',
    label: 'Not-for-Profit License Company (Section 8)',
    description: 'Non-profit company licensed under Section 8 (formerly Section 25) for charitable objects.',
  },
  FLC: {
    code: 'FLC',
    label: 'Disputed / Needs Verification (FLC)',
    description:
      'Sources conflict on FLC: secondary Indian compliance guides describe it as "Financial Lease Company (Public)", while published corporate records (e.g. U63040DL1984FLC210663, American Express Foreign Exchange Services India Limited) and foreign-company docs associate FLC with foreign/public company classifications.',
    uncertainMeaning: true,
    note: 'Conflicting documentation: secondary guides cite "Financial Lease Company (Public)", whereas some corporate records and government references associate FLC with foreign/public company classifications (e.g. U63040DL1984FLC210663). Verify directly on the MCA portal.',
  },
  FTC: {
    code: 'FTC',
    label: 'Subsidiary of a Foreign Company (Private)',
    description: 'Private company incorporated in India as a subsidiary of a foreign company.',
  },
  ULL: {
    code: 'ULL',
    label: 'Public Unlimited Company',
    description: 'Public company whose members have unlimited liability.',
  },
  ULT: {
    code: 'ULT',
    label: 'Private Unlimited Company',
    description: 'Private company whose members have unlimited liability.',
  },
  GAP: {
    code: 'GAP',
    label: 'General Association — Public (Limited by Guarantee)',
    description: 'Public company limited by guarantee / general association.',
  },
  GAT: {
    code: 'GAT',
    label: 'General Association — Private (Limited by Guarantee)',
    description: 'Private company limited by guarantee / general association.',
  },
};

export function lookupCompanyType(code: string): CompanyTypeEntry | null {
  return Object.prototype.hasOwnProperty.call(COMPANY_TYPES, code)
    ? (COMPANY_TYPES[code] ?? null)
    : null;
}
