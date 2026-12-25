# WebChat

A real-time, one-to-one chat application with verified email accounts and Google Sign-In. Built with a Python (FastAPI) backend, React 19 frontend, PostgreSQL for accounts and sessions, MongoDB for messages, WebSockets for live delivery, SMTP email OTP verification, and a modern Light & Dark UI.

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.142-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?logo=mongodb&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-TLS_Proxy-009639?logo=nginx&logoColor=white)

## Features

- **Verified Accounts & Google Sign-In:** Register with email + 6-digit SMTP OTP verification and password, or sign in instantly via **Continue with Google** (verified server-side against Google OAuth 2.0).
- **Profiles:** Unique lowercase username, first name, optional last name, and bio. Auto-generated initials avatar (`RJ`, or `R` with no last name).
- **Modern Light & Dark UI:** Responsive split-pane chat layout, Light & Dark theme toggle persisted in `localStorage`, and an interactive **Web Network** canvas backdrop on authentication screens.
- **User Discovery:** Search users by username prefix and open a one-to-one conversation.
- **Real-Time Messaging:** Text and emoji over WebSockets. English, Hindi (Devanagari), and emoji can be mixed seamlessly in a single message.
- **Zero Message Loss:** Every message is persisted in MongoDB *before* delivery. Offline users and second-device logins always see full history and accurate unread counts.
- **Multi-Device Sync:** The same account can stay active on multiple devices simultaneously with live message and read-state synchronization.
- **Security:** `argon2id` password hashing, short-lived `HS256` JWT access tokens, rotating single-use SHA-256 refresh tokens, HMAC-hashed OTP codes, sliding-window rate limits, token-authenticated WebSockets, strict input validation, and a built-in [Privacy Policy](PRIVACY_POLICY.md) (`/privacy`).

## Architecture

```mermaid
flowchart TD
    B["Browser — React 19 App (Vite)"] -->|"HTTPS (/api, /) & WSS (/ws)"| N["Nginx Reverse Proxy + Static SPA<br/>(TLS / Let's Encrypt)"]

    subgraph EC2["AWS EC2 Host (Docker Compose)"]
        N -->|"HTTP & WS Upgrade"| A["FastAPI Backend (Uvicorn)<br/>REST + WebSocket Manager"]
        A -->|"SQL"| P[("PostgreSQL 17<br/>users, refresh_tokens, otp_codes")]
    end

    A -->|"messages"| M[("MongoDB / MongoDB Atlas<br/>conversations, messages")]
    A -->|"send 6-digit OTP"| T["SMTP Email Provider"]
    A -->|"verify token & audience"| G["Google OAuth 2.0"]
```

![Architecture](docs/architecture.png)

### Key Design Decisions

| Decision | Why |
|---|---|
| Single-origin Nginx reverse proxy | Nginx serves the React build over HTTPS and proxies `/api/` and `/ws` to FastAPI, avoiding CORS complexity and keeping Postgres and FastAPI unexposed to the public internet. |
| Persist first, push second | A message is saved to MongoDB before any delivery attempt, so an offline receiver loses nothing and no external push queue is needed. |
| PostgreSQL for identity, MongoDB for chat | Accounts, refresh tokens, and OTP hashes need relational constraints. Messages are an append-only stream queried by conversation and sequence. |
| Per-conversation `seq` number | An atomic `$inc` assigns each message its display order and makes unread counts exact: `unread = last_seq - my_read_seq`. |
| `client_msg_id` idempotency | The client tags every outgoing message with a UUID so retries after a dropped connection return the saved message without creating duplicates. |
| One conversation per pair | `pair_key` (sorted user IDs) has a unique index so two users can never create duplicate chat rooms. |
| Many sockets per user | The WebSocket manager keeps a set of active connections per user ID, keeping desktop and mobile devices in sync. |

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

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, `emoji-picker-react` |
| Backend | Python 3.12, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2 (async) + `asyncpg`, PyMongo (native async), PyJWT, `pwdlib` (`argon2id`), `httpx` |
| Databases | PostgreSQL 17, MongoDB 8 (Docker Compose locally; MongoDB Atlas in production) |
| Auth & Email | JWT access + rotating SHA-256 refresh tokens, SMTP email OTP, Google OAuth 2.0 (`GOOGLE_CLIENT_ID`) |
| Production | AWS EC2, Docker Compose, Nginx + Let's Encrypt TLS |
| Tests | `pytest`, FastAPI `TestClient` |

Exact versions are pinned in [`backend/requirements.txt`](backend/requirements.txt) and [`frontend/package.json`](frontend/package.json).

## Quick Start (Local Development)

**Prerequisites:** Python 3.12, Node.js 22 LTS, Docker Desktop (running), Git.

```bash
# 1. Start local PostgreSQL + MongoDB
docker compose up -d

# 2. Backend
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
cp .env.example .env               # Windows: copy .env.example .env
pytest                             # run backend tests
uvicorn app.main:app --reload      # http://localhost:8000/docs

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                        # http://localhost:5173
```

### Google Sign-In Setup

1. Create an **OAuth 2.0 Web Client ID** in Google Cloud Console and add your frontend origins (e.g. `http://localhost:5173` and your production HTTPS domain) under **Authorized JavaScript origins**.
2. Configure the OAuth Consent Screen with app name **WebChat** and your live Privacy Policy URL (`https://<your-domain>/privacy`, documented in [PRIVACY_POLICY.md](PRIVACY_POLICY.md)).
3. Set `GOOGLE_CLIENT_ID` in `backend/.env` and restart the backend.

