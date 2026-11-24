# ThumbForge AI

An AI YouTube thumbnail generator. Sign in, write a headline and a creative brief, choose an aspect
ratio, colour palette, visual style and resolution, and Gemini renders a finished, text-integrated
thumbnail. Every render is saved to a private gallery where it can be viewed, downloaded or deleted.

Complete full-stack application: React/Vite frontend, Express API, MongoDB persistence, cookie
authentication, Gemini image generation, Cloudinary storage and split Vercel/Render deployment.

---

## Stack

| Layer            | Technology                                                                 |
| ---------------- | -------------------------------------------------------------------------- |
| Frontend         | React 19, Vite 8, JavaScript, Tailwind CSS 4, React Router 7                |
| Client data      | Axios (`withCredentials`), Lucide React icons, Sonner toasts                |
| Backend          | Node.js 20+, Express 5                                                      |
| Database         | MongoDB + Mongoose 9 (MongoDB Atlas in production)                          |
| AI               | Google Gemini image generation via `@google/genai` (Gemini Developer API)   |
| Image storage    | Cloudinary (signed, authenticated delivery)                                 |
| Auth             | `jsonwebtoken` in an `httpOnly` cookie + `bcryptjs`                         |
| Security         | `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, `dotenv`, Zod      |
| Hosting          | Vercel (React) + Render (Express API)                                       |

## Features

- **Accounts** — sign up, sign in, sign out, persistent sessions. Passwords hashed with bcrypt
  (cost 12); JWT sessions in `httpOnly` cookies.
- **Guided generation** — title, creative brief, aspect ratio (16:9, 9:16, 1:1, 4:3), 6 palettes,
  8 styles, 1K/2K/4K.
- **Real art direction** — the API composes a detailed prompt covering headline placement, 320px
  legibility, palette anchors, style, and negative constraints (no watermarks, no gibberish text).
- **Private gallery** — list, inspect, download and delete. Every query is scoped to the signed-in
  user; images are stored privately in Cloudinary and delivered through signed URLs.
- **Production hardening** — CSP, CORS allow-list, same-origin mutation check, Zod validation,
  per-route rate limits, per-account quota, structured logs with secret redaction.
- **Runs without cloud accounts** — `MONGODB_URI=memory`, `GEMINI_MOCK_IMAGES=true` and
  `STORAGE_DRIVER=local` give a fully working local app; the Studio shows a development-mode notice
  whenever these are active.

## Project structure

```
client/                                React app
├── public/                            Static assets (favicon, sample showcase renders)
├── src/
│   ├── components/
│   │   ├── common/                    Button, Field/Input, Modal, Chip, Logo
│   │   ├── layout/                    AppShell, SiteHeader, SiteFooter, AuthBrandPanel
│   │   └── thumbnails/                GeneratorForm, OptionPickers, PreviewStage, cards, lightbox
│   ├── context/                       AuthContext, Providers
│   ├── hooks/                         useAuthForm, useStudio, useHealth, useGallery
│   ├── pages/                         Landing, Auth, Studio, Gallery, Account
│   ├── routes/                        ProtectedRoute
│   ├── services/                      apiClient + auth/studio/gallery/account services
│   ├── utils/                         cn helper, formatters
│   ├── App.jsx                        Route table
│   ├── main.jsx                       React root + providers
│   └── index.css                      Tailwind theme tokens + component classes
└── vercel.json                        SPA rewrite + build config

server/
├── src/
│   ├── config/                        Validated env, Mongo connection
│   ├── controllers/                   Auth, account, thumbnail handlers
│   ├── middleware/                    Auth, validation, rate limits, errors, origin check
│   ├── models/                        User, Thumbnail
│   ├── routes/                        /api/auth, /api/account, /api/thumbnails
│   ├── services/
│   │   ├── storage/                   Cloudinary + local drivers behind one facade
│   │   ├── gemini.js                  Gemini image generation
│   │   └── mockImage.js               Local placeholder renderer (dev only)
│   ├── utils/                         Prompt builder, logger, ApiError, response helpers
│   ├── validation/                    Zod request schemas
│   ├── app.js                         Express app (middleware, routes, static build)
│   └── server.js                      Process bootstrap: DB connect, listen, shutdown
└── scripts/smoke.js                   End-to-end API test

