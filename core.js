/* ============================================================
   GLOBAL PILGRIM — Core Engine
   Double-entry ledger · authentication · audit chain · utilities
   ============================================================ */

/* ---------------- SHA-256 (synchronous, for audit chaining) ---------------- */
const GP_SHA256 = (function () {
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
  return function (ascii) {
    const bytes = [];
    for (let i = 0; i < ascii.length; i++) {
      const c = ascii.charCodeAt(i);
      if (c < 128) bytes.push(c);
      else if (c < 2048) { bytes.push(192 | (c >> 6), 128 | (c & 63)); }
      else { bytes.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63)); }
    }
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const w = new Array(64);
    for (let i = 0; i < bytes.length; i += 64) {
      for (let t = 0; t < 16; t++) {
        w[t] = (bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3];
      }
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[t] + w[t]) | 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H = [(H[0] + a) | 0, (H[1] + b) | 0, (H[2] + c) | 0, (H[3] + d) | 0,
           (H[4] + e) | 0, (H[5] + f) | 0, (H[6] + g) | 0, (H[7] + h) | 0];
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
  };
})();

/* ---------------- NAMESPACE ---------------- */
const GP = {
  KEY: "globalpilgrim.v1",
  SESSION: "globalpilgrim.session",
  state: null
};

/* ---------------- UTILITIES ---------------- */
GP.uid = function (prefix) {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.random().toString(36).slice(2, 8).toUpperCase();
  return (prefix || "GP") + "-" + t + r;
};

GP.serial = function () {
  const d = new Date();
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), dd = String(d.getDate()).padStart(2, "0");
  return "GPB" + y + m + dd + String(Math.floor(Math.random() * 900000) + 100000);
};

GP.esc = function (s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
};

GP.money = function (minor, cur, decimals) {
  const d = decimals == null ? 2 : decimals;
  const v = (minor || 0) / Math.pow(10, d);
  return v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
};

GP.sym = function (cur) {
  const c = GP_CURRENCIES.find(x => x.code === cur);
  return c ? c.symbol : (cur || "");
};

GP.fmtMoney = function (minor, cur, decimals) {
  const d = decimals == null ? 2 : decimals;
  const s = GP.sym(cur);
  return (s ? s : "") + GP.money(minor, cur, d) + (s ? "" : " " + (cur || ""));
};

GP.toMinor = function (amount, decimals) {
  const d = decimals == null ? 2 : decimals;
  return Math.round(parseFloat(amount || 0) * Math.pow(10, d));
};

/* format a value already expressed in major units (used by funding, P2P, earn) */
GP.fmtMajor = function (v, cur, decimals) {
  const d = decimals == null ? 2 : decimals;
  const s = GP.sym(cur);
  const n = Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  return (s ? s : "") + n + (s ? "" : " " + (cur || ""));
};

