import { describe, expect, it } from 'vitest';
import { normalizeLine } from '../src/lib/normalize';
import { validateLLPIN } from '../src/lib/validateLLPIN';

function check(raw: string) {
  return validateLLPIN(normalizeLine(raw, 1));
}

describe('validateLLPIN', () => {
  it('validates real-world LLPINs without fabricating unencoded metadata', () => {
    // Price Waterhouse & Co Chartered Accountants LLP (BSE filing)
    const pw = check('AAC-4362');
    expect(pw.status).toBe('valid');
    expect(pw.entityKind).toBe('llp');
    expect(pw.entityLabel).toBe('Limited Liability Partnership');
    expect(pw.listingStatus).toBeNull();
    expect(pw.industryCode).toBeNull();
    expect(pw.stateCode).toBeNull();
    expect(pw.stateName).toBeNull();
    expect(pw.incorporationYear).toBeNull();
    expect(pw.companyTypeLabel).toBe('Limited Liability Partnership');
    expect(pw.registrationNumber).toBe('4362');
    expect(pw.segments).toHaveLength(3);

    // Aakil Nirman LLP & lowercase normalization
    expect(check('AAB-9850').status).toBe('valid');
    const lower = check('  aba-2030  ');
    expect(lower.status).toBe('valid');
    expect(lower.normalizedInput).toBe('ABA-2030');
    expect(lower.wasTrimmed).toBe(true);
    expect(lower.wasUppercased).toBe(true);
  });

  it('flags missing hyphen with precise error', () => {
    const res = check('AAA1234');
    expect(res.status).toBe('invalid');
    expect(res.issues.some((i) => i.code === 'LLPIN_MISSING_HYPHEN')).toBe(true);
  });

  it('flags wrong prefix letters and digits', () => {
    const badPrefix = check('A1A-1234');
    expect(badPrefix.status).toBe('invalid');
    expect(badPrefix.issues.some((i) => i.code === 'LLPIN_INVALID_PREFIX')).toBe(true);

    const shortPrefix = check('AA-1234');
    expect(shortPrefix.status).toBe('invalid');
    expect(shortPrefix.issues.some((i) => i.code === 'LLPIN_INVALID_LENGTH')).toBe(true);
    expect(shortPrefix.issues.some((i) => i.code === 'LLPIN_INVALID_PREFIX')).toBe(true);
  });

  it('flags wrong suffix digits and length', () => {
    const badSuffix = check('AAA-12A4');
    expect(badSuffix.status).toBe('invalid');
    expect(badSuffix.issues.some((i) => i.code === 'LLPIN_INVALID_SUFFIX')).toBe(true);

    const longSuffix = check('AAA-12345');
    expect(longSuffix.status).toBe('invalid');
    expect(longSuffix.issues.some((i) => i.code === 'LLPIN_INVALID_LENGTH')).toBe(true);
    expect(longSuffix.issues.some((i) => i.code === 'LLPIN_INVALID_SUFFIX')).toBe(true);
  });

  it('flags non-standard Unicode dash lookalike', () => {
    const res = check('AAA\u20131234');
    expect(res.status).toBe('invalid');
    expect(res.issues.some((i) => i.code === 'NON_ASCII_CHARACTER')).toBe(true);
    expect(res.issues.some((i) => i.code === 'LLPIN_NON_STANDARD_SEPARATOR')).toBe(true);
  });

  it('flags multiple hyphens', () => {
    const res = check('AA-A-123');
    expect(res.status).toBe('invalid');
    expect(res.issues.some((i) => i.code === 'LLPIN_INVALID_SEPARATOR')).toBe(true);
  });

  it('flags internal whitespace', () => {
    const res = check('AAA - 1234');
    expect(res.status).toBe('invalid');
    expect(res.issues.some((i) => i.code === 'INTERNAL_WHITESPACE')).toBe(true);
  });
});
