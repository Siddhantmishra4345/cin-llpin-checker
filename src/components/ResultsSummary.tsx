import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  ListChecks,
  XCircle,
} from 'lucide-react';
import type { ParseSummary, StatusFilter } from '../types/identifier';

interface ResultsSummaryProps {
  summary: ParseSummary;
  activeFilter: StatusFilter;
  filteredCount: number;
  isStale: boolean;
  onFilterChange: (filter: StatusFilter) => void;
  onExportCsv: () => void;
}

export function ResultsSummary({
  summary,
  activeFilter,
  filteredCount,
  isStale,
  onFilterChange,
  onExportCsv,
}: ResultsSummaryProps) {
  const filters: Array<{ key: StatusFilter; label: string; count: number }> = [
    { key: 'all', label: 'All', count: summary.total },
    { key: 'valid', label: 'Valid format', count: summary.valid },
    { key: 'uncertain', label: 'Unsupported / review', count: summary.uncertain },
    { key: 'invalid', label: 'Invalid', count: summary.invalid },
    { key: 'duplicates', label: 'Duplicates', count: summary.duplicates },
  ];

  return (
    <section className="summary-section" aria-label="Validation summary and filters">
      <div className="summary-grid">
        <button
          type="button"
          className="stat-card"
          aria-pressed={activeFilter === 'all'}
          onClick={() => onFilterChange('all')}
        >
          <span className="stat-label">
            <ListChecks size={14} aria-hidden="true" />
            Total checked
          </span>
          <span className="stat-value tabular">{summary.total.toLocaleString()}</span>
        </button>

        <button
          type="button"
          className="stat-card stat-valid"
          aria-pressed={activeFilter === 'valid'}
          onClick={() => onFilterChange('valid')}
        >
          <span className="stat-label">
            <CheckCircle2 size={14} aria-hidden="true" />
            Valid format
          </span>
          <span className="stat-value tabular">{summary.valid.toLocaleString()}</span>
        </button>

        <button
          type="button"
          className="stat-card stat-uncertain"
          aria-pressed={activeFilter === 'uncertain'}
          onClick={() => onFilterChange('uncertain')}
        >
          <span className="stat-label">
            <AlertTriangle size={14} aria-hidden="true" />
            Unsupported / review
          </span>
          <span className="stat-value tabular">{summary.uncertain.toLocaleString()}</span>
        </button>

        <button
          type="button"
          className="stat-card stat-invalid"
          aria-pressed={activeFilter === 'invalid'}
          onClick={() => onFilterChange('invalid')}
        >
          <span className="stat-label">
            <XCircle size={14} aria-hidden="true" />
            Invalid
          </span>
          <span className="stat-value tabular">{summary.invalid.toLocaleString()}</span>
        </button>

        <button
          type="button"
          className="stat-card"
          aria-pressed={activeFilter === 'duplicates'}
          onClick={() => onFilterChange('duplicates')}
        >
          <span className="stat-label">
            <Copy size={14} aria-hidden="true" />
            Duplicates
          </span>
          <span className="stat-value tabular">{summary.duplicates.toLocaleString()}</span>
        </button>
      </div>

      <div className="results-toolbar">
        <div className="filter-group" role="group" aria-label="Filter results by status">
          {filters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              className="filter-pill tabular"
              aria-pressed={activeFilter === filter.key}
              onClick={() => onFilterChange(filter.key)}
            >
              <span>{filter.label}</span>
              <span>({filter.count.toLocaleString()})</span>
            </button>
          ))}
        </div>

        <div className="toolbar-actions">
          <span className="results-count-note tabular">
            Showing {filteredCount.toLocaleString()} of {summary.total.toLocaleString()}
            {summary.blankLinesIgnored > 0
              ? ` · ${summary.blankLinesIgnored} blank ${summary.blankLinesIgnored === 1 ? 'line' : 'lines'} ignored`
              : ''}
            {isStale ? ' · previous run' : ''}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onExportCsv}
            disabled={summary.total === 0}
            title={
              isStale
                ? 'Downloads results from your previous validation run (before recent edits).'
                : 'Downloads all validation results from this run as CSV.'
            }
          >
            <Download size={15} aria-hidden="true" />
            {isStale
              ? 'Export CSV (previous run)'
              : activeFilter === 'all'
                ? 'Export CSV'
                : 'Export CSV (all)'}
          </button>
        </div>
      </div>
    </section>
  );
}
