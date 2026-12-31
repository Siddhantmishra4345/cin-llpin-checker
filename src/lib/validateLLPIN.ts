import type {
  LlpinSegment,
  ValidationIssue,
  ValidationResult,
  ValidationStatus,
} from '../types/identifier';
import {
  isAsciiDigits,
  isAsciiUppercaseLetters,
  type NormalizedLine,
} from './normalize';

/**
 * Total character length of a standard LLPIN including the hyphen separator:
 * 3 ASCII uppercase letters + '-' + 4 ASCII digits = 8 characters (7 alphanumeric).
 */
export const LLPIN_TOTAL_LENGTH = 8;
export const LLPIN_PREFIX_LENGTH = 3;
export const LLPIN_SUFFIX_LENGTH = 4;

const UNICODE_DASH_REGEX = /[\u2010-\u2015\u2212]/;

function deriveStatus(issues: readonly ValidationIssue[]): ValidationStatus {
  if (issues.some((issue) => issue.severity === 'error')) {
    return 'invalid';
  }
  if (issues.some((issue) => issue.severity === 'warning')) {
    return 'uncertain';
  }
  return 'valid';
}

function buildPreIssues(normalized: NormalizedLine): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (normalized.nonAsciiChars.length > 0) {
    issues.push({
      code: 'NON_ASCII_CHARACTER',
      severity: 'error',
      field: 'input',
      message: `Contains non-ASCII character(s): ${normalized.nonAsciiChars.join(', ')}. Only standard ASCII letters, a hyphen (-), and digits are permitted.`,
    });
  }
  if (normalized.hasInternalWhitespace) {
    issues.push({
      code: 'INTERNAL_WHITESPACE',
      severity: 'error',
      field: 'input',
      message:
        'Contains internal whitespace. Spaces inside an identifier are not removed automatically.',
    });
  }
  return issues;
}

/**
 * Validates an Indian Limited Liability Partnership Identification Number (LLPIN)
 * in the standard `AAA-1234` format.
 *
 * LLPINs do NOT encode state of registration, incorporation year, listing status,
 * or industry code, so those fields remain `null` and are never fabricated.
 */
