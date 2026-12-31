export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p className="footer-disclaimer">
          <strong>Disclaimer:</strong> This tool performs deterministic{' '}
          <em>format and structure validation</em> locally in your browser. A &ldquo;Valid
          format&rdquo; result does <strong>not</strong> confirm that a company or LLP is actively
          registered, compliant, or exists on the Ministry of Corporate Affairs (MCA) master data
          registry. Always verify live registration status on the official MCA portal.
        </p>
        <p className="footer-note">
          Independent take-home project inspired by FileSure&rsquo;s domain — not an official
          FileSure product.
        </p>
      </div>
    </footer>
  );
}
