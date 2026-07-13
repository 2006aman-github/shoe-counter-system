# Temple Footwear Management System

A production-quality MERN application for managing footwear deposits at a
temple: staff check bags in and out at counters, visitors get a QR code
and/or a paper slip, and an admin opens/closes each day and keeps an
immutable audit trail. Built for reliability and simplicity first — the
people using it at the counter may never have used software like this
before.

```
temple-footwear-system/
├── backend/     Node/Express/MongoDB API
├── frontend/    React/Vite/Tailwind app
├── docs/        API reference
└── docker-compose.yml
```

## Why it's built this way

- **Credentials are never guessable.** Every QR/paper credential is a
  256-bit value from `crypto.randomBytes`, and only its SHA-256 hash is ever
  stored. The QR payload contains nothing but that token — no bag number,
  no database ID, nothing sequential. See `backend/src/services/tokenService.js`.
- **One ACTIVE claim per bag, enforced by the database, not just the app.**
  `ActiveClaim` has a partial unique index on `{ bag, status: 'ACTIVE' }`, so
  even a bug or a race condition in application code can't create two active
  deposits for the same bag — MongoDB itself rejects it.
- **Deposits and claims are atomic.** `bagService.js` wraps the
  check-then-write sequence in a MongoDB transaction (with a graceful
  single-node fallback for local dev without a replica set), plus an
  optimistic-lock `version` field on `ActiveClaim` as a second line of
  defense against two staff scanning the same QR at the same instant.
- **Day IDs invalidate old QR codes automatically.** Every claim stores the
  `Day` it was created in; verification checks the credential belongs to the
  currently open day, so nothing from a previous day's QR can be redeemed —
  without needing to hunt down and expire individual tokens.
- **Nothing is ever silently deleted.** End-of-day leftovers require an
  admin to explicitly select records and choose Archive or Delete after
  physically checking the room; every resolution is written to the
  append-only `AuditLog` collection regardless of which choice was made.
- **The UI matches who's using it.** Large tap targets (64px minimum), one
  decision per screen, confirmation modals before anything irreversible, and
  plain-language error messages instead of technical jargon.

## Quick start (local, no Docker)

Requirements: Node 18+, a MongoDB instance. For deposit/claim transactions to
run atomically you need a **replica set** (even a single-node one) — a plain
standalone `mongod` will still work in development thanks to a fallback path,
but production should run a replica set.

```bash
# 1. Start MongoDB as a single-node replica set (one-time, for local dev)
mongod --replSet rs0 --dbpath ./data
# in another shell:
mongosh --eval "rs.initiate()"

# 2. Backend
cd backend
cp .env.example .env        # edit secrets as needed
npm install
npm run seed                # creates counter C1 + an admin account
npm run dev                 # http://localhost:5000

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Default seeded login (change immediately): `admin` / `ChangeMe123!`
(configurable via `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` in
`backend/.env` before running the seed script).

## Quick start (Docker)

```bash
docker compose up --build
```

This brings up a single-node Mongo replica set, the API on `:5000`, and the
built frontend served by nginx on `:5173`. Run the seed script once the
containers are up:

```bash
docker compose exec backend npm run seed
```

## Running tests

```bash
cd backend
npm test
```

`tests/tokenService.test.js` runs anywhere. `tests/bagService.test.js`
exercises the full deposit → claim lifecycle (double-deposit rejection,
double-claim rejection, day-scoping, and a real concurrent-claim race) against
an in-memory MongoDB replica set via `mongodb-memory-server`, which downloads
a `mongod` binary on first run — it needs outbound network access the first
time you run it.

## Day-to-day operator flow

1. **Admin opens the day** each morning (`Day Management` → `Open Day`).
   This mints a new Day ID; any QR still in someone's pocket from yesterday
   stops working automatically.
2. **Staff deposit bags** as visitors arrive — enter the bag number, choose
   Digital / Paper / Both, and the app returns a QR and/or a slip code to
   write down.
3. **Staff scan or type a slip code to claim** — the app shows only the bag
   number, staff retrieves the footwear, and presses "Claim Complete" after
   physically confirming.
4. **Admin closes the day** at the end — the dashboard lists every bag still
   marked active so the admin can walk the room, then explicitly archive or
   delete anything left over. Nothing happens automatically.

## Notable design tradeoffs

- A lightweight hand-rolled request validator is used instead of adding a
  schema library dependency (`backend/src/validation/simpleValidator.js`) —
  fine for this API's surface area; swap for Zod/Joi if the schema grows.
- Paper slips get their own hashed credential (a short code) rather than
  reusing the QR token, so a lost/photographed slip and a lost/photographed
  QR are independent failure modes, and either one being redeemed closes
  the other automatically (see the partial-unique-index / status flip in
  `bagService.completeClaim`).
- The frontend keeps the access token in memory (not localStorage) to limit
  XSS blast radius; the refresh token lives only in an httpOnly cookie.
