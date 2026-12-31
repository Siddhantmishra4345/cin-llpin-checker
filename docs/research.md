# CIN & LLPIN Research Notes

This document records the research performed before implementing the validation engine for the **CIN & LLPIN Checker**. Only sources actually retrieved during this session are cited, and unverified third-party claims are explicitly separated from corroborated facts.

> **Research limitation:** Direct automated retrieval of static PDF specification sheets on `mca.gov.in` was not available in the search session; `mca.gov.in` pages appeared only as summarized search references. Accordingly, rules were cross-checked against multiple Government of India / PSU / regulatory references (`ntpc.co.in`, `optcl.co.in`, `cspc.co.in`, `ddd.gov.in`, `ddvat.gov.in`, `fiuindia.gov.in`, `bseindia.com`, `data.gov.in` summaries) and real corporate master-data records mirrored by established registries (`zaubacorp.com`, `tofler.in`, `bloomberg.com`, `falconebiz.com`).

---

## 1. Verified CIN Structure (21 Characters)

Every company registered in India under the Ministry of Corporate Affairs (MCA) receives a **21-character ASCII alphanumeric** Corporate Identity Number (CIN), segmented into six fixed-position blocks:

| Positions (1-indexed) | Length | Field | Verified Rule |
| :--- | :---: | :--- | :--- |
| 1 | 1 | Listing status | `L` (Listed on a recognized stock exchange) or `U` (Unlisted). |
| 2–6 | 5 | Industry / NIC code | Five numeric digits (`0–9`) based on India's National Industrial Classification (NIC). Leading zeros are significant (e.g., `01xxx` for agriculture). |
| 7–8 | 2 | State / UT code | Two uppercase letters identifying the state or union territory ROC jurisdiction at incorporation. |
| 9–12 | 4 | Incorporation year | Four numeric digits (`YYYY`) representing the calendar year of incorporation. |
| 13–15 | 3 | Company type code | Three uppercase letters denoting legal category / ownership classification. |
| 16–21 | 6 | Registration number | Six numeric digits (`0–9`) assigned sequentially by the ROC. Leading zeros are significant (e.g., `000037`, `019786`). |

### Key empirical findings
- **No arbitrary minimum incorporation year:** The Bombay Dyeing and Manufacturing Company Limited has CIN `L17120MH1879PLC000037` (incorporated in **1879**). Enforcing a minimum year like `1956` or `1900` would falsely reject legitimate Indian companies. The engine only rejects `0000` and years greater than the current calendar year.
- **Leading zeros must be preserved as strings:** Both NIC codes (e.g., `01100` for agriculture division `01`) and registration numbers (e.g., `000037` for Bombay Dyeing, `007966` for NTPC, `019786` for Reliance Industries) carry leading zeros.
- **NIC codes can change over time:** Published corporate records for Indian Oil Corporation Limited show `L19201MH1959GOI011388` (updated from `L23201...` following industrial classification updates). Therefore, this tool validates that positions 2–6 are five ASCII digits without assuming a static list of currently active NIC codes.

---

## 2. Company Type / Ownership Codes (Positions 13–15)

The following 12 three-letter codes are consistently corroborated across multiple corporate-law and registry references and are implemented in [`src/data/companyTypes.ts`](../src/data/companyTypes.ts):

| Code | Meaning | Corroborated Real Example (if retrieved) |
| :--- | :--- | :--- |
| `PTC` | Private Limited Company | `U72900KA2003PTC033028` (Google India Private Limited) |
| `PLC` | Public Limited Company | `L17110MH1973PLC019786` (Reliance Industries Limited) |
| `OPC` | One Person Company | Format documented under Companies Act, 2013 |
| `GOI` | Central Government Company (Government of India) | `L74899DL1993GOI054155` (ONGC); `L40101DL1975GOI007966` (NTPC) |
| `SGC` | State Government Company | `U40100GJ1993SGC019988` (Gujarat State Electricity Corp.) |
| `NPL` | Not-for-Profit License Company (Section 8 / former Section 25) | `U72900KA2016NPL093525` (Rainmatter Foundation) |
| `FLC` | **Disputed / Needs Verification** — secondary guides say "Financial Lease Company (Public)", while corporate records & foreign-company docs associate it with foreign/public classifications | `U63040DL1984FLC210663` (American Express Foreign Exchange Services India Limited — FX/travel, not financial leasing) |
| `FTC` | Subsidiary of a Foreign Company (Private) | Multiple Indian corporate-law guides |
| `ULL` | Public Company with Unlimited Liability | Multiple Indian corporate-law guides |
| `ULT` | Private Company with Unlimited Liability | Multiple Indian corporate-law guides |
| `GAP` | General Association — Public (Limited by Guarantee) | Multiple Indian corporate-law guides |
| `GAT` | General Association — Private (Limited by Guarantee) | Multiple Indian corporate-law guides |

