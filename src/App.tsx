import { useMemo, useState } from 'react';
import { EmptyState } from './components/EmptyState';
import { Footer } from './components/Footer';
import { FormatReference } from './components/FormatReference';
import { Header } from './components/Header';
import { IdentifierInput } from './components/IdentifierInput';
import { ResultsSummary } from './components/ResultsSummary';
import { ResultsTable } from './components/ResultsTable';
import { SAMPLE_IDENTIFIERS } from './data/samples';
import { downloadResultsCsv } from './lib/exportCSV';
import { countNonEmptyLines, parseIdentifiers } from './lib/parseIdentifiers';
import type { ParseOutcome, StatusFilter } from './types/identifier';

const PAGE_SIZE = 100;

export function App() {
  const [input, setInput] = useState('');
  const [lastCheckedInput, setLastCheckedInput] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ParseOutcome | null>(null);
  const [activeFilter, setActiveFilter] = useState<StatusFilter>('all');
  const [expandedLines, setExpandedLines] = useState<Set<number>>(new Set());
  const [page, setPage] = useState(1);
  const [announcement, setAnnouncement] = useState('');

  const lineCount = useMemo(() => countNonEmptyLines(input), [input]);
  const isStale = outcome !== null && lastCheckedInput !== null && input !== lastCheckedInput;

  const filteredResults = useMemo(() => {
    if (!outcome) return [];
    if (activeFilter === 'all') return outcome.results;
    if (activeFilter === 'duplicates') {
      return outcome.results.filter((item) => item.isDuplicate);
    }
    return outcome.results.filter((item) => item.status === activeFilter);
  }, [outcome, activeFilter]);

  const pagedResults = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredResults.slice(start, start + PAGE_SIZE);
  }, [filteredResults, page]);

  function runValidation(rawText: string) {
    const parsed = parseIdentifiers(rawText);
    setOutcome(parsed);
    setLastCheckedInput(rawText);
    setActiveFilter('all');
    setExpandedLines(new Set());
    setPage(1);

    if (parsed.charLimitExceeded) {
      setAnnouncement(
        `Input size limit exceeded: ${parsed.inputLength} characters entered, maximum is ${parsed.maxInputChars}.`,
      );
    } else if (parsed.limitExceeded) {
      setAnnouncement(
        `Input limit exceeded: ${parsed.totalNonEmptyLines} identifiers entered, maximum is ${parsed.maxIdentifiers}.`,
      );
    } else if (parsed.summary.total === 0) {
      setAnnouncement('No identifiers found to validate.');
    } else {
      setAnnouncement(
        `Checked ${parsed.summary.total} identifiers: ${parsed.summary.valid} valid format, ${parsed.summary.uncertain} unsupported or needing review, ${parsed.summary.invalid} invalid, ${parsed.summary.duplicates} duplicates.`,
      );
    }
  }

  function handleCheck() {
    runValidation(input);
  }

  function handleLoadSample() {
    setInput(SAMPLE_IDENTIFIERS);
    runValidation(SAMPLE_IDENTIFIERS);
  }

  function handleClear() {
    setInput('');
    setLastCheckedInput(null);
    setOutcome(null);
    setActiveFilter('all');
    setExpandedLines(new Set());
    setPage(1);
    setAnnouncement('Input and results cleared.');
  }

  function handleFilterChange(filter: StatusFilter) {
    setActiveFilter(filter);
    setPage(1);
  }

  function handleToggleExpand(lineNumber: number) {
    setExpandedLines((prev) => {
      const next = new Set(prev);
      if (next.has(lineNumber)) {
        next.delete(lineNumber);
      } else {
        next.add(lineNumber);
      }
      return next;
    });
  }

  function handleExportCsv() {
    if (!outcome || outcome.results.length === 0) return;
    const filename = isStale
      ? 'cin-llpin-validation-results-previous-run.csv'
      : 'cin-llpin-validation-results.csv';
    downloadResultsCsv(outcome.results, filename);
    setAnnouncement(
      isStale
        ? `Exported ${outcome.results.length} results from the previous validation run to CSV.`
        : `Exported ${outcome.results.length} results to CSV.`,
    );
  }

  return (
    <div className="app-shell">
      <Header />

      <main className="main-content">
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {announcement}
          </div>

          <IdentifierInput
            value={input}
            lineCount={lineCount}
            isStale={isStale}
            limitExceeded={outcome?.limitExceeded ?? false}
            charLimitExceeded={outcome?.charLimitExceeded ?? false}
            inputLength={outcome?.inputLength ?? 0}
            totalNonEmptyLines={outcome?.totalNonEmptyLines ?? 0}
            onChange={setInput}
            onCheck={handleCheck}
            onLoadSample={handleLoadSample}
            onClear={handleClear}
          />

          {outcome &&
          !outcome.limitExceeded &&
          !outcome.charLimitExceeded &&
          outcome.summary.total > 0 ? (
            <>
              <ResultsSummary
                summary={outcome.summary}
                activeFilter={activeFilter}
                filteredCount={filteredResults.length}
                isStale={isStale}
                onFilterChange={handleFilterChange}
                onExportCsv={handleExportCsv}
              />

              <ResultsTable
                results={pagedResults}
                totalFiltered={filteredResults.length}
                page={page}
                pageSize={PAGE_SIZE}
                expandedLines={expandedLines}
                onToggleExpand={handleToggleExpand}
                onPageChange={setPage}
              />
            </>
          ) : (
            <EmptyState onLoadSample={handleLoadSample} />
          )}

          <FormatReference />
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default App;
