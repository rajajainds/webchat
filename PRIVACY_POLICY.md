# Privacy Policy — WebChat

**Effective Date:** December 25, 2026

WebChat ("we", "our", or "the application") is a real-time one-to-one messaging web application. This Privacy Policy explains what information WebChat collects, how it is used, how it is protected, and your choices when using the application—including when signing in with **Google Sign-In**.

---

## 1. Information We Collect

### a. Account & Authentication Data
- **Email Registration:** When you create an account with email, we collect your email address and store a salted cryptographic password hash (`argon2id`). We never store plaintext passwords.
- **One-Time Verification Codes (OTP):** Temporary verification codes are stored only as keyed HMAC-SHA256 digests and expire automatically after use or timeout.
- **Google Sign-In ("Continue with Google"):** When you choose to sign in with Google, WebChat requests only basic identity scopes (`openid`, `email`, `profile`). We verify your token directly with Google and receive:
  - Your **verified email address**
  - Your **first name** (`given_name`) and **last name** (`family_name`), if provided by Google, solely to pre-fill your WebChat profile.
  - WebChat **does not** request access to your Gmail, Google Drive, Contacts, Calendar, or any other Google account data.

### b. Profile Information
To participate in chats, you create a public WebChat profile containing:
- A unique lowercase **username**
- **First name** and optional **last name**
- Optional short **bio**

Your email address is **not** exposed to other users in username search results or chat conversations.

### c. Messages & Conversation Data
- One-to-one chat messages, timestamps, conversation identifiers, and read-receipt state (`last_seq`, `read_seq`) are stored so messages can be delivered reliably in real time and synced across multiple devices or offline sessions.

### d. Session & Security Metadata
- **Session Tokens:** Refresh tokens are stored in PostgreSQL strictly as SHA-256 hashes and are rotated on every refresh and deleted on logout.
- **Rate-Limiting Counters:** Short-lived, in-memory IP and identifier request counters are used temporarily to protect login, registration, and OTP endpoints from brute-force or spam abuse.
- **Theme Preference:** Your Light/Dark theme selection is stored locally in your browser's `localStorage` (`webchat_mode`) and is never sent to our servers.

---

## 2. How We Use Your Information

We use the collected information exclusively to:
1. Create, verify, and authenticate your WebChat account (via email + OTP or Google Sign-In).
2. Display your public profile (`@username`, display name, initials, and bio) to users you search or chat with.
3. Deliver and persist your one-to-one messages and unread counts across devices.
4. Maintain application security, prevent unauthorized access, and enforce rate limits.

We **do not** sell your personal data, use it for targeted advertising, or share it with data brokers.

---

## 3. Third-Party Services

Depending on deployment configuration, WebChat interacts only with:
- **Google Identity Services / Google OAuth 2.0:** Used solely to authenticate users who click *Continue with Google*. Google's handling of your data is governed by the [Google Privacy Policy](https://policies.google.com/privacy).
- **Configured SMTP Email Provider:** Used solely to deliver 6-digit account verification codes when SMTP email OTP is enabled.

---

## 4. Data Storage & Security

- Passwords are hashed using **argon2id**.
- Google-only accounts cannot be accessed via password login.
- Refresh tokens are stored only as one-way SHA-256 hashes and rotated on each use.
- Access tokens are short-lived signed JWTs (`HS256`).
- Production deployments should serve the frontend and API exclusively over **HTTPS / WSS**.

---

## 5. Data Retention & Your Rights

- **Profile Updates:** You can update your username, first name, last name, or bio at any time from the **Profile** page.
- **Session Revocation:** Logging out immediately revokes your active refresh token.
- **Account & Data Deletion:** You may request deletion of your account and associated conversation data by contacting the application administrator.

---

## 6. Changes to This Policy

We may update this Privacy Policy as WebChat evolves. Any updates will be reflected by the effective date at the top of this page.

---

## 7. Contact

For privacy questions or data deletion requests regarding this WebChat deployment, please contact the project maintainer (**Raja Jain**) via the project repository or your deployment's support contact email.
