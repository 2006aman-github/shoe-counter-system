# API Documentation — Temple Footwear Management System

Base URL: `{API_URL}/api` (e.g. `http://localhost:5000/api`)

All responses share a common envelope:

```json
{ "success": true, "message": "Human readable message.", "data": { } }
```

Errors:

```json
{ "success": false, "message": "Human readable message.", "code": "MACHINE_CODE" }
```

Authentication uses a short-lived JWT **access token** (returned in the login
response body and also set as an httpOnly cookie) plus a long-lived httpOnly
**refresh token** cookie. Send the access token either as
`Authorization: Bearer <token>` or rely on the cookie — the frontend does
both. When an access token expires, call `POST /auth/refresh` (the refresh
cookie is sent automatically) to get a new one.

---

## Auth — `/api/auth`

| Method | Path | Role | Description |
|---|---|---|---|
| POST | `/login` | public | `{ username, password }` → user + accessToken |
| POST | `/refresh` | public (refresh cookie) | → new accessToken |
| POST | `/logout` | authenticated | clears cookies |
| POST | `/logout-all` | authenticated | invalidates every outstanding token for the account |
| GET | `/me` | authenticated | current user profile |

## Deposit — `/api/deposit`

| Method | Path | Role | Description |
|---|---|---|---|
| POST | `/` | staff/admin | `{ bagNumber, claimMethod }` where `claimMethod` is `DIGITAL`, `PAPER`, or `BOTH`. Returns `{ claimId, bagNumber, qrDataUrl?, slipCode? }`. `slipCode` and the raw QR token are only ever returned once, at creation time — the database stores only their SHA-256 hashes. |

## Verify — `/api/verify`

| Method | Path | Role | Description |
|---|---|---|---|
| POST | `/token` | staff/admin | `{ token }` extracted from a scanned QR URL. Read-only lookup; does **not** complete the claim. |
| POST | `/slip` | staff/admin | `{ slipCode }` — same, for the paper-slip path. |

Both return `{ claimId, bagNumber, status }` on success, or a 404/409 with a
human-friendly message (invalid, already claimed, expired day, etc).

## Claim — `/api/claim`

| Method | Path | Role | Description |
|---|---|---|---|
| POST | `/complete` | staff/admin | `{ claimId, claimedVia }` — atomically marks the claim `CLAIMED` and the bag `AVAILABLE`. |

## Dashboard — `/api/dashboard`

| Method | Path | Role |
|---|---|---|
| GET | `/staff` | staff/admin |
| GET | `/admin` | admin |

## Day — `/api/day`

| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/current` | staff/admin | Currently open day, or `null` |
| POST | `/open` | admin | Opens a new Day ID; fails if one is already open |
| POST | `/close` | admin | Closes the current day and snapshots stats |
| GET | `/:dayId/remaining` | admin | Bags still `ACTIVE` for that day |
| POST | `/resolve-remaining` | admin | `{ claimIds: [...], action: 'ARCHIVE'|'DELETE', reason? }` — explicit, per-record resolution after physical verification. Always logged. |

## Search — `/api/search`

`GET /api/search?bagNumber=&status=&dayCode=&counter=&staff=&from=&to=&page=&limit=`
(admin only)

## Audit Logs — `/api/logs`

`GET /api/logs?action=&user=&dayCode=&from=&to=&page=&limit=` (admin only)

## Users — `/api/users`

| Method | Path | Role |
|---|---|---|
| GET | `/` | admin |
| POST | `/` | admin — `{ username, displayName, password, role, assignedCounter? }` |
| PATCH | `/:id` | admin — partial update, including deactivation and password reset |

## Admin (Counters) — `/api/admin`

| Method | Path | Role |
|---|---|---|
| GET | `/counters` | admin |
| POST | `/counters` | admin — `{ counterId, name, location? }` |
| PATCH | `/counters/:id` | admin |

## Settings — `/api/settings`

| Method | Path | Role |
|---|---|---|
| GET | `/` | admin |
| PUT | `/` | admin |

---

## Error codes worth knowing

| Code | Meaning |
|---|---|
| `DAY_NOT_OPEN` | No admin has opened today's Day ID yet |
| `BAG_ALREADY_ACTIVE` | That bag number already has an active deposit |
| `INVALID_TOKEN` / `INVALID_SLIP` | Credential doesn't exist, was already used, or was mistyped |
| `EXPIRED_DAY` | Credential belongs to a previous Day ID |
| `ALREADY_CLAIMED` / `CLAIM_RACE_LOST` | Someone already completed this claim, possibly a fraction of a second earlier |
| `NO_COUNTER_ASSIGNED` | The logged-in staff account has no counter set — ask an admin to assign one |
| `TOKEN_EXPIRED` / `TOKEN_REVOKED` | Access token needs a refresh, or the session was signed out remotely |
