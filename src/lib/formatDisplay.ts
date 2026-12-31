import type { ValidationResult } from '../types/identifier';

export function formatListing(result: ValidationResult): string {
  if (result.entityKind === 'llp') return 'Not applicable';
  return result.listingStatus ?? '—';
}

export function formatState(result: ValidationResult): string {
  if (result.entityKind === 'llp') return 'Not encoded in LLPIN';
  if (result.stateName && result.stateCode) return result.stateName;
  return result.stateCode ?? '—';
}

export function formatYear(result: ValidationResult): string {
  if (result.entityKind === 'llp') return 'Not encoded in LLPIN';
  return result.incorporationYear ?? '—';
}

export function formatCompanyType(result: ValidationResult): string {
  if (result.entityKind === 'llp') return 'Limited Liability Partnership';
  if (result.companyTypeLabel) return result.companyTypeLabel;
  return result.companyTypeCode ?? '—';
}
