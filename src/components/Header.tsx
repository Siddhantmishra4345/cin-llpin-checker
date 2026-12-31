import { Building2, ShieldCheck } from 'lucide-react';

export function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="header-brand">
          <div className="brand-mark" aria-hidden="true">
            <Building2 size={21} strokeWidth={2} />
          </div>
          <div>
            <h1 className="site-title">CIN &amp; LLPIN Checker</h1>
            <p className="site-subtitle">
              Validate and decode Indian corporate identifiers locally in your browser.
            </p>
          </div>
        </div>
        <div className="privacy-badge" title="No data is transmitted to any server or external API.">
          <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />
          <span>Runs 100% in your browser</span>
        </div>
      </div>
    </header>
  );
}
