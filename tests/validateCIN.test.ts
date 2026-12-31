import { describe, expect, it } from 'vitest';
import { lookupCompanyType } from '../src/data/companyTypes';
import { lookupStateCode } from '../src/data/stateCodes';
import { normalizeLine } from '../src/lib/normalize';
import { validateCIN } from '../src/lib/validateCIN';

const REF_YEAR = 2026;

function check(raw: string, year = REF_YEAR) {
  return validateCIN(normalizeLine(raw, 1), year);
}

describe('validateCIN — independently researched real corporate records', () => {
  it('validates Reliance Industries (listed, PLC, MH, 1973, leading zero in reg no)', () => {
    const res = check('L17110MH1973PLC019786');
    expect(res.status).toBe('valid');
    expect(res.entityKind).toBe('company');
    expect(res.listingStatus).toBe('Listed');
    expect(res.industryCode).toBe('17110');
    expect(res.stateCode).toBe('MH');
    expect(res.stateName).toBe('Maharashtra');
    expect(res.incorporationYear).toBe('1973');
    expect(res.companyTypeCode).toBe('PLC');
    expect(res.companyTypeLabel).toBe('Public Limited Company');
    expect(res.registrationNumber).toBe('019786');
    expect(res.segments).toHaveLength(6);
  });

  it('validates Bombay Dyeing (19th century year 1879 and leading zeros in reg no)', () => {
    const res = check('L17120MH1879PLC000037');
    expect(res.status).toBe('valid');
    expect(res.incorporationYear).toBe('1879');
    expect(res.registrationNumber).toBe('000037');
  });

  it('validates Google India (unlisted, PTC, KA, 2003)', () => {
    const res = check('U72900KA2003PTC033028');
    expect(res.status).toBe('valid');
    expect(res.listingStatus).toBe('Unlisted');
    expect(res.stateName).toBe('Karnataka');
    expect(res.companyTypeCode).toBe('PTC');
    expect(res.companyTypeLabel).toBe('Private Limited Company');
  });

  it('validates ONGC and NTPC (Central Government GOI enterprises)', () => {
    const ongc = check('L74899DL1993GOI054155');
    expect(ongc.status).toBe('valid');
    expect(ongc.companyTypeCode).toBe('GOI');
    expect(ongc.companyTypeLabel).toBe('Central Government Company');
    expect(ongc.stateName).toBe('Delhi');

    const ntpc = check('L40101DL1975GOI007966');
    expect(ntpc.status).toBe('valid');
    expect(ntpc.registrationNumber).toBe('007966');
  });

  it('validates State Government companies (SGC) across current and historical state codes', () => {
    const gujarat = check('U40100GJ1993SGC019988');
    expect(gujarat.status).toBe('valid');
    expect(gujarat.companyTypeCode).toBe('SGC');
    expect(gujarat.stateName).toBe('Gujarat');

    // Uttarakhand Power Corporation Limited (corroborated UR code)
    const upcl = check('U40109UR2001SGC025867');
    expect(upcl.status).toBe('valid');
    expect(upcl.stateName).toBe('Uttarakhand');

    // Chhattisgarh State Power Transmission Company Limited (corroborated CT code)
    const csptcl = check('U40108CT2003SGC015820');
    expect(csptcl.status).toBe('valid');
    expect(csptcl.stateName).toBe('Chhattisgarh');

    // Telangana Power Finance Corporation Limited (corroborated TG code)
    const tpfc = check('U65923TG2014SGC095085');
    expect(tpfc.status).toBe('valid');
    expect(tpfc.stateName).toBe('Telangana');

    // Odisha Power Transmission Corporation Limited (historical OR code)
    const optcl = check('U40102OR2004SGC007553');
    expect(optcl.status).toBe('valid');
    expect(optcl.stateName).toBe('Odisha');
    expect(optcl.issues.some((i) => i.code === 'CIN_HISTORICAL_STATE_CODE')).toBe(true);
  });

  it('validates Rainmatter Foundation (Section 8 NPL company)', () => {
    const res = check('U72900KA2016NPL093525');
    expect(res.status).toBe('valid');
    expect(res.companyTypeCode).toBe('NPL');
    expect(res.companyTypeLabel).toContain('Section 8');
  });

  it('preserves leading zero in 5-digit industry (NIC) code', () => {
    const res = check('U01100MH2020OPC012345');
    expect(res.status).toBe('valid');
    expect(res.industryCode).toBe('01100');
    expect(res.companyTypeCode).toBe('OPC');
    expect(res.companyTypeLabel).toBe('One Person Company');
  });

  it('supports corroborated company type codes, flags disputed FLC, and protects prototype keys', () => {
    const corroboratedCodes = [
      'PTC',
      'PLC',
      'OPC',
      'GOI',
      'SGC',
      'NPL',
      'FTC',
      'ULL',
      'ULT',
      'GAP',
      'GAT',
    ];
    for (const code of corroboratedCodes) {
      const res = check(`U74999MH2020${code}123456`);
      expect(res.status).toBe('valid');
      expect(res.companyTypeCode).toBe(code);
    }

    // FLC has conflicting secondary vs corporate-record interpretations
    const flc = check('U63040DL1984FLC210663');
    expect(flc.status).toBe('uncertain');
    expect(flc.companyTypeCode).toBe('FLC');
    expect(flc.issues.some((i) => i.code === 'CIN_DISPUTED_COMPANY_TYPE')).toBe(true);

    expect(lookupCompanyType('toString')).toBeNull();
    expect(lookupStateCode('constructor')).toBeNull();
  });

  it('distinguishes corroborated historical codes from uncorroborated general abbreviations', () => {
    const dd = check('U74999DD2010PTC001234');
    expect(dd.status).toBe('valid');
    expect(dd.stateName).toBe('Daman and Diu');
    expect(dd.issues.some((i) => i.code === 'CIN_HISTORICAL_STATE_CODE')).toBe(true);

    const dn = check('U74999DN2010PTC001234');
    expect(dn.status).toBe('valid');
    expect(dn.stateName).toBe('Dadra and Nagar Haveli');

    const ts = check('U62090TS2024PTC181435');
    expect(ts.status).toBe('valid');
    expect(ts.stateName).toBe('Telangana');
    expect(ts.issues).toHaveLength(0);

    // Additional corroborated state/UT records from final audit
    expect(check('U40101ML2009SGC008374').stateName).toBe('Meghalaya');
    expect(check('U15134MZ1989SGC003379').stateName).toBe('Mizoram');
    expect(check('U75112NL1970SGC001312').stateName).toBe('Nagaland');
    expect(check('U40101MN2013SGC008343').stateName).toBe('Manipur');
    expect(check('U23201TR1990SGC003451').stateName).toBe('Tripura');
    expect(check('U14107AR1991SGC003531').stateName).toBe('Arunachal Pradesh');
    expect(check('U52322PB2004PTC027232').stateName).toBe('Punjab');
    expect(check('U40109PY1993SGC000876').stateName).toBe('Puducherry');

    // Uncorroborated general/legacy abbreviations must surface as Needs review (uncertain)
    for (const [code, expectedName] of [
      ['CG', 'Chhattisgarh'],
      ['OD', 'Odisha'],
      ['UA', 'Uttarakhand'],
      ['UK', 'Uttarakhand'],
      ['UT', 'Uttarakhand'],
    ] as const) {
      const res = check(`U72900${code}2022PTC001234`);
      expect(res.status).toBe('uncertain');
      expect(res.stateName).toBe(expectedName);
      expect(res.issues.some((i) => i.code === 'CIN_UNCORROBORATED_STATE_CODE')).toBe(true);
    }

    const la = check('U72900LA2022PTC001234');
    expect(la.status).toBe('valid');
    expect(la.stateName).toBe('Ladakh');
  });
});