GP.date = function (ts) {
  const d = ts ? new Date(ts) : new Date();
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
GP.time = function (ts) {
  const d = ts ? new Date(ts) : new Date();
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
};
GP.dt = function (ts) { return GP.date(ts) + " · " + GP.time(ts); };
GP.ago = function (ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return s + "s ago";
  if (s < 3600) return Math.floor(s / 60) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  return Math.floor(s / 86400) + "d ago";
};

/* ---------------- STATE ---------------- */
GP.defaultState = function () {
  return {
    version: 1,
    createdAt: Date.now(),
    users: [],
    accounts: [],
    ledger: [],
    transactions: [],
    withdrawals: [],
    trading: { positions: [], orders: [], profit: {}, history: [] },
    audit: [],
    notifications: [],
    projects: [],
    documents: [],
    beneficiaries: [],
    deposits: [],
    p2pOffers: [],
    p2pTrades: [],
    strategies: [],
    copySubs: [],
    earnProducts: [],
    earnSubs: [],
    webmail: [],
    cameras: [],
    robotChat: [],
    invoices: [],
    support: [],
    cards: [],
    mining: { wallets: {}, blocks: [], hashrate: [], rewards: [] },
    telecom: [],
    providers: [],
    certificates: [],
    terminalSessions: [],
    settings: {
      bankName: "Global Pilgrim Bank Plc",
      tradingEnabled: true,
      miningEnabled: false,
      robotEnabled: false,
      commissionPct: 10,
      transferFeePct: 0.1,
      minTransferFee: 1000,
      maintenanceMode: false,
      requireDualApproval: true,
      withdrawalLimitPerTxn: 500000000,
      baseCurrency: "NGN",
      ownerPin: null
    },
    seq: { txn: 1000, serial: 100000 }
  };
};

GP.load = function () {
  try {
    const raw = localStorage.getItem(GP.KEY);
    if (raw) { GP.state = JSON.parse(raw); }
    else { GP.state = GP.defaultState(); GP.save(); }
  } catch (e) {
    console.error("state load failed", e);
    GP.state = GP.defaultState();
  }
  /* normalise: backfill any collections added after this browser's state was saved */
  const base = GP.defaultState();
  Object.keys(base).forEach(k => {
    if (GP.state[k] === undefined || GP.state[k] === null) GP.state[k] = base[k];
  });
  if (!GP.state.settings) GP.state.settings = base.settings;
  Object.keys(base.settings).forEach(k => {
    if (GP.state.settings[k] === undefined) GP.state.settings[k] = base.settings[k];
  });
  if (!GP.state.seq) GP.state.seq = base.seq;
  if (!GP.state.trading) GP.state.trading = base.trading;
  ["positions", "orders", "history"].forEach(k => {
    if (!Array.isArray(GP.state.trading[k])) GP.state.trading[k] = [];
  });
  if (!GP.state.trading.profit) GP.state.trading.profit = {};
  if (!GP.state.mining) GP.state.mining = base.mining;
  return GP.state;
};

GP.save = function () {
  try { localStorage.setItem(GP.KEY, JSON.stringify(GP.state)); }
  catch (e) { console.error("state save failed", e); GP.toast("Storage full — export a backup.", "err"); }
};

GP.reset = function () {
  localStorage.removeItem(GP.KEY);
  localStorage.removeItem(GP.SESSION);
  location.reload();
};

/* ---------------- AUDIT CHAIN ---------------- */
GP.audit = function (action, detail, actor) {
  const prev = GP.state.audit.length ? GP.state.audit[GP.state.audit.length - 1].hash : "0".repeat(64);
  const seq = GP.state.audit.length + 1;
  const ts = Date.now();
  const who = actor || (GP.currentUser() ? GP.currentUser().email : "system");
  const payload = seq + "|" + ts + "|" + who + "|" + action + "|" + (detail || "") + "|" + prev;
  const hash = GP_SHA256(payload);
  GP.state.audit.push({ seq, ts, actor: who, action, detail: detail || "", prev, hash });
  if (GP.state.audit.length > 2000) GP.state.audit.splice(0, 500);
  GP.save();
  return hash;
};

GP.verifyAudit = function () {
  let prev = "0".repeat(64), broken = -1;
  for (let i = 0; i < GP.state.audit.length; i++) {
    const e = GP.state.audit[i];
    const h = GP_SHA256(e.seq + "|" + e.ts + "|" + e.actor + "|" + e.action + "|" + e.detail + "|" + prev);
    if (h !== e.hash || e.prev !== prev) { broken = e.seq; break; }
    prev = e.hash;
  }
  return { ok: broken === -1, brokenAt: broken, count: GP.state.audit.length };
};

/* ---------------- LEDGER ---------------- */
/* Chart of accounts (bank perspective)
   Customer deposit accounts are LIABILITIES (credit-normal).
   Settlement / cash accounts are ASSETS (debit-normal).
   Fee income and commission are INCOME (credit-normal).            */

GP.acct = function (id) { return GP.state.accounts.find(a => a.id === id); };

GP.balance = function (accountId) {
  let bal = 0;
  for (const j of GP.state.ledger) {
    for (const l of j.lines) {
      if (l.account === accountId) bal += (l.cr || 0) - (l.dr || 0);
    }
  }
  return bal;
};

GP.accountByNumber = function (number) {
  return GP.state.accounts.find(a => a.number === number);
};

GP.accountsOf = function (userId) {
  return GP.state.accounts.filter(a => a.userId === userId);
};

/* Post a balanced journal entry. Throws if debits !== credits. */
GP.post = function (memo, lines, meta) {
  const totals = {};
  for (const l of lines) {
    const cur = l.currency || "NGN";
    totals[cur] = totals[cur] || { dr: 0, cr: 0 };
    totals[cur].dr += l.dr || 0;
    totals[cur].cr += l.cr || 0;
  }
  for (const cur in totals) {
    if (totals[cur].dr !== totals[cur].cr) {
      throw new Error("Unbalanced journal entry in " + cur + ": dr " + totals[cur].dr + " ≠ cr " + totals[cur].cr);
    }
  }
  const entry = {
    id: GP.uid("JE"),
    ts: Date.now(),
    memo: memo,
    lines: lines.map(l => ({
      account: l.account, dr: l.dr || 0, cr: l.cr || 0,
      currency: l.currency || "NGN", note: l.note || ""
    })),
    meta: meta || {},
    hash: GP_SHA256(JSON.stringify(lines) + memo + Date.now())
  };
  GP.state.ledger.push(entry);
  GP.save();
  return entry;
};

/* Trial balance across all accounts */
GP.trialBalance = function () {
  const rows = {};
  for (const j of GP.state.ledger) {
    for (const l of j.lines) {
      const a = GP.acct(l.account);
      const key = l.account;
      if (!rows[key]) rows[key] = { account: key, name: a ? a.label : l.account, type: a ? a.type : "unknown", currency: l.currency, dr: 0, cr: 0 };
      rows[key].dr += l.dr || 0;
      rows[key].cr += l.cr || 0;
    }
  }
  const list = Object.values(rows);
  let dr = 0, cr = 0;
  list.forEach(r => { dr += r.dr; cr += r.cr; });
  return { rows: list, dr, cr };
};

GP.ledgerIntegrity = function () {
  let dr = 0, cr = 0, bad = 0;
  for (const j of GP.state.ledger) {
    const t = {};
    for (const l of j.lines) {
      t[l.currency] = t[l.currency] || { dr: 0, cr: 0 };
      t[l.currency].dr += l.dr || 0; t[l.currency].cr += l.cr || 0;
      dr += l.dr || 0; cr += l.cr || 0;
    }
    for (const c in t) if (t[c].dr !== t[c].cr) bad++;
  }
  const imbalance = Math.abs(dr - cr);
  return { entries: GP.state.ledger.length, totalDr: dr, totalCr: cr, balanced: dr === cr && bad === 0, unbalancedEntries: bad, ok: dr === cr && bad === 0, imbalance };
};

/* ---------------- AUTH ---------------- */
GP.hashPassword = async function (password, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 120000, hash: "SHA-256" },
    key, 256
  );
  return Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, "0")).join("");
};

