# Testing & Independent Review Log

This document records the actual automated tests, browser QA checks, independent review findings, and fixes applied during development. No failed runs or bugs have been fabricated.

---

## 1. Automated Verification Summary

| Check | Command | Result |
| :--- | :--- | :--- |
| Unit tests (Vitest 4.1.12) | `npm run test` | **4 test files passed, 44/44 tests passed** (260 ms) |
| Linting (ESLint + `typescript-eslint` strict) | `npm run lint` | **0 errors, 0 warnings** |
| Security audit (`npm audit`) | `npm audit` | **0 vulnerabilities** (after upgrading devDependency `vitest` from `2.1.9` → `4.1.12`) |
| Type check & production build | `npm run build` (`tsc -b && vite build`) | **Succeeded in 780 ms** (`dist/assets/index-DQXeY1LG.js`: 201.11 kB, gzip 61.44 kB; CSS: 15.68 kB, gzip 3.50 kB) |

### Test Coverage (`tests/`)
- **`tests/normalize.test.ts` (6 tests):** Unix/Windows/CR newlines, ASCII-only uppercasing (no Unicode case-folding), non-ASCII lookalike & zero-width char detection, outer trimming & raw-input preservation, blank-line handling, ASCII digit/letter checks.
- **`tests/validateCIN.test.ts` (19 tests):** Verified corporate records (Reliance Industries, Bombay Dyeing `1879`, Google India, ONGC, NTPC, Gujarat State Electricity Corp., Uttarakhand `UR`, Chhattisgarh `CT`, Telangana `TG`, Odisha `OR`, Rainmatter Foundation `NPL`), leading zeros in NIC & registration numbers, all 12 documented company types, prototype-key safety, historical/alternate state codes (`DD`, `DN`, `TS`, `OD`, `UK`, `LA`), wrong length without cascading errors, invalid listing status, non-numeric NIC code, unknown state (`ZZ` → `uncertain`), unsupported company type (`XYZ` → `uncertain`), non-numeric/zero/future years, current year allowed, non-numeric registration number, multiple independent errors in one pass, Cyrillic lookalike rejection, and internal-whitespace rejection.
- **`tests/validateLLPIN.test.ts` (7 tests):** Real-world LLPINs (`AAC-4362`, `AAB-9850`, lowercase `aba-2030`) with no fabricated metadata, missing hyphen (`AAA1234`), wrong prefix digits/length, wrong suffix letters/length, non-standard Unicode dash lookalike, multiple hyphens, and internal whitespace.
- **`tests/parseAndExport.test.ts` (12 tests):** Empty and blank-only input, CRLF + original line numbers + duplicate tracking, HTML/script/formula/FCRN/200-char inputs, stray-hyphen CIN, `F-01234`, `AAA_1234`/`AAA/1234`, CIN-shaped punctuation (`_`, `/`, `.`, `:`, multiple `-`) vs. arbitrary text/URLs/formulas, `MAX_INPUT_CHARS` (250,000) rejection without truncation, 1,500-identifier and exact 5,000-identifier max-batch tests, `MAX_IDENTIFIERS` enforcement without truncation, CSV formula-injection neutralization (including whitespace-padded triggers), RFC 4180 quoting, and original/leading-zero/LLP metadata preservation.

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

---

## 4. Final Senior-Engineer Audit Findings & Fixes

### Issue 5: `F-01234` (FCRN with hyphen) misrouted to LLPIN validation
- **Problem:** `FCRN_LIKE` was checked *after* `if (value.includes('-'))`, so `F01234` showed the FCRN hint while `F-01234` routed to `validateLLPIN` and reported three noisy LLPIN errors.
- **How discovered:** Adversarial 51-case stress-test script run during final audit.
- **Fix:** Moved `if (FCRN_LIKE.test(value)) return 'unknown';` to the top of `classifyIdentifier` in `src/lib/parseIdentifiers.ts`.
- **Regression test:** Added `F-01234` assertion in `tests/parseAndExport.test.ts`.