shared/catalog.js                      Options shared by client and server
render.yaml                            Render blueprint for the API
Dockerfile / docker-compose.yml        Container deployment alternative
```

Conventions: all modules are ES modules, the client keeps HTTP calls in `src/services/` only, and
Gemini/Cloudinary access stays behind `server/src/services/`. Pages compose components; hooks own
local state and effects.

## Prerequisites

- Node.js ≥ 20.19 and npm 10+ (verified on Node 24; `engines` enforces the floor).
- No database install, Docker or global CLI is required for local development — the defaults use an
  embedded on-disk MongoDB, placeholder images and local image storage.
- For a production-like run you also need a Google Gemini API key, a Cloudinary account and a MongoDB
  Atlas cluster.
- For deployment: a Vercel account (client) and a Render account (API), plus a domain if you use the
  recommended same-site custom-domain setup.

## Quick start

Requirements: Node.js ≥ 20.19 and npm. MongoDB and Cloudinary are optional locally.

```bash
npm install
npm run dev
```

- App: <http://localhost:5173>
- API: <http://localhost:4000>
- Health: <http://localhost:4000/api/health>

Create `server/.env` from the committed `server/.env.example` (real `.env` files are gitignored).
The example's defaults use an embedded MongoDB, placeholder images and local image storage, so you
can sign up and generate immediately. Add real credentials when you are ready:

```dotenv
# server/.env
GEMINI_API_KEY=your-gemini-key           # https://aistudio.google.com/apikey
GEMINI_MOCK_IMAGES=false

STORAGE_DRIVER=cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

Restart the API after changing env values. The Studio's development-mode banner disappears once both
are configured.

### Gemini API setup

1. Open <https://aistudio.google.com/apikey>, sign in with a Google account and create an API key.
2. Enable billing on the Google Cloud project behind that key — image generation is a paid feature,
   and a key without billing returns quota/billing errors that the API surfaces as safe `502`s.
3. Put the key in `server/.env` locally, or in the Render dashboard's **Environment** tab in
   production, as `GEMINI_API_KEY`. Never in a `VITE_*` variable (see the Vercel step below).
4. Set `GEMINI_MOCK_IMAGES=false`; otherwise the API keeps returning locally rendered placeholders.
5. Restart the API and check `GET /api/health`: `data.ai` must be `gemini` and `data.model` your
   configured model. `data.ai: "mock"` means the key was not picked up.

### Gemini notes

- Generation runs server-side through the official `@google/genai` SDK and the Interactions API
  (`ai.interactions.create`), never from the browser.
- Default model: `gemini-nano-banana-2.1`. Swap it with `GEMINI_IMAGE_MODEL`; model ids live only in
  `server/src/services/geminiModels.js`, which also records each model's supported output sizes.
- Requests use `response_format: { type: "image", aspect_ratio, image_size }`. Sizes are validated
  against the configured model (1K/2K/4K; 3.1 Flash Lite is 1K-only) and default to
  `GEMINI_IMAGE_SIZE=1K` to keep spend predictable.
- The server reads the base64 image and MIME type from `interaction.output_image`, rejects empty or
  missing output, and streams the buffer to Cloudinary.
- The exact title is included in the prompt, but AI text rendering can still misspell a word — the
  Studio shows the render so users can regenerate.
- Per-user limits: `GENERATE_MAX_PER_WINDOW` per `GENERATE_WINDOW_MINUTES` rolling window,
  `GENERATE_DAILY_LIMIT` per UTC day, and `MAX_THUMBNAILS_PER_USER` in the gallery.
- Image generation is a paid Gemini API feature; each render spends credits on your key. Timeouts,
  auth, billing/quota, rate limits, safety blocks and missing output all map to safe API errors.
- 2K/4K renders can take a while; the timeout is configurable with `GEMINI_TIMEOUT_MS` (default
  120 seconds).

### Cloudinary notes

- Uploads use `type=authenticated` by default, so assets are private and only reachable through
  signed URLs generated by the API. The API redirects authenticated image/download requests to those
  URLs, so the browser never receives the API secret.
- Switch `CLOUDINARY_DELIVERY=upload` if you deliberately want public CDN URLs.
- Local development can use `STORAGE_DRIVER=local`; production refuses to start without Cloudinary
  credentials.

## Environment variables

### Server (`server/.env`)

