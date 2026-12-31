# Architecture & Design Decisions

## 1. Client-Side Architecture (No Backend or Database)
- **Decision:** Run 100% in the browser using static React + TypeScript assets built by Vite.
- **Why:** Format validation and code decoding require zero server state, zero user accounts, and zero secrets. Client-side execution keeps deployment trivial (single static bundle), works offline after load, and ensures pasted corporate identifiers never leave the user's machine — important for Chartered Accountants and lawyers handling sensitive client lists.
- **Rejected alternative:** A Node/Python API server or live MCA scraping proxy. Scraping MCA faces rate limits, CAPTCHAs, fragility, and legal/terms-of-service concerns, and adds hosting/maintenance overhead for no benefit to deterministic format checking.

## 2. Deterministic Rules Over Runtime AI
- **Decision:** Implement all parsing and validation with deterministic pure TypeScript functions.
- **Why:** CIN and LLPIN validation is rule-based. Calling an LLM at runtime would add latency, API cost, privacy exposure, and hallucination risk (e.g., inventing state codes or miscounting digits). AI was used during development, not as a runtime dependency.

## 3. Separation of Validation Engine from UI
- **Decision:** Isolate `src/lib/` and `src/data/` from React components.
- **Why:** Pure functions are fast to test in Node (Vitest runs all unit tests in milliseconds without jsdom), easy to audit during a code review, and reusable if the engine is later embedded in a CLI, spreadsheet plugin, or backend service.

## 4. Distinguishing `uncertain` ("Review") from `invalid`
- **Decision:** Use a three-tier status model: `valid`, `uncertain`, `invalid`.
- **Why:** State and company type code registries evolve over time, and third-party guides disagree on several aliases (`OD`/`OR`, `CT`/`CG`, `TS`/`TG`, `UK`/`UR`/`UT`, `PN`, `TZ`, `PLN`). Treating an unrecognized alphabetic state or company code as `uncertain` prevents false certainty while keeping it clearly separated from `Valid format`. Definitively malformed inputs (wrong length, non-digits in numeric slots, future year, missing hyphen, non-ASCII lookalikes) are always `invalid`.

## 5. Never Fabricating LLPIN Metadata
- **Decision:** Display `Not applicable` for listing status and `Not encoded in LLPIN` for state and incorporation year on every LLPIN result (and in CSV exports).
- **Why:** LLPINs are sequential identifiers (`AAA-1234`) that carry no geographic, listing, or incorporation-year encoding. Leaving those fields explicitly labelled avoids misleading professionals.

## 6. Conservative Normalization
- **Decision:** Trim only leading/trailing whitespace and convert only ASCII `a–z` to `A–Z`. Preserve internal spaces, punctuation, raw input, and Unicode lookalikes.
- **Why:** Silently stripping internal spaces or normalizing Unicode confusables (like Cyrillic `М` or en-dash `–`) could turn a broken/spoofed identifier into a "valid" one and mask real data-entry bugs.

## 7. Input Limit (5,000) & Pagination (100 Rows/Page)
- **Decision:** Accept up to `MAX_IDENTIFIERS = 5000` non-blank lines per run; refuse larger batches explicitly without truncating; paginate rendered rows at 100 per page while exporting all results to CSV.
- **Why:** Exceeds the 1,000+ batch requirement with generous headroom while protecting the browser from massive paste accidents and keeping DOM updates instant even for multi-thousand-line batches.

## 8. Duplicate Handling
- **Decision:** Flag subsequent occurrences of the same normalized value with `isDuplicate: true` and `firstSeenLine`, without deleting rows or turning valid identifiers into invalid ones.
- **Why:** Input order and original line numbers are preserved so CAs and lawyers can trace duplicates directly back to their source spreadsheet or document.

## 9. Stale Result Warning
- **Decision:** Keep the previous run's results visible when the user edits the textarea, paired with a prominent warning banner stating that the results belong to the previous validation run.
- **Why:** Lets users compare before/after tweaks without losing context, while preventing anyone from mistaking old output for validation of newly pasted text.

## 10. CSV Formula-Injection Protection
- **Decision:** Prefix any cell whose raw or left-trimmed value starts with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote (`'`), and apply RFC 4180 quoting.
- **Why:** Users open exported CSVs in Excel or Google Sheets. Neutralizing formula triggers prevents spreadsheet code execution when untrusted inputs (like `=cmd|...` or `   =HYPERLINK(...)`) are pasted into the checker.

## 11. Plain CSS Design Tokens & No Extra Libraries
- **Decision:** Use plain CSS custom properties in `src/index.css` instead of Tailwind, Redux, Zustand, or a component kit.
- **Why:** Zero unnecessary abstraction, small production bundle (~60 kB gzipped), and straightforward to read or tweak live during an interview.