### Issue 6: `AAA_1234` / `AAA/1234` gave generic unsupported error instead of separator error
- **Problem:** Unicode dashes (`AAA–1234`) triggered `LLPIN_NON_STANDARD_SEPARATOR`, whereas ASCII wrong separators (`AAA_1234`, `AAA/1234`) fell through to `UNSUPPORTED_IDENTIFIER`.
- **How discovered:** Adversarial 51-case stress-test script.
- **Fix:** Added `LLPIN_ALT_SEPARATOR_REGEX` in `src/lib/parseIdentifiers.ts` and widened separator detection in `src/lib/validateLLPIN.ts`.
- **Regression test:** Added `AAA_1234` and `AAA/1234` assertions in `tests/parseAndExport.test.ts`.

### Issue 7: Cascading offset errors on 21-char CIN containing an unexpected hyphen
- **Problem:** `L17110-MH1973PLC01978` shifted all downstream segment positions by 1, producing 4 misleading segment errors (`state`, `year`, `companyType`, `registrationNumber`).
- **How discovered:** Adversarial 51-case stress-test script.
- **Fix:** Added dedicated `CIN_UNEXPECTED_PUNCTUATION` issue code in `src/types/identifier.ts` and short-circuited with a single clear error in `src/lib/validateCIN.ts`.
- **Regression test:** Verified `issues` length is `1` with code `CIN_UNEXPECTED_PUNCTUATION` in `tests/parseAndExport.test.ts` and confirmed live in browser.

### Issue 8: Telangana code `TS` under-classified as `alternate` instead of corroborated `current`
- **Problem:** Independent verification found a real active 2024 MCA record using `TS` (`U62090TS2024PTC181435`, Little Odisha Technologies Private Limited, ROC Hyderabad), alongside 8 additional corroborated state/UT records (`AR`, `ML`, `MN`, `MZ`, `NL`, `PB`, `PY`, `TR`).
- **How discovered:** Second-pass corporate record verification against ZaubaCorp.
- **Fix:** Upgraded `TS` to `status: 'current'` and recorded the corroborated examples in `src/data/stateCodes.ts` and `docs/research.md`.
- **Regression test:** Verified `U62090TS2024PTC181435` produces `valid` with `0` issues in `tests/validateCIN.test.ts` and confirmed live in browser.

### Issue 9: Duplicated `deriveStatus` and input-integrity helpers
- **Problem:** `validateCIN.ts` and `validateLLPIN.ts` duplicated identical `deriveStatus` and `buildPreIssues` logic.
- **How discovered:** Maintainability review of `src/lib/`.
- **Fix:** Consolidated `deriveStatus` and `buildInputIssues` into `src/lib/normalize.ts`.

### Issue 10: UX/a11y polish (`Needs review` badge, landmark naming, mobile summary symmetry)
- **Problem:** Row badge `"Review"` was terser than `"Unsupported / review"`; `<section>` and `<textarea>` shared the `"Corporate identifiers"` accessible name; on `375px` mobile the 5th summary card sat alone on row 3.
- **How discovered:** Final desktop/mobile browser QA review.
- **Fix:** Renamed badge to `"Needs review"` with an explanatory `title` attribute; set `aria-label="Identifier input"` on the input `<section>`; spanned the first summary card (`Total checked`) across 2 columns on `< 640px`.

### Final 5,000-identifier & 5,001-identifier Verification
- **Engine benchmark (Node):** `parseIdentifiers` parsed **5,000** mixed identifiers in **25.26 ms**; `buildResultsCsv` generated **1,123,804 bytes** in **8.80 ms**; LLPIN metadata leak check passed (**0 leaks**).
- **Live browser verification:** Validated 5,000 mixed identifiers in **876 ms** (`Page 1 of 50`, filter `Unsupported / review` → `1,250` rows / `Page 1 of 13`), exported `cin-llpin-validation-results_1.csv` (`1,151,479 bytes`), and verified 5,001 identifiers trigger the red `"Input limit exceeded"` alert with no results rendered and zero truncation.

---

## 5. External Review Targeted Corrections

