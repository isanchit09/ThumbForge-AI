# Manual end-to-end test checklist

Automated coverage lives in `server/test/` (unit + HTTP integration with an in-memory MongoDB,
mocked Gemini responses and the local storage driver) and `server/scripts/smoke.js` (53-check
live contract). The steps below are what a human still needs to confirm in a browser, because they
involve real rendering, real cookies in a real browser, or third-party services.

Run the API and client first:

```bash
npm run dev
# app  http://localhost:5173
# api  http://localhost:4000/api/health
```

Delete `server/.data` if the embedded MongoDB fails to lock.

## 1. Sign up and validation

- [ ] `/signup` with an empty form shows per-field errors (name, email, password) and sends no request.
- [ ] Invalid email (`nope`, `a@b`) is rejected client-side with a readable message.
- [ ] Password shorter than 8 characters is rejected.
- [ ] Successful signup lands on `/studio`, the header shows the account name, and a refresh keeps
      you signed in (session cookie restored via `GET /api/auth/me`).
- [ ] Signing up again with the same email shows a single clear error (409), no stack trace, and the
      form still works afterwards.
- [ ] Password is never echoed back in the UI or in DevTools Network responses.

## 2. Sign in / sign out

- [ ] Wrong password shows "Invalid email or password" and does **not** reveal whether the email exists.
- [ ] Correct credentials land on `/studio`.
- [ ] Response headers for `/api/auth/login` and `/api/auth/signup` include `Cache-Control: no-store`.
- [ ] The session cookie in DevTools → Application → Cookies is `HttpOnly` (`SameSite=Lax`,
      `Secure` in production) and no token is present in `localStorage`/`sessionStorage`.
- [ ] Sign out from the profile menu returns to the landing page; a refresh stays signed out;
      pressing Back does not restore a signed-in view.
- [ ] Manually deleting the session cookie then reloading `/studio` redirects to `/login?next=/studio`,
      and signing in returns you to `/studio`.

## 3. Protected routes

- [ ] Signed out, `/studio`, `/gallery` and `/dashboard` all redirect to `/login`.
- [ ] Signed out, an API call such as `GET /api/thumbnails` returns `401` with the standard error
      envelope (not JSON with a stack trace).

## 4. Generation

- [ ] Filling title + creative brief and picking aspect ratio, palette, style and resolution renders
      a thumbnail and shows it in the preview stage.
- [ ] The title appears in the rendered image (AI text can misspell — regenerate and note it).
- [ ] Empty title or brief blocks submit with field-level errors.
- [ ] Oversized input (title > 120 chars, brief > 1200 chars) is rejected with a validation message.
- [ ] Double-clicking Generate creates exactly one thumbnail (button disables while in flight).
- [ ] With `GEMINI_MOCK_IMAGES=true` the Studio shows the development-mode notice.
- [ ] With `GEMINI_API_KEY` unset, generation fails with a safe `AI_NOT_CONFIGURED` message, not a crash.
- [ ] Generating past the rolling-window or daily quota returns `429` with a readable message.
- [ ] Pressing Generate after a server error leaves the form usable.

## 5. Download and image delivery

- [ ] Download saves a file with the right extension and a non-zero size.
- [ ] `GET /api/thumbnails/:id/image` loads in the lightbox; response is a redirect (Cloudinary) or
      image bytes (local driver), never JSON.
- [ ] Opening another user's thumbnail id returns `404`, not `403` (no existence probing).

## 6. Gallery

- [ ] Newest renders appear first; the count in the page header matches the list.
- [ ] Pagination/"Load more" (if more than one page) appends older items without duplicates.
- [ ] Deleting an item asks for confirmation, removes it from the list, decrements the count and
      keeps you on the same page.
- [ ] After deleting the last item on a page, the view falls back to a valid page instead of an
      empty screen.
- [ ] Gallery survives a hard refresh (server is the source of truth).
- [ ] Deleting a thumbnail removes the stored asset too — check `server/storage/thumbnails/` (local
      driver) or the Cloudinary folder.

## 7. Dashboard and navigation

- [ ] `/dashboard` lists recent creations that link back into the gallery/lightbox.
- [ ] `/account` redirects to `/dashboard`.
- [ ] On a narrow viewport (≤ 480px) the bottom tab bar is reachable, does not overlap content, and
      the active tab is highlighted.
