# Saraha — anonymous messaging

An anonymous messaging app in two parts: an Express + MongoDB REST API and a React web client in `frontend/`. You get a profile link, share it anywhere, and people send you text and photos without a name attached. Only you can read them, and nothing about who wrote is kept.

## Features

- **Anonymous messages**: anyone can send text and images to a profile link, signed out. The receiver never sees a sender, and the API never returns one.
- **Accounts**: email signup with a six digit verification code, JWT access + refresh tokens with rotation, logout that blacklists the access token, password change and password reset by code.
- **Inbox**: paginated list of your messages with image attachments, newest first.
- **Public profile**: a shareable `/u/<id>` page that exposes only what a visitor needs (name, avatar, message count, join month) — never an email, phone or birth date.
- **Uploads**: images stored on local disk and served from `/uploads`, with real content-type sniffing (JPEG, PNG, WebP) and a size cap. Cloudinary is used instead when credentials are present.
- **Rate limiting and validation** on every route, with Joi schemas and a single error handler that never leaks stack traces.

## Tech stack

Express 5 · JavaScript (ES modules) · MongoDB (Mongoose) · JWT · Joi · multer · nodemailer · React 19 · Vite · TypeScript · react-router

## Project structure

```
src/
  config/        # env loading and one config object
  db/            # connection, plus a bundled local MongoDB for dev
  module/
    auth/        # register, login, verify, refresh, Google, reset
    user/        # profile, public profile, avatar, delete
    message/     # anonymous send, inbox, single message
  middleware/    # auth, validation, file checks
  model/         # User, Message, Token
  utils/         # storage, multer, email, token, otp, error
frontend/        # React + Vite client
  src/
    api.ts       # typed client, token storage, 401 -> refresh -> retry
    auth.tsx     # session context
    pages/       # landing, profile, inbox, sign in, sign up, verify
    components/  # header, composer, message card, skeletons, empty states
    styles.css   # single stylesheet, design tokens at the top
scripts/seed.js  # demo accounts and messages
seed/assets/     # the images the seed attaches to messages
```

## Getting started

```bash
npm install
cp config/local.env.example config/local.env   # optional, see below
npm run seed
npm run start:dev
```

The API listens on `PORT` (5000 by default). Check it with `curl http://localhost:5000/health`.

Everything in `config/local.env` is optional:

- **No `DB_URL`** — the app starts a local MongoDB in `.data/mongo` on port 27017, so a fresh clone runs with nothing installed. Set `DB_URL` to use a real database. The env file can live at `config/local.env`, `config/.env` or `.env` in the project root.
- **No SMTP credentials** — verification and reset codes are printed to the server console instead of emailed, and returned as `devOtp` outside production. The verification page prefills them, so signup still works end to end.
- **No Cloudinary credentials** — uploads go to `uploads/` on disk and are served from `/uploads/<folder>/<file>`.
- **No Google client id** — `POST /auth/loginWithGoogle` returns 503 and the rest of the app is unaffected.

Set `JWT_SECRET` and `JWT_REFRESH_SECRET` before deploying; without them the app falls back to development defaults.

## Seed data

`npm run seed` creates two verified demo accounts and fills their inboxes. It is idempotent: running it again resets the same two accounts and their messages.

```
mona@example.com / Passw0rd!   (14 messages, two with images)
omar@example.com / Passw0rd!   (7 messages)
```

The script prints each account's profile link, for example `/u/<id>`.

## Running the full stack

Two terminals, in this order.

**1. API (port 5000)**

```bash
npm install
npm run seed
npm run start:dev
```

**2. Web client (port 5173)**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The client reads the API base URL from `VITE_API_URL` and falls back to `http://localhost:5000`, so nothing has to be configured when both run locally. The API allows `CLIENT_URL` and any `localhost` port through CORS.

```bash
# production build, served on port 5174
cd frontend
npm run build
npm run preview
```

**What to try**

1. Open the landing page, then create an account with any email. The verification code appears on the next page; confirm it and you land in your inbox.
2. Copy your profile link from "My link" and open it in a private window, signed out. Send yourself a message with an image.
3. Sign in as `mona@example.com` to see a full inbox, and click an attachment to open the full image.

## Security posture

- **No secrets in the code.** SMTP, Cloudinary, Google and the JWT signing keys all come from env vars. `config/local.env.example` is committed and holds no real values; the real file is gitignored.
- **Nothing private leaves the API.** The user model strips the password hash, the pending OTP and the token-version timestamp in `toJSON`, so a signup response, a profile response and an inbox response cannot leak them even by accident.
- **Anonymous means anonymous.** A message row stores a receiver and, for a signed-in sender, a sender id that is never returned by any route — the inbox query selects by receiver and the response shape has no sender field. A visitor sending a message is stored with no sender at all.
- **Errors are not a debug channel.** One error handler maps everything to a status and a message, keeps stack traces in the server log, and hides 500-level detail in production.
- **Sessions can be revoked.** Refresh tokens rotate on every use and are deleted on password change, reset or logout; the access token is blacklisted on logout and every token issued before a password change is rejected.
- **Uploads are checked by content**, not by the filename: the bytes are sniffed and only JPEG, PNG and WebP are accepted, with a size cap per file.
- **Public profiles expose nothing private**: name, avatar, message count and join month. Email, phone and birth date never appear on `/user/:id`.

## API

| Method | Route | Auth | What it does |
| --- | --- | --- | --- |
| POST | `/auth/register` | — | Create an account, email a verification code |
| POST | `/auth/verifyOtp` | — | Confirm the code, return tokens |
| POST | `/auth/sendOtp` | — | Send a new code (verification or reset) |
| POST | `/auth/login` | — | Email or phone plus password |
| POST | `/auth/refresh` | — | Rotate a refresh token |
| POST | `/auth/logout` | yes | Blacklist the current access token |
| PATCH | `/auth/resetPassword` | — | Set a new password with a code |
| POST | `/auth/loginWithGoogle` | — | Sign in with a Google id token |
| GET | `/user` | yes | Your own profile and message count |
| GET | `/user/:id` | — | Public profile (no private fields) |
| POST | `/user/uploadprofile` | yes | Upload an avatar |
| PATCH | `/user/updatePassword` | yes | Change password with the old one |
| DELETE | `/user/deleteAccount` | yes | Soft delete, purged after 90 days |
| POST | `/message/:receiver` | optional | Send anonymously; a session is recorded privately if present |
| POST | `/message/:receiver/sender` | yes | Same, for a signed-in sender |
| GET | `/message` | yes | Your inbox, `?page=&limit=` |
| GET | `/message/:id` | yes | One of your messages |
| GET | `/health` | — | Server and database status |

Authenticated routes take `Authorization: Bearer <accessToken>`.

## Notes and limits

- Sender identity is not stored for anonymous sends. A signed-in sender's id is kept for abuse handling but is never returned by any route, including the receiver's inbox.
- Image uploads are public URLs. Files are unguessable, but anyone with the link can open one.
- The nightly job deletes accounts 90 days after they are soft deleted, along with their uploaded files.
- `frontend/dist` and `uploads/` are build output and are not committed.