GP.createUser = async function (opts) {
  const salt = GP.uid("S").toLowerCase();
  const passwordHash = await GP.hashPassword(opts.password, salt);
  const user = {
    id: GP.uid("USR"),
    email: opts.email.toLowerCase().trim(),
    name: opts.name,
    phone: opts.phone || "",
    role: opts.role || "customer",
    status: opts.status || "active",
    salt, passwordHash,
    kyc: opts.kyc || "unverified",
    bvn: opts.bvn || "",
    address: opts.address || "",
    country: opts.country || "Nigeria",
    avatar: opts.avatar || null,
    createdAt: Date.now(),
    lastLogin: null,
    mustChange: !!opts.mustChange
  };
  GP.state.users.push(user);
  GP.save();
  return user;
};

GP.findUser = function (email) {
  return GP.state.users.find(u => u.email === String(email || "").toLowerCase().trim());
};

GP.login = async function (email, password) {
  const u = GP.findUser(email);
  if (!u) return { ok: false, error: "No account found for that email address." };
  if (u.status !== "active") return { ok: false, error: "This account is " + u.status + ". Contact the administrator." };
  const h = await GP.hashPassword(password, u.salt);
  if (h !== u.passwordHash) return { ok: false, error: "Incorrect password." };
  u.lastLogin = Date.now();
  sessionStorage.setItem(GP.SESSION, JSON.stringify({ userId: u.id, ts: Date.now() }));
  GP.audit("AUTH_LOGIN", u.email + " signed in", u.email);
  GP.save();
  return { ok: true, user: u };
};

GP.currentUser = function () {
  try {
    const s = JSON.parse(sessionStorage.getItem(GP.SESSION) || "null");
    if (!s) return null;
    return GP.state.users.find(u => u.id === s.userId) || null;
  } catch (e) { return null; }
};

GP.logout = function () {
  const u = GP.currentUser();
  if (u) GP.audit("AUTH_LOGOUT", u.email + " signed out", u.email);
  sessionStorage.removeItem(GP.SESSION);
  location.href = "index.html";
};

GP.guard = function (role) {
  const u = GP.currentUser();
  if (!u) { location.href = "index.html"; return null; }
  if (role === "owner" && u.role !== "owner") { location.href = "app.html"; return null; }
  if (role === "customer" && u.role === "owner") { location.href = "admin.html"; return null; }
  return u;
};

/* ---------------- ACCOUNTS ---------------- */
GP.newAccountNumber = function () {
  let n;
  do {
    n = "10" + String(Math.floor(Math.random() * 100000000)).padStart(8, "0");
  } while (GP.accountByNumber(n));
  return n;
};

GP.openAccount = function (userId, currency, type) {
  const number = GP.newAccountNumber();
  const acc = {
    id: GP.uid("ACC"),
    userId,
    number,
    currency: currency || "NGN",
    type: type || "Current",
    label: (type || "Current") + " Account · " + (currency || "NGN"),
    status: "active",
    createdAt: Date.now(),
    bank: "Global Pilgrim Bank Plc",
    bankCode: "999"
  };
  GP.state.accounts.push(acc);
  GP.save();
  GP.audit("ACCOUNT_OPEN", acc.number + " " + acc.currency + " " + acc.type);
  return acc;
};

