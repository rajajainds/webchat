import { Link } from "react-router-dom";
import AuthShell from "../components/AuthShell.jsx";

export default function Privacy() {
  return (
    <AuthShell showPrivacyLink={false}>
      <article className="card privacy-card">
        <div>
          <h1>Privacy Policy</h1>
          <p className="muted small">Effective Date: December 25, 2026</p>
        </div>

        <p className="small">
          WebChat is a real-time one-to-one messaging application. This policy explains what data WebChat
          collects, how it is used, and how your account is protected—including when using Google Sign-In.
        </p>

        <section className="privacy-section">
          <h2>1. Information We Collect</h2>
          <ul>
            <li>
              <b>Account &amp; Auth:</b> Email address and salted <code>argon2id</code> password hash for email
              accounts. Verification codes are stored only as keyed HMAC digests.
            </li>
            <li>
              <b>Google Sign-In:</b> Requests only basic identity scopes (<code>openid</code>,{" "}
              <code>email</code>, <code>profile</code>) to receive your verified email and display name. We
              never access Gmail, Drive, Contacts, or other Google data.
            </li>
            <li>
              <b>Profile:</b> Your public <code>@username</code>, first name, optional last name, and optional
              bio. Your email is never shown in user search or chats.
            </li>
            <li>
              <b>Messages:</b> One-to-one messages, timestamps, and read-receipt state stored to deliver
              real-time and offline chat history.
            </li>
          </ul>
        </section>

        <section className="privacy-section">
          <h2>2. Security &amp; Retention</h2>
          <ul>
            <li>Refresh tokens are stored strictly as SHA-256 hashes, rotated on refresh, and deleted on logout.</li>
            <li>Google-only accounts cannot be accessed with a password.</li>
            <li>Light/Dark theme preference is stored locally in your browser&apos;s <code>localStorage</code>.</li>
            <li>We do not sell personal data or run third-party ad trackers.</li>
          </ul>
        </section>

        <section className="privacy-section">
          <h2>3. Your Choices &amp; Contact</h2>
          <p className="small muted">
            You can update your profile anytime or log out to revoke your session. For account or data
            deletion requests, contact the WebChat maintainer (Raja Jain).
          </p>
        </section>

        <div className="card-footer">
          <Link to="/login">Back to WebChat</Link>
        </div>
      </article>
    </AuthShell>
  );
}