### Notable nuances, conflicting `FLC` definition & excluded uncorroborated codes
- **Conflict on `FLC`:** Multiple secondary compliance websites (`taxguru.in`, `capreetiaggarwal.com`, `incorpx.io`, `muds.co.in`) repeat `"Financial Lease Company (Public)"` without linking to an official MCA code table. However, at least one real corporate record carrying `FLC` is **`U63040DL1984FLC210663`** (*American Express Foreign Exchange Services India Limited*, travel/foreign-exchange activities, not financial leasing), and foreign-company guidance often pairs `FLC` with `FTC` (private foreign subsidiary). Because primary official MCA PDF documentation was not directly accessible to conclusively resolve the conflict, `FLC` is flagged as **`uncertain` (`Needs review`)** in `src/data/companyTypes.ts` with a warning describing both interpretations.
- Foreign-owned Indian subsidiaries do **not** always carry `FTC` — for example, Microsoft Corporation (India) Private Limited (`U74899DL1988PTC032549`), Google India Private Limited (`U72900KA2003PTC033028`), and Amazon Seller Services Private Limited (`U73100KA2010PTC053234`) all carry `PTC`.
- Nidhi and Producer companies typically appear under `PLC` or `PTC` in published guides. One source (`legaljini.com`) mentioned `PLN` for public Nidhi companies, but no corroborating MCA specification or live corporate record was found during this session. `PLN` is therefore **excluded** from the recognized map; if entered, it is surfaced as `uncertain` (`Unsupported / review`) rather than silently accepted or falsely marked malformed.

---

## 3. State & Union Territory Codes (Positions 7–8)

### Corroborated historical and regional discrepancies
Checking real corporate records caught several critical differences between modern Indian postal/vehicle abbreviations and actual MCA CIN codes:

| State / UT | Corroborated in real CINs | Historical / Alternate codes cited in guides | Real Example |
| :--- | :--- | :--- | :--- |
| Chhattisgarh | **`CT`** | `CG` (uncorroborated general abbreviation) | `U40108CT2003SGC015820` (CSPTCL); `U72900CT2019PTC009553` (Caxial Technologies) |
| Uttarakhand | **`UR`** | `UA`, `UK`, `UT` (uncorroborated abbreviations) | `U40109UR2001SGC025867` (Uttarakhand Power Corp. Ltd.) |
| Odisha | **`OR`** | `OD` (uncorroborated post-2011 abbreviation) | `U40102OR2004SGC007553` (OPTCL); `U13100OR1956SGC000313` (OMC) |
| Telangana | **`TG`**, **`TS`** | Both corroborated in real records | `U65923TG2014SGC095085` (Telangana Power Finance Corp.); `U72900TG2021PTC158040`; `U62090TS2024PTC181435` (Little Odisha Technologies, 2024) |
| Daman & Diu / Dadra & Nagar Haveli | `DD`, `DN` (historical) | Merged into a single UT effective Jan 2020 (`ddd.gov.in`); legacy CINs retain `DD` and `DN`. | — |
| Andhra Pradesh | `AP` | Also covers pre-2014 undivided AP registrations. | — |
| Ladakh | `LA` | Union territory formed in October 2019. | — |