export function validateLLPIN(normalized: NormalizedLine): ValidationResult {
  const value = normalized.normalizedInput;
  const issues: ValidationIssue[] = buildPreIssues(normalized);
  const chars = Array.from(value);

  const result: ValidationResult = {
    lineNumber: normalized.lineNumber,
    rawInput: normalized.rawInput,
    normalizedInput: value,
    wasTrimmed: normalized.wasTrimmed,
    wasUppercased: normalized.wasUppercased,
    entityKind: 'llp',
    entityLabel: 'Limited Liability Partnership',
    status: 'invalid',
    listingStatus: null,
    industryCode: null,
    stateCode: null,
    stateName: null,
    stateNote: null,
    incorporationYear: null,
    companyTypeCode: 'LLP',
    companyTypeLabel: 'Limited Liability Partnership',
    registrationNumber: null,
    isDuplicate: false,
    firstSeenLine: null,
    issues,
    segments: [],
  };

  if (normalized.hasInternalWhitespace) {
    result.status = deriveStatus(issues);
    return result;
  }

  // Case 1: Contains an ASCII hyphen '-'
  const hyphenIndex = chars.indexOf('-');
  const lastHyphenIndex = chars.lastIndexOf('-');

  if (hyphenIndex !== -1) {
    if (hyphenIndex !== lastHyphenIndex) {
      issues.push({
        code: 'LLPIN_INVALID_SEPARATOR',
        severity: 'error',
        field: 'separator',
        message: 'Expected a single hyphen separator in format AAA-1234, but found multiple hyphens.',
      });
      result.status = deriveStatus(issues);
      return result;
    }

    const prefix = chars.slice(0, hyphenIndex).join('');
    const suffix = chars.slice(hyphenIndex + 1).join('');

    if (chars.length !== LLPIN_TOTAL_LENGTH) {
      issues.push({
        code: 'LLPIN_INVALID_LENGTH',
        severity: 'error',
        field: 'format',
        message: `Expected ${LLPIN_TOTAL_LENGTH} characters in format AAA-1234 (3 letters, hyphen, 4 digits), but received ${chars.length}.`,
      });
    }

    const segments: LlpinSegment[] = [];

    let prefixStatus: ValidationStatus = 'valid';
    let prefixDecoded = 'Sequential alphabetic series';
    if (Array.from(prefix).length !== LLPIN_PREFIX_LENGTH) {
      prefixStatus = 'invalid';
      prefixDecoded = `Expected 3 letters, got ${Array.from(prefix).length}`;
      issues.push({
        code: 'LLPIN_INVALID_PREFIX',
        severity: 'error',
        field: 'prefix',
        message: `LLPIN prefix before the hyphen must contain exactly 3 ASCII letters, but received "${prefix}" (${Array.from(prefix).length} character(s)).`,
      });
    } else if (!isAsciiUppercaseLetters(prefix)) {
      prefixStatus = 'invalid';
      prefixDecoded = 'Must contain only ASCII letters A–Z';
      issues.push({
        code: 'LLPIN_INVALID_PREFIX',
        severity: 'error',
        field: 'prefix',
        message: `LLPIN prefix before the hyphen must contain only ASCII letters (A–Z), but received "${prefix}".`,
      });
    }

    let suffixStatus: ValidationStatus = 'valid';
    let suffixDecoded = 'Sequential numeric serial';
    if (Array.from(suffix).length !== LLPIN_SUFFIX_LENGTH) {
      suffixStatus = 'invalid';
      suffixDecoded = `Expected 4 digits, got ${Array.from(suffix).length}`;
      issues.push({
        code: 'LLPIN_INVALID_SUFFIX',
        severity: 'error',
        field: 'suffix',
        message: `LLPIN suffix after the hyphen must contain exactly 4 ASCII digits, but received "${suffix}" (${Array.from(suffix).length} character(s)).`,
      });
    } else if (!isAsciiDigits(suffix)) {
      suffixStatus = 'invalid';
      suffixDecoded = 'Must contain only ASCII digits 0–9';
      issues.push({
        code: 'LLPIN_INVALID_SUFFIX',
        severity: 'error',
        field: 'suffix',
        message: `LLPIN suffix after the hyphen must contain only ASCII digits (0–9), but received "${suffix}".`,
      });
    }

    segments.push(
      {
        key: 'prefix',
        label: 'Alphabetic series',
        positions: '1–3',
        value: prefix,
        decoded: prefixDecoded,
        status: prefixStatus,
      },
      {
        key: 'separator',
        label: 'Separator',
        positions: '4',
        value: '-',
        decoded: 'Required ASCII hyphen (-)',
        status: 'valid',
      },
      {
        key: 'suffix',
        label: 'Numeric serial',
        positions: '5–8',
        value: suffix,
        decoded: suffixDecoded,
        status: suffixStatus,
      },
    );

    result.segments = segments;
    result.status = deriveStatus(issues);
    if (result.status === 'valid') {
      result.registrationNumber = suffix;
    } else {
      result.companyTypeLabel = 'Limited Liability Partnership';
    }
    return result;
  }

  // Case 2: No ASCII hyphen — check for Unicode dash lookalike (e.g. en-dash, em-dash)
  if (chars.length === LLPIN_TOTAL_LENGTH && UNICODE_DASH_REGEX.test(chars[3] ?? '')) {
    const prefix = chars.slice(0, 3).join('');
    const sep = chars[3] ?? '';
    const suffix = chars.slice(4, 8).join('');

    issues.push({
      code: 'LLPIN_NON_STANDARD_SEPARATOR',
      severity: 'error',
      field: 'separator',
      message: `Separator must be a standard ASCII hyphen (-), not "${sep}".`,
    });

    if (!isAsciiUppercaseLetters(prefix)) {
      issues.push({
        code: 'LLPIN_INVALID_PREFIX',
        severity: 'error',
        field: 'prefix',
        message: `LLPIN prefix must contain exactly 3 ASCII letters (A–Z), but received "${prefix}".`,
      });
    }
    if (!isAsciiDigits(suffix)) {
      issues.push({
        code: 'LLPIN_INVALID_SUFFIX',
        severity: 'error',
        field: 'suffix',
        message: `LLPIN suffix must contain exactly 4 ASCII digits (0–9), but received "${suffix}".`,
      });
    }

    result.segments = [
      {
        key: 'prefix',
        label: 'Alphabetic series',
        positions: '1–3',
        value: prefix,
        decoded: isAsciiUppercaseLetters(prefix)
          ? 'Sequential alphabetic series'
          : 'Must contain only ASCII letters A–Z',
        status: isAsciiUppercaseLetters(prefix) ? 'valid' : 'invalid',
      },
      {
        key: 'separator',
        label: 'Separator',
        positions: '4',
        value: sep,
        decoded: 'Must be ASCII hyphen (-)',
        status: 'invalid',
      },
      {
        key: 'suffix',
        label: 'Numeric serial',
        positions: '5–8',
        value: suffix,
        decoded: isAsciiDigits(suffix)
          ? 'Sequential numeric serial'
          : 'Must contain only ASCII digits 0–9',
        status: isAsciiDigits(suffix) ? 'valid' : 'invalid',
      },
    ];
    result.status = deriveStatus(issues);
    return result;
  }

  // Case 3: Missing hyphen entirely (e.g. AAA1234)
  if (chars.length === LLPIN_PREFIX_LENGTH + LLPIN_SUFFIX_LENGTH) {
    const prefix = chars.slice(0, 3).join('');
    const suffix = chars.slice(3, 7).join('');

    issues.push({
      code: 'LLPIN_MISSING_HYPHEN',
      severity: 'error',
      field: 'separator',
      message:
        'Missing hyphen between the 3-letter prefix and 4-digit serial number (expected format: AAA-1234).',
    });
    if (!isAsciiUppercaseLetters(prefix)) {
      issues.push({
        code: 'LLPIN_INVALID_PREFIX',
        severity: 'error',
        field: 'prefix',
        message: `LLPIN prefix must contain 3 ASCII letters (A–Z), but received "${prefix}".`,
      });
    }
    if (!isAsciiDigits(suffix)) {
      issues.push({
        code: 'LLPIN_INVALID_SUFFIX',
        severity: 'error',
        field: 'suffix',
        message: `LLPIN suffix must contain 4 ASCII digits (0–9), but received "${suffix}".`,
      });
    }

    result.status = deriveStatus(issues);
    return result;
  }

  // Fallback: wrong length without hyphen
  issues.push({
    code: 'LLPIN_INVALID_LENGTH',
    severity: 'error',
    field: 'format',
    message: `Expected ${LLPIN_TOTAL_LENGTH} characters in format AAA-1234 (3 letters, hyphen, 4 digits), but received ${chars.length}.`,
  });
  result.status = deriveStatus(issues);
  return result;
}
