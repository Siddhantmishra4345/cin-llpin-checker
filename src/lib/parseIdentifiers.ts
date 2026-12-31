import type {
  ParseOutcome,
  ParseSummary,
  ValidationIssue,
  ValidationResult,
} from '../types/identifier';
import {
  isAsciiAlphanumeric,
  normalizeLine,
  splitLines,
  type NormalizedLine,
} from './normalize';
import { validateCIN } from './validateCIN';
import { validateLLPIN } from './validateLLPIN';

/**
 * Maximum number of non-blank identifiers accepted in a single validation run.
 * Comfortably supports batches of 1,000+ identifiers locally while keeping browser
 * rendering responsive. Oversized input is never silently truncated.
 */
export const MAX_IDENTIFIERS = 5000;

/**
 * Maximum total character length accepted across the entire pasted input.
 * 5,000 standard 21-character CINs plus newlines total ~110,000 characters, so
 * 250,000 leaves generous headroom while blocking multi-megabyte pastes or giant
 * single lines from stalling the browser. Never silently truncated.
 */
export const MAX_INPUT_CHARS = 250_000;

const UNICODE_DASH_REGEX = /[\u2010-\u2015\u2212]/;
const LLPIN_ALT_SEPARATOR_REGEX = /^[A-Z]{3}[_/.\u2010-\u2015\u2212][0-9]{4}$/;
const LLPIN_NO_HYPHEN_SHAPE = /^[A-Z0-9]{7}$/;
const LLPIN_LIKE_NO_HYPHEN = /^[A-Z]{2,4}[0-9]{3,5}$/;
const FCRN_LIKE = /^F-?[0-9]{4,7}$/;
const CIN_PUNCTUATION_REGEX = /[-_./:,;\\]/g;
const CIN_LIKE_PREFIX_REGEX = /^[LU][0-9]{3,5}|^[A-Z][0-9]{4,5}[A-Z]{2}/;

type IdentifierRoute = 'cin' | 'llpin' | 'unknown';

/**
 * Classifies a normalized line into CIN, LLPIN, or unsupported identifier.
 * Keeps routing deterministic and readable without masking malformed inputs or
 * misclassifying arbitrary text, URLs, HTML, or spreadsheet formulas as CINs.
 */
export function classifyIdentifier(normalized: NormalizedLine): IdentifierRoute {
  const value = normalized.normalizedInput;
  const charLength = Array.from(value).length;
  const compactWithoutSpaces = value.replace(/\s+/g, '');

  // Foreign Company Registration Number (FCRN) like F01234 or F-01234 — unsupported.
  // Check before hyphenated LLPIN routing so F-01234 gets the specific FCRN hint.
  if (FCRN_LIKE.test(value)) {
    return 'unknown';
  }

  // Near-CIN length strings (18–24 chars) without markup/URL/formula characters.
  if (
    charLength >= 18 &&
    charLength <= 24 &&
    !value.includes('<') &&
    !value.includes('>') &&
    !value.includes('://') &&
    !value.includes('//') &&
    !/^[=+@]/.test(value)
  ) {
    const punctuationMatches = value.match(CIN_PUNCTUATION_REGEX) ?? [];
    if (punctuationMatches.length === 0) {
      if (isAsciiAlphanumeric(compactWithoutSpaces) || normalized.nonAsciiChars.length > 0) {
        return 'cin';
      }
    } else if (punctuationMatches.length <= 2) {
      const stripped = compactWithoutSpaces.replace(CIN_PUNCTUATION_REGEX, '');
      if (
        (isAsciiAlphanumeric(stripped) || normalized.nonAsciiChars.length > 0) &&
        CIN_LIKE_PREFIX_REGEX.test(stripped)
      ) {
        return 'cin';
      }
    }
  }

  // LLPIN-shaped with a non-hyphen separator (e.g. AAA–1234, AAA_1234, AAA/1234).
  if (
    charLength === 8 &&
    (UNICODE_DASH_REGEX.test(Array.from(value)[3] ?? '') || LLPIN_ALT_SEPARATOR_REGEX.test(value))
  ) {
    return 'llpin';
  }

  // Contains an ASCII hyphen: route LLPIN-like candidates only (avoid routing
  // tiny negative numbers like "-10", dates like "2026-01-01", or HTML snippets).
  if (value.includes('-')) {
    const looksLikeDate = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const hasLetter = /[A-Z]/.test(value);
    const isSimpleChars = /^[A-Z0-9\s-]+$/.test(value);
    if (!looksLikeDate && isSimpleChars && charLength >= 6 && charLength <= 12 && (hasLetter || charLength >= 7)) {
      return 'llpin';
    }
    return 'unknown';
  }

  // Exact 7-character string with no hyphen: could be LLPIN missing hyphen (e.g. AAA1234).
  if (charLength === 7 && LLPIN_NO_HYPHEN_SHAPE.test(value) && LLPIN_LIKE_NO_HYPHEN.test(value)) {
    return 'llpin';
  }

  return 'unknown';
}