| Variable | Default | Notes |
| --- | --- | --- |
| `NODE_ENV` | `development` | `production` enables strict guards. |
| `PORT` | `4000` | Render injects its own port. |
| `MONGODB_URI` | `memory` | Use the Atlas connection string in production. |
| `JWT_SECRET` | dev placeholder | ≥ 32 chars; required, random and non-default in production. |
| `JWT_EXPIRES_IN` | `7d` | |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Comma-separated allowed origins. |
| `COOKIE_SAME_SITE` | `lax` | Use `none` only for separate frontend/API sites; requires `COOKIE_SECURE=true`. |
| `COOKIE_SECURE` | `true` in production | Requires HTTPS. |
| `TRUST_PROXY` | `true` in production | Needed behind Render's proxy. |
| `GEMINI_API_KEY` | — | Enables real generation. |
| `GEMINI_IMAGE_MODEL` | `gemini-nano-banana-2.1` | Swap models without code changes. |
| `GEMINI_IMAGE_SIZE` | `1K` | Default output size: `1K`, `2K` or `4K`. |
| `GEMINI_TIMEOUT_MS` | `120000` | Per-request Gemini timeout. |
| `GEMINI_MOCK_IMAGES` | `false` | Placeholder PNGs; refused in production. |
| `STORAGE_DRIVER` | `cloudinary` | `local` for development only. |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | — | Required for the Cloudinary driver. |
| `CLOUDINARY_FOLDER` | `thumbforge/thumbnails` | Asset prefix. |
| `CLOUDINARY_DELIVERY` | `authenticated` | Or `upload` for public delivery. |
| `UPLOAD_DIR` | `server/storage/thumbnails` | Local driver only. |
| `MAX_THUMBNAILS_PER_USER` | `200` | Gallery quota. |
| `GENERATE_MAX_PER_WINDOW` | `10` | Generations per user per rolling window. |
| `GENERATE_WINDOW_MINUTES` | `5` | Length of that rolling window. |
| `GENERATE_DAILY_LIMIT` | `40` | Generations per user per UTC day. |
| `LOG_LEVEL` | `info` | Pino level. |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Client

