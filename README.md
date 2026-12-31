# CIN & LLPIN Checker

A fast, client-side web utility for validating and decoding Indian **Corporate Identity Numbers (CINs)** and **Limited Liability Partnership Identification Numbers (LLPINs)** in bulk.

Designed for Chartered Accountants, lawyers, business owners, and compliance professionals. Built with **React, TypeScript (strict mode), Vite, plain CSS design tokens, Lucide React, and Vitest**.

> **Disclaimer:** This tool performs deterministic *format and structure validation* locally in your browser. It does **not** connect to the Ministry of Corporate Affairs (MCA) database and cannot confirm whether an entity actually exists, is active, or is compliant. Always verify live registration status on the official MCA portal.
>
> *Independent take-home project inspired by FileSure's domain — not an official FileSure product.*

---

## Features

- **Bulk validation (one identifier per line):** Supports Unix (`\n`), Windows (`\r\n`), and legacy CR (`\r`) line endings, blank-line ignoring, outer-whitespace trimming, and ASCII-only lowercase-to-uppercase normalization.
- **Segment-by-segment CIN validation:** Validates listing status (`L`/`U`), 5-digit NIC industry code (leading zeros preserved), state/UT code (corroborated current/historical codes; uncorroborated abbreviations like `CG`, `OD`, `UA`, `UK`, `UT` flagged `Needs review`), incorporation year (no arbitrary minimum year; rejects `0000` and future years), 3-letter company type (11 corroborated codes + `FLC` flagged `Needs review` due to conflicting docs), and 6-digit registration number (leading zeros preserved).
- **Honest LLPIN validation (`AAA-1234`):** Distinguishes missing hyphens, non-ASCII dashes, invalid length, invalid prefix letters, and invalid suffix digits. Never fabricates unencoded fields (displays `Not applicable` for listing status and `Not encoded in LLPIN` for state and year).
- **Clear three-tier status model:** Separates **`Valid format`**, **`Unsupported / review`** (unknown state or company type code that cannot be confirmed malformed offline), and **`Invalid`** (definitively malformed input).
- **Conservative normalization:** Preserves raw input and original line numbers. Does **not** silently strip internal spaces, punctuation, or Unicode lookalikes (e.g., Cyrillic letters, en-dashes, zero-width spaces).
- **Duplicate tracking & stale-result protection:** Flags duplicate normalized values with the first line seen without discarding input rows, warns clearly if you edit the textarea after running a check, and labels stale exports `Export CSV (previous run)` (`-previous-run.csv`).
- **Large-batch protection (up to 5,000 identifiers / 250,000 characters):** Processes thousands of lines efficiently in memory and paginates rendered rows (100 per page). Refuses oversized batches or giant single lines explicitly without silently truncating.
- **Safe CSV export:** Preserves original and normalized values, quotes fields per RFC 4180, and neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`, including whitespace-padded triggers).
- **Responsive & accessible:** Full table on desktop (`≥ 1024px`), 2-column cards on tablet (`680px–1023px`), single-column cards on mobile (`375px`), icons + labels (never color alone), keyboard shortcut (`Ctrl/⌘ + Enter`), visible focus indicators, and `aria-live` result announcements.
- **100% private & local:** No backend, database, authentication, runtime LLM, or external API calls. Pasted identifiers never leave your browser.

---

## Tech Stack

- **UI:** React 18, TypeScript 5.6 (`strict` + `noUncheckedIndexedAccess`), Vite 6
- **Styling:** Plain CSS with reusable custom-property design tokens (`src/index.css`)
- **Icons:** Lucide React
- **Testing:** Vitest 4 (pure Node environment for the validation engine)
- **Linting:** ESLint 9 with `typescript-eslint` strict rules

---

## Getting Started

```bash
npm install
npm run dev
```

### Available Commands

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Vite development server |
| `npm run test` | Run all automated unit tests once with Vitest |
| `npm run test:watch` | Run Vitest in interactive watch mode |
| `npm run lint` | Run ESLint (strict TypeScript rules) |
| `npm run build` | Type-check (`tsc -b`) and build production bundle to `dist/` |
| `npm run preview` | Serve the production `dist/` build locally |

---

## System Architecture

Business logic, data mappings, and UI are strictly separated:

```text
cin-checker/
├── src/
│   ├── components/         # Header, Input, Summary, Table, Card, Shared, EmptyState, FormatReference, Footer
│   ├── data/               # stateCodes.ts, companyTypes.ts, samples.ts
│   ├── lib/                # Pure functions: normalize, validateCIN, validateLLPIN, parseIdentifiers, exportCSV, formatDisplay
│   ├── types/              # Strongly typed result, issue, segment, and filter definitions
│   ├── App.tsx             # Stateful UI shell & pagination
│   ├── main.tsx
│   └── index.css           # Design tokens & responsive styles
├── tests/                  # Vitest unit tests (44 tests across 4 files)
├── docs/
│   ├── research.md         # Sources, verified rules, historical codes & uncertainties
│   ├── architecture.md     # Mermaid data-flow diagram & module guide
│   ├── decisions.md        # Key architectural trade-offs
│   ├── testing.md          # Test results, browser QA & real issues fixed
│   └── interview-guide.md  # Technical walkthrough & modification recipes
├── ai-chats/               # Placeholder for genuine unedited AI chat exports
├── vercel.json             # Static deployment config for Vercel
└── package.json
```

See [`docs/architecture.md`](docs/architecture.md) for the data-flow diagram and [`docs/decisions.md`](docs/decisions.md) for design trade-offs.

---

## Validation Examples

```text
L17110MH1973PLC019786   # Valid format — Listed, MH, 1973, PLC (Reliance Industries)
L17120MH1879PLC000037   # Valid format — Listed, MH, 1879, PLC (Bombay Dyeing, 19th century)
U72900KA2003PTC033028   # Valid format — Unlisted, KA, 2003, PTC (Google India)
L74899DL1993GOI054155   # Valid format — Listed, DL, 1993, GOI (ONGC)
U40109UR2001SGC025867   # Valid format — Unlisted, UR (Uttarakhand), 2001, SGC
U40108CT2003SGC015820   # Valid format — Unlisted, CT (Chhattisgarh), 2003, SGC
U40102OR2004SGC007553   # Valid format — Unlisted, OR (Odisha, historical code), 2004, SGC
U65923TG2014SGC095085   # Valid format — Unlisted, TG (Telangana), 2014, SGC
U72900KA2016NPL093525   # Valid format — Unlisted, KA, 2016, NPL (Section 8)
aac-4362                # Valid format — LLPIN (uppercased; state/year not encoded)
L17110ZZ1973PLC019786   # Review (uncertain) — unrecognized state code ZZ
L17110MH2099XYZ019786   # Invalid — future year 2099 AND unsupported type XYZ
L17110MH1973PLC01978    # Invalid — expected 21 characters, received 20
AAA1234                 # Invalid — missing hyphen in LLPIN
```

---

## Research References & Known Limitations

Key references, corroborated corporate records, and historical state-code discrepancies (`CT`/`CG`, `UR`/`UA`/`UK`/`UT`, `OR`/`OD`, `TG`/`TS`, `DD`/`DN`) are documented in [`docs/research.md`](docs/research.md).

**Known limitations:**
- Format validation does **not** verify actual company/LLP existence or compliance status.
- CINs and LLPINs do not carry a publicly documented checksum digit, so typos preserving segment types cannot be detected offline.
- NIC industry codes are validated as 5 ASCII digits only (no offline industry-name lookup table).
- `FLC` has conflicting interpretations across secondary guides vs. published records (`U63040DL1984FLC210663`) and is flagged `Needs review` pending official MCA verification.
- Uncorroborated general/legacy state abbreviations (`CG`, `OD`, `UA`, `UK`, `UT`) and isolated blog aliases (`PN`, `TZ`, `PD`, `PLN`) are flagged `Needs review` rather than hard-coded as valid.
- Foreign identifiers (`FCRN`, `FLLPIN`) are out of scope.
- When opening exported CSVs in Excel, import NIC and registration-number columns as **Text** if you want Excel itself to preserve leading zeros visually (the raw CSV retains them verbatim).

---

## Testing

Run the full automated verification suite:

```bash
npm run test
npm run lint
npm run build
```

Current status: **44/44 Vitest tests passing**, **0 ESLint errors/warnings**, **0 `npm audit` vulnerabilities**, and **production build passing**. Full browser QA notes and discovered fixes are recorded in [`docs/testing.md`](docs/testing.md).

---

## Deployment (Vercel)

This repository includes `vercel.json` configured for a zero-secret static Vite deployment:

```bash
# Option 1: Vercel CLI
npx vercel --prod

# Option 2: Connect the GitHub repository in the Vercel dashboard
# Framework Preset: Vite | Build Command: npm run build | Output Directory: dist
```

No environment variables, API keys, or authentication are required.

---

## AI Chat Submission

Before submitting, export your full, unedited AI development conversation(s) as Markdown and place them inside [`ai-chats/`](ai-chats/README.md).