### Additional state/UT records corroborated during final audit
- **Arunachal Pradesh (`AR`):** `U14107AR1991SGC003531` (Arunachal Pradesh Mineral Development and Trading Corporation Ltd)
- **Manipur (`MN`):** `U40101MN2013SGC008343` (Manipur State Power Distribution Company Limited)
- **Meghalaya (`ML`):** `U40101ML2009SGC008374` (Meghalaya Energy Corporation Limited)
- **Mizoram (`MZ`):** `U15134MZ1989SGC003379` (Mizoram Food and Allied Industries Corporation Ltd)
- **Nagaland (`NL`):** `U75112NL1970SGC001312` (Nagaland Industrial Development Corporation Limited)
- **Puducherry (`PY`):** `U40109PY1993SGC000876`
- **Punjab (`PB`):** `U52322PB2004PTC027232` (Punjab Cloth House Private Limited)
- **Telangana (`TS`):** `U62090TS2024PTC181435` (Little Odisha Technologies Private Limited)
- **Tripura (`TR`):** `U23201TR1990SGC003451` (Tripura Natural Gas Co. Ltd)

### Standard current codes included in `src/data/stateCodes.ts`
`AN`, `AP`, `AR`, `AS`, `BR`, `CH`, `CT`, `DL`, `GA`, `GJ`, `HP`, `HR`, `JH`, `JK`, `KA`, `KL`, `LA`, `LD`, `MH`, `ML`, `MN`, `MP`, `MZ`, `NL`, `PB`, `PY`, `RJ`, `SK`, `TG`, `TN`, `TR`, `TS`, `UP`, `UR`, `WB` (plus corroborated/legacy codes `DD`, `DN`, `OR` with informational notes).

### Uncorroborated general/legacy state abbreviations (`Needs review`)
`CG`, `OD`, `UA`, `UK`, and `UT` are cited in secondary state-code guides, but no matching live corporate CIN records were retrieved across our searches (corroborated records instead returned `CT`, `OR`, and `UR`). To avoid falsely treating general state abbreviations as confirmed MCA CIN codes, these five entries carry `status: 'uncorroborated'` and produce an **`uncertain` (`Needs review`)** result with the corresponding state name and verification note.

### Conflicting / uncorroborated claims intentionally excluded
Isolated third-party blog posts (`companysregistration.com`, `falconebiz.com`) listed sub-jurisdiction aliases such as `PN`, `TZ`, `DC`, `WR`, `ME`, `MR`, `PD`, `PJ`, and `MG`. Because no corroborating live corporate records were retrieved for these aliases across either research pass, they are **not** hard-coded as valid. If entered by a user, the validator flags them as **`uncertain` (`Needs review`)** so reviewers can verify them directly against MCA master data.

---

## 4. LLPIN Structure

- An Indian **LLPIN** (Limited Liability Partnership Identification Number) consists of **3 uppercase ASCII letters**, a **mandatory ASCII hyphen (`-`)**, and **4 ASCII digits** — e.g., `AAA-1234` or `AAC-4362`.
- **Length terminology nuance:** Guides commonly describe LLPINs as "7-character alphanumeric" when counting the 3 letters + 4 digits **excluding** the hyphen. Including the mandatory hyphen, the exact string length is **8 characters**. This application states both explicitly in documentation and error messages to avoid ambiguity.
- **No encoded entity metadata:** Unlike a CIN, an LLPIN is purely sequential (`AAA` → `AAB` → `AAC` → `ABA` → `ACA` ...). It does **not** encode listing status, state of registration, incorporation year, or industry (NIC) code.
- **Corroborated real LLPINs:**
  - `AAC-4362` — Price Waterhouse & Co Chartered Accountants LLP (BSE filing)
  - `AAB-9850` — Aakil Nirman LLP
  - `ABA-2030` — Chandan Associates LLP
  - `ACA-2338` — Blowitor India LLP
- **Out-of-scope foreign identifiers:** Foreign companies operating in India receive an **FCRN** (Foreign Company Registration Number, e.g., `F-XXXXXXX`), and foreign LLPs receive an **FLLPIN**. This checker validates domestic CINs and LLPINs only; FCRN-like inputs are explicitly identified as unsupported foreign identifiers.

---

