# Testing & Independent Review Log

This document records the actual automated tests, browser QA checks, independent review findings, and fixes applied during development. No failed runs or bugs have been fabricated.

---

## 1. Automated Verification Summary

| Check | Command | Result |
| :--- | :--- | :--- |
| Unit tests (Vitest) | `npm run test` | **4 test files passed, 41/41 tests passed** |
| Linting (ESLint + `typescript-eslint` strict) | `npm run lint` | **0 errors, 0 warnings** |
| Type check & production build | `npm run build` (`tsc -b && vite build`) | **Succeeded in 730 ms** (`dist/assets/index-BfSUtTYY.js`: 196.88 kB, gzip 60.40 kB; CSS: 15.57 kB, gzip 3.48 kB) |

### Test Coverage (`tests/`)
- **`tests/normalize.test.ts` (6 tests):** Unix/Windows/CR newlines, ASCII-only uppercasing (no Unicode case-folding), non-ASCII lookalike & zero-width char detection, outer trimming & raw-input preservation, blank-line handling, ASCII digit/letter checks.
- **`tests/validateCIN.test.ts` (19 tests):** Verified corporate records (Reliance Industries, Bombay Dyeing `1879`, Google India, ONGC, NTPC, Gujarat State Electricity Corp., Uttarakhand `UR`, Chhattisgarh `CT`, Telangana `TG`, Odisha `OR`, Rainmatter Foundation `NPL`), leading zeros in NIC & registration numbers, all 12 documented company types, prototype-key safety, historical/alternate state codes (`DD`, `DN`, `TS`, `OD`, `UK`, `LA`), wrong length without cascading errors, invalid listing status, non-numeric NIC code, unknown state (`ZZ` → `uncertain`), unsupported company type (`XYZ` → `uncertain`), non-numeric/zero/future years, current year allowed, non-numeric registration number, multiple independent errors in one pass, Cyrillic lookalike rejection, and internal-whitespace rejection.
- **`tests/validateLLPIN.test.ts` (7 tests):** Real-world LLPINs (`AAC-4362`, `AAB-9850`, lowercase `aba-2030`) with no fabricated metadata, missing hyphen (`AAA1234`), wrong prefix digits/length, wrong suffix letters/length, non-standard Unicode dash lookalike, multiple hyphens, and internal whitespace.
- **`tests/parseAndExport.test.ts` (9 tests):** Empty and blank-only input, CRLF + original line numbers + duplicate tracking, HTML/script/formula/FCRN/200-char inputs, stray-hyphen CIN and short negative-number/date routing regression test, 1,500-identifier batch performance (`< 1s` assertion), `MAX_IDENTIFIERS` enforcement without truncation, CSV formula-injection neutralization (including whitespace-padded triggers), RFC 4180 quoting, and original/leading-zero/LLP metadata preservation.

---

## 2. Browser QA Results (`http://127.0.0.1:4173/`)

All 12 functional/accessibility checks were executed in a live browser against the production build served by `vite preview`:

1. **First-time empty state (1440px):** H1 heading `CIN & LLPIN Checker`, labelled textarea, disabled `Check identifiers` and `Clear` buttons, empty state panel, and footer disclaimer visible.
2. **Sample input:** Clicking `Load sample` produced `Total checked: 16`, `Valid format: 12`, `Unsupported / review: 1`, `Invalid: 3`, `Duplicates: 1`. Verified Reliance Industries (`L17110MH1973PLC019786`), `aac-4362` (`AAC-4362`, `Not applicable` / `Not encoded in LLPIN`), duplicate line 12, `ZZ` warning (`Review`), and line 14 reporting both future year and unsupported code `XYZ`.
3. **Expandable breakdown & format guide:** Line 1 expanded to 6 segment cards (`Pos 1` through `Pos 16–21`); format reference guide toggled cleanly.
4. **Status filters:** `Valid format (12)`, `Unsupported / review (1)`, `Invalid (3)`, `Duplicates (1)`, and `All (16)` all matched summary counts exactly.
5. **Stale results warning:** Editing input after validation immediately showed the warning banner marking displayed results as belonging to the previous run.
6. **Clear / reset:** Cleared textarea, removed results, restored empty state.
7. **Mixed input & XSS safety:** `<script>alert(1)</script>` rendered safely as literal text with zero alert dialog; `  l17110mh1973plc019786  ` validated with `Trimmed` and `Uppercased` badges; `AAA1234` flagged missing hyphen; 20-char CIN flagged `Expected 21` / `received 20`.
8. **CSV export:** Downloaded `cin-llpin-validation-results.csv` cleanly (`3,105` bytes for 16-row sample, header + 16 rows).
9. **Large batch (1,200 lines):** Validated all 1,200 identifiers with `Total checked = 1,200`, `Valid format = 1,200`, `Duplicates = 1,198`; paginated cleanly at 100 rows per page (`Page 1 of 12` → `Page 2 of 12`).
10. **Whitespace-only input:** Kept count at `0 identifiers · max 5,000` and `Check identifiers` disabled.
11. **Responsive viewports (`1440×900`, `768×1024`, `375×812`):** Zero document horizontal overflow after fixes (see Section 3).
12. **Keyboard navigation & shortcuts:** Clear focus rings when tabbing across controls; both `Ctrl+Enter` and `⌘+Enter` triggered validation from the textarea.
13. **Console & network:** Zero console errors, zero console warnings, zero failed asset requests.

