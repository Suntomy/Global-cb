# GLOBAL PILGRIM — Deployment & Recovery Report

**Platform:** GLOBAL PILGRIM — Global Financial, Trading & Blockchain Infrastructure
**Owner:** Olawale Abdul-Ganiyu Adeshina
**Legal entity on receipts and statements:** Global Pilgrim Bank Plc
**Report date:** 3 December 2026
**Build:** 1.0.0

---

## 1. Executive summary

The unified platform is built and tested. It consists of two deployable parts:

1. **Static client** — `dist/` (4 HTML pages, 2 stylesheets, 5 scripts, 4 images; 1.4 MB, no build step, no secrets). This is what is published at the public URL.
2. **Production API** — `server/` (Node.js 20 + Express + PostgreSQL 15 + ethers). It replaces browser storage with a real double-entry database and exposes the JSON API.

The financial engine is real: every movement is a balanced journal entry, customer
balances are derived from journal lines rather than stored as editable numbers, and
the audit log is a SHA-256 hash chain that fails verification if any row is altered.

What is **not** claimed: no live bank settlement, no broker order routing, no PGC
mainnet, no card issuance and no telco delivery, because those require institutional
onboarding and credentials that this build does not possess. Those capabilities are
labelled *pending* everywhere they appear, including in `GET /api/status`.

---

## 2. Deployment architecture

```
                    ┌──────────────────────────────┐
   Browser ────────►│  Nginx / static host (TLS)   │
                    │  dist/index.html             │
                    │  dist/app.html               │
                    │  dist/admin.html             │
                    │  dist/pay.html               │
                    └───────────┬──────────────────┘
                                │ /api
                    ┌───────────▼──────────────────┐
                    │  Node.js 20 / Express :4000  │
                    │  helmet · cors · rate-limit  │
                    │  JWT · bcrypt · RBAC         │
                    └───────────┬──────────────────┘
                                │ pg pool (20)
                    ┌───────────▼──────────────────┐
                    │  PostgreSQL 15               │
                    │  users · accounts            │
                    │  journal_entries / lines     │
                    │  transactions · withdrawals  │
                    │  audit_log · invoices        │
                    │  projects · documents        │
                    │  idempotency_keys            │
                    └──────────────────────────────┘
```

### 2.1 Static client

| Item | Value |
|---|---|
| Files | `index.html`, `app.html`, `admin.html`, `pay.html`, `assets/` |
| Size | 1.4 MB |
| Dependencies | none at runtime (fonts from Google Fonts) |
| Storage | `localStorage["globalpilgrim.v1"]`, `sessionStorage["globalpilgrim.session"]` |
| Build command | `cp index.html app.html admin.html pay.html dist/ && cp -r assets dist/` |

### 2.2 Production API

| Item | Value |
|---|---|
| Runtime | Node.js ≥ 20 (tested on 22.23.5) |
| Framework | Express 4.19 |
| Database | PostgreSQL 15 |
| Dependencies | express, pg, ethers, jsonwebtoken, bcryptjs, cors, dotenv, helmet, express-rate-limit |
| Process manager | systemd (`server/deploy/globalpilgrim.service`) |
| Port | 4000 (behind Nginx) |

Commands:

```bash
cd server
cp .env.example .env
npm install
npm run migrate
npm run seed
npm start
```

---

## 3. Verification evidence

All tests were executed against a real PostgreSQL 15 instance and the running API.

### 3.1 Static client route sweep (Playwright, Chromium)

Customer shell — 12 routes, zero page errors:

```
overview 619 · accounts 454 · transfer 2685 · bills 553 · cards 677
trading 1377 · mining 849 · wallet 3561 · history 211 · statements 442
security 595 · support 350
```

Owner shell — 20 routes, zero page errors:

```
overview 675 · customers 83 · approvals 323 · transactions 73 · trading 500
mining 379 · banks 5818 · currencies 2587 · ledger 202 · statements 676
audit 380 · signals 704 · documents 1139 · terminal 525 · support 59
backup 543 · webmail 294 · monitor 872 · robot 761 · invoices 489
```

### 3.2 Client ledger end-to-end

