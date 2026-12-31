import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  formatCompanyType,
  formatListing,
  formatState,
  formatYear,
} from '../lib/formatDisplay';
import type { ValidationResult } from '../types/identifier';
import { IdentifierBreakdown, IssuesList, StatusBadge } from './ResultShared';

interface ResultCardProps {
  result: ValidationResult;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export function ResultCard({ result, isExpanded, onToggleExpand }: ResultCardProps) {
  const detailsId = `card-details-${result.lineNumber}`;
  const isCompactId = result.normalizedInput.length <= 24;

  return (
    <article className="result-card" aria-label={`Line ${result.lineNumber}: ${result.normalizedInput}`}>
      <div className="card-top">
        <div className="card-header-row">
          <div className="card-line tabular">Line {result.lineNumber}</div>
          <StatusBadge status={result.status} />
        </div>
        <div className={`card-id${isCompactId ? ' is-compact' : ''}`}>
          {result.normalizedInput}
        </div>
      </div>

      <div className="card-badges">
        <span className="badge badge-neutral">{result.entityLabel}</span>
        {result.isDuplicate && (
          <span className="badge badge-neutral">Duplicate of line {result.firstSeenLine}</span>
        )}
        {result.wasUppercased && <span className="badge badge-neutral">Uppercased</span>}
        {result.wasTrimmed && <span className="badge badge-neutral">Trimmed</span>}
      </div>

      <dl className="card-fields">
        <div className="card-field">
          <dt>Listing status</dt>
          <dd className={result.entityKind === 'llp' ? 'not-applicable' : ''}>
            {formatListing(result)}
          </dd>
        </div>

        <div className="card-field">
          <dt>Incorporation year</dt>
          <dd className={`tabular ${result.entityKind === 'llp' ? 'not-applicable' : ''}`}>
            {formatYear(result)}
          </dd>
        </div>

        <div className="card-field span-2">
          <dt>State / UT</dt>
          <dd className={result.entityKind === 'llp' ? 'not-applicable' : ''}>
            {formatState(result)}
            {result.stateName && result.stateCode ? ` (${result.stateCode})` : ''}
          </dd>
        </div>

        <div className="card-field span-2">
          <dt>Company type</dt>
          <dd>
            {formatCompanyType(result)}
            {result.companyTypeLabel && result.companyTypeCode
              ? ` (${result.companyTypeCode})`
              : ''}
          </dd>
        </div>

        {result.industryCode && (
          <div className="card-field">
            <dt>Industry (NIC)</dt>
            <dd className="mono">{result.industryCode}</dd>
          </div>
        )}

        {result.registrationNumber && (
          <div className="card-field">
            <dt>{result.entityKind === 'llp' ? 'Serial no.' : 'Registration no.'}</dt>
            <dd className="mono">{result.registrationNumber}</dd>
          </div>
        )}
      </dl>

      {result.issues.length > 0 && <IssuesList issues={result.issues} />}

      {(result.segments.length > 0 || result.wasTrimmed || result.wasUppercased) && (
        <button
          type="button"
          className="btn btn-secondary btn-sm card-toggle"
          aria-expanded={isExpanded}
          aria-controls={detailsId}
          onClick={onToggleExpand}
        >
          {isExpanded ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
          {isExpanded ? 'Hide breakdown' : 'Show breakdown'}
        </button>
      )}

      {isExpanded && (
        <div id={detailsId}>
          <IdentifierBreakdown result={result} />
        </div>
      )}
    </article>
  );
}
