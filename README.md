# WebChat

A real-time, one-to-one chat application with verified email accounts and Google Sign-In. Built with a Python (FastAPI) backend, React frontend, PostgreSQL for accounts, MongoDB for messages, WebSockets for live delivery, SMTP email OTP verification (with configurable fallback OTP), and a modern Light & Dark UI.

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.142-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?logo=mongodb&logoColor=white)

<!-- Add screenshots here: docs/screenshots/chat.png, login.png -->

## Features

- **Verified accounts & Google Sign-In:** register with email + 6-digit SMTP OTP (or optional 6–9 digit `FALLBACK_OTP`), or sign in instantly via **Continue with Google** (verified server-side against Google OAuth).
- **Profiles:** unique lowercase username, first name, optional last name, bio. Initials avatar (`RJ`, or `R` with no last name).
- **Modern Light & Dark UI:** responsive split-pane chat layout, Light & Dark theme toggle persisted in `localStorage`, and an interactive **Web Network** animated canvas backdrop on auth screens.
- **Find people:** search by username prefix, then open a one-to-one chat.
- **Real-time messaging:** text and emoji over WebSockets. English, Hindi (Devanagari), and emoji can be mixed in one message.
- **Nothing is lost:** every message is saved to MongoDB *before* it is delivered. Offline users, and users logging in on a new device, see full history and unread counts.
- **Multi-device:** the same account can be open on several devices. New messages and read state update on all of them live.
- **Chat list:** newest conversation on top, last message preview, unread badge.
- **Security:** `argon2id` password hashing, short-lived JWT access tokens, rotating single-use SHA-256 refresh tokens, rate limits, token-authenticated WebSockets, strict input validation, and built-in [Privacy Policy](PRIVACY_POLICY.md) (`/privacy`).

## Architecture

```mermaid
flowchart TD
    B[Browser - React] -->|REST /api| A[FastAPI backend]
    B -->|WebSocket /ws| A
    A --> P[(PostgreSQL<br/>users, refresh tokens, otp_codes)]
    A --> M[(MongoDB<br/>conversations, messages)]
    A --> T[Email provider<br/>SMTP]
    A --> G[Google OAuth 2.0<br/>token verification]
```

![Architecture](docs/architecture.png)

**Key design decisions**

| Decision | Why |
|---|---|
| Persist first, push second | A message is saved before any delivery attempt, so an offline receiver loses nothing and no push notifications are needed. |
| PostgreSQL for users, MongoDB for chat | Accounts need unique constraints and relations. Messages are an append-only stream read by conversation and order. A chat write never needs a cross-database transaction. |
| Per-conversation `seq` number | An atomic `$inc` gives every message the next number. It defines display order and makes `unread = last_seq - my_read_seq`. |
| `client_msg_id` idempotency | The browser tags each message with a random id. A retry after a dropped connection returns the saved message instead of creating a duplicate. |
| One conversation per pair | `pair_key` (the two user ids, sorted) has a unique index, so two users can never end up with two rooms. |
| Many sockets per user | The connection manager keeps a set per user, so phone and laptop both receive messages and read-state changes. |

<details>
<summary>Sending a message (sequence diagram)</summary>

![Send message sequence](docs/seq_send.png)

</details>

<details>
<summary>Logging in on a second device</summary>

![Second device sequence](docs/seq_second_device.png)

</details>

<details>
<summary>Data model</summary>

![Data model](docs/datamodel.png)

</details>

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python 3.12, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2 (async) + asyncpg, PyMongo (native async), PyJWT, pwdlib (argon2id), httpx |
| Frontend | React 19, Vite, React Router, emoji-picker-react |
| Data | PostgreSQL 17, MongoDB 8 (run locally with Docker Compose) |
| Auth / OTP | JWT access + rotating refresh tokens, SMTP email OTP + optional `FALLBACK_OTP`, Google Sign-In (`GOOGLE_CLIENT_ID`) |
| Tests | pytest, FastAPI TestClient |

Exact versions are pinned in `backend/requirements.txt` and `frontend/package.json`.

## Quick start

**Prerequisites:** Python 3.12, Node.js 22 LTS, Docker Desktop (running), Git.

```bash
# 1. Databases (PostgreSQL + MongoDB in Docker)
docker compose up -d

# 2. Backend
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
cp .env.example .env               # Windows: copy .env.example .env
pytest                             # run the tests
uvicorn app.main:app --reload      # http://localhost:8000/docs

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                        # http://localhost:5173
```

Only the two databases run in Docker. The backend and the Vite dev server run directly on your machine.

**OTP Behavior:**
- With `SMTP_HOST` configured, WebChat generates and emails a 6-digit verification code.
- If `SMTP_HOST` is empty (or `OTP_PROVIDER=dev`), no email is sent; verification uses `FALLBACK_OTP` from `backend/.env` (or `123456` in dev).
- If `FALLBACK_OTP` (6 to 9 digits) is set in `backend/.env`, it also acts as a fallback code whenever SMTP delivery fails or is unavailable. Leave `FALLBACK_OTP=` empty in strict production.

