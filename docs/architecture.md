# System Architecture

The **CIN & LLPIN Checker** is a purely client-side React + TypeScript application organized into three decoupled layers:

1. **Data mappings (`src/data/`)** — Pure lookup tables for state/UT codes, company classification codes, and curated sample identifiers.
2. **Validation & export engine (`src/lib/`)** — Framework-free pure TypeScript functions that can be unit-tested in Node via Vitest without rendering React.
3. **Presentation layer (`src/components/`, `src/App.tsx`, `src/index.css`)** — Accessible, responsive UI components styled with plain CSS custom properties.

## Data Flow

```mermaid
flowchart LR
    A["User input (multiline textarea)"] --> B["Normalization (trim outer spaces, ASCII uppercase, detect non-ASCII & internal spaces)"]
    B --> C["Identifier classification (CIN / LLPIN / Unsupported)"]
    C --> D["Segment-by-segment validation (pure functions + data maps)"]
    D --> E["Decoded result + duplicate tracking + summary"]
    E --> F["Results presentation (summary, filters, desktop table / mobile cards, expandable breakdown, safe CSV export)"]
```

## Module Responsibilities

| Path | Responsibility |
| :--- | :--- |
| `src/types/identifier.ts` | Shared TypeScript interfaces for results, issues, segments, summaries, filters, and data tables. |
| `src/data/stateCodes.ts` | Verified, historical, and alternate MCA state/UT code map with safe `hasOwnProperty` lookup. |
| `src/data/companyTypes.ts` | Corroborated 3-letter CIN company type map with safe `hasOwnProperty` lookup. |
| `src/data/samples.ts` | Curated sample batch mixing real CINs, LLPINs, historical codes, duplicates, uncertain codes, and invalid inputs. |
| `src/lib/normalize.ts` | Line splitting (`\r\n`, `\n`, `\r`), conservative ASCII-only uppercasing, outer-whitespace trimming, non-ASCII and internal-whitespace detection. |
| `src/lib/validateCIN.ts` | Length check followed by independent per-segment CIN validation (no cascading errors on wrong length). |
| `src/lib/validateLLPIN.ts` | Structural LLPIN validation (`AAA-1234`) with missing-hyphen, separator, length, prefix, and suffix diagnostics. |
| `src/lib/parseIdentifiers.ts` | Orchestrates bulk parsing, classification, input-limit enforcement (`MAX_IDENTIFIERS = 5000`), duplicate tracking, and summary counts. |
| `src/lib/exportCSV.ts` | RFC 4180 CSV serialization with spreadsheet formula-injection neutralization and browser download helper. |
| `src/lib/formatDisplay.ts` | Pure display formatters (ensuring LLP fields explicitly show `Not applicable` / `Not encoded in LLPIN`). |
| `src/components/*` | Focused UI components: `Header`, `IdentifierInput`, `ResultsSummary`, `ResultsTable`, `ResultCard`, `ResultShared`, `EmptyState`, `FormatReference`, `Footer`. |
| `src/App.tsx` | State coordinator for input, stale-run detection, active filter, pagination (100 rows/page), expanded rows, and `aria-live` announcements. |

## Validation Status Model

Every non-blank line receives one of three non-ambiguous statuses (always communicated with icon + text label, never color alone):

- **`valid` ("Valid format")** — Structurally valid and all encoded codes are recognized. Historical/alternate state codes remain valid and attach an informational note.
- **`uncertain` ("Review" / "Unsupported / review")** — Structurally valid length and character classes, but contains an unrecognized/unsupported state or company type code that cannot be confirmed malformed without checking live MCA master data.
- **`invalid` ("Invalid")** — Definitively malformed structure, invalid characters (non-ASCII / internal spaces), future/zero year, missing hyphen, or unsupported identifier format. If an input has both a hard error and an unrecognized code, `invalid` takes precedence while still reporting every independent issue.