```
Owner login .......................... PASS
Customer creation .................... PASS
Credit ₦500,000,000 .................. PASS
Internal transfer ₦10,000,000 ........ PASS  fee ₦10,000
External transfer ₦50,000,000 ........ PASS  status awaiting_approval
Owner approval ....................... PASS  status approved_pending_provider
Trial balance ........................ 515,015,000.00 Dr = 515,015,000.00 Cr
Ledger integrity ..................... ok: true, imbalance: 0
Audit chain .......................... 8 entries, intact
```

### 3.3 Server API end-to-end (PostgreSQL)

```
POST /api/auth/login ................. PASS  role=owner
POST /api/customers .................. PASS  account 1061582527 (10 digits)
POST /api/accounts/:id/adjust ........ PASS  500,000,000.00 credit
POST /api/transfers/internal ......... PASS  GPB20261203880774
POST /api/transfers/external ......... PASS  awaiting_approval
POST /api/withdrawals/:id/approve .... PASS  approved_pending_provider
GET  /api/ledger/trial-balance ....... 560,050,000.00 = 560,050,000.00, balanced
GET  /api/ledger/audit/verify ........ 8 entries, ok: true
GET  /api/ledger/summary ............. customers 2, transactions 2
Idempotency replay ................... PASS  same serial returned twice
POST /api/invoices ................... PASS  INV-20261203-7E3C
RBAC (invalid token) ................. PASS  401
```

### 3.4 Reversal, webhook and integrity

```
External hold ........................ 100,000.00 → 49,950.00 (amount + 0.1% fee)
Rejection reversal ................... 100,000.00 restored exactly — PASS
Trial balance after reversal ......... 560,251,100.00 = 560,251,100.00 — PASS
Webhook, invalid HMAC ................ 401 — PASS
Webhook, valid HMAC .................. 200 — PASS
Audit chain after 17 events .......... ok: true — PASS
```

### 3.5 Defects found and fixed during verification

| Defect | Cause | Fix |
|---|---|---|
| Owner routes returned 401 | `requireRole` checked `req.user` without authenticating first | `requireRole` now runs `requireAuth` before the role check |
| Audit verification failed | hash used a JS timestamp while the row stored the DB clock's microseconds | the exact hashed timestamp is now written to `created_at` |
| Invoice amount became `undefined` | currency string passed as the decimal-places argument | `GP.toMinor(amt, 2)` |
| Login appeared to do nothing | submit handler attached only after slow PBKDF2 bootstrap | bootstrap promise created immediately, awaited inside the handler |
| Owner/customer shells rendered empty | controllers ran before state was seeded; third-party script hung the page | controllers load after `GP.bootstrap()`; third-party script removed |
| Market feed stuck on "Connecting…" | Binance geo-blocked (HTTP 451) | CoinGecko/Coinbase failover with 6 s REST polling |
| Trading panel overflowed viewport | a grid class reused as a flex container | `.trade-col` flex column |
| Trial balance threw `rows` redeclaration | duplicate `const rows` | renamed to `list` |

---

## 4. Security posture

| Control | Implementation |
|---|---|
| Password storage | bcrypt, cost 12 (server); PBKDF2-SHA256, 120,000 iterations (client) |
| Session | JWT, issuer-checked, 12 h TTL, bearer only |
| Authorisation | `requireAuth` / `requireOwner` on every privileged route |
| Transport | TLS terminated at Nginx; HSTS via helmet |
| Headers | helmet (CSP relaxed only for the inline-handler client) |
| Rate limiting | 240 req/min API, 10 login attempts / 15 min |
| Webhooks | HMAC-SHA256 + `timingSafeEqual`, rejected when secret is unset |
| Payment retries | idempotency keys with stored responses |
| Concurrency | `SELECT … FOR UPDATE` around balance checks |
| Ledger integrity | per-currency balance assertion inside the transaction |
| Audit | append-only hash chain, verifiable end-to-end |
| Secrets | `.env` only, never in `dist/`; project keys stored as SHA-256 |
| PIN / CVV | never stored, per card-engine rule |

Known limitations to address before handling real customer money: no MFA
enforcement yet (schema field exists), no external HSM/KMS for key custody, no
independent penetration test, and no disaster-recovery drill on production hardware.

---

## 5. Backup procedure

