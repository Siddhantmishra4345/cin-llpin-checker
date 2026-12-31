export type EntityKind = 'company' | 'llp' | 'unknown';

/**
 * Overall validation outcome for a single line item.
 * - `valid`: Matches documented format and all encoded codes are recognized.
 * - `uncertain`: Structurally valid format, but contains an unrecognized/unsupported
 *   code (e.g. unknown state code or company type) that cannot be ruled definitively
 *   malformed without checking the live MCA registry.
 * - `invalid`: Definitively malformed structure, invalid characters, invalid year,
 *   or does not match any supported identifier format.
 */
export type ValidationStatus = 'valid' | 'uncertain' | 'invalid';

export type IssueSeverity = 'error' | 'warning' | 'info';

export type IssueCode =
  | 'EMPTY_INPUT'
  | 'NON_ASCII_CHARACTER'
  | 'INTERNAL_WHITESPACE'
  | 'UNSUPPORTED_IDENTIFIER'
  | 'UNSUPPORTED_FORMAT_HINT'
  | 'CIN_INVALID_LENGTH'
  | 'CIN_UNEXPECTED_PUNCTUATION'
  | 'CIN_INVALID_LISTING_STATUS'
  | 'CIN_INVALID_INDUSTRY_CODE'
  | 'CIN_INVALID_STATE_FORMAT'
  | 'CIN_UNKNOWN_STATE_CODE'
  | 'CIN_UNCORROBORATED_STATE_CODE'
  | 'CIN_HISTORICAL_STATE_CODE'
  | 'CIN_ALTERNATE_STATE_CODE'
  | 'CIN_INVALID_YEAR_FORMAT'
  | 'CIN_INVALID_YEAR_VALUE'
  | 'CIN_FUTURE_YEAR'
  | 'CIN_INVALID_COMPANY_TYPE_FORMAT'
  | 'CIN_UNKNOWN_COMPANY_TYPE'
  | 'CIN_DISPUTED_COMPANY_TYPE'
  | 'CIN_INVALID_REGISTRATION_NUMBER'
  | 'LLPIN_MISSING_HYPHEN'
  | 'LLPIN_INVALID_LENGTH'
  | 'LLPIN_INVALID_SEPARATOR'
  | 'LLPIN_INVALID_PREFIX'
  | 'LLPIN_INVALID_SUFFIX'
  | 'LLPIN_NON_STANDARD_SEPARATOR'
  | 'DUPLICATE_IDENTIFIER';

export interface ValidationIssue {
  code: IssueCode;
  severity: IssueSeverity;
  field:
    | 'input'
    | 'format'
    | 'listingStatus'
    | 'industryCode'
    | 'stateCode'
    | 'incorporationYear'
    | 'companyType'
    | 'registrationNumber'
    | 'prefix'
    | 'separator'
    | 'suffix'
    | 'duplicate';
  message: string;
}

export interface CinSegment {
  key:
    | 'listingStatus'
    | 'industryCode'
    | 'stateCode'
    | 'incorporationYear'
    | 'companyType'
    | 'registrationNumber';
  label: string;
  positions: string;
  value: string;
  decoded: string;
  status: ValidationStatus;
}

export interface LlpinSegment {
  key: 'prefix' | 'separator' | 'suffix';
  label: string;
  positions: string;
  value: string;
  decoded: string;
  status: ValidationStatus;
}

export interface ValidationResult {
  lineNumber: number;
  rawInput: string;
  normalizedInput: string;
  wasTrimmed: boolean;
  wasUppercased: boolean;
  entityKind: EntityKind;
  entityLabel: string;
  status: ValidationStatus;
  listingStatus: string | null;
  industryCode: string | null;
  stateCode: string | null;
  stateName: string | null;
  stateNote: string | null;
  incorporationYear: string | null;
  companyTypeCode: string | null;
  companyTypeLabel: string | null;
  registrationNumber: string | null;
  isDuplicate: boolean;
  firstSeenLine: number | null;
  issues: ValidationIssue[];
  segments: Array<CinSegment | LlpinSegment>;
}

export interface ParseSummary {
  total: number;
  valid: number;
  uncertain: number;
  invalid: number;
  duplicates: number;
  companies: number;
  llps: number;
  unknown: number;
  blankLinesIgnored: number;
}

export interface ParseOutcome {
  results: ValidationResult[];
  summary: ParseSummary;
  limitExceeded: boolean;
  charLimitExceeded: boolean;
  inputLength: number;
  maxInputChars: number;
  maxIdentifiers: number;
  totalNonEmptyLines: number;
}

export type StatusFilter = 'all' | ValidationStatus | 'duplicates';

export interface StateCodeEntry {
  code: string;
  name: string;
  status: 'current' | 'historical' | 'alternate' | 'uncorroborated';
  note?: string;
}

export interface CompanyTypeEntry {
  code: string;
  label: string;
  description: string;
  uncertainMeaning?: boolean;
  note?: string;
}
