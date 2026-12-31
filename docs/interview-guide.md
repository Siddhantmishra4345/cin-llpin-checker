# Interview & Technical Reference Guide

This document is a concise study reference for explaining, debugging, and modifying the **CIN & LLPIN Checker** during a technical review or live coding session.

## 1. The Project in Simple Terms
- It is a client-side web app built with **React, TypeScript (strict), and Vite**.
- Users paste multiple Indian corporate identifiers — one per line — and instantly see:
  - Whether each identifier is **Valid format**, **Unsupported / review (`uncertain`)**, or **Invalid**.
  - Exact reasons for any error or warning.
  - Decoded fields for CINs (entity type, listing status, NIC code, state/UT, incorporation year, company type, registration number).
  - Honest non-encoded labels for LLPINs (`Not applicable` / `Not encoded in LLPIN`).
  - Summary counts, status filters, expandable segment breakdowns, and formula-safe CSV export.
- All validation runs locally in the browser with deterministic TypeScript functions — no backend, database, or AI API calls at runtime.

## 2. Important Files & Responsibilities
- **`src/types/identifier.ts`**: Defines all TypeScript types (`ValidationResult`, `ValidationIssue`, `CinSegment`, `LlpinSegment`, `ParseOutcome`, etc.).
- **`src/data/stateCodes.ts`**: Dictionary mapping 2-letter state/UT codes (`MH`, `DL`, `OR`, `UR`, `CT`, `TG`, etc.) to names, statuses (`current`, `historical`, `alternate`), and explanatory notes.
- **`src/data/companyTypes.ts`**: Dictionary mapping 3-letter company types (`PTC`, `PLC`, `OPC`, `GOI`, `SGC`, `NPL`, `FLC`, `FTC`, `ULL`, `ULT`, `GAP`, `GAT`) to labels and descriptions.
- **`src/lib/normalize.ts`**: Splits lines (`\r\n`, `\n`, `\r`), trims outer whitespace, uppercases ASCII `a–z` only, and flags non-ASCII chars & internal whitespace.
- **`src/lib/validateCIN.ts`**: Validates a 21-character CIN segment by segment using code-point slicing (`Array.from`) so surrogate characters cannot shift positions.
- **`src/lib/validateLLPIN.ts`**: Validates `AAA-1234` (8 chars total including hyphen; 7 alphanumeric chars) and checks missing hyphens, non-ASCII dashes, length, prefix letters, and suffix digits.
- **`src/lib/parseIdentifiers.ts`**: Enforces `MAX_IDENTIFIERS` (5,000), skips blank lines, routes each line (`cin`, `llpin`, or `unknown`), marks duplicates, and computes summary stats.
- **`src/lib/exportCSV.ts`**: Builds RFC 4180 CSV with formula-injection protection and triggers browser download.
- **`src/lib/formatDisplay.ts`**: Shared display helpers for table rows and mobile cards.
- **`src/App.tsx`**: Holds UI state (`input`, `lastCheckedInput`, `outcome`, `activeFilter`, `expandedLines`, `page`, `announcement`).
- **`src/index.css`**: Design tokens (`:root` variables) and responsive styles (mobile cards `< 768px`, desktop table `≥ 768px`).

## 3. Input-to-Output Execution Flow
1. User enters text in `<textarea>` and clicks **Check identifiers** (or presses `Ctrl/⌘ + Enter`).
2. `App.tsx` calls `parseIdentifiers(input)`.
3. `splitLines` breaks the text on `\r\n`, `\r`, or `\n`.
4. Each line runs through `normalizeLine(raw, lineNumber)`. Blank lines are counted and skipped.
5. If non-blank line count exceeds `MAX_IDENTIFIERS` (5,000), `parseIdentifiers` returns `{ limitExceeded: true }` without truncating.
6. Otherwise, `classifyIdentifier` routes each line to `validateCIN`, `validateLLPIN`, or `buildUnknownResult`.
7. Duplicate tracking uses a `Map<string, number>` keyed by `normalizedInput` (first occurrence wins; later ones get `isDuplicate = true` and `firstSeenLine`).
8. `summary` counts totals by status, entity kind, and duplicates.
9. `App.tsx` updates state and announces the summary in an `aria-live="polite"` region.
10. `ResultsTable` renders the current 100-row slice as a table on desktop or stacked cards on mobile.

## 4. Common Live Modification Recipes

### Add a new company type code
1. Open `src/data/companyTypes.ts`.
2. Add the new 3-letter entry inside `COMPANY_TYPES` (with `code`, `label`, `description`).
3. Add a test case in `tests/validateCIN.test.ts` verifying it decodes correctly.
4. Run `npm run test`.

### Add or update a state code
1. Open `src/data/stateCodes.ts`.
2. Add or update the 2-letter key in `STATE_CODES` with `status: 'current' | 'historical' | 'alternate'` and optional `note`.
3. Add a corresponding test in `tests/validateCIN.test.ts`.

### Modify a validation rule (e.g., disallow incorporation year before 1850 as a warning)
1. Open `src/lib/validateCIN.ts`.
2. Locate step `4. Incorporation year (positions 9–12)`.
3. Add a new `IssueCode` in `src/types/identifier.ts` if introducing a distinct issue.
4. Push a `ValidationIssue` with `severity: 'warning'` (for `uncertain`) or `'error'` (for `invalid`).
5. Update `tests/validateCIN.test.ts` and re-run `npm run test`.

### Adjust the batch limit or pagination size
- Batch limit: `MAX_IDENTIFIERS` in `src/lib/parseIdentifiers.ts`.
- Rows per page: `PAGE_SIZE` in `src/App.tsx`.

### Change the UI theme color
- Update `--accent`, `--accent-hover`, `--accent-soft`, `--accent-border`, and `--accent-focus` in `src/index.css`.

## 5. Likely Technical Interview Questions
1. **Why not validate CIN with a single regex?** — A single regex only returns pass/fail. Validating each segment independently reports *all* errors in one pass (e.g., invalid listing status *and* future year *and* unknown state code) and avoids cascading noise when length is wrong.
2. **Why does `lookupStateCode` use `Object.prototype.hasOwnProperty.call`?** — To prevent prototype keys like `toString` or `constructor` from returning inherited `Object.prototype` methods as false matches.
3. **Why use ASCII-only uppercasing instead of `.toUpperCase()`?** — `.toUpperCase()` can fold Unicode characters (e.g., Turkish `ı` or Kelvin `K`) unexpectedly. Checking ASCII code ranges keeps lookalike detection honest.
4. **Why are `industryCode` and `registrationNumber` typed as `string | null` instead of `number | null`?** — Leading zeros are significant (`01100`, `000037`, `019786`); converting to numbers would lose them.
5. **Why is LLPIN length checked as 8 instead of 7?** — `AAA-1234` has 7 alphanumeric characters plus 1 mandatory hyphen = 8 characters total.
6. **How do you protect exported CSV files?** — `neutralizeCsvCell` prefixes values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` (even after leading spaces) with a single quote `'`, and `escapeCsvField` applies RFC 4180 quoting.
7. **How does the app handle 1,000+ identifiers smoothly?** — Parsing is O(n) with a `Map` for duplicate tracking (~1–5ms for 1,500 lines in Node), and the UI renders 100 rows per page so the DOM stays small.
8. **What happens if the user edits input after validating?** — `isStale` (`input !== lastCheckedInput`) displays a warning banner clarifying that the displayed results are from the previous validation run.