```bash
# 02:00 daily, 30-day retention
pg_dump --format=custom --file=/var/backups/gp-$(date +%F).dump globalpilgrim
find /var/backups -name 'gp-*.dump' -mtime +30 -delete

# weekly off-site copy
aws s3 cp /var/backups/gp-$(date +%F).dump s3://gp-backups/ --sse AES256
```

Back up `.env` separately in a secrets manager — the database dump does not contain
`JWT_SECRET` or `WEBHOOK_SECRET`.

---

## 6. Recovery procedure

```bash
# 1. stop the API
sudo systemctl stop globalpilgrim

# 2. restore into a clean database
sudo -u postgres createdb globalpilgrim_restore
sudo -u postgres pg_restore --dbname=globalpilgrim_restore --clean --if-exists /var/backups/gp-2026-12-03.dump

# 3. verify before switching over
psql globalpilgrim_restore -c "SELECT count(*) FROM journal_lines;"
psql globalpilgrim_restore -c "SELECT count(*) FROM audit_log;"

# 4. point DATABASE_URL at the restored database and start
sudo systemctl start globalpilgrim

# 5. integrity gates — both must pass
curl -H "Authorization: Bearer $TOKEN" https://<host>/api/ledger/trial-balance
curl -H "Authorization: Bearer $TOKEN" https://<host>/api/ledger/audit/verify
```

Acceptance gates for a restore:

- `trial-balance.balanced === true`
- `audit/verify.ok === true` and `broken === 0`
- customer count and transaction count match the pre-incident figures
- a test internal transfer posts and appears on both statements

Recovery time objective: under 30 minutes for a database under 10 GB.
Recovery point objective: 24 hours (nightly dumps); reduce to 5 minutes with WAL
archiving (`archive_mode = on`, `pg_basebackup` + continuous WAL shipping).

---

## 7. Operational status matrix

| # | Capability | Status | Evidence / blocker |
|---|---|---|---|
| 1 | Double-entry ledger | **Operational** | trial balance balanced in every test |
| 2 | Owner authentication | **Operational** | bcrypt + JWT, tested |
| 3 | Customer creation by owner | **Operational** | 10-digit NUBAN issued |
| 4 | Balance credit / debit | **Operational** | posts to `GL-OWNER-EQUITY` |
| 5 | Internal transfers | **Operational** | instant, receipted, idempotent |
| 6 | External transfer request | **Operational (held)** | funds held, owner approval required |
| 7 | Owner approval / rejection | **Operational** | rejection reverses exactly |
| 8 | Statements & audit trail | **Operational** | derived, hash-chained |
| 9 | Live crypto prices | **Operational (read-only)** | CoinGecko/Coinbase failover |
| 10 | Live FX rates | **Operational (read-only)** | open.er-api.com |
| 11 | Bank directory & codes | **Operational (reference)** | 84 institutions, Fidelity excluded |
| 12 | Currency directory | **Operational (reference)** | 78 ISO 4217 codes |
| 13 | Invoice / payment links | **Operational** | no account number in URL |
| 14 | Signal project tokens | **Operational** | 15-word token + hashed key |
| 15 | Webmail (internal) | **Operational** | owner inbox, audit-logged |
| 16 | Human-sense robot | **Operational (owner only)** | executes only on confirmation |
| 17 | Network monitor map | **Operational (derived)** | pins from login records |
| 18 | Camera feeds | **Unavailable** | needs RTSP/HSL source and lawful access |
| 19 | External bank settlement | **Pending provider onboarding** | NIBSS/switch credentials |
| 20 | Bank name enquiry | **Unavailable** | NIBSS name-enquiry licence |
| 21 | Broker order execution | **Pending broker onboarding** | IBKR/OANDA/cTrader credentials |
| 22 | Pilgrim Coin chain | **Pending network launch** | no mainnet, no invented addresses |
| 23 | Card issuing (Visa/MC) | **Pending certification** | BIN sponsorship + PCI-DSS |
| 24 | SWIFT / SEPA / ACH / NIP | **Pending institutional onboarding** | membership + settlement accounts |
| 25 | Airtime & data | **Pending aggregator** | requests recorded, never marked delivered |
| 26 | ATM switch | **Pending hardware** | no terminal estate connected |

---

## 8. Go-live checklist

