import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { Fragment } from 'react';
import {
  formatCompanyType,
  formatListing,
  formatState,
  formatYear,
} from '../lib/formatDisplay';
import type { ValidationResult } from '../types/identifier';
import { ResultCard } from './ResultCard';
import { IdentifierBreakdown, IssuesList, StatusBadge } from './ResultShared';

interface ResultsTableProps {
  results: readonly ValidationResult[];
  totalFiltered: number;
  page: number;
  pageSize: number;
  expandedLines: ReadonlySet<number>;
  onToggleExpand: (lineNumber: number) => void;
  onPageChange: (page: number) => void;
}

export function ResultsTable({
  results,
  totalFiltered,
  page,
  pageSize,
  expandedLines,
  onToggleExpand,
  onPageChange,
}: ResultsTableProps) {
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const startIndex = (page - 1) * pageSize + 1;
  const endIndex = Math.min(totalFiltered, page * pageSize);

  if (totalFiltered === 0) {
    return (
      <div className="panel no-matches">
        No identifiers match the selected filter. Choose another filter above to view results.
      </div>
    );
  }

  return (
    <section className="panel results-panel" aria-label="Validation results">
      {/* Desktop Table */}
      <div className="desktop-table-wrap">
        <table className="results-table">
          <thead>
            <tr>
              <th scope="col" aria-label="Expand details" style={{ width: 42 }} />
              <th scope="col" style={{ width: 52 }}>Line</th>
              <th scope="col">Identifier</th>
              <th scope="col">Status</th>
              <th scope="col">Entity</th>
              <th scope="col">Listing</th>
              <th scope="col">State / UT</th>
              <th scope="col">Year</th>
              <th scope="col">Company type</th>
              <th scope="col">NIC / Reg. No.</th>
              <th scope="col">Issues &amp; notes</th>
            </tr>
          </thead>
          <tbody>
            {results.map((result) => {
              const isExpanded = expandedLines.has(result.lineNumber);
              const detailId = `row-detail-${result.lineNumber}`;
              const hasBreakdown =
                result.segments.length > 0 || result.wasTrimmed || result.wasUppercased;
              const isCompactId = result.normalizedInput.length <= 24;

              return (
                <Fragment key={result.lineNumber}>
                  <tr className={`result-row${isExpanded ? ' expanded' : ''}`}>
                    <td>
                      {hasBreakdown && (
                        <button
                          type="button"
                          className="expand-btn"
                          aria-expanded={isExpanded}
                          aria-controls={detailId}
                          aria-label={`${isExpanded ? 'Collapse' : 'Expand'} breakdown for line ${result.lineNumber}`}
                          onClick={() => onToggleExpand(result.lineNumber)}
                        >
                          {isExpanded ? (
                            <ChevronUp size={16} aria-hidden="true" />
                          ) : (
                            <ChevronDown size={16} aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </td>
                    <td className="tabular">{result.lineNumber}</td>
                    <td>
                      <div className={`id-cell-primary${isCompactId ? ' is-compact' : ''}`}>
                        {result.normalizedInput}
                      </div>
                      {(result.isDuplicate || result.wasUppercased || result.wasTrimmed) && (
                        <div className="id-cell-meta">
                          {result.isDuplicate && (
                            <span className="badge badge-neutral">
                              Dup of L{result.firstSeenLine}
                            </span>
                          )}
                          {result.wasUppercased && <span>Uppercased</span>}
                          {result.wasTrimmed && <span>Trimmed</span>}
                        </div>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={result.status} />
                    </td>
                    <td>{result.entityLabel}</td>
                    <td className={result.entityKind === 'llp' ? 'not-applicable' : ''}>
                      {formatListing(result)}
                    </td>
                    <td className={result.entityKind === 'llp' ? 'not-applicable' : ''}>
                      {formatState(result)}
                      {result.stateName && result.stateCode && (
                        <span className="cell-sub mono">{result.stateCode}</span>
                      )}
                    </td>
                    <td className={`tabular ${result.entityKind === 'llp' ? 'not-applicable' : ''}`}>
                      {formatYear(result)}
                    </td>
                    <td>
                      {formatCompanyType(result)}
                      {result.companyTypeLabel && result.companyTypeCode && (
                        <span className="cell-sub mono">{result.companyTypeCode}</span>
                      )}
                    </td>
                    <td>
                      {result.entityKind === 'company' &&
                      (result.industryCode || result.registrationNumber) ? (
                        <div className="mono" style={{ fontSize: '0.78rem' }}>
                          {result.industryCode && <div>NIC: {result.industryCode}</div>}
                          {result.registrationNumber && <div>Reg: {result.registrationNumber}</div>}
                        </div>
                      ) : result.entityKind === 'llp' && result.registrationNumber ? (
                        <div className="mono" style={{ fontSize: '0.78rem' }}>
                          Serial: {result.registrationNumber}
                        </div>
                      ) : (
                        <span className="not-applicable">—</span>
                      )}
                    </td>
                    <td style={{ minWidth: 210 }}>
                      <IssuesList issues={result.issues} />
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr className="detail-row" id={detailId}>
                      <td colSpan={11}>
                        <IdentifierBreakdown result={result} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="mobile-cards">
        {results.map((result) => (
          <ResultCard
            key={result.lineNumber}
            result={result}
            isExpanded={expandedLines.has(result.lineNumber)}
            onToggleExpand={() => onToggleExpand(result.lineNumber)}
          />
        ))}
      </div>

      {/* Pagination (shown when filtered rows exceed one page) */}
      {totalPages > 1 && (
        <nav className="pagination-bar" aria-label="Results pagination">
          <span className="tabular">
            Showing {startIndex.toLocaleString()}–{endIndex.toLocaleString()} of{' '}
            {totalFiltered.toLocaleString()} rows (CSV export includes all rows)
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
            >
              <ChevronLeft size={15} aria-hidden="true" />
              Previous
            </button>
            <span className="tabular">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
            >
              Next
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}
