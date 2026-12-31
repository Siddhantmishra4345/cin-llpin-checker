import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { ValidationIssue, ValidationResult, ValidationStatus } from '../types/identifier';

export function StatusBadge({ status }: { status: ValidationStatus }) {
  if (status === 'valid') {
    return (
      <span className="badge badge-valid">
        <CheckCircle2 size={13} aria-hidden="true" />
        Valid format
      </span>
    );
  }
  if (status === 'uncertain') {
    return (
      <span
        className="badge badge-uncertain"
        title="Format structure is valid, but contains an unrecognized state or company type code — verify on the MCA portal."
      >
        <AlertTriangle size={13} aria-hidden="true" />
        Needs review
      </span>
    );
  }
  return (
    <span className="badge badge-invalid">
      <XCircle size={13} aria-hidden="true" />
      Invalid
    </span>
  );
}

export function IssuesList({ issues }: { issues: readonly ValidationIssue[] }) {
  if (issues.length === 0) {
    return <span className="not-applicable">No issues detected</span>;
  }

  return (
    <ul className="issue-list">
      {issues.map((issue, idx) => (
        <li
          key={`${issue.code}-${issue.field}-${idx}`}
          className={`issue-item issue-${issue.severity}`}
        >
          {issue.severity === 'error' && <XCircle size={13} aria-hidden="true" />}
          {issue.severity === 'warning' && <AlertTriangle size={13} aria-hidden="true" />}
          {issue.severity === 'info' && <Info size={13} aria-hidden="true" />}
          <span>{issue.message}</span>
        </li>
      ))}
    </ul>
  );
}

export function IdentifierBreakdown({ result }: { result: ValidationResult }) {
  const showRaw = result.wasTrimmed || result.wasUppercased;

  return (
    <div className="breakdown-box">
      {result.segments.length > 0 && (
        <div className="breakdown-grid">
          {result.segments.map((segment) => (
            <div key={segment.key} className={`segment-chip seg-${segment.status}`}>
              <span className="segment-pos">Pos {segment.positions}</span>
              <span className="segment-val">{segment.value || '—'}</span>
              <span className="segment-label">{segment.label}</span>
              <span className="segment-desc">{segment.decoded}</span>
            </div>
          ))}
        </div>
      )}

      {result.issues.length > 0 && <IssuesList issues={result.issues} />}

      {showRaw && (
        <div className="breakdown-raw">
          <strong>Original input:</strong>{' '}
          <span className="mono">{result.rawInput}</span>
          {result.wasTrimmed && ' (outer whitespace trimmed)'}
          {result.wasUppercased && ' (ASCII lowercased letters converted to uppercase)'}
        </div>
      )}

      {result.segments.length === 0 && result.issues.length === 0 && !showRaw && (
        <span className="not-applicable">No segment breakdown available for this input.</span>
      )}
    </div>
  );
}