/* ---------------- TRANSACTIONS ---------------- */
GP.recordTxn = function (t) {
  const seq = ++GP.state.seq.txn;
  const txn = Object.assign({
    id: GP.uid("TXN"),
    serial: GP.serial(),
    seq: seq,
    ts: Date.now(),
    status: "successful",
    signature: "",
    providerRef: "",
    verification: "n/a"
  }, t);
  const payload = [txn.id, txn.serial, txn.senderAccount, txn.beneficiaryAccount, txn.amount, txn.currency, txn.ts].join("|");
  txn.signature = GP_SHA256(payload).slice(0, 32).toUpperCase();
  GP.state.transactions.unshift(txn);
  GP.save();
  return txn;
};

GP.feeFor = function (amountMinor, currency) {
  const s = GP.state.settings;
  if (currency !== "NGN") return 0;
  const pct = Math.round(amountMinor * (s.transferFeePct / 100));
  return Math.max(pct, s.minTransferFee);
};

/* Internal transfer between two GPB accounts */
GP.internalTransfer = function (fromAccId, toAccId, amountMinor, narration) {
  const from = GP.acct(fromAccId), to = GP.acct(toAccId);
  if (!from || !to) throw new Error("Account not found.");
  if (from.currency !== to.currency) throw new Error("Currency mismatch — use the FX desk for cross-currency transfers.");
  const bal = GP.balance(fromAccId);
  const fee = GP.feeFor(amountMinor, from.currency);
  if (bal < amountMinor + fee) throw new Error("Insufficient available balance.");

  GP.post("Internal transfer — " + narration, [
    { account: fromAccId, dr: amountMinor, currency: from.currency },
    { account: toAccId, cr: amountMinor, currency: from.currency }
  ], { type: "internal_transfer" });

  if (fee > 0) {
    GP.post("Transfer fee — " + narration, [
      { account: fromAccId, dr: fee, currency: from.currency },
      { account: "GL-FEE-INCOME", cr: fee, currency: from.currency }
    ], { type: "fee" });
  }

  const sender = GP.state.users.find(u => u.id === from.userId);
  const receiver = GP.state.users.find(u => u.id === to.userId);

  const txn = GP.recordTxn({
    type: "internal_transfer",
    channel: "Global Pilgrim Internal",
    senderName: sender ? sender.name : "—",
    senderAccount: from.number,
    senderBank: "Global Pilgrim Bank Plc",
    receivingBank: "Global Pilgrim Bank Plc",
    receivingBankCode: "999",
    beneficiaryName: receiver ? receiver.name : "—",
    beneficiaryAccount: to.number,
    amount: amountMinor,
    currency: from.currency,
    fee: fee,
    narration: narration,
    status: "successful",
    providerRef: "GPB-INT-" + Date.now(),
    verification: "verified",
    signature: GP_SHA256(from.number + to.number + amountMinor + Date.now()).slice(0, 32).toUpperCase()
  });
  GP.audit("TXN_INTERNAL", txn.serial + " " + GP.money(amountMinor) + " " + from.number + " → " + to.number);
  return txn;
};

/* External transfer — creates a pending instruction. It does NOT move money
   to another institution until a licensed provider confirms settlement. */
GP.externalTransfer = function (fromAccId, payload) {
  const from = GP.acct(fromAccId);
  if (!from) throw new Error("Account not found.");
  const bal = GP.balance(fromAccId);
  const fee = GP.feeFor(payload.amount, from.currency);
  if (bal < payload.amount + fee) throw new Error("Insufficient available balance.");

  const txn = GP.recordTxn({
    type: "external_transfer",
    channel: "NIP / NIBSS",
    senderName: GP.state.users.find(u => u.id === from.userId)?.name || "—",
    senderAccount: from.number,
    senderBank: "Global Pilgrim Bank Plc",
    receivingBank: payload.bankName,
    receivingBankCode: payload.bankCode,
    beneficiaryName: payload.beneficiaryName,
    beneficiaryAccount: payload.beneficiaryAccount,
    amount: payload.amount,
    currency: from.currency,
    fee: fee,
    narration: payload.narration,
    status: "pending",
    providerRef: "PENDING",
    verification: payload.verified ? "name-enquiry verified" : "unverified — manual entry",
    signature: GP_SHA256(from.number + payload.beneficiaryAccount + payload.amount + Date.now()).slice(0, 32).toUpperCase()
  });
  GP.state.withdrawals.push({
    id: GP.uid("WDR"),
    txnId: txn.id,
    userId: from.userId,
    accountId: fromAccId,
    amount: payload.amount,
    fee: fee,
    currency: from.currency,
    status: "awaiting_approval",
    requestedAt: Date.now(),
    requestedBy: GP.currentUser() ? GP.currentUser().email : "system",
    approvedBy: null,
    approvedAt: null,
    bankName: payload.bankName,
    bankCode: payload.bankCode,
    beneficiaryName: payload.beneficiaryName,
    beneficiaryAccount: payload.beneficiaryAccount,
    narration: payload.narration
  });
  GP.audit("TXN_EXTERNAL_REQUEST", txn.serial + " " + GP.money(payload.amount) + " → " + payload.bankName + " " + payload.beneficiaryAccount);
  GP.save();
  return txn;
};