**Google Sign-In & Production Branding:**
1. Create an **OAuth 2.0 Web Client ID** in Google Cloud Console and add your frontend origin (e.g. `http://localhost:5173` and your production domain) to **Authorized JavaScript origins**.
2. Configure the OAuth Consent Screen with app name **WebChat** and your live Privacy Policy URL (`https://<your-domain>/privacy` — served by WebChat's `/privacy` route and documented in [PRIVACY_POLICY.md](PRIVACY_POLICY.md)).
3. Set `GOOGLE_CLIENT_ID=<your-client-id>` in `backend/.env` and restart the backend.

### Try it

1. Sign up with any email, enter the 6-digit email code (or your configured `FALLBACK_OTP`), set a password, and create a profile—or click **Continue with Google**.
2. Open a private window and sign up a second user.
3. Search for the first username and start chatting. Send `Hello नमस्ते 😊`.
4. Close one window, send messages from the other, then log back in: unread counts and full history are there.

### Troubleshooting

- **`password authentication failed for user "webchat"`:** another PostgreSQL probably owns port 5432. Change `"5432:5432"` to `"5433:5432"` in `docker-compose.yml`, set the port to `5433` in `DATABASE_URL`, then `docker compose up -d`. If the volume has stale credentials, run `docker compose down -v` first (this deletes local data).
- **`Cannot reach the server`:** ensure the FastAPI backend is running on port `8000` (`uvicorn app.main:app --reload`) and PostgreSQL + MongoDB are reachable.
- **`429 Too many requests`:** rate limits are in memory. Use another email or restart the backend.
- **403 "Complete your profile first":** search and chat need a username.

## Configuration

Settings are environment variables in `backend/.env` (see `backend/.env.example`).

| Variable | Meaning |
|---|---|
| `ENV` | `dev` for local use, `prod` for production |
| `DATABASE_URL` | `postgresql+asyncpg://user:pass@host:port/dbname` |
| `MONGO_URL`, `MONGO_DB` | MongoDB connection string and database name |
| `JWT_SECRET` | Strong 32+ character random secret used to sign tokens |
| `ALLOWED_ORIGINS` | Comma-separated frontend origins, e.g. `http://localhost:5173` |
| `OTP_PROVIDER` | `auto` (default: `email` if `SMTP_HOST` is set, else `dev`), `email`, or `dev` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Any SMTP server, used to email 6-digit OTP codes |
| `FALLBACK_OTP` | Optional 6-to-9-digit fallback OTP (leave empty in strict production) |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Web Client ID for **Continue with Google** |

## API

All REST endpoints are under `/api`. Interactive docs at `/docs` (disabled in `prod`).

| Method and path | Auth | Purpose |
|---|---|---|
| `GET /auth/config` | none | Public auth config (`google_client_id`) |
| `POST /auth/register` | none | Send email OTP |
| `POST /auth/verify-otp` | none | Check code, returns a short-lived signup token |
| `POST /auth/set-password` | none | Create the account, returns tokens |
| `POST /auth/login` | none | Email or username + password |
| `POST /auth/google` | none | Verify Google token and issue session tokens |
| `POST /auth/refresh` | none | Rotate the refresh token |
| `POST /auth/logout` | none | Revoke the refresh token |
| `GET /users/me` | Bearer | Own profile |
| `PUT /users/me/profile` | Bearer | Create or edit profile |
| `GET /users/search?q=` | Bearer + profile | Username prefix search (max 10) |
| `GET /conversations` | Bearer + profile | Chat list, newest first, with unread |
| `POST /conversations` | Bearer + profile | Open (or get) the chat with a username |
| `GET /conversations/{id}/messages` | Bearer + profile | History, paginated by `before_seq` |
| `POST /conversations/{id}/read` | Bearer + profile | Mark read |
| `GET /health` | none | Health check |

**WebSocket (`/ws`):** the first message must be `{"type":"auth","token":"<access token>"}`.

| Direction | Event |
|---|---|
| client to server | `auth`, `send_message {conversation_id, client_msg_id, text}`, `mark_read {conversation_id}` |
| server to client | `auth_ok`, `new_message {message}`, `read_state {conversation_id, unread}`, `error {detail, client_msg_id?}` |

## Project structure

```
webchat/
├── backend/
│   ├── app/
│   │   ├── main.py            # app entry point
│   │   ├── config.py          # settings from env
│   │   ├── deps.py            # DB session, current user
│   │   ├── core/              # security (argon2, JWT), rate limiter, text rules
│   │   ├── db/                # PostgreSQL and MongoDB connections
│   │   ├── models/            # SQLAlchemy tables
│   │   ├── schemas/           # Pydantic request/response models
│   │   ├── services/          # otp (SMTP + fallback), google_auth, auth (tokens), chat (MongoDB logic)
│   │   ├── routers/           # auth, users, conversations, ws
│   │   └── ws/manager.py      # open WebSocket connections per user
│   └── tests/
├── frontend/src/              # pages (Login, Signup, Profile, Chats, Privacy), components, ThemeContext, api.js, useChatSocket.js
├── docs/                      # diagrams
├── PRIVACY_POLICY.md          # WebChat privacy policy (also served at /privacy)
└── docker-compose.yml         # local PostgreSQL and MongoDB
```

## Tests

```bash
cd backend && pytest
```

The suite covers email signup and OTP (including 6–9 digit `FALLBACK_OTP`), Google Sign-In verification, profile rules, login, refresh-token rotation, search, live chat with Hindi and emoji, multi-device delivery, offline messages, duplicate-send protection, and WebSocket auth.

## Author

Built by Raja Jain.
