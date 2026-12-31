import { FileSearch, FileText } from 'lucide-react';

interface EmptyStateProps {
  onLoadSample: () => void;
}

export function EmptyState({ onLoadSample }: EmptyStateProps) {
  return (
    <section className="panel empty-state" aria-label="No results yet">
      <div className="empty-icon" aria-hidden="true">
        <FileSearch size={24} strokeWidth={1.8} />
      </div>
      <h2 className="empty-title">Ready to check your identifiers</h2>
      <p className="empty-text">
        Paste one or more CINs or LLPINs into the box above and select{' '}
        <strong>Check identifiers</strong> to validate formats, inspect errors, decode company
        details, and export a safe CSV summary.
      </p>
      <button type="button" className="btn btn-secondary" onClick={onLoadSample}>
        <FileText size={16} aria-hidden="true" />
        Try with sample identifiers
      </button>
    </section>
  );
}