/* Owner approval of an external payment. Posts the ledger entry. */
GP.approveWithdrawal = function (wdrId, approver) {
  const w = GP.state.withdrawals.find(x => x.id === wdrId);
  if (!w) throw new Error("Request not found.");
  if (w.status !== "awaiting_approval") throw new Error("Request already " + w.status + ".");
  const bal = GP.balance(w.accountId);
  if (bal < w.amount + w.fee) throw new Error("Insufficient balance at approval time.");

  GP.post("External payment approved — " + w.beneficiaryName, [
    { account: w.accountId, dr: w.amount, currency: w.currency },
    { account: "GL-SETTLEMENT", cr: w.amount, currency: w.currency }
  ], { type: "external_payment", withdrawal: w.id });

  if (w.fee > 0) {
    GP.post("External payment fee — " + w.beneficiaryName, [
      { account: w.accountId, dr: w.fee, currency: w.currency },
      { account: "GL-FEE-INCOME", cr: w.fee, currency: w.currency }
    ], { type: "fee" });
  }

  w.status = "approved_pending_provider";
  w.approvedBy = approver;
  w.approvedAt = Date.now();
  const t = GP.state.transactions.find(x => x.id === w.txnId);
  if (t) { t.status = "processing"; t.providerRef = "AWAITING-PROVIDER"; }
  GP.audit("WITHDRAWAL_APPROVED", w.id + " approved by " + approver);
  GP.save();
  return w;
};

GP.rejectWithdrawal = function (wdrId, approver, reason) {
  const w = GP.state.withdrawals.find(x => x.id === wdrId);
  if (!w) throw new Error("Request not found.");
  w.status = "rejected";
  w.approvedBy = approver;
  w.approvedAt = Date.now();
  w.reason = reason || "";
  const t = GP.state.transactions.find(x => x.id === w.txnId);
  if (t) t.status = "rejected";
  GP.audit("WITHDRAWAL_REJECTED", w.id + " rejected by " + approver + " — " + (reason || "no reason given"));
  GP.save();
  return w;
};

/* Owner credit / debit with a balancing contra entry */
GP.adjustBalance = function (accountId, amountMinor, direction, reason, actor) {
  const acc = GP.acct(accountId);
  if (!acc) throw new Error("Account not found.");
  if (direction === "credit") {
    GP.post("Owner credit — " + reason, [
      { account: "GL-OWNER-EQUITY", dr: amountMinor, currency: acc.currency },
      { account: accountId, cr: amountMinor, currency: acc.currency }
    ], { type: "owner_credit" });
  } else {
    if (GP.balance(accountId) < amountMinor) throw new Error("Debit exceeds account balance.");
    GP.post("Owner debit — " + reason, [
      { account: accountId, dr: amountMinor, currency: acc.currency },
      { account: "GL-OWNER-EQUITY", cr: amountMinor, currency: acc.currency }
    ], { type: "owner_debit" });
  }
  const u = GP.state.users.find(x => x.id === acc.userId);
  const txn = GP.recordTxn({
    type: direction === "credit" ? "credit" : "debit",
    channel: "Owner adjustment",
    senderName: direction === "credit" ? "Global Pilgrim Bank Plc" : (u ? u.name : "—"),
    senderAccount: direction === "credit" ? "GL-OWNER-EQUITY" : acc.number,
    senderBank: "Global Pilgrim Bank Plc",
    receivingBank: "Global Pilgrim Bank Plc",
    receivingBankCode: "999",
    beneficiaryName: direction === "credit" ? (u ? u.name : "—") : "Global Pilgrim Bank Plc",
    beneficiaryAccount: direction === "credit" ? acc.number : "GL-OWNER-EQUITY",
    amount: amountMinor,
    currency: acc.currency,
    fee: 0,
    narration: reason,
    status: "successful",
    providerRef: "GPB-ADJ-" + Date.now(),
    verification: "owner authorised",
    signature: GP_SHA256(accountId + amountMinor + Date.now()).slice(0, 32).toUpperCase()
  });
  GP.audit("BALANCE_" + direction.toUpperCase(), acc.number + " " + GP.money(amountMinor) + " " + acc.currency + " — " + reason, actor);
  return txn;
};

/* ---------------- UI HELPERS ---------------- */
GP.toast = function (msg, type) {
  let wrap = document.querySelector(".toast-wrap");
  if (!wrap) { wrap = document.createElement("div"); wrap.className = "toast-wrap"; document.body.appendChild(wrap); }
  const el = document.createElement("div");
  el.className = "toast " + (type || "ok");
  const icon = type === "err"
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="#ef4a55" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>'
    : type === "warn"
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="#f0a93b" stroke-width="2"><path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5M12 17h.01"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="#17c98a" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>';
  el.innerHTML = icon + "<div>" + GP.esc(msg) + "</div>";
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transform = "translateX(30px)"; el.style.transition = ".25s"; setTimeout(() => el.remove(), 260); }, 4200);
};

