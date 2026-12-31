import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';

export function FormatReference() {
  const [open, setOpen] = useState(false);

  return (
    <section className="panel reference-panel" aria-label="Identifier format guide">
      <button
        type="button"
        className="reference-toggle"
        aria-expanded={open}
        aria-controls="format-reference-body"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>How CIN &amp; LLPIN structures work</span>
        {open ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
      </button>

      {open && (
        <div id="format-reference-body" className="reference-body">
          <div className="ref-card">
            <h3>CIN — 21 characters (Company)</h3>
            <div className="ref-example" aria-label="Example CIN segmented">
              <span className="ref-seg">L</span>
              <span className="ref-seg">17110</span>
              <span className="ref-seg">MH</span>
              <span className="ref-seg">1973</span>
              <span className="ref-seg">PLC</span>
              <span className="ref-seg">019786</span>
            </div>
            <ul className="ref-list">
              <li>
                <strong>Pos 1:</strong> Listing status (<span className="mono">L</span> listed,{' '}
                <span className="mono">U</span> unlisted).
              </li>
              <li>
                <strong>Pos 2–6:</strong> 5-digit NIC industry code (leading zeros preserved).
              </li>
              <li>
                <strong>Pos 7–8:</strong> 2-letter state or UT ROC code (current, historical, and
                alternate codes supported).
              </li>
              <li>
                <strong>Pos 9–12:</strong> 4-digit year of incorporation (cannot be 0000 or future).
              </li>
              <li>
                <strong>Pos 13–15:</strong> 3-letter company type (e.g.{' '}
                <span className="mono">PTC</span>, <span className="mono">PLC</span>,{' '}
                <span className="mono">OPC</span>, <span className="mono">GOI</span>,{' '}
                <span className="mono">SGC</span>, <span className="mono">NPL</span>).
              </li>
              <li>
                <strong>Pos 16–21:</strong> 6-digit ROC registration number (leading zeros
                preserved).
              </li>
            </ul>
          </div>

          <div className="ref-card">
            <h3>LLPIN — 8 characters including hyphen (LLP)</h3>
            <div className="ref-example" aria-label="Example LLPIN segmented">
              <span className="ref-seg">AAC</span>
              <span className="ref-seg">-</span>
              <span className="ref-seg">4362</span>
            </div>
            <ul className="ref-list">
              <li>
                <strong>Pos 1–3:</strong> 3 uppercase ASCII letters (sequential series).
              </li>
              <li>
                <strong>Pos 4:</strong> Required ASCII hyphen separator (<span className="mono">-</span>).
              </li>
              <li>
                <strong>Pos 5–8:</strong> 4 ASCII digits (sequential serial number).
              </li>
              <li>
                <strong>Important:</strong> LLPINs do <em>not</em> encode listing status, state of
                registration, incorporation year, or industry code.
              </li>
              <li>
                Commonly referred to as &ldquo;7-character alphanumeric&rdquo; when counting only
                letters and digits (excluding the hyphen).
              </li>
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