describe('validateCIN — negative and tricky cases', () => {
  it('rejects wrong length without cascading segment errors', () => {
    const short = check('L17110MH1973PLC01978');
    expect(short.status).toBe('invalid');
    expect(short.issues).toHaveLength(1);
    expect(short.issues[0]?.code).toBe('CIN_INVALID_LENGTH');
    expect(short.issues[0]?.message).toContain('Expected 21');
    expect(short.issues[0]?.message).toContain('received 20');

    const long = check('L17110MH1973PLC0197860');
    expect(long.status).toBe('invalid');
    expect(long.issues).toHaveLength(1);
    expect(long.issues[0]?.message).toContain('received 22');
  });

  it('reports invalid listing status', () => {
    const res = check('X17110MH1973PLC019786');
    expect(res.status).toBe('invalid');
    expect(res.issues.some((i) => i.code === 'CIN_INVALID_LISTING_STATUS')).toBe(true);
  });

  it('reports non-numeric industry code', () => {
    const res = check('L17A10MH1973PLC019786');
    expect(res.status).toBe('invalid');
    expect(res.issues.some((i) => i.code === 'CIN_INVALID_INDUSTRY_CODE')).toBe(true);
  });

  it('classifies unknown state code as uncertain rather than malformed', () => {
    const res = check('L17110ZZ1973PLC019786');
    expect(res.status).toBe('uncertain');
    expect(res.issues.some((i) => i.code === 'CIN_UNKNOWN_STATE_CODE')).toBe(true);
    expect(res.issues[0]?.message).toContain('ZZ');
  });

  it('classifies unsupported company type code as uncertain rather than malformed', () => {
    const res = check('L17110MH1973XYZ019786');
    expect(res.status).toBe('uncertain');
    expect(res.issues.some((i) => i.code === 'CIN_UNKNOWN_COMPANY_TYPE')).toBe(true);
    expect(res.issues[0]?.message).toContain('XYZ');
  });

  it('reports non-numeric, zero, and future incorporation years', () => {
    expect(check('L17110MH19A3PLC019786').issues.some((i) => i.code === 'CIN_INVALID_YEAR_FORMAT')).toBe(true);
    expect(check('L17110MH0000PLC019786').issues.some((i) => i.code === 'CIN_INVALID_YEAR_VALUE')).toBe(true);
    const future = check('L17110MH2027PLC019786', 2026);
    expect(future.status).toBe('invalid');
    expect(future.issues.some((i) => i.code === 'CIN_FUTURE_YEAR')).toBe(true);
    // Current year itself must be valid
    expect(check('L17110MH2026PLC019786', 2026).status).toBe('valid');
  });

  it('reports non-numeric registration number', () => {
    const res = check('L17110MH1973PLC01978A');
    expect(res.status).toBe('invalid');
    expect(res.issues.some((i) => i.code === 'CIN_INVALID_REGISTRATION_NUMBER')).toBe(true);
  });

  it('collects multiple independent errors in a single pass', () => {
    const res = check('X17A10ZZ2099XYZ01978B', 2026);
    expect(res.status).toBe('invalid');
    const codes = res.issues.map((i) => i.code);
    expect(codes).toContain('CIN_INVALID_LISTING_STATUS');
    expect(codes).toContain('CIN_INVALID_INDUSTRY_CODE');
    expect(codes).toContain('CIN_UNKNOWN_STATE_CODE');
    expect(codes).toContain('CIN_FUTURE_YEAR');
    expect(codes).toContain('CIN_UNKNOWN_COMPANY_TYPE');
    expect(codes).toContain('CIN_INVALID_REGISTRATION_NUMBER');
  });

  it('rejects Unicode lookalike characters (e.g. Cyrillic М)', () => {
    // Replace ASCII 'M' (U+004D) with Cyrillic 'М' (U+041C)
    const res = check('L17110\u041CH1973PLC019786');
    expect(res.status).toBe('invalid');
    expect(res.issues.some((i) => i.code === 'NON_ASCII_CHARACTER')).toBe(true);
    expect(res.issues.some((i) => i.code === 'CIN_INVALID_STATE_FORMAT')).toBe(true);
  });

  it('rejects internal spaces instead of stripping them', () => {
    const res = check('L17110 MH1973PLC01978');
    expect(res.status).toBe('invalid');
    expect(res.issues.some((i) => i.code === 'INTERNAL_WHITESPACE')).toBe(true);
  });
});