GP.modal = function (opts) {
  const back = document.createElement("div");
  back.className = "modal-back";
  back.innerHTML = `
    <div class="modal ${opts.wide ? "wide" : ""}">
      <div class="modal-h">
        <h3>${GP.esc(opts.title || "")}</h3>
        <button class="icon-btn" data-close><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <div class="modal-b">${opts.body || ""}</div>
      ${opts.footer === null ? "" : `<div class="modal-f">${opts.footer || '<button class="btn btn-ghost" data-close>Close</button>'}</div>`}
    </div>`;
  document.body.appendChild(back);
  const close = () => back.remove();
  back.addEventListener("click", e => { if (e.target === back || e.target.closest("[data-close]")) close(); });
  if (opts.onMount) opts.onMount(back, close);
  return { el: back, close };
};

GP.confirm = function (title, message, onYes, danger) {
  GP.modal({
    title, body: `<p style="font-size:13px;color:#a9b6cc;line-height:1.65">${message}</p>`,
    footer: `<button class="btn btn-ghost" data-close>Cancel</button>
             <button class="btn ${danger ? "btn-red" : "btn-gold"}" id="cfmYes">Confirm</button>`,
    onMount(el, close) {
      el.querySelector("#cfmYes").onclick = () => { close(); onYes(); };
    }
  });
};

GP.copy = function (text) {
  navigator.clipboard.writeText(text).then(() => GP.toast("Copied to clipboard")).catch(() => GP.toast("Copy failed", "err"));
};