### Issue 11: Conflicting `FLC` company-type definition
- **Problem:** `FLC` was previously labelled unconditionally as `"Financial Lease Company (Public)"`, matching secondary compliance blogs, even though a published corporate record (`U63040DL1984FLC210663`, *American Express Foreign Exchange Services India Limited*) is not a financial leasing company and foreign-company documentation creates conflicting interpretations.
- **Fix:** Marked `FLC` with `uncertainMeaning: true` in `src/data/companyTypes.ts` and emitted `CIN_DISPUTED_COMPANY_TYPE` (`warning` → `Needs review`) in `src/lib/validateCIN.ts`, explicitly communicating the conflict.
- **Regression test:** Updated `tests/validateCIN.test.ts` to assert `U63040DL1984FLC210663` returns `uncertain` with `CIN_DISPUTED_COMPANY_TYPE`.

### Issue 12: General/legacy abbreviations (`CG`, `OD`, `UA`, `UK`, `UT`) treated as `valid`
- **Problem:** `CG`, `OD`, `UA`, `UK`, and `UT` were accepted as `valid` with informational notes even though no live corporate CIN records using those codes were retrieved during research (corroborated records use `CT`, `OR`, and `UR`).
- **Fix:** Added `status: 'uncorroborated'` on `StateCodeEntry` and emitted `CIN_UNCORROBORATED_STATE_CODE` (`warning` → `Needs review`) while keeping the decoded state name visible for context.
- **Regression test:** Updated `tests/validateCIN.test.ts` to verify all five return `uncertain` with `CIN_UNCORROBORATED_STATE_CODE`.

### Issue 13: CIN-shaped strings with stray punctuation (`_`, `/`, `.`, `:`) fell through to generic error
- **Problem:** Only `-` was accepted in near-CIN routing, so `L17110_MH1973PLC01978` or `L17110/MH1973PLC01978` returned a generic `UNSUPPORTED_IDENTIFIER`.
- **Fix:** Extended `classifyIdentifier()` in `src/lib/parseIdentifiers.ts` with a conservative prefix check (`CIN_LIKE_PREFIX_REGEX`), max 2 punctuation characters, and exclusions for `<`, `>`, `://`, `//`, and formula prefixes (`=`, `+`, `@`). Extended `CIN_UNEXPECTED_PUNCTUATION` detection in `src/lib/validateCIN.ts` to name every offending character.
- **Regression test:** Added test in `tests/parseAndExport.test.ts` covering `_`, `/`, `.`, `:`, double `-`, plus non-CIN negatives (`HELLO_WORLD_123456789`, `https://example.com/a`, `=SUM(A1:A10)+SUM(B1:B)`).

### Issue 14: No overall input character cap
- **Problem:** A single extremely long pasted line or multi-megabyte payload bypassed the 5,000-line limit.
- **Fix:** Added `MAX_INPUT_CHARS = 250_000` checked *before* line splitting/normalization in `src/lib/parseIdentifiers.ts` (and short-circuited in `countNonEmptyLines`), with a clear red alert banner in `IdentifierInput.tsx` and zero silent truncation (no HTML `maxLength`).
- **Regression test:** Added test in `tests/parseAndExport.test.ts` verifying `MAX_INPUT_CHARS + 1` rejects instantaneously with `charLimitExceeded: true`.

### Issue 15: Stale CSV export label & filename after editing input
- **Problem:** When input was edited after validation, the export button still read `Export CSV`, risking accidental download of outdated results.
- **Fix:** Changed button label to `Export CSV (previous run)` with an explicit tooltip, updated the stale warning banner to mention both results and CSV export, and appended `-previous-run` to the downloaded filename when `isStale` is true.

### Issue 16: `devDependencies` advisories in `vitest@2.1.9`
- **Problem:** `npm audit` reported 6 advisories (3 moderate, 3 critical), all in `devDependencies` (`vitest@2.1.9`, `@vitest/mocker`, `tinypool`, `vite-node`, `esbuild@0.21`); `npm audit --omit=dev` already reported `0 vulnerabilities`.
- **Fix:** Upgraded `vitest` directly to `^4.1.12` (compatible with `vite@6.4.6` and Node `>=20`, without `--force`). Re-running `npm audit` now reports **`found 0 vulnerabilities`**.
