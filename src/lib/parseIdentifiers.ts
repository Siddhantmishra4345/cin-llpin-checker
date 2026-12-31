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

const UNICODE_DASH_REGEX = /[\u2010-\u2015\u2212]/;
const LLPIN_NO_HYPHEN_SHAPE = /^[A-Z0-9]{7}$/;
const LLPIN_LIKE_NO_HYPHEN = /^[A-Z]{2,4}[0-9]{3,5}$/;
const FCRN_LIKE = /^F-?[0-9]{4,7}$/;

type IdentifierRoute = 'cin' | 'llpin' | 'unknown';

/**
 * Classifies a normalized line into CIN, LLPIN, or unsupported identifier.
 * Keeps routing deterministic and readable without masking malformed inputs.
 */
export function classifyIdentifier(normalized: NormalizedLine): IdentifierRoute {
  const value = normalized.normalizedInput;
  const charLength = Array.from(value).length;

  // Contains an ASCII hyphen or looks like an LLPIN with a Unicode dash at index 3.
  if (value.includes('-')) {
    // Only route hyphenated strings to LLPIN if they look reasonably close to LLPIN
    // (avoid routing sentences or HTML snippets like "<script>a-b</script>").
    if (/^[A-Za-z0-9-]+$/.test(value) || charLength <= 12) {
      return 'llpin';
    }
    return 'unknown';
  }

  if (charLength === 8 && UNICODE_DASH_REGEX.test(Array.from(value)[3] ?? '')) {
    return 'llpin';
  }

  // Exact 7-character string with no hyphen: could be LLPIN missing hyphen (e.g. AAA1234).
  if (charLength === 7 && LLPIN_NO_HYPHEN_SHAPE.test(value) && LLPIN_LIKE_NO_HYPHEN.test(value)) {
    return 'llpin';
  }

  // Foreign Company Registration Number (FCRN) like F01234 or F-01234 — unsupported.
  if (FCRN_LIKE.test(value)) {
    return 'unknown';
  }

  // Exact 21 characters (including strings with non-ASCII lookalikes or internal spaces
  // that look CIN-shaped) route to CIN validation for precise segment/character errors.
  if (charLength === 21) {
    return 'cin';
  }

  // Near-miss lengths without punctuation are likely mistyped CINs (e.g. 20 or 22 chars).
  const compactWithoutSpaces = value.replace(/\s+/g, '');
  if (
    charLength >= 18 &&
    charLength <= 24 &&
    (isAsciiAlphanumeric(compactWithoutSpaces) || normalized.nonAsciiChars.length > 0) &&
    !value.includes('<') &&
    !value.includes('>')
  ) {
    return 'cin';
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
 * value, ignores blank lines, and enforces MAX_IDENTIFIERS without truncating.
 */
export function parseIdentifiers(
  input: string,
  options?: { currentYear?: number; maxIdentifiers?: number },
): ParseOutcome {
  const currentYear = options?.currentYear ?? new Date().getFullYear();
  const maxIdentifiers = options?.maxIdentifiers ?? MAX_IDENTIFIERS;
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
    maxIdentifiers,
    totalNonEmptyLines,
  };
}