| Variable | Default | Notes |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | The only client variable. In production set the API origin + `/api`, e.g. `https://api.example.com/api`. Public by nature — never a secret. |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API :4000 + Vite :5173 (proxy `/api`) |
| `npm run build` | Production client build into `client/dist` |
| `npm start` | API; also serves `client/dist` if present |
| `npm test` | Backend test suite (Node's built-in runner, no external services) |
| `npm run lint` | ESLint 10 flat config over client, server, shared and tests |
| `npm run smoke` | End-to-end API test (auth, generation, storage, isolation, deletion) |

`npm run smoke` boots the real app on a random port with an in-memory MongoDB, mock images and the
local storage driver, then asserts the full contract — response envelopes, cross-user denial, quota
limits, pagination guards, invalid ObjectIds, orphaned-upload cleanup and cookie lifecycle — across
53 checks.

`npm test` runs the suites in `server/test/` against the same in-memory MongoDB and local storage
driver, with the Gemini SDK mocked:

| File | Covers |
| --- | --- |
| `auth.test.js` | Signup/login/logout/me, duplicate email, timing-safe rejection, cookie attributes and lifetime derived from the JWT `exp`, tampered tokens |
| `validation.test.js` | Zod schemas for auth, generation and pagination: lengths, enums, hex colours, ObjectIds, page/limit bounds |
| `security.test.js` | Foreign-origin rejection, CORS allow-list, unauthenticated access, oversized bodies, 404 envelope, log redaction |
| `storage.test.js` | Storage facade: local write/read/delete, Cloudinary driver argument shaping and signed URLs, cleanup on failure |
| `generation.test.js` | Generate/list/get/image/download/delete, ownership isolation, quota, orphaned-upload cleanup |
| `gemini.test.js` | Prompt composition, model/size allowlists, output-image extraction, provider error mapping |

Shared helpers live in `server/test-support/harness.js` (deliberately outside `test/` so Node's
runner does not count it as a test file). Frontend tests are not set up: the client has no test
runner installed, so component states are covered by the manual checklist instead.

## Manual end-to-end testing

`docs/manual-testing.md` contains the ordered browser checklist (signup validation, session restore,
protected redirects, generation success/error/quota, download, gallery pagination and delete,
dashboard, mobile navigation, CORS/origin/rate-limit spot checks, production startup guards) plus the
list of behaviour that cannot be verified without real Gemini, Cloudinary, Atlas or cross-site
hosting credentials.

## API

Base path `/api`. Thumbnail routes require the session cookie.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Liveness, AI provider, image sizes and storage driver |
| `POST` | `/auth/signup` | Create account + start session |
| `POST` | `/auth/login` | Start session |
| `POST` | `/auth/logout` | Clear session |
| `GET` | `/auth/me` | Current user |
| `GET` | `/account` | Account overview + recent thumbnails for the dashboard |
| `POST` | `/thumbnails/generate` | Generate, store and return a thumbnail |
| `GET` | `/thumbnails` | List caller's thumbnails |
| `GET` | `/thumbnails/:id` | Metadata |
| `GET` | `/thumbnails/:id/image` | Image (redirects to a signed Cloudinary URL) |
| `GET` | `/thumbnails/:id/download` | Attachment download |
| `DELETE` | `/thumbnails/:id` | Delete record + stored asset |

Generate body:

```json
{
  "title": "I Tested 7 AI Tools",
  "prompt": "A determined creator at a glowing workstation, holographic interfaces, drifting embers",
  "aspectRatio": "16:9",
  "palette": "ember",
  "style": "cinematic",
  "resolution": "1K"
}
```

Every JSON response uses one envelope.

Success:

```json
{
  "success": true,
  "message": "Thumbnail generated and saved to your gallery.",
  "data": { "thumbnail": {}, "meta": {} }
}
```

Failure:

```json
{
  "success": false,
  "message": "Enter a valid email address.",
  "code": "VALIDATION_ERROR",
  "errors": [{ "field": "email", "message": "Enter a valid email address." }]
}
```

`errors` is always an array (empty for failures without field details). `code` is a stable machine-readable
string; `GET /api/thumbnails/:id/image` and `/download` return image bytes/redirects instead of JSON.
`DELETE /api/thumbnails/:id` and `POST /api/auth/logout` return `200` with the envelope.

## Security model

- Secrets come only from environment variables; `.env` files are gitignored and only
  `server/.env.example` / `client/.env.example` are committed.
- No secret ever reaches the browser. The client reads one public variable (`VITE_API_URL`); Gemini,
  Cloudinary and JWT secrets live only in the API process, and the client never receives a token
  because the session is an `httpOnly` cookie.
- Startup validation rejects a missing/short `JWT_SECRET`, wildcard or malformed `CLIENT_ORIGIN`,
  missing production `GEMINI_API_KEY`, mock images or in-memory Mongo in production,
  incomplete Cloudinary credentials, and `SameSite=None` without HTTPS cookies.
- bcrypt (cost 12) hashing; unknown emails still run a dummy cost-12 compare to avoid timing leaks.
- JWT sessions in `httpOnly`, `SameSite`, `Secure` cookies — never exposed to client JavaScript.
  Tokens are signed and verified with HS256 pinned (no algorithm confusion), carry `iss`
  `thumbforge-api` / `aud` `thumbforge-web`, require a valid ObjectId `sub`, and the cookie `maxAge`
  is derived from the token's own `exp` so cookie and token cannot drift apart.
- Mutations reject foreign `Origin` headers on top of the explicit CORS allow-list; credentialed
  CORS and Axios `withCredentials` are enabled together.
- Helmet CSP, a 1 MB JSON body limit, and rate limits: 600/15min global, 30/15min auth,
  10/5min generations per user plus a daily generation quota. Auth and global limiters use the
  in-memory store, which is per-process: run a single API instance, or attach a shared store
  (`express-rate-limit` + Redis) before scaling horizontally, otherwise each instance enforces its
  own counters. Generation quotas are per-user and stored in MongoDB, so they stay correct across
  instances.
- Zod validates request bodies and pagination query parameters: string lengths, enums, hex colours,
  ObjectIds and page/limit ranges.
- All thumbnail queries filter by the authenticated `user`; ownership failures return `404` so IDs
  cannot be probed. No route accepts a client-supplied user id or external image URL.
- Logs redact cookies, authorization headers, passwords, JWTs, API keys and image buffers/base64;
  provider errors are translated to safe messages while diagnostics stay server-side.
- Cloudinary assets use `authenticated` delivery with server-generated signatures; API secrets stay
  on the server. If Mongo persistence fails after an upload, the orphaned asset is deleted.
- Every JSON response uses the `{ success, message, data }` / `{ success: false, message, code, errors }`
  envelope; unknown routes and unexpected failures are handled centrally.
- `Cache-Control: no-store` on every authenticated/private JSON response (including signup, login
  and me), so sessions and personal data are not cached by browsers or intermediaries.
- Helmet CSP, secret redaction in logs (`LOG_REDACT_PATHS`), safe error mapping.

## Deployment

### Recommended production topology (same-site)

The session cookie is the fragile part of this stack, so choose the shape that keeps it first-party:

```
app.example.com   ->  Vercel   (client/, static build)
api.example.com   ->  Render   (server/, Express API)
```

Both hostnames share the registrable domain `example.com`, so the browser treats the API's cookie as
first-party even though the origins differ. `SameSite=Lax` + `COOKIE_SECURE=true` is then enough, and
`CLIENT_ORIGIN=https://app.example.com`.

DNS records at your registrar (or Cloudflare, with the record set to DNS-only while Vercel/Render
issue certificates):

| Host | Type | Value |
| --- | --- | --- |
| `app` | `CNAME` | `cname.vercel-dns.com` — Vercel shows the exact target in Project → Settings → Domains |
| `api` | `CNAME` | `<service>.onrender.com` — Render shows the target in Settings → Custom Domains |

Add the Vercel domain first, then set `CLIENT_ORIGIN` to that exact origin and redeploy the API.

Single-host alternative: serve the built client from Express (`npm run build`, then `npm start`) with
`CLIENT_ORIGIN=https://app.example.com` and the same `SameSite=Lax` cookie. That removes CORS from the
picture entirely and is the most robust option for a small app.

Use the two default platform hostnames (`my-app.vercel.app` calling
`thumbforge-api.onrender.com`) only for a demo: that is cross-site and inherits the cookie problems
described under “Why cross-site cookies are risky” below.

### 1. MongoDB Atlas

1. Create a free (M0) cluster, a database user with read/write on the `thumbforge` database, and note
   the password. Give the user only the privileges it needs; do not use an admin user for the app.
2. **Network Access → IP Access List.** Atlas rejects every connection that is not on this list.
   Render does not egress from one address: each region uses a small set of shared CIDR ranges. Open
   your Render service → **Connect → Outbound** and add every range for the region the service runs
   in (`oregon` in this blueprint). Those shared ranges can change over time; Render's dedicated
   outbound IPs (Pro plans and above) or an egress proxy give you a stable address to allowlist.
   `0.0.0.0/0` (“allow from anywhere”) is only for a first smoke test — it exposes the cluster to the
   whole internet and leaves the database password as the only barrier. Remove it afterwards.
3. **Connect → Drivers**, choose Node.js and copy the `mongodb+srv://...` string. Include the
   database name (`/thumbforge`) and keep `retryWrites=true&w=majority`. TLS is mandatory and on by
   default for `mongodb+srv`, so no extra options are needed.
4. Set it as `MONGODB_URI` on Render. Never commit it — the value is a credential.
5. If the IP list is wrong the API fails to connect and exits, so the Render deploy is marked
   unhealthy instead of serving a broken app; `GET /api/health` is the check to watch.

### 2. Cloudinary

1. Create a free account and open the **Dashboard**. Copy **Cloud name**, **API Key** and **API
   Secret** (the secret is hidden behind a reveal control — it is a server-only credential).
2. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` and
   `STORAGE_DRIVER=cloudinary` on the API host only.
3. Keep `CLOUDINARY_DELIVERY=authenticated` (the default). Assets are then private: they are only
   reachable through signed URLs the API generates, and `/image` and `/download` redirect to those
   URLs, so the browser never sees the API secret. `upload` makes every render publicly reachable by
   URL — use it only deliberately.
4. Uploads land under `CLOUDINARY_FOLDER` (`thumbforge/thumbnails`) and the folder is created on the
   first upload. Free plans meter transformations and bandwidth; 1K renders keep usage predictable.
5. Deleting a thumbnail deletes the Cloudinary asset by public id, and if the Mongo write fails right
   after an upload the asset is deleted immediately, so no orphans accumulate.

### 3. API on Render

`render.yaml` defines the service:

- There is no backend build step: the API is plain ES modules served by `node`. Production
  readiness is enforced at startup by the env guards (bad or missing production values abort the
  process), so a failed deploy fails loudly instead of serving a half-configured API.
- Build: `npm ci --no-audit --no-fund` (installs both workspaces from the root lockfile); start:
  `npm start --workspace server`; health check `/api/health`. Node comes from the root `engines`
  field (≥ 20.19), so the version is pinned in the repo rather than in a dashboard setting.
- Do **not** build the client here: Vercel owns `client/dist`. The API picks it up automatically only
  if it happens to be present, which is what makes the single-host option work.
- Set as secrets in **Environment** (or leave `sync: false` and fill them in the dashboard):
  `MONGODB_URI`, `GEMINI_API_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
  `CLOUDINARY_API_SECRET`, and the public `CLIENT_ORIGIN`.
- `JWT_SECRET` is generated once by Render (`generateValue: true`). Do not rotate it casually: every
  existing session becomes invalid. `STORAGE_DRIVER=cloudinary`, `COOKIE_SECURE=true`,
  `TRUST_PROXY=true` and `COOKIE_SAME_SITE=lax` are preset for the recommended same-site topology.
  Only set `COOKIE_SAME_SITE=none` when the frontend is genuinely on another site — read “Why
  cross-site cookies are risky” first.
- The blueprint pins `plan: starter`. Free instances spin down when idle, which adds a cold start to
  the next request and can occasionally trip the health check.
- Multiple frontend origins (custom domain plus Vercel previews) go in one comma-separated value:
  `https://app.example.com,https://thumbforge.vercel.app`.

Deploy the blueprint, then confirm `https://api.example.com/api/health` (or the `onrender.com` URL)
reports `"ai":"gemini"` and `"storage":{"driver":"cloudinary"}`. A `503 AI_NOT_CONFIGURED` or a
storage-driver error in the logs means a secret did not reach the service.

### 4. Frontend on Vercel

- Import the repository and set **Root Directory** to `client`.
- `client/vercel.json` pins the Vite framework, `npm run build`, the `dist` output directory, the SPA
  rewrite (so `/gallery` survives a hard refresh) and long-lived caching for hashed `/assets`.
- Only client variable: `VITE_API_URL=https://api.example.com/api` (or the `onrender.com` URL while
  testing). It is a public URL, not a secret.
- **Never put a secret in a `VITE_*` variable.** Vite inlines every `VITE_*` value into the JavaScript
  bundle at build time, so `VITE_GEMINI_API_KEY`, `VITE_CLOUDINARY_API_SECRET` or a JWT secret would
  be readable by anyone who opens DevTools or downloads the JS. Gemini, Cloudinary and the session
  secret are used only by the Express API, which reads them from its own environment.
- Add the custom domain under **Settings → Domains**, then set `CLIENT_ORIGIN` on Render to that exact
  origin (scheme + host, no path, no trailing slash) and redeploy the API.
- Preview deployments get their own `*.vercel.app` origins. Add them to `CLIENT_ORIGIN` if you want to
  sign in from previews; otherwise previews run signed out.

### Cookie policy by deployment domain

The session cookie is always `httpOnly`. `SameSite` depends on how the frontend and API are hosted:

| Deployment | Cookie policy |
| --- | --- |
| Express serves the built client, or both hosts share a registrable domain (e.g. `app.example.com` + `api.example.com`) | `COOKIE_SAME_SITE=lax`, `COOKIE_SECURE=true` behind HTTPS. The cookie is first-party even though the API origin differs. **Preferred.** |
| Completely different sites (e.g. `my-app.vercel.app` calling `thumbforge-api.onrender.com`) | `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true`, HTTPS on both hosts, and exact `CLIENT_ORIGIN`. |

#### Why cross-site cookies are risky

`SameSite=None` marks the session cookie as third-party. The browser only stores it if it is also
`Secure`, and even then it may be discarded:

- **Safari / iOS (ITP)** blocks third-party cookies by default, and its tracking-prevention heuristics
  can also expire storage that a script created. A Vercel → Render session often disappears on the
  next reload.
- **Chrome** has been restricting and partitioning third-party cookies; behaviour varies by version,
  profile, enterprise policy and rollout phase.
- **Firefox (ETP), Brave, Edge tracking prevention and privacy extensions** block or partition them by
  default.
- **Private/incognito windows** treat the API as a third party far more aggressively.
- **Storage partitioning** binds the cookie to the top-level site, which breaks the session when the
  user navigates in from a different entry point.

The failure mode looks like success: `POST /api/auth/login` returns `200`, the `Set-Cookie` header is
visible in the Network tab, and the very next `GET /api/auth/me` returns `401` because the browser
never stored the cookie. The UI shows a signed-in user until the first reload or navigation.

This app deliberately has no localStorage token fallback, so every cookie-dependent feature is
affected: the session itself, the private gallery, downloads and account data.

Mitigation, in order of preference:

1. Put both hosts on one registrable domain (`app.example.com` + `api.example.com`) and use
   `SameSite=Lax` — the session cookie is first-party.
2. Serve the client build from Express so there is exactly one origin.
3. Only for platform-hostname demos, use `COOKIE_SAME_SITE=none` + `COOKIE_SECURE=true` and verify
   sign-in in Safari as well as Chrome.

CORS must list the exact frontend origin (scheme + host + port, no trailing path) and Axios must send
`withCredentials: true`; both are already configured. Wildcard origins are rejected at startup.

### Container alternative

```bash
cp server/.env.example .env   # fill in JWT_SECRET, GEMINI_API_KEY, CLOUDINARY_*
docker compose up -d --build
```

The app is served on <http://localhost:4000> with MongoDB in a companion container.

## Launch checklist

Configuration

- [ ] `npm run lint`, `npm test` (50 tests) and `npm run smoke` (53 checks) pass on the deployed commit.
- [ ] `npm run build` succeeds and `client/dist/index.html` references hashed `/assets` files.
- [ ] Only `.env.example` files are tracked; `server/.env` and `client/.env` are gitignored.
- [ ] `JWT_SECRET` on the API host is a random ≥ 32-character value, not the development default.
- [ ] `MONGODB_URI` is an Atlas `mongodb+srv://` string with `retryWrites=true&w=majority`.
- [ ] `GEMINI_API_KEY` is set on the API host only, with billing enabled on that project.
- [ ] Cloudinary cloud name/key/secret are set on the API host only and `STORAGE_DRIVER=cloudinary`.
- [ ] The client has exactly one variable, `VITE_API_URL`; no `VITE_*` value is a credential.

Network and cookies

- [ ] The Atlas IP access list contains Render's outbound ranges for the deployed region.
- [ ] `CLIENT_ORIGIN` is the exact deployed frontend origin — no wildcard, no path, no trailing slash.
- [ ] `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=lax`, with both hosts on one registrable domain.
- [ ] `TRUST_PROXY=true`, so `Secure` cookies and rate-limit keys use the real client IP behind
      Render's proxy.
- [ ] `https://api.example.com/api/health` returns `200` with `"ai":"gemini"` and
      `"storage":{"driver":"cloudinary"}`.

Smoke test in a private window, then repeat the sign-in check in Safari

- [ ] Sign up, hard-refresh, still signed in; the cookie is `HttpOnly`, `Secure`, `SameSite=Lax`.
- [ ] Sign out, reload, still signed out, and Back does not restore the session.
- [ ] Generate one thumbnail; it appears in the gallery and opens from its signed URL.
- [ ] Download it; the saved file is a real image.
- [ ] Delete it; the record disappears and the asset is gone from the Cloudinary media library.
- [ ] A second account gets `404` for the first account's thumbnail id.
- [ ] A deep link such as `/gallery` loads on hard refresh (SPA rewrite works).
- [ ] Console and Network tabs show no CORS errors, no 401 loops and no cookie warnings.
- [ ] The API log contains no cookies, tokens, passwords or API keys.
- [ ] The browser-facing work in `docs/manual-testing.md` is completed for the remaining UI paths.

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `AI_NOT_CONFIGURED` (503) | No `GEMINI_API_KEY`. Add it, or use mock mode locally. |
| `MODEL_UNAVAILABLE` (502) | Default image model unavailable for the key. Set `GEMINI_IMAGE_MODEL`. |
| `AI_AUTH_FAILED` (502) | Gemini key rejected; check for quotes/whitespace. |
| `STORAGE_FAILED` (502) | Cloudinary upload failed. Check the three credentials and the folder. |
| Images 404 after login | `COOKIE_SAME_SITE`/`CLIENT_ORIGIN` mismatch, or the API cannot reach Cloudinary. |
| Sign-in appears to work but session is lost | Cross-site cookies need `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true`, HTTPS and an exact `CLIENT_ORIGIN`. |
| CORS error in the browser | Add the frontend origin to `CLIENT_ORIGIN` (comma-separated for multiple). |
| Embedded Mongo fails | Delete `server/.data` and restart, or use a real `MONGODB_URI`. |