- [ ] The profile menu opens with keyboard (Tab + Enter), Escape closes it, focus is visible, and
      the tab order is sensible.
- [ ] Direct URL entry on a deep link (`/gallery`) works after a hard refresh (SPA fallback).

## 8. Security spot checks (browser / curl)

- [ ] A mutation from a foreign Origin is rejected:

  ```bash
  curl -i -X POST http://localhost:4000/api/auth/logout \
    -H "Origin: https://evil.example" -b cookies.txt
  # expect 403 FORBIDDEN_ORIGIN
  ```

- [ ] CORS preflight from an origin not in `CLIENT_ORIGIN` returns no permissive
      `Access-Control-Allow-Origin`.
- [ ] A JSON body over 1 MB returns `413`, not a crash or a truncated parse.
- [ ] Responses carry Helmet headers (`Content-Security-Policy`, `X-Content-Type-Options`,
      `X-Frame-Options`/`frame-ancestors`).
- [ ] `GET /api/nope` returns the JSON 404 envelope, not Express' HTML error page.
- [ ] API logs (server console) show no cookie values, authorization headers, passwords, JWTs or
      base64 image payloads.
- [ ] Rapid requests to `/api/auth/login` (31 in 15 min) return `429`.
- [ ] A forged/tampered cookie (edit one character) is rejected as unauthenticated, not a 500.

## 9. Production-readiness checks

- [ ] `NODE_ENV=production` without `JWT_SECRET` refuses to start with a clear message.
- [ ] `NODE_ENV=production` with `MONGODB_URI=memory`, `GEMINI_MOCK_IMAGES=true` or
      `STORAGE_DRIVER=local` refuses to start.
- [ ] `COOKIE_SAME_SITE=none` without `COOKIE_SECURE=true` refuses to start.
- [ ] `npm run build` output is served by the API when `client/dist` exists (`npm start`), and deep
      links resolve through the SPA fallback.
- [ ] `GET /api/health` reports the expected `ai` and `storage.driver`.

---

# Items that cannot be verified without real external credentials

These are simulated or mocked locally; each must be confirmed once real accounts exist.

| Area | What is unverified | How to verify |
| --- | --- | --- |
| Gemini live generation | Real `@google/genai` response shape, image MIME/base64 parsing, `MODEL_UNAVAILABLE` / `AI_AUTH_FAILED` / safety-block mapping, and 2K/4K latency against the configured model. Tests mock the SDK. | Set `GEMINI_API_KEY`, `GEMINI_MOCK_IMAGES=false`; generate at 1K then 2K/4K; deliberately use a bad key to see the safe error. |
| Gemini billing / quota | Behaviour when the key has no credits or hits provider rate limits. | Use a key without billing; confirm the API returns a safe 429/502 and the Studio stays usable. |
| Cloudinary upload | Real authenticated upload, asset id returned, and the exact redirect URL shape. | Set the three `CLOUDINARY_*` values and `STORAGE_DRIVER=cloudinary`; generate, open the image, download. |
| Cloudinary delete | That a deleted thumbnail's asset is really destroyed (not just the Mongo record). | Delete a render, then check the asset id is gone from the Cloudinary media library. |
| Cloudinary orphan cleanup | That a failed Mongo write after a successful upload leaves no asset. | Force a persistence failure (e.g. temporarily make the model write throw) and confirm the asset id is absent afterwards. |
| MongoDB Atlas | TLS/`mongodb+srv` connectivity, Atlas network allow-list, and index/unique-email enforcement on the real cluster. | Point `MONGODB_URI` at Atlas, sign up twice with the same email, restart the API and confirm sessions persist. |
| Cross-site cookies (Vercel ↔ Render) | Whether browsers actually keep a `SameSite=None; Secure` cookie on your real domains. Local testing is same-site only. | Deploy both, sign in from the Vercel URL, hard refresh, and confirm `/api/auth/me` still returns the user. Also test Safari. |
| HTTPS / proxy behaviour | `trust proxy` + `Secure` cookie + rate-limit client IP derivation behind Render's proxy. | On the deployed API, confirm the cookie is `Secure`, and that rate limiting keys on the real client IP (two clients should not share a bucket). |
| Email deliverability | Nothing to verify — the app sends no email (no verification, password reset or notifications). If those features are added, they need a provider and its own tests. | n/a |
| Real AI text rendering quality | Whether Gemini spells the headline correctly in the image. | Generate 10 titles with unusual words and inspect the output. |
