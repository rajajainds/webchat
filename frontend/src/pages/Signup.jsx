// 3 steps: email -> OTP code -> password. Account is created at the last step.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";
import AuthShell from "../components/AuthShell.jsx";
import GoogleButton from "../components/GoogleButton.jsx";

const STEPS = [
  { id: "email", label: "Email" },
  { id: "code", label: "Verify" },
  { id: "password", label: "Password" },
];

export default function Signup() {
  const { afterSignup } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState("email"); // email | code | password
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [signupToken, setSignupToken] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(fn) {
    setBusy(true);
    setError("");
    try { await fn(); } catch (err) { setError(err.message); }
    setBusy(false);
  }

  const sendCode = (e) => {
    e.preventDefault();
    run(async () => {
      await api("/auth/register", { method: "POST", body: { email } }, false);
      setStep("code");
    });
  };

  const verify = (e) => {
    e.preventDefault();
    run(async () => {
      const r = await api("/auth/verify-otp", { method: "POST", body: { email, code } }, false);
      setSignupToken(r.signup_token);
      setStep("password");
    });
  };

  const createAccount = (e) => {
    e.preventDefault();
    run(async () => {
      const tokens = await api("/auth/set-password", { method: "POST", body: { signup_token: signupToken, password } }, false);
      await afterSignup(tokens);
      nav("/profile"); // next: create the profile
    });
  };

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  return (
    <AuthShell>
      <form className="card" onSubmit={step === "email" ? sendCode : step === "code" ? verify : createAccount}>
        <div>
          <h1>Create account</h1>
          <p className="muted small">Get started in 3 quick steps</p>
        </div>

        <div className="stepper" aria-label="Signup progress">
          {STEPS.map((s, idx) => (
            <div key={s.id} className={`step-pill ${idx === stepIndex ? "active" : idx < stepIndex ? "done" : ""}`}>
              <span className="step-num">{idx < stepIndex ? "✓" : idx + 1}</span>
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        {step === "email" && (
          <>
            <p className="muted small">Enter your email address and we&apos;ll send a verification code.</p>
            <label className="field">
              <span className="field-label">Email address</span>
              <div className="input-wrap">
                <span className="input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </span>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoFocus
                />
              </div>
            </label>
            <button type="submit" className="primary" disabled={busy || !email}>
              {busy ? "Sending..." : "Send code"}
            </button>
          </>
        )}

        {step === "code" && (
          <>
            <p className="muted small">
              Enter the verification code sent to <b>{email}</b>
            </p>
            <label className="field">
              <span className="field-label">Verification code</span>
              <div className="input-wrap">
                <span className="input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                </span>
                <input
                  inputMode="numeric"
                  placeholder="Enter verification code"
                  maxLength={9}
                  value={code}
                  onChange={(e) => setCode(e.target.value.trim())}
                  autoFocus
                />
              </div>
            </label>
            <button type="submit" className="primary" disabled={busy || code.length < 6}>
              {busy ? "Verifying..." : "Verify code"}
            </button>
            <button type="button" className="link" onClick={() => setStep("email")}>
              Use a different email
            </button>
          </>
        )}

        {step === "password" && (
          <>
            <p className="muted small">Choose a password (8+ characters, with a letter and a number).</p>
            <label className="field">
              <span className="field-label">Password</span>
              <div className="input-wrap">
                <span className="input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  className="has-trailing"
                  type={showPw ? "text" : "password"}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoFocus
                />
                <button
                  type="button"
                  className="pw-toggle"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? "Hide" : "Show"}
                </button>
              </div>
            </label>
            <button type="submit" className="primary" disabled={busy || password.length < 8}>
              {busy ? "Creating account..." : "Create account"}
            </button>
          </>
        )}

        {error && <p className="error-banner">{error}</p>}

        {step === "email" && (
          <>
            <div className="or-divider"><span>or</span></div>
            <GoogleButton onError={setError} />
          </>
        )}

        <p className="muted card-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
