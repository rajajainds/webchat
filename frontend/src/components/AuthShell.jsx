import { Link } from "react-router-dom";
import AuthBackdrop from "./AuthBackdrop.jsx";
import { AuthThemeBar } from "./ThemeControls.jsx";

export function BrandLogo({ size = 44 }) {
  return (
    <div className="brand-mark" style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        <circle cx="9.5" cy="11.5" r="1" fill="currentColor" />
        <circle cx="14.5" cy="11.5" r="1" fill="currentColor" />
        <path d="M10.5 11.5h3" />
      </svg>
    </div>
  );
}

export default function AuthShell({ children, showPrivacyLink = true }) {
  return (
    <div className="auth-shell">
      <AuthBackdrop />
      <div className="auth-top">
        <AuthThemeBar />
      </div>
      <main className="auth-center">
        <div className="hero-logo">
          <BrandLogo size={54} />
          <span className="hero-wordmark">
            Web<span className="hero-accent">Chat</span>
          </span>
        </div>
        {children}
        {showPrivacyLink && (
          <footer className="auth-legal-footer">
            <Link to="/privacy" className="muted small">Privacy Policy</Link>
          </footer>
        )}
      </main>
    </div>
  );
}