function buildUnknownResult(normalized: NormalizedLine): ValidationResult {
  const value = normalized.normalizedInput;
  const issues: ValidationIssue[] = [];

  if (normalized.nonAsciiChars.length > 0) {
    issues.push({
      code: 'NON_ASCII_CHARACTER',
      severity: 'error',
      field: 'input',
      message: `Contains non-ASCII character(s): ${normalized.nonAsciiChars.join(', ')}.`,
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

  if (FCRN_LIKE.test(value)) {
    issues.push({
      code: 'UNSUPPORTED_FORMAT_HINT',
      severity: 'error',
      field: 'format',
      message:
        'Appears to be a Foreign Company Registration Number (FCRN) or foreign identifier, which is not supported. Enter a 21-character CIN or an LLPIN (AAA-1234).',
    });
  } else {
    issues.push({
      code: 'UNSUPPORTED_IDENTIFIER',
      severity: 'error',
      field: 'format',
      message:
        'Does not match a supported CIN (21 characters) or LLPIN (AAA-1234, 8 characters including hyphen) format.',
    });
  }

  return {
    lineNumber: normalized.lineNumber,
    rawInput: normalized.rawInput,
    normalizedInput: value,
    wasTrimmed: normalized.wasTrimmed,
    wasUppercased: normalized.wasUppercased,
    entityKind: 'unknown',
    entityLabel: 'Unsupported',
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
}

/**
 * Counts non-blank lines quickly for live input feedback without running full validation.
 */
export function countNonEmptyLines(input: string): number {
  if (input.length === 0 || input.length > MAX_INPUT_CHARS) {
    return 0;
  }
  const lines = splitLines(input);
  let count = 0;
  for (let i = 0; i < lines.length; i += 1) {
    if ((lines[i] ?? '').trim().length > 0) {
      count += 1;
    }
  }
  return count;
}

/**
 * Parses and validates a multiline batch of CINs and LLPINs in input order.
 * Preserves original line numbers, tracks duplicates consistently by normalized
 * value, ignores blank lines, and enforces both MAX_INPUT_CHARS and
 * MAX_IDENTIFIERS without truncating.
 */
export function parseIdentifiers(
  input: string,
  options?: { currentYear?: number; maxIdentifiers?: number; maxInputChars?: number },
): ParseOutcome {
  const currentYear = options?.currentYear ?? new Date().getFullYear();
  const maxIdentifiers = options?.maxIdentifiers ?? MAX_IDENTIFIERS;
  const maxInputChars = options?.maxInputChars ?? MAX_INPUT_CHARS;
  const inputLength = input.length;

  // Reject excessively large payloads before splitting or scanning lines.
  if (inputLength > maxInputChars) {
    return {
      results: [],
      summary: {
        total: 0,
        valid: 0,
        uncertain: 0,
        invalid: 0,
        duplicates: 0,
        companies: 0,
        llps: 0,
        unknown: 0,
        blankLinesIgnored: 0,
      },
      limitExceeded: false,
      charLimitExceeded: true,
      inputLength,
      maxInputChars,
      maxIdentifiers,
      totalNonEmptyLines: 0,
    };
  }

  const rawLines = splitLines(input);

  const nonEmptyNormalized: NormalizedLine[] = [];
  let blankLinesIgnored = 0;

  for (let i = 0; i < rawLines.length; i += 1) {
    const normalized = normalizeLine(rawLines[i] ?? '', i + 1);
    if (normalized.isBlank) {
      blankLinesIgnored += 1;
    } else {
      nonEmptyNormalized.push(normalized);
    }
  }

  const totalNonEmptyLines = nonEmptyNormalized.length;

  if (totalNonEmptyLines > maxIdentifiers) {
    return {
      results: [],
      summary: {
        total: 0,
        valid: 0,
        uncertain: 0,
        invalid: 0,
        duplicates: 0,
        companies: 0,
        llps: 0,
        unknown: 0,
        blankLinesIgnored,
      },
      limitExceeded: true,
      charLimitExceeded: false,
      inputLength,
      maxInputChars,
      maxIdentifiers,
      totalNonEmptyLines,
    };
  }

  const results: ValidationResult[] = [];
  const firstSeen = new Map<string, number>();
  const summary: ParseSummary = {
    total: 0,
    valid: 0,
    uncertain: 0,
    invalid: 0,
    duplicates: 0,
    companies: 0,
    llps: 0,
    unknown: 0,
    blankLinesIgnored,
  };

  for (let i = 0; i < nonEmptyNormalized.length; i += 1) {
    const normalized = nonEmptyNormalized[i];
    if (!normalized) continue;

    const route = classifyIdentifier(normalized);
    let result: ValidationResult;
    if (route === 'cin') {
      result = validateCIN(normalized, currentYear);
    } else if (route === 'llpin') {
      result = validateLLPIN(normalized);
    } else {
      result = buildUnknownResult(normalized);
    }

    const existingLine = firstSeen.get(normalized.normalizedInput);
    if (existingLine !== undefined) {
      result.isDuplicate = true;
      result.firstSeenLine = existingLine;
      result.issues.push({
        code: 'DUPLICATE_IDENTIFIER',
        severity: 'info',
        field: 'duplicate',
        message: `Duplicate of line ${existingLine}.`,
      });
      summary.duplicates += 1;
    } else {
      firstSeen.set(normalized.normalizedInput, normalized.lineNumber);
    }

    summary.total += 1;
    summary[result.status] += 1;
    if (result.entityKind === 'company') {
      summary.companies += 1;
    } else if (result.entityKind === 'llp') {
      summary.llps += 1;
    } else {
      summary.unknown += 1;
    }

    results.push(result);
  }

  return {
    results,
    summary,
    limitExceeded: false,
    charLimitExceeded: false,
    inputLength,
    maxInputChars,
    maxIdentifiers,
    totalNonEmptyLines,
  };
}
