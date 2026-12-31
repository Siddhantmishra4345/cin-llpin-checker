import type { ValidationResult } from '../types/identifier';

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel formula execution) by prefixing
 * values that start with `=`, `+`, `-`, `@`, tab, or carriage return with a single quote.
 * Also checks after leading whitespace so padded formulas cannot bypass protection.
 */
export function neutralizeCsvCell(value: string): string {
  if (FORMULA_PREFIX_REGEX.test(value) || FORMULA_PREFIX_REGEX.test(value.trimStart())) {
    return `'${value}`;
  }
  return value;
}

/**
 * Escapes a single CSV field according to RFC 4180 after neutralizing formulas.
 */
export function escapeCsvField(rawValue: string | number | null | undefined): string {
  const stringValue = rawValue === null || rawValue === undefined ? '' : String(rawValue);
  const safeValue = neutralizeCsvCell(stringValue);

  if (/[",\r\n]/.test(safeValue)) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }
  return safeValue;
}

function formatStatusLabel(result: ValidationResult): string {
  if (result.status === 'valid') return 'Valid format';
  if (result.status === 'uncertain') return 'Unsupported / review';
  return 'Invalid';
}

function formatListingLabel(result: ValidationResult): string {
  if (result.entityKind === 'llp') return 'Not applicable';
  return result.listingStatus ?? '';
}

function formatStateLabel(result: ValidationResult): string {
  if (result.entityKind === 'llp') return 'Not encoded in LLPIN';
  if (result.stateName && result.stateCode) {
    return `${result.stateName} (${result.stateCode})`;
  }
  return result.stateCode ?? '';
}

function formatYearLabel(result: ValidationResult): string {
  if (result.entityKind === 'llp') return 'Not encoded in LLPIN';
  return result.incorporationYear ?? '';
}

function formatCompanyTypeLabel(result: ValidationResult): string {
  if (result.entityKind === 'llp') return 'Limited Liability Partnership';
  if (result.companyTypeLabel && result.companyTypeCode) {
    return `${result.companyTypeLabel} (${result.companyTypeCode})`;
  }
  return result.companyTypeCode ?? '';
}

export const CSV_HEADERS = [
  'Line',
  'Original Input',
  'Normalized Identifier',
  'Status',
  'Entity Type',
  'Listing Status',
  'State / UT',
  'Incorporation Year',
  'Company Type',
  'Industry (NIC) Code',
  'Registration / Serial Number',
  'Duplicate',
  'First Seen Line',
  'Issues & Notes',
] as const;

/**
 * Generates an RFC 4180 CSV string with formula-injection neutralization.
 * Preserves original input data as well as normalized values and decoded fields.
 */
export function buildResultsCsv(results: readonly ValidationResult[]): string {
  const rows: string[] = [CSV_HEADERS.map((header) => escapeCsvField(header)).join(',')];

  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    if (!result) continue;

    const issueText = result.issues
      .map((issue) => `[${issue.severity.toUpperCase()}] ${issue.message}`)
      .join(' | ');

    const row = [
      result.lineNumber,
      result.rawInput,
      result.normalizedInput,
      formatStatusLabel(result),
      result.entityLabel,
      formatListingLabel(result),
      formatStateLabel(result),
      formatYearLabel(result),
      formatCompanyTypeLabel(result),
      result.industryCode ?? '',
      result.registrationNumber ?? '',
      result.isDuplicate ? 'Yes' : 'No',
      result.firstSeenLine ?? '',
      issueText,
    ];

    rows.push(row.map((cell) => escapeCsvField(cell)).join(','));
  }

  return rows.join('\r\n');
}

/**
 * Triggers a client-side CSV file download in the browser.
 */
export function downloadResultsCsv(
  results: readonly ValidationResult[],
  filename = 'cin-llpin-validation-results.csv',
): void {
  const csvContent = buildResultsCsv(results);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Revoke object URL on the next macrotask so browsers finish initiating the download.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
