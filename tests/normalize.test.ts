import { describe, expect, it } from 'vitest';
import {
  asciiToUpper,
  findNonAsciiChars,
  isAsciiDigits,
  isAsciiUppercaseLetters,
  normalizeLine,
  splitLines,
} from '../src/lib/normalize';

describe('normalize helpers', () => {
  it('splits Unix, Windows, and legacy CR newlines consistently', () => {
    expect(splitLines('A\nB\r\nC\rD')).toEqual(['A', 'B', 'C', 'D']);
    expect(splitLines('')).toEqual([]);
  });

  it('uppercases ASCII letters only without Unicode case-folding', () => {
    expect(asciiToUpper('l17110mh1973plc019786')).toBe('L17110MH1973PLC019786');
    // Cyrillic lowercase 'а' (U+0430) must NOT become ASCII 'A'
    expect(asciiToUpper('аbc')).toBe('аBC');
    // Turkish dotless 'ı' must remain untouched
    expect(asciiToUpper('ı123')).toBe('ı123');
  });

  it('detects non-ASCII lookalikes and zero-width characters', () => {
    const chars = findNonAsciiChars('\u0410BC\u200B\u20131234');
    expect(chars.some((label) => label.includes('U+0410'))).toBe(true);
    expect(chars.some((label) => label.includes('U+200B'))).toBe(true);
    expect(chars.some((label) => label.includes('U+2013'))).toBe(true);
  });

  it('trims outer whitespace, tracks flags, and preserves raw input & internal spaces', () => {
    const result = normalizeLine('  l17110mh1973plc019786  ', 3);
    expect(result.lineNumber).toBe(3);
    expect(result.rawInput).toBe('  l17110mh1973plc019786  ');
    expect(result.normalizedInput).toBe('L17110MH1973PLC019786');
    expect(result.wasTrimmed).toBe(true);
    expect(result.wasUppercased).toBe(true);
    expect(result.hasInternalWhitespace).toBe(false);

    const internal = normalizeLine('  AAA - 1234  ', 4);
    expect(internal.normalizedInput).toBe('AAA - 1234');
    expect(internal.hasInternalWhitespace).toBe(true);
  });

  it('treats whitespace-only lines as blank', () => {
    expect(normalizeLine('   \t  ', 1).isBlank).toBe(true);
    expect(normalizeLine('', 2).isBlank).toBe(true);
  });

  it('checks ASCII-only digits and uppercase letters', () => {
    expect(isAsciiDigits('012345')).toBe(true);
    expect(isAsciiDigits('0123A5')).toBe(false);
    // Arabic-Indic digit '٠' (U+0660) must be rejected
    expect(isAsciiDigits('٠1234')).toBe(false);
    expect(isAsciiUppercaseLetters('PTC')).toBe(true);
    expect(isAsciiUppercaseLetters('ptc')).toBe(false);
    expect(isAsciiUppercaseLetters('P1C')).toBe(false);
  });
});