GP.download = function (filename, content, mime) {
  const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

GP.csv = function (rows) {
  return rows.map(r => r.map(c => {
    const s = String(c == null ? "" : c);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(",")).join("\n");
};

/* ---------------- BOOTSTRAP ---------------- */
GP.bootstrap = async function () {
  GP.load();
  if (GP.state.users.length === 0) {
    /* Seed the owner account and the institution's own control accounts. */
    const owner = await GP.createUser({
      email: "adeganglobal@gmail.com",
      password: "Pilgrim@2026",
      name: "Olawale Abdul-Ganiyu Adeshina",
      phone: "+2349030277275",
      role: "owner",
      kyc: "verified",
      address: "Abuja · Lagos · Port Harcourt · Calabar",
      mustChange: true
    });
    GP.state.accounts.push({
      id: "GL-OWNER-EQUITY", userId: owner.id, number: "GL-OWNER-EQUITY",
      currency: "NGN", type: "Equity", label: "Owner Equity & Capital", status: "active", internal: true
    });
    GP.state.accounts.push({
      id: "GL-SETTLEMENT", userId: owner.id, number: "GL-SETTLEMENT",
      currency: "NGN", type: "Asset", label: "Settlement & Clearing", status: "active", internal: true
    });
    GP.state.accounts.push({
      id: "GL-FEE-INCOME", userId: owner.id, number: "GL-FEE-INCOME",
      currency: "NGN", type: "Income", label: "Fee & Commission Income", status: "active", internal: true
    });
    GP.audit("SYSTEM_INIT", "Platform initialised — owner account created", "system");
    GP.save();
  }
  /* Ensure control accounts exist on every load */
  const need = [
    { id: "GL-OWNER-EQUITY", label: "Owner Equity & Capital", type: "Equity" },
    { id: "GL-SETTLEMENT", label: "Settlement & Clearing", type: "Asset" },
    { id: "GL-FEE-INCOME", label: "Fee & Commission Income", type: "Income" }
  ];
  let added = false;
  need.forEach(n => {
    if (!GP.state.accounts.find(a => a.id === n.id)) {
      GP.state.accounts.push({ id: n.id, userId: GP.state.users[0]?.id, number: n.id, currency: "NGN", type: n.type, label: n.label, status: "active", internal: true });
      added = true;
    }
  });
  if (added) GP.save();
};

GP.icon = function (name, size) {
  const s = size || 16;
  const p = {
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z"/>',
    bank: '<path d="M3 10 12 3l9 7M5 10v9h14v-9M9 19v-5h6v5"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z"/>',
    receive: '<path d="M12 3v14M6 11l6 6 6-6M4 21h16"/>',
    wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4M3 5v14a2 2 0 0 0 2 2h15V7H5"/><path d="M17 13h.01"/>',
    chart: '<path d="M3 3v18h18M7 15l4-5 3 3 5-7"/>',
    trade: '<path d="M7 17V7M7 7l-3 3M7 7l3 3M17 7v10M17 17l-3-3M17 17l3-3"/>',
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"/><path d="M14 2v6h6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6h.09A1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m20 6-11 11-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    arrowDown: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    arrowRight: '<path d="M5 12h14M13 5l7 7-7 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 3.9 5.8 3.9 9S14.6 18.3 12 21c-2.6-2.7-3.9-5.8-3.9-9S9.4 5.7 12 3Z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    bolt: '<path d="M13 2 3 14h8l-1 8 10-12h-8l1-8Z"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    layers: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/>',
    terminal: '<path d="m4 17 6-6-6-6M12 19h8"/>',
    network: '<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v4M5 16v-2h14v2"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m11 12 9-9M17 6l3 3M14 9l3 3"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7M21 3v6h-6"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="m8.2 13.9-1.7 8L12 19l5.5 2.9-1.7-8"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 7 9-7"/>',
    pin: '<path d="M12 22s8-6.5 8-12a8 8 0 1 0-16 0c0 5.5 8 12 8 12Z"/><circle cx="12" cy="10" r="3"/>'
  }[name] || "";
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="${s}" height="${s}">${p}</svg>`;
};

{
   
/*
 GLOBAL PILGRIM UNIVERSAL AI ROBOT
 Version: 1.0.0

 Features:
 - Automatic startup
 - Website reading
 - AI question answering
 - Writing correction
 - Error analysis
 - External research through backend connectors
 - Connection monitoring
 - Safe content replacement
*/

(function () {
  "use strict";

  if (window.PilgrimRobot) return;

  const CONFIG = {
    name: "Global Pilgrim AI Robot",
    version: "1.0.0",

    // Connect this to your real backend.
    api: "/api/robot",

    autoStart: true,
    autoRead: false,
    autoRepair: false,
    monitorConnection: true,

    maxCharacters: 30000,
    requestTimeout: 60000
  };

  class PilgrimRobot {
    constructor() {
      this.status = "starting";
      this.connected = false;
      this.history = [];
      this.sources = [
        "google",
        "yahoo",
        "microsoft",
        "yandex",
        "amazon",
        "nasa"
      ];

      this.observer = null;
      this.initialized = false;
    }

    async start() {
      if (this.initialized) return;

      this.initialized = true;
      this.status = "running";

      this.createInterface();
      this.monitorPage();
      await this.connect();

      console.log(
        "Global Pilgrim AI Robot activated."
      );

      this.showStatus();
    }

    // Connect to the AI backend.
    async connect() {
      try {
        const result = await this.request(
          "/status",
          { method: "GET" }
        );

        this.connected = result.connected === true;
        this.status = this.connected
          ? "connected"
          : "offline";

      } catch (error) {
        this.connected = false;
        this.status = "offline";
      }

      this.showStatus();
      return this.connected;
    }

    // Secure API communication.
    async request(endpoint, options = {}) {
      const controller = new AbortController();

      const timeout = setTimeout(
        () => controller.abort(),
        CONFIG.requestTimeout
      );

      try {
        const response = await fetch(
          CONFIG.api + endpoint,
          {
            ...options,
            credentials: "same-origin",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              ...options.headers
            }
          }
        );

        if (!response.ok) {
          throw new Error(
            "Server error: " + response.status
          );
        }

        return await response.json();

      } finally {
        clearTimeout(timeout);
      }
    }

    // Read visible website content.
    readPage() {
      const elements = document.querySelectorAll(
        "h1,h2,h3,p,li,article,main,section"
      );

      const content = Array.from(elements)
        .filter(element =>
          element.getClientRects().length > 0
        )
        .map(element =>
          element.innerText.trim()
        )
        .filter(Boolean);

      return content.join("\n").slice(
        0,
        CONFIG.maxCharacters
      );
    }

    // Read an individual document or text.
    read(input) {
      if (typeof input === "string") {
        return input.slice(0, CONFIG.maxCharacters);
      }

      if (input instanceof File) {
        throw new Error(
          "Use the document upload API to read files."
        );
      }

      return String(input ?? "");
    }

    // Ask the AI engine to answer a question.
    async ask(question) {
      if (!question.trim()) {
        throw new Error("Enter a question.");
      }

      const result = await this.request(
        "/chat",
        {
          method: "POST",
          body: JSON.stringify({
            message: question,
            history: this.history
          })
        }
      );

      const answer = result.answer;

      if (!answer) {
        throw new Error("No AI answer returned.");
      }

      this.history.push(
        { role: "user", content: question },
        { role: "assistant", content: answer }
      );

      return answer;
    }

    // Correct writing and preserve its original meaning.
    async correct(text) {
      const result = await this.request(
        "/correct",
        {
          method: "POST",
          body: JSON.stringify({
            text: this.read(text),
            instructions:
              "Correct grammar, spelling, clarity, " +
              "technical accuracy and suitability. " +
              "Preserve the original meaning. " +
              "Do not invent facts."
          })
        }
      );

      return result.correctedText;
    }

    // Research using connected external providers.
    async research(query, providers = this.sources) {
      const result = await this.request(
        "/research",
        {
          method: "POST",
          body: JSON.stringify({
            query,
            providers
          })
        }
      );

      return result;
    }

    // Detect and analyse programming errors.
    async inspectCode(code) {
      return await this.request(
        "/inspect-code",
        {
          method: "POST",
          body: JSON.stringify({
            code,
            instructions:
              "Identify syntax errors, logical errors, " +
              "security weaknesses and missing dependencies. " +
              "Return proposed corrections and explanations. " +
              "Never execute untrusted code."
          })
        }
      );
    }

    // Analyse the current website on request.
    async analysePage() {
      const content = this.readPage();

      return await this.ask(
        "Analyse this website content. Identify " +
        "missing information, errors and improvements:\n\n" +
        content
      );
    }

    // Watch for changes without secretly transmitting page data.
    monitorPage() {
      if (!CONFIG.monitorConnection) return;

      this.observer = new MutationObserver(() => {
        this.status = this.connected
          ? "connected"
          : "offline";
      });

      this.observer.observe(
        document.body,
        {
          childList: true,
          subtree: true
        }
      );
    }

    // Display assistant interface.
    createInterface() {
      if (document.getElementById("pilgrim-ai-robot")) {
        return;
      }

      const panel = document.createElement("div");

      panel.id = "pilgrim-ai-robot";

      panel.innerHTML = `
        <div id="pilgrim-header">
          <strong>Global Pilgrim AI Robot</strong>
          <span id="pilgrim-status">Starting...</span>
        </div>

        <div id="pilgrim-output">
          Your AI assistant is ready.
        </div>

        <textarea
          id="pilgrim-input"
          placeholder="Ask anything or give an instruction..."
        ></textarea>

        <div class="pilgrim-actions">
          <button id="pilgrim-send">Ask AI</button>
          <button id="pilgrim-correct">Correct Writing</button>
          <button id="pilgrim-analyse">Read Page</button>
        </div>
      `;

      const style = document.createElement("style");

      style.textContent = `
        #pilgrim-ai-robot {
          position: fixed;
          right: 16px;
          bottom: 16px;
          z-index: 2147483000;
          width: min(360px, calc(100vw - 32px));
          background: #101827;
          color: white;
          border: 1px solid #334155;
          border-radius: 14px;
          padding: 14px;
          font: 14px Arial, sans-serif;
          box-shadow: 0 8px 35px #0006;
        }

        #pilgrim-header {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 12px;
        }

        #pilgrim-status {
          color: #38d99b;
          font-size: 11px;
        }

        #pilgrim-output {
          background: #1e293b;
          padding: 12px;
          border-radius: 8px;
          max-height: 180px;
          overflow-y: auto;
          white-space: pre-wrap;
          margin-bottom: 10px;
        }

        #pilgrim-input {
          width: 100%;
          min-height: 75px;
          resize: vertical;
          box-sizing: border-box;
          padding: 10px;
          border-radius: 8px;
          background: #fff;
          color: #111;
        }

        .pilgrim-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 9px;
        }

        .pilgrim-actions button {
          flex: 1;
          padding: 9px 5px;
          border: 0;
          border-radius: 6px;
          background: #1677e8;
          color: white;
          cursor: pointer;
        }
      `;

      document.head.appendChild(style);
      document.body.appendChild(panel);

      this.output = panel.querySelector("#pilgrim-output");
      this.input = panel.querySelector("#pilgrim-input");

      panel.querySelector("#pilgrim-send")
        .onclick = () => this.run(async () => {
          return await this.ask(this.input.value);
        });

      panel.querySelector("#pilgrim-correct")
        .onclick = () => this.run(async () => {
          const original = this.input.value;
          const corrected = await this.correct(original);

          this.input.value = corrected;
          return corrected;
        });

      panel.querySelector("#pilgrim-analyse")
        .onclick = () => this.run(async () => {
          return await this.analysePage();
        });
    }

    async run(task) {
      this.output.textContent = "Working...";

      try {
        const result = await task();
        this.output.textContent =
          typeof result === "string"
            ? result
            : JSON.stringify(result, null, 2);

      } catch (error) {
        this.output.textContent =
          "Robot error: " + error.message;
      }
    }

    showStatus() {
      const element =
        document.getElementById("pilgrim-status");

      if (element) {
        element.textContent = this.status.toUpperCase();
      }
    }
  }

  const robot = new PilgrimRobot();

  window.PilgrimRobot = robot;

  if (CONFIG.autoStart) {
    const activate = () => robot.start();

    if (document.readyState === "loading") {
      document.addEventListener(
        "DOMContentLoaded",
        activate,
        { once: true }
      );
    } else {
      activate();
    }
  }

})();

