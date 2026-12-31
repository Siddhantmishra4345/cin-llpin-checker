import { describe, expect, it } from 'vitest';
import {
  buildResultsCsv,
  escapeCsvField,
  neutralizeCsvCell,
} from '../src/lib/exportCSV';
import { MAX_IDENTIFIERS, parseIdentifiers } from '../src/lib/parseIdentifiers';

describe('parseIdentifiers — bulk processing', () => {
  it('handles empty input and blank lines gracefully', () => {
    const empty = parseIdentifiers('');
    expect(empty.results).toHaveLength(0);
    expect(empty.summary.total).toBe(0);
    expect(empty.limitExceeded).toBe(false);

    const blanks = parseIdentifiers('   \n\r\n\t\n');
    expect(blanks.results).toHaveLength(0);
    expect(blanks.summary.blankLinesIgnored).toBe(4);
  });

  it('handles CRLF endings, preserves original line numbers, and detects duplicates', () => {
    const input = [
      '',
      '  l17110mh1973plc019786  ',
      '',
      'aac-4362',
      'L17110MH1973PLC019786',
      'AAC-4362',
    ].join('\r\n');

    const outcome = parseIdentifiers(input, { currentYear: 2026 });
    expect(outcome.summary.total).toBe(4);
    expect(outcome.summary.valid).toBe(4);
    expect(outcome.summary.duplicates).toBe(2);
    expect(outcome.summary.blankLinesIgnored).toBe(2);
    expect(outcome.summary.companies).toBe(2);
    expect(outcome.summary.llps).toBe(2);

    expect(outcome.results.map((r) => r.lineNumber)).toEqual([2, 4, 5, 6]);
    expect(outcome.results[0]?.rawInput).toBe('  l17110mh1973plc019786  ');
    expect(outcome.results[2]?.isDuplicate).toBe(true);
    expect(outcome.results[2]?.firstSeenLine).toBe(2);
    expect(outcome.results[3]?.isDuplicate).toBe(true);
    expect(outcome.results[3]?.firstSeenLine).toBe(4);
  });

  it('handles HTML/script-like and formula-like inputs safely as unsupported', () => {
    const input = [
      '<script>alert(1)</script>',
      '=cmd|\'/C calc\'!A0',
      'F01234',
      'A'.repeat(200),
    ].join('\n');

    const outcome = parseIdentifiers(input, { currentYear: 2026 });
    expect(outcome.summary.total).toBe(4);
    expect(outcome.summary.invalid).toBe(4);
    expect(outcome.results[0]?.entityKind).toBe('unknown');
    expect(outcome.results[2]?.issues[0]?.code).toBe('UNSUPPORTED_FORMAT_HINT');
    expect(outcome.results[3]?.issues[0]?.code).toBe('UNSUPPORTED_IDENTIFIER');
  });

  it('routes stray-hyphen CINs to CIN validation and tiny negative numbers to unknown', () => {
    const outcome = parseIdentifiers(
      ['L17110-MH1973PLC01978', '-10', '2026-01-01'].join('\n'),
      { currentYear: 2026 },
    );

    expect(outcome.results[0]?.entityKind).toBe('company');
    expect(outcome.results[0]?.status).toBe('invalid');
    expect(outcome.results[0]?.issues.some((i) => i.code === 'CIN_INVALID_STATE_FORMAT')).toBe(
      true,
    );

    expect(outcome.results[1]?.entityKind).toBe('unknown');
    expect(outcome.results[1]?.issues[0]?.code).toBe('UNSUPPORTED_IDENTIFIER');

    expect(outcome.results[2]?.entityKind).toBe('unknown');
    expect(outcome.results[2]?.issues[0]?.code).toBe('UNSUPPORTED_IDENTIFIER');
  });

  it('processes 1,500 identifiers efficiently without losing order', () => {
    const lines = Array.from({ length: 1500 }, (_, i) =>
      i % 2 === 0 ? 'L17110MH1973PLC019786' : 'AAC-4362',
    ).join('\n');

    const start = performance.now();
    const outcome = parseIdentifiers(lines, { currentYear: 2026 });
    const elapsedMs = performance.now() - start;

    expect(outcome.limitExceeded).toBe(false);
    expect(outcome.summary.total).toBe(1500);
    expect(outcome.summary.valid).toBe(1500);
    expect(outcome.summary.duplicates).toBe(1498);
    expect(elapsedMs).toBeLessThan(1000);
  });

  it('refuses oversized batches instead of silently truncating', () => {
    const lines = Array.from({ length: MAX_IDENTIFIERS + 1 }, () => 'AAC-4362').join('\n');
    const outcome = parseIdentifiers(lines, { currentYear: 2026 });

    expect(outcome.limitExceeded).toBe(true);
    expect(outcome.totalNonEmptyLines).toBe(MAX_IDENTIFIERS + 1);
    expect(outcome.results).toHaveLength(0);
  });
});

describe('exportCSV — escaping and formula-injection defense', () => {
  it('neutralizes leading formula triggers including whitespace-padded cells', () => {
    expect(neutralizeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(neutralizeCsvCell('+1+1')).toBe("'+1+1");
    expect(neutralizeCsvCell('-10')).toBe("'-10");
    expect(neutralizeCsvCell('@cmd')).toBe("'@cmd");
    expect(neutralizeCsvCell('   =HYPERLINK("http://evil")')).toBe(
      '\'   =HYPERLINK("http://evil")',
    );
    expect(neutralizeCsvCell('L17110MH1973PLC019786')).toBe('L17110MH1973PLC019786');
  });

  it('quotes fields with commas, quotes, or newlines per RFC 4180', () => {
    expect(escapeCsvField('a,b')).toBe('"a,b"');
    expect(escapeCsvField('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvField('=1,"2"')).toBe('"\'=1,""2"""');
  });

  it('preserves original input, leading zeros, and LLP non-encoded labels in CSV output', () => {
    const outcome = parseIdentifiers(
      ['  l17110mh1973plc019786  ', 'AAC-4362', '=1+1'].join('\n'),
      { currentYear: 2026 },
    );
    const csv = buildResultsCsv(outcome.results);
    const lines = csv.split('\r\n');

    expect(lines).toHaveLength(4);
    expect(lines[1]).toContain('  l17110mh1973plc019786  ');
    expect(lines[1]).toContain('019786');
    expect(lines[2]).toContain('Not applicable');
    expect(lines[2]).toContain('Not encoded in LLPIN');
    expect(lines[3]).toContain("'=1+1");
  });
});
