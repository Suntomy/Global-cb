# GLOBAL PILGRIM

**Global Financial, Trading & Blockchain Infrastructure**
Owner and founder: **Olawale Abdul-Ganiyu Adeshina**
Legal entity on all documents and receipts: **Global Pilgrim Bank Plc**

Contact: adeganglobal@gmail.com · +2349030277275
Offices: Abuja · Lagos · Port Harcourt · Calabar

---

## 1. What this repository contains

| Path | Purpose |
|---|---|
| `index.html` | Public cover page and single sign-in (customer / administrator) |
| `app.html` | Customer shell — banking, markets, mining, wallet, records |
| `admin.html` | Owner-only shell — institution, engines, records, command, infrastructure |
| `pay.html` | Public, account-number-free invoice / payment request page |
| `assets/css/` | Design system (`base.css`) and application components (`app.css`) |
| `assets/js/data.js` | Bank directory, ISO 4217 currencies, crypto assets, telecoms, billers, config |
| `assets/js/core.js` | Ledger engine, auth, audit chain, accounts, transfers, UI primitives |
| `assets/js/market.js` | Live market data with multi-provider failover |
| `assets/js/app.js` | Customer controller (12 views) |
| `assets/js/admin.js` | Owner controller (20 views) |
| `server/` | Production Node.js + PostgreSQL API (separate deployment) |
| `dist/` | Static build artifact — exactly what is published to the web host |

The static client is a complete, working single-institution platform: it keeps its
records in the browser's `localStorage` under the key `globalpilgrim.v1` and its
session in `sessionStorage`. The `server/` directory is the production API that
replaces browser storage with PostgreSQL when you host it.

---

## 2. Sign-in

Only the owner can create accounts. There is **no customer self-registration**,
by design.

```
Administrator:  adeganglobal@gmail.com
Initial password: Pilgrim@2026   ← change immediately after first sign-in
```

The seed script (`server/scripts/seed.js`) creates the owner. If you leave
`OWNER_PASSWORD` blank it prints a one-time password instead of using a default.

---

## 3. The financial engine

Every movement of value is a **balanced journal entry**. There are no floating
point balances anywhere; amounts are integer minor units (kobo/cents).

Chart of accounts (seeded automatically):

| Account | Type | Normal side | Meaning |
|---|---|---|---|
| Customer accounts (10-digit NUBAN) | Liability | Credit | Money the institution owes the customer |
| `GL-SETTLEMENT` | Asset | Debit | Cash and settlement clearing |
| `GL-FEE-INCOME` | Income | Credit | Fees earned |
| `GL-OWNER-EQUITY` | Equity | Credit | Owner capital and funding source |
| `GL-MINING-RESERVE` | Control | — | Pilgrim Coin issuance reserve |
| `GL-TRADING-PNL` | Control | — | Trading profit and loss |

Rules enforced by `postEntry()` in `server/ledger.js` and by `GP.post()` in
`assets/js/core.js`:

1. At least two lines per entry.
2. A line is either debit or credit — never both, never zero.
3. Debits must equal credits **per currency**; cross-currency entries are rejected
   rather than silently converted.
4. Customer balances are derived from journal lines, never stored as a mutable
   number, so a customer cannot edit a balance in the page.
5. External payments hold funds immediately and only settle after owner approval.
   Rejection posts a reversing entry, restoring the customer exactly.

### Transaction record

Every transaction stores: transaction ID, serial number (`GPB` + date + 6 digits),
sender name, sender account, sending bank, receiving bank, beneficiary name,
beneficiary account, amount, currency, date and time, narration, charges, payment
status, provider reference, verification result, digital signature (SHA-256 of the
journal entry) and full audit history.

### Audit chain

Each audit row hashes `seq | timestamp | actor | action | detail | previous hash`.
`GP.verifyAudit()` (client) and `GET /api/ledger/audit/verify` (server) recompute
the chain and report the first break. Editing any historical row invalidates every
subsequent hash.

---

## 4. Running the platform

### 4.1 Static client (no build step)

```bash
cd globalpilgrim
python3 -m http.server 8099
# open http://127.0.0.1:8099/index.html
```

### 4.2 Production API

```bash
cd globalpilgrim/server
cp .env.example .env          # fill in DATABASE_URL, JWT_SECRET, WEBHOOK_SECRET
npm install
npm run migrate               # applies schema.sql
npm run seed                  # owner + control accounts, no customer data
npm start                     # listens on :4000
```

Requirements: Node.js ≥ 20, PostgreSQL ≥ 14. The API serves the static client from
the parent directory as well, so a single process can host both.

Endpoints (all JSON, JWT bearer auth):

