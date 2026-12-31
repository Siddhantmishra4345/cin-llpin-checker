import type { ValidationIssue, ValidationStatus } from '../types/identifier';

export interface NormalizedLine {
  lineNumber: number;
  rawInput: string;
  trimmedInput: string;
  normalizedInput: string;
  isBlank: boolean;
  wasTrimmed: boolean;
  wasUppercased: boolean;
  nonAsciiChars: string[];
  hasInternalWhitespace: boolean;
}

const ZERO_WIDTH_LABELS: Readonly<Record<number, string>> = {
  0x00a0: 'non-breaking space',
  0x200b: 'zero-width space',
  0x200c: 'zero-width non-joiner',
  0x200d: 'zero-width joiner',
  0x2013: 'en dash',
  0x2014: 'em dash',
  0xfeff: 'byte order mark',
};

/**
 * Splits multiline text across Unix (\n), Windows (\r\n), and legacy Mac (\r) line endings.
 */
export function splitLines(input: string): string[] {
  if (input === '') {
    return [];
  }
  return input.split(/\r\n|\r|\n/);
}

/**
 * Converts only ASCII lowercase letters (a–z) to uppercase (A–Z).
 * Intentionally avoids Unicode case-folding so lookalike characters (e.g. Cyrillic
 * or Kelvin sign) are preserved and detected as invalid non-ASCII input.
 */
export function asciiToUpper(value: string): string {
  let result = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 97 && code <= 122) {
      result += String.fromCharCode(code - 32);
    } else {
      result += value.charAt(i);
    }
  }
  return result;
}

export function isAsciiUppercaseLetter(char: string): boolean {
  if (char.length !== 1) return false;
  const code = char.charCodeAt(0);
  return code >= 65 && code <= 90;
}

export function isAsciiUppercaseLetters(value: string): boolean {
  if (value.length === 0) return false;
  for (let i = 0; i < value.length; i += 1) {
    if (!isAsciiUppercaseLetter(value.charAt(i))) {
      return false;
    }
  }
  return true;
}

export function isAsciiDigits(value: string): boolean {
  if (value.length === 0) return false;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 48 || code > 57) {
      return false;
    }
  }
  return true;
}

export function isAsciiAlphanumeric(value: string): boolean {
  if (value.length === 0) return false;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    const isDigit = code >= 48 && code <= 57;
    const isUpper = code >= 65 && code <= 90;
    const isLower = code >= 97 && code <= 122;
    if (!isDigit && !isUpper && !isLower) {
      return false;
    }
  }
  return true;
}

/**
 * Returns formatted labels for distinct non-ASCII characters found in a string
 * (e.g. `U+0410 "А"` or `U+200B (zero-width space)`).
 */
export function findNonAsciiChars(value: string): string[] {
  const seen = new Set<number>();
  const labels: string[] = [];

  for (const ch of value) {
    const codePoint = ch.codePointAt(0);
    if (codePoint === undefined || codePoint <= 0x7f || seen.has(codePoint)) {
      continue;
    }
    seen.add(codePoint);
    const hex = `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`;
    const named = ZERO_WIDTH_LABELS[codePoint];
    labels.push(named ? `${hex} (${named})` : `${hex} "${ch}"`);
  }

  return labels;
}

/**
 * Normalizes a single line conservatively:
 * - trims leading and trailing whitespace only
 * - converts ASCII lowercase a–z to A–Z only
 * - preserves internal spaces, punctuation, and non-ASCII characters
 */
export function normalizeLine(rawInput: string, lineNumber: number): NormalizedLine {
  const trimmedInput = rawInput.trim();
  const isBlank = trimmedInput.length === 0;
  const normalizedInput = isBlank ? '' : asciiToUpper(trimmedInput);
  const wasTrimmed = !isBlank && trimmedInput !== rawInput;
  const wasUppercased = !isBlank && normalizedInput !== trimmedInput;
  const nonAsciiChars = isBlank ? [] : findNonAsciiChars(normalizedInput);
  const hasInternalWhitespace = !isBlank && /\s/.test(normalizedInput);

  return {
    lineNumber,
    rawInput,
    trimmedInput,
    normalizedInput,
    isBlank,
    wasTrimmed,
    wasUppercased,
    nonAsciiChars,
    hasInternalWhitespace,
  };
}

/**
 * Derives overall validation status from collected issues:
 * any error -> invalid; else any warning -> uncertain; else valid.
 */
export function deriveStatus(issues: readonly ValidationIssue[]): ValidationStatus {
  if (issues.some((issue) => issue.severity === 'error')) {
    return 'invalid';
  }
  if (issues.some((issue) => issue.severity === 'warning')) {
    return 'uncertain';
  }
  return 'valid';
}

/**
 * Builds shared input-integrity issues for non-ASCII characters and internal whitespace.
 */
export function buildInputIssues(
  normalized: NormalizedLine,
  allowedDescription: string,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (normalized.nonAsciiChars.length > 0) {
    issues.push({
      code: 'NON_ASCII_CHARACTER',
      severity: 'error',
      field: 'input',
      message: `Contains non-ASCII character(s): ${normalized.nonAsciiChars.join(', ')}. ${allowedDescription}`,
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
