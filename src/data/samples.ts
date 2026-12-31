/**
 * Curated sample batch demonstrating:
 * - Corroborated listed and unlisted companies (PLC, PTC, GOI, SGC, NPL)
 * - 19th-century incorporation (Bombay Dyeing, 1879)
 * - Historical/corroborated state codes (OR, UR, CT, TG)
 * - Verified LLPINs (including lowercase input)
 * - Duplicate identifier
 * - Unsupported code (uncertain/review)
 * - Definitively malformed inputs (wrong length, missing hyphen, future year)
 */
export const SAMPLE_IDENTIFIERS = [
  'L17110MH1973PLC019786',
  'L17120MH1879PLC000037',
  'U72900KA2003PTC033028',
  'L74899DL1993GOI054155',
  'U40109UR2001SGC025867',
  'U40108CT2003SGC015820',
  'U40102OR2004SGC007553',
  'U65923TG2014SGC095085',
  'U72900KA2016NPL093525',
  'aac-4362',
  'AAB-9850',
  'l17110mh1973plc019786',
  'L17110ZZ1973PLC019786',
  'L17110MH2099XYZ019786',
  'L17110MH1973PLC01978',
  'AAA1234',
].join('\n');
