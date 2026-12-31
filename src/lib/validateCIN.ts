import { lookupCompanyType } from '../data/companyTypes';
import { lookupStateCode } from '../data/stateCodes';
import type {
  CinSegment,
  ValidationIssue,
  ValidationResult,
  ValidationStatus,
} from '../types/identifier';
import {
  buildInputIssues,
  deriveStatus,
  isAsciiDigits,
  isAsciiUppercaseLetters,
  type NormalizedLine,
} from './normalize';

export const CIN_LENGTH = 21;

/**
 * Validates a 21-character Indian Corporate Identity Number (CIN) segment by segment:
 * - Position 1: Listing status (L or U)
 * - Positions 2–6: Industry classification (NIC) code (5 digits, leading zeros preserved)
 * - Positions 7–8: State / UT ROC code (2 letters)
 * - Positions 9–12: Year of incorporation (4 digits, not 0000 and not in the future)
 * - Positions 13–15: Company classification / ownership code (3 letters)
 * - Positions 16–21: ROC registration number (6 digits, leading zeros preserved)
 */
export function validateCIN(
  normalized: NormalizedLine,
  currentYear: number = new Date().getFullYear(),
): ValidationResult {
  const value = normalized.normalizedInput;
  const issues: ValidationIssue[] = buildInputIssues(
    normalized,
    'Only standard ASCII letters and digits are permitted.',
  );

  const baseResult: ValidationResult = {
    lineNumber: normalized.lineNumber,
    rawInput: normalized.rawInput,
    normalizedInput: value,
    wasTrimmed: normalized.wasTrimmed,
    wasUppercased: normalized.wasUppercased,
    entityKind: 'company',
    entityLabel: 'Company',
    status: 'invalid',
    listingStatus: null,
    industryCode: null,
    stateCode: null,
    stateName: null,
    stateNote: null,
    incorporationYear: null,
    companyTypeCode: null,
    companyTypeLabel: null,
    registrationNumber: null,
    isDuplicate: false,
    firstSeenLine: null,
    issues,
    segments: [],
  };

  // Avoid misleading cascading segment errors when length is wrong.
  // Use Array.from(value).length so surrogate pairs count as single characters.
  const charLength = Array.from(value).length;
  if (charLength !== CIN_LENGTH) {
    issues.push({
      code: 'CIN_INVALID_LENGTH',
      severity: 'error',
      field: 'format',
      message: `Expected ${CIN_LENGTH} characters for a CIN, but received ${charLength}.`,
    });
    baseResult.status = deriveStatus(issues);
    return baseResult;
  }

  // If internal whitespace exists in a 21-char string, segment offsets are shifted.
  if (normalized.hasInternalWhitespace) {
    baseResult.status = deriveStatus(issues);
    return baseResult;
  }

  // Avoid cascading offset errors when a 21-char CIN contains unexpected punctuation.
  const unexpectedPunctuation = Array.from(new Set(value.match(/[-_./:,;\\]/g) ?? []));
  if (unexpectedPunctuation.length > 0) {
    issues.push({
      code: 'CIN_UNEXPECTED_PUNCTUATION',
      severity: 'error',
      field: 'format',
      message: `CINs must contain only ASCII letters and digits with no punctuation (found: ${unexpectedPunctuation.map((ch) => `"${ch}"`).join(', ')}). Remove punctuation only after verifying the original identifier.`,
    });
    baseResult.status = deriveStatus(issues);
    return baseResult;
  }

  // Slice using code points so non-ASCII surrogate characters never shift positions silently.
  const chars = Array.from(value);
  const listingChar = chars.slice(0, 1).join('');
  const industryRaw = chars.slice(1, 6).join('');
  const stateRaw = chars.slice(6, 8).join('');
  const yearRaw = chars.slice(8, 12).join('');
  const typeRaw = chars.slice(12, 15).join('');
  const regRaw = chars.slice(15, 21).join('');

  const segments: CinSegment[] = [];

  // 1. Listing status (position 1)
  let listingDecoded = 'Invalid listing status';
  let listingStatusSeg: ValidationStatus = 'invalid';
  if (listingChar === 'L') {
    baseResult.listingStatus = 'Listed';
    listingDecoded = 'Listed on a recognized stock exchange';
    listingStatusSeg = 'valid';
  } else if (listingChar === 'U') {
    baseResult.listingStatus = 'Unlisted';
    listingDecoded = 'Unlisted company';
    listingStatusSeg = 'valid';
  } else {
    issues.push({
      code: 'CIN_INVALID_LISTING_STATUS',
      severity: 'error',
      field: 'listingStatus',
      message: `Listing status must be L or U, but received "${listingChar}".`,
    });
  }
  segments.push({
    key: 'listingStatus',
    label: 'Listing status',
    positions: '1',
    value: listingChar,
    decoded: listingDecoded,
    status: listingStatusSeg,
  });

  // 2. Industry / NIC code (positions 2–6) — preserved as string for leading zeros
  let industryDecoded = 'Must be 5 ASCII digits';
  let industryStatusSeg: ValidationStatus = 'invalid';
  if (isAsciiDigits(industryRaw)) {
    baseResult.industryCode = industryRaw;
    industryDecoded = `NIC activity code ${industryRaw} (format valid; active status not verified)`;
    industryStatusSeg = 'valid';
  } else {
    issues.push({
      code: 'CIN_INVALID_INDUSTRY_CODE',
      severity: 'error',
      field: 'industryCode',
      message: `Industry code (positions 2–6) must contain five ASCII digits, but received "${industryRaw}".`,
    });
  }
  segments.push({
    key: 'industryCode',
    label: 'Industry (NIC) code',
    positions: '2–6',
    value: industryRaw,
    decoded: industryDecoded,
    status: industryStatusSeg,
  });

  // 3. State / UT code (positions 7–8)
  let stateDecoded = 'Invalid state code format';
  let stateStatusSeg: ValidationStatus = 'invalid';
  if (!isAsciiUppercaseLetters(stateRaw)) {
    issues.push({
      code: 'CIN_INVALID_STATE_FORMAT',
      severity: 'error',
      field: 'stateCode',
      message: `State code (positions 7–8) must contain two ASCII letters, but received "${stateRaw}".`,
    });
  } else {
    baseResult.stateCode = stateRaw;
    const stateEntry = lookupStateCode(stateRaw);
    if (!stateEntry) {
      stateDecoded = 'Unrecognized or unsupported state code';
      stateStatusSeg = 'uncertain';
      issues.push({
        code: 'CIN_UNKNOWN_STATE_CODE',
        severity: 'warning',
        field: 'stateCode',
        message: `Unrecognized or unsupported state code: ${stateRaw}. Verify directly on the MCA portal.`,
      });
    } else {
      baseResult.stateName = stateEntry.name;
      baseResult.stateNote = stateEntry.note ?? null;
      if (stateEntry.status === 'uncorroborated') {
        stateDecoded = `${stateEntry.name} (uncorroborated code)`;
        stateStatusSeg = 'uncertain';
        issues.push({
          code: 'CIN_UNCORROBORATED_STATE_CODE',
          severity: 'warning',
          field: 'stateCode',
          message: `${stateRaw} is a general/legacy abbreviation for ${stateEntry.name}, not independently corroborated as an MCA CIN code.${stateEntry.note ? ` ${stateEntry.note}` : ''} Verify directly on the MCA portal.`,
        });
      } else if (stateEntry.status === 'historical') {
        stateDecoded = `${stateEntry.name} (historical code)`;
        stateStatusSeg = 'valid';
        issues.push({
          code: 'CIN_HISTORICAL_STATE_CODE',
          severity: 'info',
          field: 'stateCode',
          message: `${stateRaw} is a historical/legacy code for ${stateEntry.name}.${stateEntry.note ? ` ${stateEntry.note}` : ''}`,
        });
      } else if (stateEntry.status === 'alternate') {
        stateDecoded = `${stateEntry.name} (alternate code)`;
        stateStatusSeg = 'valid';
        issues.push({
          code: 'CIN_ALTERNATE_STATE_CODE',
          severity: 'info',
          field: 'stateCode',
          message: `${stateRaw} is an alternate/transition code for ${stateEntry.name}.${stateEntry.note ? ` ${stateEntry.note}` : ''}`,
        });
      } else {
        stateDecoded = stateEntry.name;
        stateStatusSeg = 'valid';
      }
    }
  }
  segments.push({
    key: 'stateCode',
    label: 'State / UT code',
    positions: '7–8',
    value: stateRaw,
    decoded: stateDecoded,
    status: stateStatusSeg,
  });

  // 4. Incorporation year (positions 9–12) — no arbitrary minimum year enforced
  let yearDecoded = 'Must be 4 ASCII digits';
  let yearStatusSeg: ValidationStatus = 'invalid';
  if (!isAsciiDigits(yearRaw)) {
    issues.push({
      code: 'CIN_INVALID_YEAR_FORMAT',
      severity: 'error',
      field: 'incorporationYear',
      message: `Incorporation year (positions 9–12) must contain four ASCII digits, but received "${yearRaw}".`,
    });
  } else {
    const yearNum = Number.parseInt(yearRaw, 10);
    if (yearNum === 0) {
      issues.push({
        code: 'CIN_INVALID_YEAR_VALUE',
        severity: 'error',
        field: 'incorporationYear',
        message: 'Incorporation year cannot be 0000.',
      });
      yearDecoded = 'Invalid year (0000)';
    } else if (yearNum > currentYear) {
      baseResult.incorporationYear = yearRaw;
      yearDecoded = `Future year (${yearRaw} > ${currentYear})`;
      issues.push({
        code: 'CIN_FUTURE_YEAR',
        severity: 'error',
        field: 'incorporationYear',
        message: `Incorporation year ${yearRaw} cannot be in the future (current year: ${currentYear}).`,
      });
    } else {
      baseResult.incorporationYear = yearRaw;
      yearDecoded = `Incorporated in ${yearRaw}`;
      yearStatusSeg = 'valid';
    }
  }
  segments.push({
    key: 'incorporationYear',
    label: 'Incorporation year',
    positions: '9–12',
    value: yearRaw,
    decoded: yearDecoded,
    status: yearStatusSeg,
  });

  // 5. Company classification / ownership code (positions 13–15)
  let typeDecoded = 'Must be 3 ASCII letters';
  let typeStatusSeg: ValidationStatus = 'invalid';
  if (!isAsciiUppercaseLetters(typeRaw)) {
    issues.push({
      code: 'CIN_INVALID_COMPANY_TYPE_FORMAT',
      severity: 'error',
      field: 'companyType',
      message: `Company type code (positions 13–15) must contain three ASCII letters, but received "${typeRaw}".`,
    });
  } else {
    baseResult.companyTypeCode = typeRaw;
    const typeEntry = lookupCompanyType(typeRaw);
    if (!typeEntry) {
      typeDecoded = 'Unsupported or unrecognized company type code';
      typeStatusSeg = 'uncertain';
      issues.push({
        code: 'CIN_UNKNOWN_COMPANY_TYPE',
        severity: 'warning',
        field: 'companyType',
        message: `Company type code "${typeRaw}" is unsupported or unrecognized. Verify directly on the MCA portal.`,
      });
    } else {
      baseResult.companyTypeLabel = typeEntry.label;
      typeDecoded = typeEntry.label;
      if (typeEntry.uncertainMeaning) {
        typeStatusSeg = 'uncertain';
        issues.push({
          code: 'CIN_DISPUTED_COMPANY_TYPE',
          severity: 'warning',
          field: 'companyType',
          message: typeEntry.note ?? `Classification meaning for "${typeRaw}" is disputed across sources. Verify directly on the MCA portal.`,
        });
      } else {
        typeStatusSeg = 'valid';
      }
    }
  }
  segments.push({
    key: 'companyType',
    label: 'Company type code',
    positions: '13–15',
    value: typeRaw,
    decoded: typeDecoded,
    status: typeStatusSeg,
  });

  // 6. ROC registration number (positions 16–21) — preserved as string for leading zeros
  let regDecoded = 'Must be 6 ASCII digits';
  let regStatusSeg: ValidationStatus = 'invalid';
  if (isAsciiDigits(regRaw)) {
    baseResult.registrationNumber = regRaw;
    regDecoded = `ROC sequence number ${regRaw}`;
    regStatusSeg = 'valid';
  } else {
    issues.push({
      code: 'CIN_INVALID_REGISTRATION_NUMBER',
      severity: 'error',
      field: 'registrationNumber',
      message: `Registration number (positions 16–21) must contain six ASCII digits, but received "${regRaw}".`,
    });
  }
  segments.push({
    key: 'registrationNumber',
    label: 'Registration number',
    positions: '16–21',
    value: regRaw,
    decoded: regDecoded,
    status: regStatusSeg,
  });

  baseResult.segments = segments;
  baseResult.status = deriveStatus(issues);
  return baseResult;
}