## Production Deployment (AWS EC2)

Production runs on a single EC2 instance via [`deploy/docker-compose.prod.yml`](deploy/docker-compose.prod.yml), orchestrating three containers:

- **`postgres`:** PostgreSQL 17 with persistent `pgdata` volume (internal network only).
- **`backend`:** FastAPI + Uvicorn built from [`backend/Dockerfile`](backend/Dockerfile), configured via `backend/.env` (internal port `8000` only).
- **`nginx`:** Multi-stage build from [`deploy/Dockerfile.nginx`](deploy/Dockerfile.nginx) that compiles the React app and serves it over HTTPS (`80`/`443` with `/etc/letsencrypt`), proxying `/api/` and `/ws` to `backend` per [`deploy/nginx.conf`](deploy/nginx.conf).

```bash
# On EC2 inside deploy/
docker compose -f docker-compose.prod.yml up -d --build
```

## Configuration

Environment variables live in `backend/.env` (never committed; see [`backend/.env.example`](backend/.env.example) for a safe template).

| Variable | Meaning |
|---|---|
| `ENV` | `dev` for local development, `prod` for production |
| `DATABASE_URL` | `postgresql+asyncpg://<user>:<password>@<host>:<port>/<dbname>` |
| `MONGO_URL`, `MONGO_DB` | MongoDB / MongoDB Atlas connection string and database name |
| `JWT_SECRET` | Strong 32+ character random secret used to sign JWTs and OTP HMAC digests |
| `ALLOWED_ORIGINS` | Comma-separated allowed frontend origins |
| `OTP_PROVIDER` | `auto` (uses `email` when `SMTP_HOST` is set), `email`, or `dev` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | SMTP server settings for delivering 6-digit email verification codes |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Web Client ID for **Continue with Google** |

## API

All REST endpoints are under `/api`. Interactive OpenAPI docs are available at `/docs` in `dev` (disabled in `prod`).

| Method and path | Auth | Purpose |
|---|---|---|
| `GET /auth/config` | none | Public auth configuration (`google_client_id`) |
| `POST /auth/register` | none | Send 6-digit email verification OTP |
| `POST /auth/verify-otp` | none | Verify OTP and return a short-lived signup token |
| `POST /auth/set-password` | none | Create account and issue tokens |
| `POST /auth/login` | none | Email or username + password |
| `POST /auth/google` | none | Verify Google OAuth token and issue session tokens |
| `POST /auth/refresh` | none | Rotate refresh token |
| `POST /auth/logout` | none | Revoke refresh token |
| `GET /users/me` | Bearer | Current user profile |
| `PUT /users/me/profile` | Bearer | Create or update profile |
| `GET /users/search?q=` | Bearer + profile | Username prefix search (max 10) |
| `GET /conversations` | Bearer + profile | Chat list ordered by latest message, with unread counts |
| `POST /conversations` | Bearer + profile | Open or fetch a conversation by username |
| `GET /conversations/{id}/messages` | Bearer + profile | Paginated message history (`before_seq`) |
| `POST /conversations/{id}/read` | Bearer + profile | Mark conversation read |
| `GET /health` | none | Health check |

**WebSocket (`/ws`):** The first frame must be `{"type":"auth","token":"<access token>"}`.

| Direction | Event |
|---|---|
| client → server | `auth`, `send_message {conversation_id, client_msg_id, text}`, `mark_read {conversation_id}` |
| server → client | `auth_ok`, `new_message {message}`, `read_state {conversation_id, unread}`, `error {detail, client_msg_id?}` |

## Project Structure

```
webchat/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI entry point & lifespan
│   │   ├── config.py          # Typed settings from environment
│   │   ├── deps.py            # DB session & current-user dependency
│   │   ├── core/              # argon2id/JWT security, rate limiter, text rules
│   │   ├── db/                # PostgreSQL and MongoDB clients
│   │   ├── models/            # SQLAlchemy tables (users, refresh_tokens, otp_codes)
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   ├── services/          # otp (SMTP), google_auth, auth (tokens), chat (MongoDB)
│   │   ├── routers/           # auth, users, conversations, ws
│   │   └── ws/manager.py      # Multi-device WebSocket connection manager
│   ├── Dockerfile             # Production backend image
│   └── tests/
├── deploy/
│   ├── docker-compose.prod.yml # EC2 production stack (postgres, backend, nginx)
│   ├── Dockerfile.nginx       # Builds React dist/ and packages Nginx
│   └── nginx.conf             # TLS termination, SPA routing, /api & /ws proxy
├── frontend/src/              # pages (Login, Signup, Profile, Chats, Privacy), components, ThemeContext, api.js, useChatSocket.js
├── docs/                      # architecture, data model, and sequence diagrams
├── PRIVACY_POLICY.md          # WebChat privacy policy (served at /privacy)
└── docker-compose.yml         # Local development PostgreSQL and MongoDB
```

## Tests

```bash
cd backend && pytest
```

The test suite covers email + OTP signup, Google Sign-In token verification, profile rules, login, refresh-token rotation, username search, live chat with Hindi and emoji, multi-device delivery, offline messages, idempotent retries, and WebSocket authentication.

## Author

Built by Raja Jain.