```
POST /api/auth/login                 POST /api/auth/password
GET  /api/auth/me
GET  /api/customers                  POST /api/customers           (owner)
PATCH/api/customers/:id              (owner)
GET  /api/accounts                   GET  /api/accounts/:id/statement
POST /api/accounts/:id/adjust        (owner credit/debit)
POST /api/transfers/internal         POST /api/transfers/external
GET  /api/withdrawals                (owner)
POST /api/withdrawals/:id/approve    POST /api/withdrawals/:id/reject
GET  /api/ledger/trial-balance       GET  /api/ledger/summary
GET  /api/ledger/audit               GET  /api/ledger/audit/verify
GET  /api/invoices                   POST /api/invoices
POST /api/invoices/:id/mark-paid
GET  /api/projects                   POST /api/projects            (owner)
POST /api/projects/:id/status        POST /api/signal/handshake
GET  /api/telecom/networks           POST /api/telecom/airtime
POST /api/webhooks/payment/:provider
GET  /api/health                     GET  /api/status
```

Safety properties: bcrypt (cost 12) password hashing, JWT with issuer check,
role-based guards on every owner route, `helmet`, CORS allow-list, 240 req/min API
limit, 10 attempts / 15 min login limit, HMAC-SHA256 webhook verification with
`timingSafeEqual`, idempotency keys on transfers, and `SELECT … FOR UPDATE` row
locks around balance checks.

---

## 5. Honest status matrix

The platform never displays a connection it does not have. The same matrix is
returned by `GET /api/status`.

| Capability | Status | What that means |
|---|---|---|
| Double-entry ledger | **Operational** | Real journal, balanced per currency, verified |
| Authentication & RBAC | **Operational** | bcrypt + JWT + owner guards |
| Internal transfers | **Operational** | Instant, ledger-settled, receipted |
| NUBAN account issuance | **Operational** | 10-digit numbers, `10` prefix, uniqueness checked |
| Statements & audit | **Operational** | Derived from journal lines, hash-chained |
| Live market prices | **Operational (read-only)** | CoinGecko / Coinbase / Binance failover, 6 s cycle |
| FX rates | **Operational (read-only)** | open.er-api.com |
| External bank transfers | **Pending provider onboarding** | Funds held, owner approval, no false "sent" status |
| Broker execution (FX/stocks) | **Pending broker onboarding** | No order is routed to a live venue |
| Pilgrim Coin (PGC) chain | **Pending network launch** | No invented addresses, no simulated rewards |
| Visa / Mastercard issuing | **Pending certification** | Card UI is a management shell only |
| SWIFT / SEPA / ACH / NIP | **Pending institutional onboarding** | Adapter contracts documented, not connected |
| Airtime & data | **Pending aggregator integration** | Requests recorded, never marked delivered |
| Bank name enquiry | **Unavailable** | Requires NIBSS credentials |

Banks in the directory are marked `live: false` unless a real connection exists.
Fidelity Bank is excluded from the customer-facing directory (`GP_HIDDEN_BANK_CODES`
= `["070"]`); its underlying record is preserved and the owner can re-enable it.

---

## 6. Deployment

Static build:

```bash
cd globalpilgrim
rm -rf dist && mkdir dist
cp index.html app.html admin.html pay.html dist/
cp -r assets dist/
```

Publish `dist/` to any static host (S3/CloudFront, Nginx, Netlify, Pages). The build
contains no secrets, no `.env`, no server code and no source maps.

Server deployment (Ubuntu 22.04+):

```bash
sudo apt install -y postgresql nginx
sudo -u postgres createuser gp_user -P
sudo -u postgres createdb globalpilgrim -O gp_user
cd /opt/globalpilgrim/server && npm ci --omit=dev && npm run migrate && npm run seed
sudo cp deploy/globalpilgrim.service /etc/systemd/system/
sudo systemctl enable --now globalpilgrim
```

Nginx terminates TLS and proxies `/api` to `127.0.0.1:4000`, serving `dist/` as the
document root. Set `CORS_ORIGIN` to the public origin and `PGSSL=true` for managed
PostgreSQL.

---

## 7. Backup and recovery

```bash
# nightly logical backup, retained 30 days
pg_dump --format=custom --file=/var/backups/gp-$(date +%F).dump globalpilgrim

# restore into a clean database
createdb globalpilgrim_restore
pg_restore --dbname=globalpilgrim_restore --clean --if-exists /var/backups/gp-2026-12-03.dump

# integrity check after any restore
curl -H "Authorization: Bearer $TOKEN" https://<host>/api/ledger/trial-balance
curl -H "Authorization: Bearer $TOKEN" https://<host>/api/ledger/audit/verify
```

Recovery is only accepted when the trial balance is balanced and the audit chain
reports `ok: true`.

---

## 8. What this platform deliberately does not do

- It does not create customer accounts automatically, and it does not ship demo
  customers, demo balances or demo mining rewards.
- It does not mark an external payment as successful before a provider confirms it.
- It does not guarantee trading profit. Robot and automated strategies are
  owner-operated house book activity; realised profit is only recognised after it
  is reconciled, and the 10% commission is posted to `GL-FEE-INCOME`.
- It does not fabricate licences, court orders, government approvals or blockchain
  addresses. The Documents centre records only documents you actually upload, with
  their issuing authority, reference, dates and verification status.
- It does not expose the owner's master secret in any public HTML. Project keys are
  returned once, stored only as SHA-256 hashes, and revoked on request.

---

© 2026 Global Pilgrim Bank Plc — owned by Olawale Abdul-Ganiyu Adeshina.