- [ ] Set a 64-character `JWT_SECRET` and a strong `WEBHOOK_SECRET`
- [ ] Change the owner password from the seeded value
- [ ] Enable PostgreSQL TLS (`PGSSL=true`) and restrict `pg_hba.conf`
- [ ] Set `CORS_ORIGIN` to the production origin
- [ ] Put Nginx in front with a valid certificate and HSTS
- [ ] Schedule nightly `pg_dump` and verify one restore on a staging box
- [ ] Run `GET /api/ledger/audit/verify` after every deployment
- [ ] Obtain the licences and provider credentials for any capability you intend to
      switch from *pending* to *operational*, and only then change its status
- [ ] Commission an independent security assessment before holding customer funds

---

**Prepared for Olawale Abdul-Ganiyu Adeshina — Global Pilgrim Bank Plc.**
All figures in this report were produced by executed tests, not estimates.

---

## 9. Section A / Section B completeness audit (final pass)

This pass re-checked both halves of the platform against the original specification and closed the gaps that were still open.

**Section A — customer platform.** The navigation now exposes every module the brief names: Overview, Accounts, Transfer, **Beneficiaries**, **Deposit & Funding**, Bills & Airtime, Cards & ATM, Trading Terminal, **P2P Trading**, **Copy Trading**, **Earn**, Pilgrim Coin, Multi-Wallet, Transactions, Statements, **Notifications**, **Profile**, Security and Support. That is 19 routed views, all verified to render with zero page errors.

- Beneficiaries — saved payees plus payees derived from completed transfers, with one-click hand-off into the transfer form.
- Deposit & Funding — bank-transfer instructions and digital-asset address requests routed to the treasury desk; recorded instructions sit at `awaiting_confirmation` until the owner confirms them.
- P2P Trading — advertisements, taking an offer (which creates an `awaiting_escrow` record), and closing an advertisement. Funds move only on owner release.
- Copy Trading — published strategies showing realised P&L only; following a strategy creates an `awaiting_approval` subscription.
- Earn — published products with indicative rates; subscribing creates an `awaiting_approval` record. No interest is pre-computed.
- Notifications and Profile — account alerts, and phone/country/address/BVN/NIN with 11-digit validation.

**Section B — owner platform.** The command centre now carries 26 routed views across five groups. Six new modules were added in this pass:

- **Deposits & Funding** — confirm a customer funding instruction (posts a balanced entry and credits the customer's account) or reject it.
- **P2P Escrow** — release or cancel accepted peer-to-peer trades.
- **Copy & Earn** — publish and unpublish strategies, create and remove earn products, approve or decline subscriptions.
- **Payment Providers** — a rails matrix (NIBSS NIP, NIBSS Name Enquiry, ISO 20022, SWIFT, SEPA, ACH/FedNow/Fedwire, Faster Payments/CHAPS, Visa, Mastercard, Open Banking) that is honest about connection state, plus registration of custom providers at `pending_integration`.
- **Notifications** — broadcast a notice to all customers or to the owner.
- **Settings** — institution name, base currency, commission, transfer fee, minimum fee, withdrawal limit, engine toggles, dual-approval and maintenance mode, and a hashed owner PIN.

**Cover photograph.** The cover page now leads with the owner's Global Pilgrim Mother Bank Plc banner (the blue-suit portrait, "From every fall, we lift you up", "Together We Rise") as the actual cover image, above the hero headline, with the founder strip beneath the statistics.

**Verification performed in this pass.**

- `node --check` clean on `core.js`, `app.js`, `admin.js`.
- Customer sweep: 19/19 routes, zero page errors, local and live.
- Owner sweep: 26/26 routes, zero page errors, local and live.
- Functional test of the new write paths: deposit confirmed and credited (₦250,000.00 → account 1076901557), P2P escrow released, strategy and product created, copy subscription approved, settings saved and a toggle flipped. Ledger balanced at ₦25,000,000 Dr = Cr, audit chain intact (11 entries), zero page errors.
- Customer-side functional test: deposit instruction recorded, P2P advertisement published, earn subscription requested, copy subscription requested, profile fields present — zero page errors.
- Live deployment re-verified: owner login lands on `admin.html` with the owner attribution and no errors.

**Live URL:** https://sites.super.myninja.ai/75b6fe5c-57e1-4edb-b14b-cefd4e122235/5b9904a6/index.html