## 5. Sources Referenced

| Source | Type | Key Information Corroborated |
| :--- | :--- | :--- |
| Ministry of Corporate Affairs portal (`mca.gov.in`) | Official (via search summary) | CIN 21-char structure, LLPIN format, master-data verification requirement, Section 12(3)(c) display rule |
| FIU-IND (`fiuindia.gov.in`) | Official regulatory | References CIN syntax and state/company codes in compliance context |
| Data.gov.in / Dataful (`data.gov.in`, `dataful.in`) | Open govt. metadata (via summary) | State code mappings including `DL`, `MH`, `OR`/`OD`, `UA`/`UK`, `TS`/`TG`, `DD`, `DN` |
| Daman & Diu / Dadra & Nagar Haveli official sites (`ddd.gov.in`, `ddvat.gov.in`) | Official UT portals | Jan 2020 merger of `DD` and `DN` union territories |
| NTPC Limited (`ntpc.co.in`) | Official PSU disclosure | `L40101DL1975GOI007966` (`GOI`, `DL`, leading zeros in reg. no.) |
| Odisha Power Transmission Corp. (`optcl.co.in`) & OMC (`omcltd.in`) | Official State PSU | `U40102OR2004SGC007553`, `U13100OR1956SGC000313` (corroborates `OR`) |
| Chhattisgarh State Power Transmission Corp. (`cspc.co.in`) | Official State PSU | `U40108CT2003SGC015820` (corroborates `CT`) |
| BSE India (`bseindia.com`) | Exchange filing | `AAC-4362` (Price Waterhouse & Co Chartered Accountants LLP) |
| Corporate registries (`zaubacorp.com`, `tofler.in`, `bloomberg.com`, `psuconnect.in`, `indiatimes.com`, `indiansalahkar.com`) | Secondary master-data mirrors | Corroborated `L17110MH1973PLC019786`, `L17120MH1879PLC000037`, `U72900KA2003PTC033028`, `U74899DL1988PTC032549`, `U73100KA2010PTC053234`, `L74899DL1993GOI054155`, `L74899DL1964GOI004281`, `L19201MH1959GOI011388`, `L23109WB1973GOI028844`, `U40100GJ1993SGC019988`, `U40109UR2001SGC025867`, `U65923TG2014SGC095085`, `U72900KA2016NPL093525`, `U72900CT2019PTC009553`, `U72900TG2021PTC158040`, `AAB-9850`, `ABA-2030`, `ACA-2338` |
| Legal / CA reference guides (`cspratik.com`, `incorpx.io`, `capreetiaggarwal.com`, `legalxindia.com`, `taxguru.in`, `indiafilings.com`, `companysregistration.com`, `falconebiz.com`, `legaljini.com`, `complykart.com`, `taxbrollp.com`, `razorpay.com`) | Secondary commentary | Definitions of all 12 company type codes, LLPIN format, historical state-code transitions, and conflicting alias claims |

---

## 6. Assumptions & Unresolved Limitations

1. **Format validation ≠ existence verification:** This app has no backend and makes zero calls to MCA master data. A valid format does not confirm a company/LLP exists, is active, or has not been struck off or delisted.
2. **No checksum digit:** Unlike GSTIN or PAN, standard CIN and LLPIN specifications do not include a publicly documented mathematical check digit, so single-character typos that keep valid segment types (e.g., changing `019786` to `019787`) cannot be detected offline.
3. **NIC activity lookup omitted:** NIC codes are validated as 5 ASCII digits only; mapping all 5-digit codes to human-readable industry names requires an authoritative versioned NIC-2004/NIC-2008 table and must account for company reclassifications.
4. **Future LLPIN exhaustion:** If MCA ever extends domestic LLPINs beyond `ZZZ-9999` (e.g., adding a character or digit), `src/lib/validateLLPIN.ts` will need an update.
5. **Uncorroborated state/company codes:** Any code not in `STATE_CODES` or `COMPANY_TYPES` (including uncorroborated aliases like `PN`, `TZ`, `PD`, `PLN`) is intentionally marked `uncertain` (`Review`) instead of `invalid`.