---

## 3. Genuine Issues Discovered & Fixed

### Issue 1: Fast Refresh lint warnings in `ResultShared.tsx`
- **Problem:** ESLint reported 4 `react-refresh/only-export-components` warnings because `src/components/ResultShared.tsx` exported both React components and pure display-formatting functions.
- **How discovered:** Running `npm run lint` after the initial build.
- **Fix:** Moved `formatListing`, `formatState`, `formatYear`, and `formatCompanyType` into [`src/lib/formatDisplay.ts`](../src/lib/formatDisplay.ts).
- **Outcome:** ESLint now passes with **0 errors and 0 warnings**.

### Issue 2: `tsc -b` DOM lib errors when type-checking `tests/`
- **Problem:** `tsconfig.node.json` included `tests/` with only `"lib": ["ES2023"]`, causing 9 TS errors on `performance.now()` and DOM globals in `src/lib/exportCSV.ts` (imported by `tests/parseAndExport.test.ts`).
- **How discovered:** Running `npm run build` (`tsc -b && vite build`).
- **Fix:** Added `"DOM"` and `"DOM.Iterable"` to `lib` in `tsconfig.node.json`.
- **Outcome:** Strict `tsc -b` build passes cleanly.

### Issue 3: Misrouting of stray-hyphen CINs and tiny negative numbers in `classifyIdentifier`
- **Problem:** Strings like `L17110-MH1973PLC01978` (21 chars with a stray hyphen) matched `/^[A-Za-z0-9-]+$/` and were routed to `validateLLPIN` instead of `validateCIN`. Short negative numbers like `-10` also matched `charLength <= 12` and routed to `validateLLPIN`.
- **How discovered:** Independent critical code review after initial implementation.
- **Fix:** Updated `classifyIdentifier` in [`src/lib/parseIdentifiers.ts`](../src/lib/parseIdentifiers.ts) to route 18–24 char near-CIN strings (even with stray hyphens) to `validateCIN`, and restrict hyphenated LLPIN routing to plausible lengths (`6–12` chars) excluding dates (`YYYY-MM-DD`) and tiny negative numbers.
- **Regression test:** Added test in `tests/parseAndExport.test.ts` covering `L17110-MH1973PLC01978` (expects `company` + `CIN_INVALID_STATE_FORMAT`), `-10`, and `2026-01-01` (both expect `unknown` + `UNSUPPORTED_IDENTIFIER`).

### Issue 4: Identifier wrapping at `1440px`, table clipping at `768px`, and orphan digit at `375px`
- **Problem:** During first-pass browser QA:
  - At `1440px`, 21-character CINs wrapped across 3 lines inside the table `IDENTIFIER` column.
  - At `768px` tablet width, keeping the full desktop table active required horizontal scrolling inside the table wrapper.
  - At `375px` mobile width, placing the status badge beside the CIN caused a single orphan digit (`L17110MH1973PLC01978` / `6`).
  - Non-segmentable invalid rows hid `"Show breakdown"` on mobile cards but still showed an empty expand chevron on desktop.
- **How discovered:** Live browser inspection across `1440×900`, `768×1024`, and `375×812`.
- **Fix:** Widened container `--max-width` to `1320px`; applied `white-space: nowrap` (`.is-compact`) for identifiers `≤ 24` chars; switched the table/card breakpoint from `768px` to `1024px` with a 2-column card grid on tablets (`680px–1023px`); placed `Line X` + `StatusBadge` on the top row above the full-width CIN on mobile cards; and aligned desktop expand-button visibility with mobile cards. Also clarified the export button label as `Export CSV (all)` when a status filter is active.
- **Re-verification:** Hard-reloaded `http://127.0.0.1:4173/` and confirmed single-line CINs at `1440px` (`163.3px × 19.4px`), 2-column card grid with zero clipping at `768px`, single-line CINs with zero orphan digit at `375px`, and `Export CSV (all)` toggle when filtered.
