import { AlertCircle, CheckCheck, FileText, Trash2 } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { MAX_IDENTIFIERS, MAX_INPUT_CHARS } from '../lib/parseIdentifiers';

interface IdentifierInputProps {
  value: string;
  lineCount: number;
  isStale: boolean;
  limitExceeded: boolean;
  charLimitExceeded: boolean;
  inputLength: number;
  totalNonEmptyLines: number;
  onChange: (value: string) => void;
  onCheck: () => void;
  onLoadSample: () => void;
  onClear: () => void;
}

export function IdentifierInput({
  value,
  lineCount,
  isStale,
  limitExceeded,
  charLimitExceeded,
  inputLength,
  totalNonEmptyLines,
  onChange,
  onCheck,
  onLoadSample,
  onClear,
}: IdentifierInputProps) {
  const overCharLimit = value.length > MAX_INPUT_CHARS;
  const overLimit = lineCount > MAX_IDENTIFIERS || overCharLimit;

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      if (value.trim().length > 0) {
        onCheck();
      }
    }
  }

  return (
    <section className="panel" aria-label="Identifier input">
      <div className="input-header">
        <label htmlFor="identifier-input" className="input-label">
          Corporate identifiers
        </label>
        <span className={`input-meta tabular${overLimit ? ' over-limit' : ''}`}>
          {overCharLimit
            ? `${value.length.toLocaleString()} characters · max ${MAX_INPUT_CHARS.toLocaleString()}`
            : `${lineCount.toLocaleString()} ${lineCount === 1 ? 'identifier' : 'identifiers'} · max ${MAX_IDENTIFIERS.toLocaleString()}`}
        </span>
      </div>

      <p id="identifier-help" className="input-help">
        Paste one CIN (21 characters) or LLPIN (format <span className="mono">AAA-1234</span>) per
        line (max {MAX_IDENTIFIERS.toLocaleString()} identifiers /{' '}
        {MAX_INPUT_CHARS.toLocaleString()} characters). Blank lines are ignored; outer spaces are
        trimmed and ASCII lowercase is uppercased.
      </p>

      <textarea
        id="identifier-input"
        className="identifier-textarea"
        aria-describedby="identifier-help"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={'L17110MH1973PLC019786\nAAC-4362\nU72900KA2003PTC033028'}
        spellCheck={false}
        autoCapitalize="characters"
        autoCorrect="off"
      />

      {charLimitExceeded && (
        <div className="banner banner-error" role="alert" style={{ marginTop: 12 }}>
          <AlertCircle size={17} aria-hidden="true" />
          <div>
            <strong>Input size limit exceeded.</strong> You entered{' '}
            {inputLength.toLocaleString()} characters, which exceeds the maximum of{' '}
            {MAX_INPUT_CHARS.toLocaleString()} characters per run. Nothing was truncated — please
            remove oversized lines or split your input into smaller batches.
          </div>
        </div>
      )}

      {limitExceeded && !charLimitExceeded && (
        <div className="banner banner-error" role="alert" style={{ marginTop: 12 }}>
          <AlertCircle size={17} aria-hidden="true" />
          <div>
            <strong>Input limit exceeded.</strong> You entered{' '}
            {totalNonEmptyLines.toLocaleString()} non-blank identifiers, which exceeds the maximum
            of {MAX_IDENTIFIERS.toLocaleString()} per run. Nothing was truncated — please split
            your list into smaller batches and try again.
          </div>
        </div>
      )}

      {isStale && !limitExceeded && !charLimitExceeded && (
        <div className="banner banner-warning" role="status" style={{ marginTop: 12 }}>
          <AlertCircle size={17} aria-hidden="true" />
          <div>
            <strong>Input modified.</strong> The results and CSV export below belong to your{' '}
            <strong>previous validation run</strong>. Click <strong>Check identifiers</strong> to
            validate the updated list.
          </div>
        </div>
      )}

      <div className="input-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onCheck}
          disabled={!overCharLimit && lineCount === 0}
        >
          <CheckCheck size={17} aria-hidden="true" />
          Check identifiers
        </button>

        <button type="button" className="btn btn-secondary" onClick={onLoadSample}>
          <FileText size={16} aria-hidden="true" />
          Load sample
        </button>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={onClear}
          disabled={value.length === 0}
        >
          <Trash2 size={16} aria-hidden="true" />
          Clear
        </button>

        <span className="input-shortcut">
          Shortcut: <kbd className="kbd">Ctrl/⌘</kbd> + <kbd className="kbd">Enter</kbd>
        </span>
      </div>
    </section>
  );
}
