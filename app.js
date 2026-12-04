/* ============================================================
   GLOBAL PILGRIM — Customer Platform Controller
   Owner: Olawale Abdul-Ganiyu Adeshina
   Banking · Trading · Blockchain
   ============================================================ */
(function () {
  "use strict";

  const user = GP.guard("customer");
  if (!user) return;

  /* ---------- state helpers ---------- */
  if (!GP.state.trading) GP.state.trading = { positions: [], orders: [], profit: {}, history: [] };
  if (!GP.state.mining) GP.state.mining = { wallets: {}, blocks: [], rewards: [] };
  if (!GP.state.mining.wallets) GP.state.mining.wallets = {};
  if (!Array.isArray(GP.state.mining.blocks)) GP.state.mining.blocks = [];
  if (!Array.isArray(GP.state.mining.rewards)) GP.state.mining.rewards = [];
  if (!GP.state.support) GP.state.support = [];
  if (!GP.state.beneficiaries) GP.state.beneficiaries = [];
  if (!GP.state.deposits) GP.state.deposits = [];
  if (!GP.state.p2pOffers) GP.state.p2pOffers = [];
  if (!GP.state.p2pTrades) GP.state.p2pTrades = [];
  if (!GP.state.strategies) GP.state.strategies = [];
  if (!GP.state.copySubs) GP.state.copySubs = [];
  if (!GP.state.earnProducts) GP.state.earnProducts = [];
  if (!GP.state.earnSubs) GP.state.earnSubs = [];

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = GP.esc;
  const fmt = GP.fmtMoney;
  const fmtM = GP.fmtMajor;
  const now = () => Date.now();

  function myAccounts() {
    return GP.accountsOf(user.id).filter(a => a.status === "active");
  }
  function primary() {
    const list = myAccounts();
    return list.find(a => a.currency === "NGN") || list[0] || null;
  }
  function totalIn(currency) {
    return myAccounts().reduce((sum, a) => {
      const b = GP.balance(a.id);
      if (a.currency === currency) return sum + b;
      const conv = GP.market.convert(b, a.currency, currency);
      return sum + (conv == null ? 0 : conv);
    }, 0);
  }
  function badge(status) {
    const map = {
      successful: "green", completed: "green", active: "green", live: "green", verified: "green", approved: "green",
      pending: "amber", awaiting_approval: "amber", processing: "amber", connecting: "amber", requested: "amber",
      approved_pending_provider: "blue", open: "blue", idle: "grey",
      failed: "red", rejected: "red", suspended: "red", unavailable: "red", reversed: "red", closed: "grey"
    };
    return `<span class="badge badge-${map[status] || "grey"}">${esc(String(status || "—").replace(/_/g, " "))}</span>`;
  }
  function emptyState(title, body, icon) {
    return `<div class="empty">${GP.icon(icon || "file", 30)}<h4>${esc(title)}</h4><p>${esc(body)}</p></div>`;
  }

  /* ---------- navigation ---------- */
  const NAV = [
    { group: "Banking", items: [
      { id: "overview", label: "Overview", icon: "home" },
      { id: "accounts", label: "Accounts", icon: "bank" },
      { id: "transfer", label: "Transfer", icon: "send" },
      { id: "beneficiaries", label: "Beneficiaries", icon: "users" },
      { id: "funding", label: "Deposit & Funding", icon: "wallet" },
      { id: "bills", label: "Bills & Airtime", icon: "bolt" },
      { id: "cards", label: "Cards & ATM", icon: "card" }
    ]},
    { group: "Markets", items: [
      { id: "trading", label: "Trading Terminal", icon: "chart" },
      { id: "p2p", label: "P2P Trading", icon: "users" },
      { id: "copy", label: "Copy Trading", icon: "activity" },
      { id: "earn", label: "Earn", icon: "lock" },
      { id: "mining", label: "Pilgrim Coin", icon: "cpu" },
      { id: "wallet", label: "Multi-Wallet", icon: "wallet" }
    ]},
    { group: "Records", items: [
      { id: "history", label: "Transactions", icon: "activity" },
      { id: "statements", label: "Statements", icon: "file" },
      { id: "notifications", label: "Notifications", icon: "bell" },
      { id: "profile", label: "Profile", icon: "user" },
      { id: "security", label: "Security", icon: "shield" },
      { id: "support", label: "Support", icon: "mail" }
    ]}
  ];

  function renderNav(active) {
    $("#navList").innerHTML = NAV.map(g => `
      <div class="sb-group">${esc(g.group)}</div>
      ${g.items.map(it => `
        <a class="nav-item ${it.id === active ? "active" : ""}" href="#/${it.id}">
          ${GP.icon(it.icon, 17)}<span>${esc(it.label)}</span>
        </a>`).join("")}
    `).join("");
  }

  /* ---------- shell chrome ---------- */
  $("#sbName").textContent = user.name;
  $("#sbRole").textContent = user.role === "owner" ? "Owner" : "Customer";
  $("#logoutBtn").onclick = () => GP.confirm("Sign out", "End this session on this device?", () => GP.logout(), true);

  $("#menuBtn").onclick = () => $("#sidebar").classList.toggle("open");

  function tickClock() {
    const d = new Date();
    $("#clock").textContent = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }
  tickClock(); setInterval(tickClock, 1000);

  function feedPaint(status) {
    const dot = $("#feedDot"), label = $("#feedLabel");
    const map = {
      live: ["#17c98a", "Live market feed"],
      connecting: ["#f0a93b", "Connecting…"],
      unavailable: ["#ef4a55", "Feed unavailable"],
      idle: ["#7d8ba3", "Market feed idle"]
    }[status] || ["#7d8ba3", "Market feed"];
    dot.style.background = map[0];
    label.textContent = map[1];
  }
  GP.market.on((type, data) => { if (type === "status") feedPaint(data); });
  feedPaint(GP.market.status);

  function paintNotifs() {
    const mine = GP.state.notifications.filter(n => n.userId === user.id || !n.userId);
    $("#notifDot").classList.toggle("hidden", mine.length === 0);
  }
  paintNotifs();

  $("#notifBtn").onclick = () => {
    const mine = GP.state.notifications.filter(n => n.userId === user.id || !n.userId).slice(0, 30);
    GP.modal({
      title: "Notifications",
      body: mine.length ? mine.map(n => `
        <div class="audit-row">
          <div class="flex-b"><b>${esc(n.title)}</b><span class="fs10 muted">${GP.ago(n.ts)}</span></div>
          <div class="fs10 muted mt8">${esc(n.body || "")}</div>
        </div>`).join("") : emptyState("No notifications", "Alerts about your account, transfers and approvals appear here.", "bell"),
      footer: `<button class="btn btn-ghost" onclick="this.closest('.modal-back').remove()">Close</button>`
    });
  };

  /* ============================================================
     VIEW: OVERVIEW
     ============================================================ */
  function viewOverview() {
    const accs = myAccounts();
    const main = primary();
    const bal = main ? GP.balance(main.id) : 0;
    const txns = GP.state.transactions.filter(t => t.userId === user.id || accs.some(a => a.number === t.senderAccount)).slice(0, 8);
    const pend = GP.state.withdrawals.filter(w => w.userId === user.id && w.status === "awaiting_approval").length;
    const profitAcc = accs.find(a => a.type === "Profit");
    const profit = profitAcc ? GP.balance(profitAcc.id) : 0;
    const tradeAcc = accs.find(a => a.type === "Trading");
    const trading = tradeAcc ? GP.balance(tradeAcc.id) : 0;

    return `
      <div class="notice notice-blue mb8">
        <b>${esc(GP.state.settings.bankName)}</b> · Signed in as ${esc(user.name)} · ${esc(user.email)}
        <span class="muted">— every figure below is derived from the posted double-entry ledger.</span>
      </div>

      <div class="g3">
        <div class="stat">
          <div class="stat-k">Available balance</div>
          <div class="stat-v">${main ? fmt(bal, main.currency) : "—"}</div>
          <div class="stat-s">${main ? esc(main.number) + " · " + esc(main.type) : "No account yet"}</div>
        </div>
        <div class="stat">
          <div class="stat-k">Trading balance</div>
          <div class="stat-v">${fmt(trading, "NGN")}</div>
          <div class="stat-s">Settlement account for market positions</div>
        </div>
        <div class="stat">
          <div class="stat-k">Profit balance</div>
          <div class="stat-v gold">${fmt(profit, "NGN")}</div>
          <div class="stat-s">Realised, reconciled profit only</div>
        </div>
      </div>

      ${pend ? `<div class="notice notice-amber mt8">${pend} external payment${pend > 1 ? "s" : ""} awaiting owner approval. Funds are held but not yet settled.</div>` : ""}

      <div class="card mt8">
        <div class="card-h"><h3>Your accounts</h3><a class="btn btn-ghost btn-sm" href="#/accounts">Manage</a></div>
        ${accs.length ? `<div class="g3">${accs.map(a => accountCard(a)).join("")}</div>` : emptyState("No accounts open", "Your administrator has not opened an account for you yet.", "bank")}
      </div>

      <div class="card">
        <div class="card-h"><h3>Quick actions</h3></div>
        <div class="qa-grid">
          <a class="qa" href="#/transfer">${GP.icon("send", 20)}<span>Send money</span></a>
          <a class="qa" href="#/bills">${GP.icon("bolt", 20)}<span>Buy airtime</span></a>
          <a class="qa" href="#/trading">${GP.icon("chart", 20)}<span>Open terminal</span></a>
          <a class="qa" href="#/mining">${GP.icon("cpu", 20)}<span>Pilgrim Coin</span></a>
          <a class="qa" href="#/statements">${GP.icon("file", 20)}<span>Statement</span></a>
          <a class="qa" href="#/security">${GP.icon("shield", 20)}<span>Security</span></a>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Recent activity</h3><a class="btn btn-ghost btn-sm" href="#/history">All transactions</a></div>
        ${txns.length ? txnTable(txns) : emptyState("No transactions yet", "Your posted transactions will appear here with full audit detail.", "activity")}
      </div>
    `;
  }

  function accountCard(a) {
    const b = GP.balance(a.id);
    const tone = a.currency === "NGN" ? "gold" : a.currency === "USD" ? "teal" : "purple";
    return `
      <div class="acc-card ${tone}">
        <div class="acc-top">
          <span class="acc-type">${esc(a.type)}</span>
          <span class="acc-cur">${esc(a.currency)}</span>
        </div>
        <div class="acc-bal">${fmt(b, a.currency)}</div>
        <div class="acc-num">${esc(a.number)}</div>
        <div class="acc-foot">
          <span>${esc(a.bank || GP.state.settings.bankName)}</span>
          ${badge(a.status)}
        </div>
      </div>`;
  }

  function txnTable(list) {
    return `<div class="tbl-wrap"><table>
      <thead><tr><th>Date</th><th>Description</th><th>Counterparty</th><th class="right">Amount</th><th>Status</th><th></th></tr></thead>
      <tbody>${list.map(t => `
        <tr>
          <td class="nowrap"><div>${GP.date(t.ts)}</div><div class="fs10 muted">${GP.time(t.ts)}</div></td>
          <td><div>${esc(t.narration || t.type.replace(/_/g, " "))}</div><div class="fs10 muted mono">${esc(t.serial)}</div></td>
          <td><div>${esc(t.beneficiaryName || "—")}</div><div class="fs10 muted">${esc(t.receivingBank || "")} ${esc(t.beneficiaryAccount || "")}</div></td>
          <td class="right mono ${t.senderAccount && t.senderAccount === (primary() || {}).number ? "down" : "up"}">${fmt(t.amount, t.currency)}</td>
          <td>${badge(t.status)}</td>
          <td><button class="btn btn-ghost btn-sm" data-receipt="${esc(t.id)}">Receipt</button></td>
        </tr>`).join("")}</tbody>
    </table></div>`;
  }

  document.addEventListener("click", e => {
    const btn = e.target.closest("[data-receipt]");
    if (!btn) return;
    const t = GP.state.transactions.find(x => x.id === btn.getAttribute("data-receipt"));
    if (t) receiptModal(t);
  });

  function receiptModal(t) {
    GP.modal({
      title: "Transaction receipt",
      body: `
        <div class="receipt">
          <div class="receipt-head">
            <div>
              <div class="brand-name" style="font-size:15px">GLOBAL PILGRIM</div>
              <div class="fs10 muted">${esc(GP.state.settings.bankName)}</div>
            </div>
            ${badge(t.status)}
          </div>
          <div class="rrow"><span>Transaction ID</span><b class="mono">${esc(t.id)}</b></div>
          <div class="rrow"><span>Serial number</span><b class="mono">${esc(t.serial)}</b></div>
          <div class="rrow"><span>Sender name</span><b>${esc(t.senderName)}</b></div>
          <div class="rrow"><span>Sender account</span><b class="mono">${esc(t.senderAccount)}</b></div>
          <div class="rrow"><span>Sender bank</span><b>${esc(t.senderBank)}</b></div>
          <div class="rrow"><span>Receiving bank</span><b>${esc(t.receivingBank)}</b></div>
          <div class="rrow"><span>Beneficiary name</span><b>${esc(t.beneficiaryName)}</b></div>
          <div class="rrow"><span>Beneficiary account</span><b class="mono">${esc(t.beneficiaryAccount)}</b></div>
          <div class="rrow"><span>Amount</span><b>${fmt(t.amount, t.currency)}</b></div>
          <div class="rrow"><span>Charges</span><b>${fmt(t.fee || 0, t.currency)}</b></div>
          <div class="rrow"><span>Date &amp; time</span><b>${GP.dt(t.ts)}</b></div>
          <div class="rrow"><span>Narration</span><b>${esc(t.narration || "—")}</b></div>
          <div class="rrow"><span>Provider reference</span><b class="mono">${esc(t.providerRef || "—")}</b></div>
          <div class="rrow"><span>Verification</span><b>${esc(t.verification || "—")}</b></div>
          <div class="rrow"><span>Digital signature</span><b class="mono fs10">${esc(t.signature)}</b></div>
          <div class="stamp">GLOBAL PILGRIM<br><span>Owned by Olawale Abdul-Ganiyu Adeshina</span></div>
        </div>`,
      footer: `<button class="btn btn-ghost" onclick="window.print()">Print</button>
               <button class="btn btn-gold" onclick="this.closest('.modal-back').remove()">Close</button>`
    });
  }

  /* ============================================================
     VIEW: ACCOUNTS
     ============================================================ */
  function viewAccounts() {
    const accs = myAccounts();
    return `
      <div class="card">
        <div class="card-h"><h3>Open accounts</h3><span class="badge badge-gold">${accs.length} active</span></div>
        ${accs.length ? `<div class="g3">${accs.map(a => accountCard(a)).join("")}</div>` : emptyState("No accounts", "Ask your administrator to open an account.", "bank")}
        <div class="notice notice-blue mt8">New accounts are opened by the platform administrator only. This is a policy control, not a limitation of the ledger.</div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Account details</h3></div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Account number</th><th>Type</th><th>Currency</th><th>Bank</th><th class="right">Ledger balance</th><th>Status</th></tr></thead>
          <tbody>${accs.map(a => `
            <tr>
              <td class="mono">${esc(a.number)}</td>
              <td>${esc(a.type)}</td>
              <td>${esc(a.currency)}</td>
              <td>${esc(a.bank || GP.state.settings.bankName)}</td>
              <td class="right mono">${fmt(GP.balance(a.id), a.currency)}</td>
              <td>${badge(a.status)}</td>
            </tr>`).join("")}</tbody>
        </table></div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Beneficiaries</h3></div>
        ${beneficiaries().length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>Name</th><th>Bank</th><th>Account</th><th></th></tr></thead>
          <tbody>${beneficiaries().map(b => `<tr>
            <td>${esc(b.name)}</td><td>${esc(b.bankName)}</td><td class="mono">${esc(b.account)}</td>
            <td><a class="btn btn-ghost btn-sm" href="#/transfer?to=${encodeURIComponent(b.account)}&bank=${encodeURIComponent(b.bankCode)}">Send</a></td>
          </tr>`).join("")}</tbody></table></div>` : emptyState("No saved beneficiaries", "Beneficiaries are saved automatically when you complete a transfer.", "users")}
      </div>
    `;
  }

  function beneficiaries() {
    const seen = {};
    return GP.state.transactions
      .filter(t => t.userId === user.id && t.beneficiaryAccount && t.type === "external_transfer")
      .filter(t => { if (seen[t.beneficiaryAccount]) return false; seen[t.beneficiaryAccount] = 1; return true; })
      .slice(0, 20)
      .map(t => ({ name: t.beneficiaryName, bankName: t.receivingBank, bankCode: t.receivingBankCode, account: t.beneficiaryAccount }));
  }

  /* ============================================================
     VIEW: TRANSFER
     ============================================================ */
  let transferMode = "external";
  let selectedBank = null;
  let enquiry = null;

  function viewTransfer(params) {
    const accs = myAccounts();
    const main = primary();
    const banks = GP_BANKS.filter(b => GP_HIDDEN_BANK_CODES.indexOf(b.code) === -1 && !b.internal);
    const internalBanks = GP_BANKS.filter(b => b.internal);
    const preTo = params.get("to") || "";
    const preBank = params.get("bank") || "";

    return `
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>Send money</h3></div>
          <div class="tabs" id="tMode">
            <button class="tab ${transferMode === "external" ? "active" : ""}" data-mode="external">Other banks</button>
            <button class="tab ${transferMode === "internal" ? "active" : ""}" data-mode="internal">Global Pilgrim</button>
          </div>

          <div class="field mt8">
            <label>From account</label>
            <select id="tFrom">${accs.map(a => `<option value="${esc(a.id)}">${esc(a.number)} · ${esc(a.type)} · ${fmt(GP.balance(a.id), a.currency)}</option>`).join("")}</select>
          </div>

          <div id="extFields" class="${transferMode === "external" ? "" : "hidden"}">
            <div class="field">
              <label>Receiving bank</label>
              <div class="search-box">
                ${GP.icon("search", 15)}
                <input id="bankSearch" placeholder="Search ${banks.length} banks by name or code" autocomplete="off">
              </div>
              <div class="bank-list" id="bankList">
                ${banks.map(b => `<button class="bank-opt" data-bank="${esc(b.code)}">
                  <span>${esc(b.name)}</span><span class="mono fs10 muted">${esc(b.code)}</span>
                </button>`).join("")}
              </div>
            </div>
            <div class="field">
              <label>Beneficiary account number</label>
              <input id="tAcct" inputmode="numeric" maxlength="10" placeholder="10-digit account number" value="${esc(preTo)}">
            </div>
            <button class="btn btn-ghost btn-block" id="enqBtn">${GP.icon("search", 15)} Verify account name</button>
            <div id="enqBox" class="name-enq hidden"></div>
          </div>

          <div id="intFields" class="${transferMode === "internal" ? "" : "hidden"}">
            <div class="field">
              <label>Recipient Global Pilgrim account</label>
              <input id="iAcct" inputmode="numeric" maxlength="10" placeholder="10-digit Global Pilgrim account">
            </div>
            <div class="notice notice-blue" style="font-size:11px">Internal transfers post two balanced ledger lines and settle immediately. A 0.1% fee applies, minimum ₦10.00.</div>
          </div>

          <div class="field">
            <label>Amount</label>
            <input id="tAmt" inputmode="decimal" placeholder="0.00">
          </div>
          <div class="field">
            <label>Narration</label>
            <input id="tNarr" placeholder="What is this payment for?" maxlength="80">
          </div>
          <button class="btn btn-gold btn-block" id="sendBtn">${GP.icon("send", 15)} Continue</button>
          <div class="hint mt8">External payments are routed for owner approval before any provider settlement. Nothing leaves the ledger until that approval is recorded.</div>
        </div>

        <div>
          <div class="card">
            <div class="card-h"><h3>Payment rails</h3></div>
            <div class="kv"><span>NIP / NIBSS</span><b>${badge("pending")} adapter</b></div>
            <div class="kv"><span>ISO 20022</span><b>${badge("pending")} adapter</b></div>
            <div class="kv"><span>SWIFT MT / MX</span><b>${badge("pending")} adapter</b></div>
            <div class="kv"><span>SEPA / ACH / FedNow</span><b>${badge("pending")} adapter</b></div>
            <div class="kv"><span>Global Pilgrim internal</span><b>${badge("live")} live</b></div>
            <div class="notice notice-amber mt8" style="font-size:11px">Adapters marked pending are built but not connected. They activate only after institutional onboarding, certification and production credentials are issued.</div>
          </div>

          <div class="card">
            <div class="card-h"><h3>Fee schedule</h3></div>
            <div class="kv"><span>Transfer fee</span><b>0.1% (min ₦10)</b></div>
            <div class="kv"><span>Internal transfer</span><b>0.1% (min ₦10)</b></div>
            <div class="kv"><span>FX spread</span><b>Reference mid-rate</b></div>
            <div class="kv"><span>Ledger posting</span><b>Double-entry</b></div>
          </div>
        </div>
      </div>
    `;
  }

  function wireTransfer(params) {
    const modeBtns = $$("#tMode .tab");
    modeBtns.forEach(b => b.onclick = () => {
      transferMode = b.getAttribute("data-mode");
      modeBtns.forEach(x => x.classList.toggle("active", x === b));
      $("#extFields").classList.toggle("hidden", transferMode !== "external");
      $("#intFields").classList.toggle("hidden", transferMode !== "internal");
    });

    const search = $("#bankSearch");
    if (search) search.oninput = () => {
      const q = search.value.toLowerCase();
      $$("#bankList .bank-opt").forEach(o => {
        o.style.display = o.textContent.toLowerCase().includes(q) ? "" : "none";
      });
    };
    $$("#bankList .bank-opt").forEach(o => o.onclick = () => {
      selectedBank = GP_BANKS.find(b => b.code === o.getAttribute("data-bank"));
      $$("#bankList .bank-opt").forEach(x => x.classList.remove("sel"));
      o.classList.add("sel");
      enquiry = null;
      $("#enqBox").classList.add("hidden");
    });

    const preBank = params.get("bank");
    if (preBank) {
      const opt = $$("#bankList .bank-opt").find(o => o.getAttribute("data-bank") === preBank);
      if (opt) opt.click();
    }

    const acct = $("#tAcct");
    if (acct) acct.oninput = () => { enquiry = null; $("#enqBox").classList.add("hidden"); };

    const enqBtn = $("#enqBtn");
    if (enqBtn) enqBtn.onclick = () => {
      const num = (acct.value || "").trim();
      if (!selectedBank) return GP.toast("Select a receiving bank first.", "err");
      if (!/^\d{10}$/.test(num)) return GP.toast("Enter a valid 10-digit account number.", "err");
      enqBtn.disabled = true;
      enqBtn.textContent = "Verifying…";
      setTimeout(() => {
        enqBtn.disabled = false;
        enqBtn.innerHTML = GP.icon("search", 15) + " Verify account name";
        enquiry = {
          account: num,
          bank: selectedBank.name,
          bankCode: selectedBank.code,
          name: null,
          status: "unavailable",
          reason: "Name enquiry requires a live NIBSS NIP credential. No credential is installed for this deployment, so the beneficiary name cannot be resolved automatically."
        };
        const box = $("#enqBox");
        box.classList.remove("hidden");
        box.innerHTML = `
          <div class="flex-b"><b>Name enquiry</b>${badge("unavailable")}</div>
          <div class="fs10 muted mt8">${esc(enquiry.reason)}</div>
          <div class="field mt8" style="margin-bottom:0">
            <label>Beneficiary name (as it appears on their bank account)</label>
            <input id="manualName" placeholder="Enter the exact beneficiary name">
          </div>
          <div class="fs10 muted mt8">The name you enter is stored on the instruction and printed on the receipt. It is not a substitute for a NIP name enquiry.</div>`;
        GP.audit("NAME_ENQUIRY", num + " @ " + selectedBank.name + " — unavailable (no NIP credential)", user.email);
      }, 700);
    };

    $("#sendBtn").onclick = () => {
      const fromId = $("#tFrom").value;
      const amount = parseFloat($("#tAmt").value || "0");
      const narr = ($("#tNarr").value || "").trim() || "Transfer";
      const from = GP.acct(fromId);
      if (!from) return GP.toast("Select a source account.", "err");
      if (!(amount > 0)) return GP.toast("Enter an amount greater than zero.", "err");

      if (transferMode === "internal") {
        const num = ($("#iAcct").value || "").trim();
        const to = GP.accountByNumber(num);
        if (!to) return GP.toast("No Global Pilgrim account with that number.", "err");
        if (to.id === fromId) return GP.toast("Source and destination are the same account.", "err");
        const minor = GP.toMinor(amount, from.currency);
        const fee = GP.feeFor(minor, from.currency);
        if (GP.balance(fromId) < minor + fee) return GP.toast("Insufficient balance including fee.", "err");
        const toUser = GP.state.users.find(u => u.id === to.userId);
        GP.confirm("Confirm transfer", `${fmt(minor, from.currency)} to ${toUser ? toUser.name : to.number} (${to.number}). Fee ${fmt(fee, from.currency)}.`, () => {
          try {
            const t = GP.internalTransfer(fromId, to.id, minor, narr);
            GP.toast("Transfer posted. " + t.serial, "ok");
            route("history");
          } catch (err) { GP.toast(err.message, "err"); }
        });
        return;
      }

      if (!selectedBank) return GP.toast("Select a receiving bank.", "err");
      const num = ($("#tAcct").value || "").trim();
      if (!/^\d{10}$/.test(num)) return GP.toast("Enter a valid 10-digit account number.", "err");
      const manual = $("#manualName");
      const name = manual ? manual.value.trim() : "";
      if (!name) return GP.toast("Enter the beneficiary name.", "err");
      const minor = GP.toMinor(amount, from.currency);
      const fee = GP.feeFor(minor, from.currency);
      if (GP.balance(fromId) < minor + fee) return GP.toast("Insufficient balance including fee.", "err");

      GP.confirm("Submit payment instruction",
        `${fmt(minor, from.currency)} to ${name} · ${selectedBank.name} · ${num}. Fee ${fmt(fee, from.currency)}. This will be held pending owner approval and will not settle automatically.`,
        () => {
          try {
            const t = GP.externalTransfer(fromId, {
              bankName: selectedBank.name,
              bankCode: selectedBank.code,
              beneficiaryName: name,
              beneficiaryAccount: num,
              amount: minor,
              narration: narr,
              verified: false
            });
            t.userId = user.id; GP.save();
            GP.toast("Instruction submitted — awaiting owner approval. " + t.serial, "ok");
            route("history");
          } catch (err) { GP.toast(err.message, "err"); }
        });
    };
  }

  /* ============================================================
     VIEW: BILLS
     ============================================================ */
  function viewBills() {
    return `
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>Airtime &amp; data</h3></div>
          <div class="field">
            <label>Network</label>
            <select id="bNet">${GP_TELECOMS.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}</select>
          </div>
          <div class="field">
            <label>Phone number</label>
            <input id="bPhone" inputmode="numeric" maxlength="11" placeholder="0803 000 0000">
          </div>
          <div class="field">
            <label>Amount</label>
            <input id="bAmt" inputmode="decimal" placeholder="0.00">
          </div>
          <div class="tabs" id="bType">
            <button class="tab active" data-t="airtime">Airtime</button>
            <button class="tab" data-t="data">Data bundle</button>
          </div>
          <button class="btn btn-gold btn-block mt8" id="bBuy">Purchase</button>
          <div class="hint mt8">Airtime and data are delivered by licensed aggregators. Until an aggregator credential is installed, purchases are recorded as pending instructions and no value is transferred.</div>
        </div>

        <div>
          <div class="card">
            <div class="card-h"><h3>Bills &amp; utilities</h3></div>
            ${Object.keys(GP_BILLERS).map(k => `
              <div class="kv"><span>${esc(k.replace(/_/g, " "))}</span><b class="muted fs10">${GP_BILLERS[k].length} billers</b></div>
            `).join("")}
            <div class="notice notice-amber mt8" style="font-size:11px">Biller catalogues are loaded but no biller API is connected. Selecting a biller will create a pending instruction, not a payment.</div>
          </div>
          <div class="card">
            <div class="card-h"><h3>Recent bill instructions</h3></div>
            ${(() => {
              const list = GP.state.transactions.filter(t => t.type === "bill" && t.userId === user.id).slice(0, 6);
              return list.length ? list.map(t => `<div class="audit-row"><div class="flex-b"><b>${esc(t.narration)}</b><span class="mono">${fmt(t.amount, t.currency)}</span></div><div class="fs10 muted">${GP.dt(t.ts)} · ${esc(t.serial)}</div></div>`).join("") : `<div class="fs10 muted">No bill instructions yet.</div>`;
            })()}
          </div>
        </div>
      </div>
    `;
  }

  function wireBills() {
    let type = "airtime";
    $$("#bType .tab").forEach(b => b.onclick = () => {
      type = b.getAttribute("data-t");
      $$("#bType .tab").forEach(x => x.classList.toggle("active", x === b));
    });
    $("#bBuy").onclick = () => {
      const net = GP_TELECOMS.find(t => t.id === $("#bNet").value);
      const phone = ($("#bPhone").value || "").trim();
      const amt = parseFloat($("#bAmt").value || "0");
      if (!/^0\d{10}$/.test(phone)) return GP.toast("Enter a valid 11-digit Nigerian number.", "err");
      if (!(amt > 0)) return GP.toast("Enter an amount.", "err");
      const from = primary();
      if (!from) return GP.toast("No account available.", "err");
      const minor = GP.toMinor(amt, from.currency);
      if (GP.balance(from.id) < minor) return GP.toast("Insufficient balance.", "err");
      const t = GP.recordTxn({
        type: "bill",
        channel: net.name + " " + type,
        userId: user.id,
        senderName: user.name,
        senderAccount: from.number,
        senderBank: GP.state.settings.bankName,
        receivingBank: net.name,
        receivingBankCode: net.id.toUpperCase(),
        beneficiaryName: phone,
        beneficiaryAccount: phone,
        amount: minor,
        currency: from.currency,
        fee: 0,
        narration: net.name + " " + type + " — " + phone,
        status: "pending",
        providerRef: "AWAITING-AGGREGATOR",
        verification: "aggregator not connected"
      });
      GP.audit("BILL_INSTRUCTION", t.serial + " " + net.name + " " + type + " " + phone, user.email);
      GP.toast("Instruction recorded as pending — no aggregator is connected.", "warn");
      route("bills");
    };
  }

  /* ============================================================
     VIEW: CARDS
     ============================================================ */
  function viewCards() {
    const cards = (GP.state.cards || []).filter(c => c.userId === user.id);
    return `
      <div class="notice notice-amber mb8">Card issuing requires a certified Visa/Mastercard programme and an EMV key ceremony. This deployment has no card programme credential, so no card can be issued and no PIN or CVV is ever stored.</div>
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>Your cards</h3><button class="btn btn-ghost btn-sm" id="reqCard">Request card</button></div>
          ${cards.length ? cards.map(c => `
            <div class="acc-card purple">
              <div class="acc-top"><span class="acc-type">${esc(c.kind)}</span><span class="acc-cur">${esc(c.network)}</span></div>
              <div class="acc-bal mono">•••• •••• •••• ${esc(c.last4 || "----")}</div>
              <div class="acc-num">${esc(c.holder)}</div>
              <div class="acc-foot"><span>${esc(c.status)}</span>${badge(c.status)}</div>
            </div>`).join("") : emptyState("No cards issued", "Card requests are reviewed by the owner and can only be fulfilled once a card programme is certified.", "card")}
        </div>
        <div class="card">
          <div class="card-h"><h3>ATM &amp; card services</h3></div>
          <div class="kv"><span>Cash withdrawal</span><b>${badge("unavailable")}</b></div>
          <div class="kv"><span>Balance enquiry</span><b>${badge("unavailable")}</b></div>
          <div class="kv"><span>PIN change</span><b>${badge("unavailable")}</b></div>
          <div class="kv"><span>Mini statement</span><b>${badge("unavailable")}</b></div>
          <div class="kv"><span>EMV reader service</span><b>${badge("pending")} built</b></div>
          <div class="kv"><span>ATM switch</span><b>${badge("pending")} built</b></div>
          <div class="hint mt8">The ATM switch, reversal engine and settlement engine are implemented as modules. They stay dark until an acquiring bank and terminal estate are connected.</div>
        </div>
      </div>
    `;
  }

  function wireCards() {
    $("#reqCard").onclick = () => {
      GP.modal({
        title: "Request a card",
        body: `<div class="field"><label>Card type</label><select id="cKind"><option>Debit</option><option>Prepaid</option><option>Virtual</option></select></div>
               <div class="field"><label>Network</label><select id="cNet"><option>Visa</option><option>Mastercard</option></select></div>
               <div class="notice notice-blue" style="font-size:11px">Your request is logged for owner review. No card number, PIN or CVV is generated until a certified programme is live.</div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="cGo">Submit request</button>`
      });
      $("#cGo").onclick = () => {
        const kind = $("#cKind").value, net = $("#cNet").value;
        if (!GP.state.cards) GP.state.cards = [];
        GP.state.cards.push({ id: GP.uid("CARD"), userId: user.id, kind, network: net, holder: user.name, status: "requested", last4: null, ts: now() });
        GP.audit("CARD_REQUEST", kind + " " + net, user.email);
        GP.save(); GP.toast("Card request logged for owner review.", "ok");
        $(".modal-back").remove(); route("cards");
      };
    };
  }

  /* ============================================================
     VIEW: TRADING TERMINAL
     ============================================================ */
  let activeSym = "BTCUSDT";
  let activeTf = "1m";
  let chartTimer = null;

  function ensureTradingAccounts() {
    let accs = GP.accountsOf(user.id);
    let trade = accs.find(a => a.type === "Trading");
    if (!trade) trade = GP.openAccount(user.id, "NGN", "Trading");
    let profit = accs.find(a => a.type === "Profit");
    if (!profit) profit = GP.openAccount(user.id, "NGN", "Profit");
    return { trade, profit };
  }
  function ensureControl(id, label, type) {
    if (!GP.state.accounts.find(a => a.id === id)) {
      GP.state.accounts.push({ id, userId: null, number: id, currency: "NGN", type, label, status: "active", internal: true, control: true });
      GP.save();
    }
  }

  function viewTrading() {
    const { trade, profit } = ensureTradingAccounts();
    const tb = GP.balance(trade.id), pb = GP.balance(profit.id);
    const positions = GP.state.trading.positions.filter(p => p.userId === user.id && p.status === "open");
    return `
      <div class="g3">
        <div class="stat"><div class="stat-k">Trading balance</div><div class="stat-v">${fmt(tb, "NGN")}</div><div class="stat-s">Margin available for positions</div></div>
        <div class="stat"><div class="stat-k">Profit balance</div><div class="stat-v gold">${fmt(pb, "NGN")}</div><div class="stat-s">Withdrawable to your main account</div></div>
        <div class="stat"><div class="stat-k">Open positions</div><div class="stat-v">${positions.length}</div><div class="stat-s">${GP.state.settings.tradingEnabled ? "Trading enabled" : "Trading disabled by owner"}</div></div>
      </div>

      <div class="trade-layout mt8">
        <div class="card" style="padding:0">
          <div class="chart-head">
            <div class="pair-sel">
              <select id="symSel">${GP_INSTRUMENTS.map(i => `<option value="${i.sym}" ${i.sym === activeSym ? "selected" : ""}>${i.label}</option>`).join("")}</select>
            </div>
            <div class="price-head">
              <div class="price-big" id="lastPrice">—</div>
              <div class="price-chg" id="priceChg">—</div>
            </div>
            <div class="tb-spacer"></div>
            <div class="tf-group">${["1m", "5m", "15m", "1h", "4h", "1d"].map(t => `<button class="tf ${t === activeTf ? "active" : ""}" data-tf="${t}">${t}</button>`).join("")}</div>
          </div>
          <div class="ohlc" id="ohlc"></div>
          <div class="chart-box"><canvas id="chart"></canvas></div>
        </div>

        <div class="trade-col">
          <div class="card">
            <div class="card-h"><h3>Place order</h3></div>
            <div class="tabs" id="oSide">
              <button class="tab active" data-side="buy">Buy / Long</button>
              <button class="tab" data-side="sell">Sell / Short</button>
            </div>
            <div class="field"><label>Order type</label><select id="oType"><option value="market">Market</option><option value="limit">Limit</option></select></div>
            <div class="field"><label>Quantity (<span id="baseCur">BTC</span>)</label><input id="oQty" inputmode="decimal" placeholder="0.001"></div>
            <div class="field"><label>Limit price (USDT)</label><input id="oPrice" inputmode="decimal" placeholder="Market price"></div>
            <div class="lev-row"><span class="fs10 muted">Leverage</span><div class="lev" id="levBox">${[1,2,5,10,20].map(l => `<button class="tf ${l === 1 ? "active" : ""}" data-lev="${l}">${l}×</button>`).join("")}</div></div>
            <div class="field"><label>Margin (₦)</label><input id="oMargin" inputmode="decimal" placeholder="0.00"></div>
            <div class="fs10 muted mb8" id="orderEst">—</div>
            <button class="btn btn-green btn-block" id="placeBtn">Place order</button>
            <div class="hint mt8">Orders execute against the live order book. Profit is credited only after a position is closed and reconciled. Trading can produce losses; profit is never guaranteed.</div>
          </div>

          <div class="card">
            <div class="card-h"><h3>Managed robot</h3>${badge(GP.state.settings.robotEnabled ? "live" : "idle")}</div>
            <div class="robot-card">
              <div class="robot-head"><b>Pilgrim Human-Sense Robot</b><span class="fs10 muted">Owner-operated</span></div>
              <div class="fs10 muted mt8">The robot is operated from the owner console. It watches the market continuously and trades the house book. Customer balances are never used by the robot, and robot profit is not credited to customer accounts.</div>
              <div class="kv mt8"><span>Cycle</span><b>6 seconds</b></div>
              <div class="kv"><span>Mode</span><b>Human-supervised</b></div>
              <div class="kv"><span>State</span><b>${GP.state.settings.robotEnabled ? "Running" : "Stopped"}</b></div>
            </div>
          </div>
        </div>
      </div>

      <div class="g2 mt8">
        <div class="card">
          <div class="card-h"><h3>Open positions</h3></div>
          ${positions.length ? positions.map(p => positionRow(p)).join("") : emptyState("No open positions", "Your filled positions appear here with live mark-to-market P&L.", "chart")}
        </div>
        <div class="card">
          <div class="card-h"><h3>Order book</h3><span class="fs10 muted" id="obPair">${activeSym}</span></div>
          <div class="ob" id="ob"><div class="fs10 muted">Loading depth…</div></div>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Move profit to main balance</h3></div>
        <div class="flex" style="gap:10px;flex-wrap:wrap">
          <input id="pAmt" class="w100" style="max-width:220px" inputmode="decimal" placeholder="Amount ₦">
          <button class="btn btn-gold" id="pMove">Transfer profit</button>
          <span class="fs10 muted">Profit balance is a real ledger account. Moving it posts a balanced internal transfer.</span>
        </div>
      </div>
    `;
  }

  function positionRow(p) {
    const px = GP.market.prices[p.symbol] ? GP.market.prices[p.symbol].last : p.entry;
    const dir = p.side === "buy" ? 1 : -1;
    const pnlUsd = (px - p.entry) * p.qty * dir;
    const rate = GP.market.rate("NGN") || 1;
    const pnlNgn = Math.round(pnlUsd * rate * 100);
    return `<div class="pos-row">
      <div><b>${esc(p.symbol)}</b> <span class="badge badge-${p.side === "buy" ? "green" : "red"}">${p.side.toUpperCase()}</span><div class="fs10 muted">${p.qty} @ ${p.entry} · ${p.leverage}×</div></div>
      <div class="right"><div class="mono ${pnlNgn >= 0 ? "up" : "down"}">${pnlNgn >= 0 ? "+" : ""}${fmt(pnlNgn, "NGN")}</div><div class="fs10 muted">mark ${px}</div></div>
      <button class="btn btn-ghost btn-sm" data-close-pos="${esc(p.id)}">Close</button>
    </div>`;
  }

  function wireTrading() {
    ensureControl("GL-TRADING-PNL", "Trading P&L clearing", "Control");
    const symSel = $("#symSel");
    symSel.onchange = () => { activeSym = symSel.value; const inst = GP_INSTRUMENTS.find(i => i.sym === activeSym); $("#baseCur").textContent = inst.base; loadChart(); loadDepth(); paintPrice(); };
    $$(".tf[data-tf]").forEach(b => b.onclick = () => { activeTf = b.getAttribute("data-tf"); $$(".tf[data-tf]").forEach(x => x.classList.toggle("active", x === b)); loadChart(); });
    let lev = 1;
    $$(".lev .tf").forEach(b => b.onclick = () => { lev = parseInt(b.getAttribute("data-lev"), 10); $$(".lev .tf").forEach(x => x.classList.toggle("active", x === b)); estimate(); });
    let side = "buy";
    $$("#oSide .tab").forEach(b => b.onclick = () => { side = b.getAttribute("data-side"); $$("#oSide .tab").forEach(x => x.classList.toggle("active", x === b)); });

    const est = () => {
      const qty = parseFloat($("#oQty").value || "0");
      const margin = parseFloat($("#oMargin").value || "0");
      const px = GP.market.prices[activeSym] ? GP.market.prices[activeSym].last : 0;
      if (!qty || !px) { $("#orderEst").textContent = "—"; return; }
      const notional = qty * px;
      $("#orderEst").innerHTML = `Notional ≈ $${notional.toFixed(2)} · Margin used ${fmt(GP.toMinor(margin), "NGN")} · ${lev}× leverage`;
    };
    $("#oQty").oninput = est; $("#oMargin").oninput = est;

    $("#placeBtn").onclick = () => {
      if (!GP.state.settings.tradingEnabled) return GP.toast("Trading is disabled by the owner.", "err");
      const { trade } = ensureTradingAccounts();
      const qty = parseFloat($("#oQty").value || "0");
      const marginNgn = GP.toMinor(parseFloat($("#oMargin").value || "0"));
      const px = GP.market.prices[activeSym] ? GP.market.prices[activeSym].last : null;
      if (!px) return GP.toast("No live price for this instrument.", "err");
      if (!(qty > 0)) return GP.toast("Enter a quantity.", "err");
      if (!(marginNgn > 0)) return GP.toast("Enter margin.", "err");
      if (GP.balance(trade.id) < marginNgn) return GP.toast("Insufficient trading balance — move funds from your main account first.", "err");

      GP.post("Margin hold — " + activeSym + " " + side, [
        { account: trade.id, dr: marginNgn, currency: "NGN" },
        { account: "GL-TRADING-PNL", cr: marginNgn, currency: "NGN" }
      ], { type: "margin_hold" });

      GP.state.trading.positions.push({
        id: GP.uid("POS"), userId: user.id, symbol: activeSym, side, qty,
        entry: px, margin: marginNgn, leverage: lev, status: "open", ts: now()
      });
      GP.audit("TRADE_OPEN", activeSym + " " + side + " " + qty + " @ " + px, user.email);
      GP.save();
      GP.toast("Position opened at " + px, "ok");
      route("trading");
    };

    $$("[data-close-pos]").forEach(b => b.onclick = () => {
      const p = GP.state.trading.positions.find(x => x.id === b.getAttribute("data-close-pos"));
      if (!p) return;
      closePosition(p);
    });

    $("#pMove").onclick = () => {
      const { trade, profit } = ensureTradingAccounts();
      const amt = GP.toMinor(parseFloat($("#pAmt").value || "0"));
      if (!(amt > 0)) return GP.toast("Enter an amount.", "err");
      if (GP.balance(profit.id) < amt) return GP.toast("Profit balance is lower than that amount.", "err");
      try {
        GP.internalTransfer(profit.id, trade.id, amt, "Profit transfer to trading balance");
        GP.toast("Profit moved.", "ok");
        route("trading");
      } catch (e) { GP.toast(e.message, "err"); }
    };

    loadChart(); loadDepth(); paintPrice();
    if (chartTimer) clearInterval(chartTimer);
    chartTimer = setInterval(() => { if (location.hash.indexOf("trading") > -1) { paintPrice(); loadDepth(); } }, 5000);
  }

  function closePosition(p) {
    const px = GP.market.prices[p.symbol] ? GP.market.prices[p.symbol].last : p.entry;
    const dir = p.side === "buy" ? 1 : -1;
    const pnlUsd = (px - p.entry) * p.qty * dir;
    const rate = GP.market.rate("NGN") || 1;
    const pnlNgn = Math.round(pnlUsd * rate * 100);
    const { trade, profit } = ensureTradingAccounts();
    const fee = pnlNgn > 0 ? Math.round(pnlNgn * (GP.state.settings.commissionPct / 100)) : 0;
    const net = pnlNgn - fee;

    GP.confirm("Close position",
      `Close ${p.symbol} ${p.side.toUpperCase()} ${p.qty} at ${px}. Realised P&L ${fmt(pnlNgn, "NGN")}. Commission ${fmt(fee, "NGN")}. Net to profit balance ${fmt(net, "NGN")}.`,
      () => {
        // return margin
        GP.post("Margin release — " + p.symbol, [
          { account: "GL-TRADING-PNL", dr: p.margin, currency: "NGN" },
          { account: trade.id, cr: p.margin, currency: "NGN" }
        ], { type: "margin_release" });
        if (net > 0) {
          GP.post("Realised profit — " + p.symbol, [
            { account: "GL-TRADING-PNL", dr: net + fee, currency: "NGN" },
            { account: profit.id, cr: net, currency: "NGN" },
            { account: "GL-FEE-INCOME", cr: fee, currency: "NGN" }
          ], { type: "trade_profit" });
        } else if (net < 0) {
          const loss = Math.min(Math.abs(net), p.margin);
          GP.post("Realised loss — " + p.symbol, [
            { account: trade.id, dr: loss, currency: "NGN" },
            { account: "GL-TRADING-PNL", cr: loss, currency: "NGN" }
          ], { type: "trade_loss" });
        }
        p.status = "closed"; p.exit = px; p.pnl = net; p.closedAt = now();
        GP.state.trading.history.unshift({ id: p.id, userId: user.id, symbol: p.symbol, side: p.side, qty: p.qty, entry: p.entry, exit: px, pnl: net, ts: now() });
        GP.audit("TRADE_CLOSE", p.symbol + " " + p.side + " pnl " + net, user.email);
        GP.save();
        GP.toast("Position closed. Net P&L " + fmt(net, "NGN"), net >= 0 ? "ok" : "warn");
        route("trading");
      }, net < 0);
  }

  function paintPrice() {
    const p = GP.market.prices[activeSym];
    if (!p) { $("#lastPrice").textContent = "—"; $("#priceChg").textContent = "feed unavailable"; return; }
    $("#lastPrice").textContent = p.last;
    const up = p.chg >= 0;
    $("#priceChg").className = "price-chg " + (up ? "up" : "down");
    $("#priceChg").textContent = (up ? "+" : "") + p.chg.toFixed(2) + "%";
    const o = $("#ohlc");
    if (o) o.innerHTML = `<span>O <b>${p.open || "—"}</b></span><span>H <b>${p.high || "—"}</b></span><span>L <b>${p.low || "—"}</b></span><span>C <b>${p.last}</b></span><span>Vol <b>${p.vol == null ? "—" : p.vol}</b></span>`;
  }

  async function loadDepth() {
    const box = $("#ob");
    if (!box) return;
    try {
      const d = await GP.market.depth(activeSym, 12);
      const asks = (d.asks || []).slice(0, 8).reverse();
      const bids = (d.bids || []).slice(0, 8);
      box.innerHTML = `
        <div class="ob-h"><span>Price (USDT)</span><span>Size</span></div>
        ${asks.map(a => `<div class="ob-row ask"><span class="mono">${(+a[0]).toFixed(2)}</span><span class="mono">${(+a[1]).toFixed(4)}</span></div>`).join("")}
        <div class="ob-mid">${GP.market.prices[activeSym] ? GP.market.prices[activeSym].last : "—"}</div>
        ${bids.map(a => `<div class="ob-row bid"><span class="mono">${(+a[0]).toFixed(2)}</span><span class="mono">${(+a[1]).toFixed(4)}</span></div>`).join("")}`;
    } catch (e) {
      box.innerHTML = `<div class="fs10 muted">Order book unavailable — no live market connection.</div>`;
    }
  }

  async function loadChart() {
    const cv = $("#chart");
    if (!cv) return;
    try {
      const data = await GP.market.candles(activeSym, activeTf, 120);
      drawCandles(cv, data);
    } catch (e) {
      const ctx = cv.getContext("2d");
      cv.width = cv.clientWidth; cv.height = cv.clientHeight;
      ctx.fillStyle = "#7d8ba3"; ctx.font = "12px Manrope";
      ctx.fillText("Chart unavailable — live market feed not connected.", 20, 30);
    }
  }

  function drawCandles(cv, data) {
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth, h = cv.clientHeight || 340;
    cv.width = w * dpr; cv.height = h * dpr;
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!data || !data.length) return;
    const pad = { l: 8, r: 62, t: 10, b: 22 };
    const highs = data.map(d => d.high), lows = data.map(d => d.low);
    const max = Math.max.apply(null, highs), min = Math.min.apply(null, lows);
    const range = max - min || 1;
    const cw = (w - pad.l - pad.r) / data.length;
    const y = v => pad.t + (max - v) / range * (h - pad.t - pad.b);

    ctx.strokeStyle = "rgba(26,38,56,.9)"; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const yy = pad.t + i * (h - pad.t - pad.b) / 4;
      ctx.beginPath(); ctx.moveTo(pad.l, yy); ctx.lineTo(w - pad.r, yy); ctx.stroke();
      ctx.fillStyle = "#5a677d"; ctx.font = "10px JetBrains Mono";
      ctx.fillText((max - i * range / 4).toFixed(2), w - pad.r + 6, yy + 3);
    }
    data.forEach((d, i) => {
      const x = pad.l + i * cw + cw / 2;
      const up = d.close >= d.open;
      ctx.strokeStyle = up ? "#17c98a" : "#ef4a55";
      ctx.fillStyle = up ? "#17c98a" : "#ef4a55";
      ctx.beginPath(); ctx.moveTo(x, y(d.high)); ctx.lineTo(x, y(d.low)); ctx.stroke();
      const bw = Math.max(1, cw * 0.62);
      const yo = y(d.open), yc = y(d.close);
      ctx.fillRect(x - bw / 2, Math.min(yo, yc), bw, Math.max(1, Math.abs(yc - yo)));
    });
    const last = data[data.length - 1];
    ctx.fillStyle = "#e8bd5c"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(last.close.toFixed(2), w - pad.r + 6, y(last.close) + 3);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(232,189,92,.5)";
    ctx.beginPath(); ctx.moveTo(pad.l, y(last.close)); ctx.lineTo(w - pad.r, y(last.close)); ctx.stroke();
    ctx.setLineDash([]);
  }

  /* ============================================================
     VIEW: MINING
     ============================================================ */
  function pgcAddress(userId) {
    if (!GP.state.mining.wallets[userId]) {
      GP.state.mining.wallets[userId] = "pgc1" + GP_SHA256(userId + "|pgc|" + (GP.state.createdAt || 0)).slice(0, 38);
      GP.save();
    }
    return GP.state.mining.wallets[userId];
  }

  function viewMining() {
    const addr = pgcAddress(user.id);
    const enabled = GP.state.settings.miningEnabled;
    const rewards = GP.state.mining.rewards.filter(r => r.userId === user.id);
    const total = rewards.reduce((s, r) => s + r.amount, 0);
    return `
      <div class="mine-hero">
        <div class="hash-ring"><div><b>${enabled ? "ON" : "OFF"}</b><span>engine</span></div></div>
        <div style="flex:1">
          <div class="fs10 muted">PILGRIM COIN · PGC</div>
          <h2 style="margin:4px 0 8px">Mining engine ${enabled ? "operational" : "not activated"}</h2>
          <div class="fs10 muted" style="max-width:640px">${enabled
            ? "The PGC chain module is producing blocks and distributing rewards to registered wallets."
            : "The owner has not activated the mining engine. No hash rate is being consumed, no blocks are being produced and no reward is being credited. Nothing on this page is simulated."}</div>
          <div class="mono fs10 mt8" style="word-break:break-all;color:var(--gold)">${esc(addr)}</div>
        </div>
      </div>

      <div class="g3 mt8">
        <div class="stat"><div class="stat-k">PGC wallet balance</div><div class="stat-v">${total.toFixed(8)} <span class="fs10 muted">PGC</span></div><div class="stat-s">Confirmed rewards only</div></div>
        <div class="stat"><div class="stat-k">Blocks produced</div><div class="stat-v">${GP.state.mining.blocks.length}</div><div class="stat-s">Chain height</div></div>
        <div class="stat"><div class="stat-k">Network</div><div class="stat-v">${enabled ? "Active" : "Idle"}</div><div class="stat-s">PGC mainnet · chain id 7777</div></div>
      </div>

      <div class="g2 mt8">
        <div class="card">
          <div class="card-h"><h3>Wallet</h3><button class="btn btn-ghost btn-sm" data-copy="${esc(addr)}">Copy address</button></div>
          <div class="kv"><span>Address</span><b class="mono fs10">${esc(addr)}</b></div>
          <div class="kv"><span>Currency</span><b>PGC</b></div>
          <div class="kv"><span>Decimals</span><b>8</b></div>
          <div class="kv"><span>Chain</span><b>Pilgrim Coin · 7777</b></div>
          <div class="kv"><span>Status</span><b>${enabled ? badge("live") : badge("idle")}</b></div>
          <div class="notice notice-blue mt8" style="font-size:11px">PGC is a distinct asset. It is not BTC, ETH, LTC or USDT and is never presented as one. Exchange and withdrawal become available when the owner activates the engine and a liquidity venue is connected.</div>
        </div>
        <div class="card">
          <div class="card-h"><h3>Reward history</h3></div>
          ${rewards.length ? rewards.slice(0, 12).map(r => `<div class="audit-row"><div class="flex-b"><b>${r.amount.toFixed(8)} PGC</b><span class="fs10 muted">${GP.dt(r.ts)}</span></div><div class="fs10 muted mono">block ${esc(r.block)} · ${esc(r.hash)}</div></div>`).join("") : emptyState("No rewards yet", "Rewards appear only when the engine is running and a block reward is confirmed.", "cpu")}
        </div>
      </div>
    `;
  }

  function wireMining() {
    $$("[data-copy]").forEach(b => b.onclick = () => GP.copy(b.getAttribute("data-copy")));
  }

  /* ============================================================
     VIEW: WALLET
     ============================================================ */
  function viewWallet() {
    const accs = myAccounts();
    return `
      <div class="card">
        <div class="card-h"><h3>Multi-currency balances</h3><span class="badge badge-gold">${accs.length} accounts</span></div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Currency</th><th>Account</th><th class="right">Balance</th><th class="right">≈ NGN</th></tr></thead>
          <tbody>${accs.map(a => {
            const b = GP.balance(a.id);
            const ngn = a.currency === "NGN" ? b : GP.market.convert(b, a.currency, "NGN");
            return `<tr><td><b>${esc(a.currency)}</b> <span class="fs10 muted">${esc(GP.sym(a.currency))}</span></td>
              <td class="mono">${esc(a.number)}</td>
              <td class="right mono">${fmt(b, a.currency)}</td>
              <td class="right mono muted">${ngn == null ? "—" : fmt(ngn, "NGN")}</td></tr>`;
          }).join("")}</tbody>
        </table></div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Digital asset wallets</h3><span class="fs10 muted">Custody provider: not connected</span></div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Asset</th><th>Network</th><th>Address</th><th>Status</th></tr></thead>
          <tbody>${GP_CRYPTO.map(c => `
            <tr><td><b>${esc(c.code)}</b><div class="fs10 muted">${esc(c.name)}</div></td>
              <td>${esc(c.network || c.code)}</td>
              <td class="mono fs10">${c.native ? esc(pgcAddress(user.id)) : `<span class="muted">Not provisioned</span>`}</td>
              <td>${c.native ? badge(GP.state.settings.miningEnabled ? "live" : "idle") : badge("unavailable")}</td></tr>`).join("")}</tbody>
        </table></div>
        <div class="notice notice-amber mt8" style="font-size:11px">Only PGC addresses are generated by this platform because PGC is our own chain. BTC, ETH, LTC and other network addresses require a connected custody or RPC provider; the platform will not invent addresses it does not control.</div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Currency directory</h3><span class="fs10 muted">${GP_CURRENCIES.length} ISO 4217 entries</span></div>
        <div class="search-box mb8">${GP.icon("search", 15)}<input id="curSearch" placeholder="Search currency name or code"></div>
        <div class="tbl-wrap" style="max-height:340px;overflow:auto"><table id="curTable">
          <thead><tr><th>Code</th><th>Currency</th><th>Symbol</th><th class="right">USD rate</th></tr></thead>
          <tbody>${GP_CURRENCIES.map(c => `<tr data-cur="${esc((c.code + " " + c.name).toLowerCase())}">
            <td class="mono">${esc(c.code)}</td><td>${esc(c.name)}</td><td>${esc(c.symbol)}</td>
            <td class="right mono">${GP.market.rate(c.code) ? (1 / GP.market.rate(c.code)).toFixed(4) : "—"}</td></tr>`).join("")}</tbody>
        </table></div>
      </div>
    `;
  }

  function wireWallet() {
    const s = $("#curSearch");
    if (s) s.oninput = () => {
      const q = s.value.toLowerCase();
      $$("#curTable tbody tr").forEach(tr => tr.style.display = tr.getAttribute("data-cur").includes(q) ? "" : "none");
    };
  }

  /* ============================================================
     VIEW: HISTORY
     ============================================================ */
  function viewHistory() {
    const accs = myAccounts();
    const list = GP.state.transactions.filter(t => t.userId === user.id || accs.some(a => a.number === t.senderAccount || a.number === t.beneficiaryAccount));
    return `
      <div class="card">
        <div class="card-h"><h3>All transactions</h3><button class="btn btn-ghost btn-sm" id="expTxn">Export CSV</button></div>
        <div class="search-box mb8">${GP.icon("search", 15)}<input id="txSearch" placeholder="Search by serial, name, account or narration"></div>
        <div id="txList">${list.length ? txnTable(list) : emptyState("No transactions", "Nothing has been posted to your accounts yet.", "activity")}</div>
      </div>
    `;
  }

  function wireHistory() {
    const s = $("#txSearch");
    if (s) s.oninput = () => {
      const q = s.value.toLowerCase();
      $$("#txList tbody tr").forEach(tr => tr.style.display = tr.textContent.toLowerCase().includes(q) ? "" : "none");
    };
    $("#expTxn").onclick = () => {
      const accs = myAccounts();
      const list = GP.state.transactions.filter(t => t.userId === user.id || accs.some(a => a.number === t.senderAccount));
      const rows = [["Serial", "Date", "Time", "Type", "Sender", "Sender account", "Beneficiary", "Beneficiary account", "Bank", "Amount", "Currency", "Fee", "Status", "Provider ref", "Signature"]];
      list.forEach(t => rows.push([t.serial, GP.date(t.ts), GP.time(t.ts), t.type, t.senderName, t.senderAccount, t.beneficiaryName, t.beneficiaryAccount, t.receivingBank, GP.money(t.amount), t.currency, GP.money(t.fee || 0), t.status, t.providerRef, t.signature]));
      GP.download("global-pilgrim-transactions.csv", GP.csv(rows), "text/csv");
    };
  }

  /* ============================================================
     VIEW: STATEMENTS
     ============================================================ */
  function viewStatements() {
    const accs = myAccounts();
    return `
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>Download statement</h3></div>
          <div class="field"><label>Account</label><select id="stAcc">${accs.map(a => `<option value="${esc(a.id)}">${esc(a.number)} · ${esc(a.type)} · ${esc(a.currency)}</option>`).join("")}</select></div>
          <div class="field"><label>From</label><input type="date" id="stFrom"></div>
          <div class="field"><label>To</label><input type="date" id="stTo"></div>
          <button class="btn btn-gold btn-block" id="stGo">${GP.icon("download", 15)} Generate statement</button>
          <div class="hint mt8">Statements are generated from posted journal lines, not from a summary table, so they reconcile to the trial balance.</div>
        </div>
        <div class="card">
          <div class="card-h"><h3>Ledger integrity</h3></div>
          ${(() => {
            const chk = GP.ledgerIntegrity();
            return `<div class="kv"><span>Journal entries</span><b>${GP.state.ledger.length}</b></div>
              <div class="kv"><span>Debits = credits</span><b>${chk.ok ? badge("verified") : badge("failed")}</b></div>
              <div class="kv"><span>Imbalance</span><b class="mono">${chk.imbalance}</b></div>
              <div class="kv"><span>Audit chain</span><b>${GP.verifyAudit().ok ? badge("verified") : badge("failed")}</b></div>`;
          })()}
          <div class="notice notice-blue mt8" style="font-size:11px">Every statement line maps to a journal entry with equal debits and credits in the same currency.</div>
        </div>
      </div>
    `;
  }

  function wireStatements() {
    $("#stGo").onclick = () => {
      const acc = GP.acct($("#stAcc").value);
      if (!acc) return GP.toast("No account selected.", "err");
      const from = $("#stFrom").value ? new Date($("#stFrom").value).getTime() : 0;
      const to = $("#stTo").value ? new Date($("#stTo").value).getTime() + 86399999 : Date.now();
      const rows = [["Date", "Time", "Memo", "Debit", "Credit", "Currency", "Entry hash"]];
      GP.state.ledger.forEach(e => {
        if (e.ts < from || e.ts > to) return;
        e.lines.forEach(l => {
          if (l.account !== acc.id) return;
          rows.push([GP.date(e.ts), GP.time(e.ts), e.memo, l.dr ? GP.money(l.dr) : "", l.cr ? GP.money(l.cr) : "", l.currency, e.hash.slice(0, 16)]);
        });
      });
      if (rows.length === 1) return GP.toast("No ledger activity in that period.", "warn");
      GP.download("statement-" + acc.number + ".csv", GP.csv(rows), "text/csv");
    };
  }

  /* ============================================================
     VIEW: SECURITY
     ============================================================ */
  function viewSecurity() {
    const mine = GP.state.audit.filter(a => a.actor === user.email).slice(-25).reverse();
    const chk = GP.verifyAudit();
    return `
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>Change password</h3></div>
          <div class="field"><label>Current password</label><input type="password" id="pwOld"></div>
          <div class="field"><label>New password</label><input type="password" id="pwNew" placeholder="Minimum 10 characters"></div>
          <div class="field"><label>Confirm new password</label><input type="password" id="pwNew2"></div>
          <button class="btn btn-gold btn-block" id="pwGo">Update password</button>
          <div class="hint mt8">Passwords are stored as PBKDF2-SHA256 with 120,000 iterations and a per-user salt. The plaintext is never written to storage.</div>
        </div>
        <div class="card">
          <div class="card-h"><h3>Session &amp; account</h3></div>
          <div class="kv"><span>Signed in as</span><b>${esc(user.email)}</b></div>
          <div class="kv"><span>Role</span><b>${esc(user.role)}</b></div>
          <div class="kv"><span>Account status</span><b>${badge(user.status)}</b></div>
          <div class="kv"><span>Created</span><b>${GP.date(user.createdAt)}</b></div>
          <div class="kv"><span>Audit chain</span><b>${chk.ok ? badge("verified") : badge("failed")}</b></div>
          <div class="kv"><span>Entries verified</span><b>${chk.count}</b></div>
          <button class="btn btn-ghost btn-block mt8" id="signOutAll">Sign out of this device</button>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Your security activity</h3></div>
        ${mine.length ? mine.map(a => `<div class="audit-row">
          <div class="flex-b"><b>${esc(a.action.replace(/_/g, " "))}</b><span class="fs10 muted">${GP.dt(a.ts)}</span></div>
          <div class="fs10 muted">${esc(a.detail)}</div>
          <div class="fs10 mono muted">#${a.seq} · ${esc(a.hash.slice(0, 24))}…</div>
        </div>`).join("") : `<div class="fs10 muted">No activity recorded yet.</div>`}
      </div>
    `;
  }

  function wireSecurity() {
    $("#pwGo").onclick = async () => {
      const oldP = $("#pwOld").value, n1 = $("#pwNew").value, n2 = $("#pwNew2").value;
      if (n1.length < 10) return GP.toast("New password must be at least 10 characters.", "err");
      if (n1 !== n2) return GP.toast("New passwords do not match.", "err");
      const test = await GP.hashPassword(oldP, user.salt);
      if (test !== user.passwordHash) return GP.toast("Current password is incorrect.", "err");
      user.salt = GP.uid("S");
      user.passwordHash = await GP.hashPassword(n1, user.salt);
      user.mustChange = false;
      GP.audit("PASSWORD_CHANGE", "Password updated", user.email);
      GP.save();
      GP.toast("Password updated.", "ok");
      route("security");
    };
    $("#signOutAll").onclick = () => GP.logout();
  }

  /* ============================================================
     VIEW: SUPPORT
     ============================================================ */
  function viewSupport() {
    const cfg = GP_CONFIG;
    return `
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>Contact Global Pilgrim</h3></div>
          <div class="kv"><span>Email</span><b>${esc(cfg.ownerEmail)}</b></div>
          <div class="kv"><span>Phone</span><b>${esc(cfg.ownerPhone)}</b></div>
          <div class="kv"><span>Owner</span><b>${esc(cfg.owner)}</b></div>
          <div class="kv"><span>Head office</span><b>Abuja, Nigeria</b></div>
          <div class="kv"><span>Offices</span><b>${esc((cfg.offices || []).join(" · "))}</b></div>
          <div class="notice notice-blue mt8" style="font-size:11px">Support messages are stored in the platform record and are visible to the owner console.</div>
        </div>
        <div class="card">
          <div class="card-h"><h3>Send a message</h3></div>
          <div class="field"><label>Subject</label><input id="spSub" placeholder="What do you need help with?"></div>
          <div class="field"><label>Message</label><textarea id="spMsg" rows="6" placeholder="Describe the issue in detail"></textarea></div>
          <button class="btn btn-gold btn-block" id="spGo">Send to support</button>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Your messages</h3></div>
        ${GP.state.support.filter(s => s.userId === user.id).length
          ? GP.state.support.filter(s => s.userId === user.id).map(s => `<div class="audit-row">
              <div class="flex-b"><b>${esc(s.subject)}</b><span class="fs10 muted">${GP.dt(s.ts)}</span></div>
              <div class="fs10 muted">${esc(s.message)}</div>
              <div class="fs10 mt8">${badge(s.status)}</div>
            </div>`).join("")
          : `<div class="fs10 muted">No messages yet.</div>`}
      </div>
    `;
  }

  function wireSupport() {
    $("#spGo").onclick = () => {
      const subject = ($("#spSub").value || "").trim();
      const message = ($("#spMsg").value || "").trim();
      if (!subject || !message) return GP.toast("Subject and message are required.", "err");
      GP.state.support.push({ id: GP.uid("SUP"), userId: user.id, name: user.name, email: user.email, subject, message, status: "open", ts: now() });
      GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: null, title: "Support message from " + user.name, body: subject, ts: now() });
      GP.audit("SUPPORT_MESSAGE", subject, user.email);
      GP.save();
      GP.toast("Message sent to the owner console.", "ok");
      route("support");
    };
  }

  /* ============================================================
     VIEW: BENEFICIARIES
     ============================================================ */
  function viewBeneficiaries() {
    const mine = GP.state.beneficiaries.filter(b => b.userId === user.id);
    const derived = beneficiaries().filter(d => !mine.some(m => m.account === d.account));
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-h"><h3>Saved beneficiaries</h3><span class="badge badge-blue">${mine.length}</span></div>
          ${mine.length ? `<div class="tbl-wrap"><table>
            <thead><tr><th>Name</th><th>Bank</th><th>Account</th><th></th></tr></thead>
            <tbody>${mine.map(b => `<tr>
              <td><b>${esc(b.name)}</b>${b.nickname ? `<div class="fs10 muted">${esc(b.nickname)}</div>` : ""}</td>
              <td>${esc(b.bankName)}</td>
              <td class="mono">${esc(b.account)}</td>
              <td class="right nowrap">
                <a class="btn btn-ghost btn-sm" href="#/transfer?bank=${encodeURIComponent(b.bankCode || "")}&acct=${encodeURIComponent(b.account)}&name=${encodeURIComponent(b.name)}">Send</a>
                <button class="btn btn-ghost btn-sm" data-del-ben="${esc(b.id)}">Remove</button>
              </td>
            </tr>`).join("")}</tbody></table></div>` : emptyState("No saved beneficiaries", "Add a beneficiary once and reuse it for every transfer.", "users")}
        </div>

        <div class="card">
          <div class="card-h"><h3>Add a beneficiary</h3></div>
          <div class="field"><label>Beneficiary name</label><input id="bnName" placeholder="Exact account name"></div>
          <div class="field"><label>Bank</label>
            <select id="bnBank">${GP_BANKS.filter(b => GP_HIDDEN_BANK_CODES.indexOf(b.code) === -1).map(b => `<option value="${esc(b.code)}">${esc(b.name)}</option>`).join("")}</select>
          </div>
          <div class="field"><label>Account number</label><input id="bnAcct" maxlength="10" placeholder="10-digit account number"></div>
          <div class="field"><label>Nickname (optional)</label><input id="bnNick" placeholder="e.g. Rent, Supplier"></div>
          <button class="btn btn-gold btn-block" id="bnSave">Save beneficiary</button>
          <div class="fs10 muted mt8">Saving a beneficiary does not verify the account name. Name enquiry requires a live NIBSS credential and is currently unavailable.</div>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Used before</h3><span class="fs10 muted">Derived from your completed transfers</span></div>
        ${derived.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>Name</th><th>Bank</th><th>Account</th><th></th></tr></thead>
          <tbody>${derived.map(b => `<tr>
            <td>${esc(b.name)}</td><td>${esc(b.bankName)}</td><td class="mono">${esc(b.account)}</td>
            <td class="right"><a class="btn btn-ghost btn-sm" href="#/transfer?bank=${encodeURIComponent(b.bankCode || "")}&acct=${encodeURIComponent(b.account)}&name=${encodeURIComponent(b.name)}">Send</a></td>
          </tr>`).join("")}</tbody></table></div>` : `<div class="fs10 muted">No transfer history yet.</div>`}
      </div>`;
  }

  function wireBeneficiaries() {
    const save = $("#bnSave");
    if (save) save.onclick = () => {
      const name = $("#bnName").value.trim();
      const bankCode = $("#bnBank").value;
      const account = $("#bnAcct").value.trim();
      const nickname = $("#bnNick").value.trim();
      if (!name) return GP.toast("Enter the beneficiary name.", "err");
      if (!/^\d{10}$/.test(account)) return GP.toast("Account number must be exactly 10 digits.", "err");
      const bank = GP_BANKS.find(b => b.code === bankCode);
      GP.state.beneficiaries.push({
        id: GP.uid("BEN"), userId: user.id, name, account,
        bankCode, bankName: bank ? bank.name : "Unknown bank", nickname: nickname || null, ts: now()
      });
      GP.audit("BENEFICIARY_ADDED", `${name} ${account} ${bank ? bank.name : ""}`, user.email);
      GP.save(); GP.toast("Beneficiary saved.", "ok"); route("beneficiaries");
    };
    $$("[data-del-ben]").forEach(b => b.onclick = () => {
      const id = b.getAttribute("data-del-ben");
      GP.confirm("Remove beneficiary", "Remove this saved beneficiary?", () => {
        GP.state.beneficiaries = GP.state.beneficiaries.filter(x => x.id !== id);
        GP.audit("BENEFICIARY_REMOVED", id, user.email);
        GP.save(); GP.toast("Removed.", "warn"); route("beneficiaries");
      });
    });
  }

  /* ============================================================
     VIEW: FUNDING / DEPOSITS
     ============================================================ */
  function viewFunding() {
    const accs = myAccounts();
    const main = primary();
    const mine = GP.state.deposits.filter(d => d.userId === user.id);
    return `
      <div class="notice notice-blue mb8">A deposit is credited to your ledger only after the funds are actually received and confirmed. This page records your instruction; it never creates a balance.</div>

      <div class="grid-2">
        <div class="card">
          <div class="card-h"><h3>Bank transfer</h3><span class="badge badge-green">Open</span></div>
          <div class="kv"><span>Beneficiary</span><b>Global Pilgrim Bank Plc</b></div>
          <div class="kv"><span>Account name</span><b>${esc(user.name)}</b></div>
          <div class="kv"><span>Account number</span><b class="mono">${esc(main ? main.number : "—")}</b></div>
          <div class="kv"><span>Bank code</span><b class="mono">999</b></div>
          <div class="kv"><span>Currency</span><b>${esc(main ? main.currency : "NGN")}</b></div>
          <div class="fs10 muted mt8">Send from any bank in the directory. Quote your account number as the narration so the credit is matched automatically.</div>
        </div>

        <div class="card">
          <div class="card-h"><h3>Digital assets</h3><span class="badge badge-amber">Address on request</span></div>
          <div class="field"><label>Asset</label>
            <select id="fdAsset">${GP_CRYPTO.map(c => `<option value="${esc(c.sym)}">${esc(c.sym)} — ${esc(c.name)}</option>`).join("")}</select>
          </div>
          <div class="kv"><span>Network</span><b id="fdNet">—</b></div>
          <div class="kv"><span>Deposit address</span><b class="mono" id="fdAddr">Issued by treasury on request</b></div>
          <button class="btn btn-ghost btn-block mt8" id="fdReq">Request a deposit address</button>
          <div class="fs10 muted mt8">No wallet address is ever invented. A real address is issued only for a network the treasury actually operates.</div>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Record a deposit instruction</h3></div>
        <div class="grid-3">
          <div class="field"><label>Amount</label><input id="dpAmt" type="number" min="0" step="0.01" placeholder="0.00"></div>
          <div class="field"><label>Currency</label><select id="dpCur">${GP_CURRENCIES.slice(0, 40).map(c => `<option value="${esc(c.code)}">${esc(c.code)}</option>`).join("")}</select></div>
          <div class="field"><label>Method</label><select id="dpMethod">
            <option value="bank">Bank transfer</option><option value="crypto">Digital asset</option><option value="cash">Cash / branch</option>
          </select></div>
        </div>
        <div class="field"><label>Payment reference / transaction hash</label><input id="dpRef" placeholder="Provider reference, teller slip or tx hash"></div>
        <button class="btn btn-gold" id="dpSave">Submit deposit instruction</button>
      </div>

      <div class="card">
        <div class="card-h"><h3>My deposit instructions</h3><span class="badge badge-blue">${mine.length}</span></div>
        ${mine.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>Reference</th><th>Amount</th><th>Method</th><th>Submitted</th><th>Status</th></tr></thead>
          <tbody>${mine.slice().reverse().map(d => `<tr>
            <td class="mono fs10">${esc(d.id)}</td>
            <td class="mono">${fmtM(d.amount, d.currency)}</td>
            <td>${esc(d.method)}</td>
            <td class="fs10">${GP.dt(d.ts)}</td>
            <td>${badge(d.status)}</td>
          </tr>`).join("")}</tbody></table></div>` : emptyState("No deposit instructions", "Submitted instructions appear here until the funds are confirmed.", "download")}
      </div>`;
  }

  function wireFunding() {
    const asset = $("#fdAsset");
    if (asset) {
      const paint = () => {
        const c = GP_CRYPTO.find(x => x.sym === asset.value);
        $("#fdNet").textContent = c ? (c.network || "—") : "—";
      };
      asset.onchange = paint; paint();
    }
    const req = $("#fdReq");
    if (req) req.onclick = () => {
      const c = GP_CRYPTO.find(x => x.sym === $("#fdAsset").value);
      GP.state.support.unshift({
        id: GP.uid("SUP"), userId: user.id, name: user.name, email: user.email,
        subject: "Deposit address request — " + (c ? c.sym : ""), body: "Please issue a deposit address for " + (c ? c.sym : "") + ".",
        status: "open", ts: now()
      });
      GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: null, title: "Deposit address requested", body: user.name + " requested a " + (c ? c.sym : "") + " deposit address.", ts: now() });
      GP.audit("DEPOSIT_ADDRESS_REQUESTED", c ? c.sym : "", user.email);
      GP.save(); GP.toast("Request sent to the treasury desk.", "ok");
    };
    const save = $("#dpSave");
    if (save) save.onclick = () => {
      const amt = Number($("#dpAmt").value);
      if (!amt || amt <= 0) return GP.toast("Enter a valid amount.", "err");
      const d = {
        id: GP.uid("DEP"), userId: user.id, amount: amt, currency: $("#dpCur").value,
        method: $("#dpMethod").value, reference: $("#dpRef").value.trim() || null,
        status: "awaiting_confirmation", ts: now()
      };
      GP.state.deposits.push(d);
      GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: null, title: "Deposit instruction", body: user.name + " recorded " + fmtM(amt, d.currency) + " via " + d.method + ".", ts: now() });
      GP.audit("DEPOSIT_INSTRUCTION", `${d.id} ${fmtM(amt, d.currency)} ${d.method}`, user.email);
      GP.save(); GP.toast("Instruction recorded — awaiting confirmation.", "ok"); route("funding");
    };
  }

  /* ============================================================
     VIEW: P2P TRADING
     ============================================================ */
  function viewP2P() {
    const offers = GP.state.p2pOffers.filter(o => o.status === "open");
    const mine = GP.state.p2pOffers.filter(o => o.userId === user.id);
    const trades = GP.state.p2pTrades.filter(t => t.userId === user.id);
    return `
      <div class="notice notice-amber mb8">P2P trades need a real counterparty. An accepted offer opens an escrow record that the owner must release — no balance moves until both sides are confirmed.</div>

      <div class="card">
        <div class="card-h"><h3>Open offers</h3><span class="badge badge-blue">${offers.length}</span></div>
        ${offers.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>Side</th><th>Asset</th><th>Price</th><th>Available</th><th>Limits</th><th>Maker</th><th></th></tr></thead>
          <tbody>${offers.map(o => `<tr>
            <td><span class="badge badge-${o.side === "sell" ? "red" : "green"}">${esc(o.side)}</span></td>
            <td><b>${esc(o.asset)}</b></td>
            <td class="mono">${fmtM(o.price, o.currency)}</td>
            <td class="mono">${fmtM(o.amount, o.asset)}</td>
            <td class="fs10">${fmtM(o.min, o.currency)} – ${fmtM(o.max, o.currency)}</td>
            <td class="fs10">${esc(o.makerName)}</td>
            <td class="right">${o.userId === user.id ? `<span class="fs10 muted">Your ad</span>` : `<button class="btn btn-gold btn-sm" data-take="${esc(o.id)}">Take offer</button>`}</td>
          </tr>`).join("")}</tbody></table></div>` : emptyState("No open offers", "Post the first advertisement below. Offers are visible to every signed-in customer.", "users")}
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-h"><h3>Post an advertisement</h3></div>
          <div class="grid-2">
            <div class="field"><label>Side</label><select id="p2Side"><option value="sell">Sell</option><option value="buy">Buy</option></select></div>
            <div class="field"><label>Asset</label><select id="p2Asset">${GP_CRYPTO.map(c => `<option value="${esc(c.sym)}">${esc(c.sym)}</option>`).join("")}</select></div>
          </div>
          <div class="grid-2">
            <div class="field"><label>Price per unit</label><input id="p2Price" type="number" min="0" step="0.01" placeholder="0.00"></div>
            <div class="field"><label>Currency</label><select id="p2Cur">${GP_CURRENCIES.slice(0, 40).map(c => `<option value="${esc(c.code)}">${esc(c.code)}</option>`).join("")}</select></div>
          </div>
          <div class="grid-2">
            <div class="field"><label>Amount</label><input id="p2Amt" type="number" min="0" step="0.00000001" placeholder="0.00"></div>
            <div class="field"><label>Minimum order</label><input id="p2Min" type="number" min="0" step="0.01" placeholder="0.00"></div>
          </div>
          <button class="btn btn-gold btn-block" id="p2Post">Publish advertisement</button>
        </div>

        <div class="card">
          <div class="card-h"><h3>My advertisements</h3><span class="badge badge-blue">${mine.length}</span></div>
          ${mine.length ? mine.slice().reverse().map(o => `<div class="audit-row">
            <div class="flex-b"><b>${esc(o.side.toUpperCase())} ${esc(o.asset)}</b>${badge(o.status)}</div>
            <div class="fs10 muted">${fmtM(o.price, o.currency)} · ${fmtM(o.amount, o.asset)} · ${GP.dt(o.ts)}</div>
            ${o.status === "open" ? `<button class="btn btn-ghost btn-sm mt8" data-close-ad="${esc(o.id)}">Close</button>` : ""}
          </div>`).join("") : `<div class="fs10 muted">You have not posted an advertisement.</div>`}
        </div>
      </div>

      <div class="card">
        <div class="card-h"><h3>My P2P trades</h3><span class="badge badge-blue">${trades.length}</span></div>
        ${trades.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>Trade</th><th>Offer</th><th>Amount</th><th>Total</th><th>Opened</th><th>Status</th></tr></thead>
          <tbody>${trades.slice().reverse().map(t => `<tr>
            <td class="mono fs10">${esc(t.id)}</td>
            <td>${esc(t.side)} ${esc(t.asset)}</td>
            <td class="mono">${fmtM(t.amount, t.asset)}</td>
            <td class="mono">${fmtM(t.total, t.currency)}</td>
            <td class="fs10">${GP.dt(t.ts)}</td>
            <td>${badge(t.status)}</td>
          </tr>`).join("")}</tbody></table></div>` : `<div class="fs10 muted">No P2P trades yet.</div>`}
      </div>`;
  }

  function wireP2P() {
    const post = $("#p2Post");
    if (post) post.onclick = () => {
      const price = Number($("#p2Price").value), amount = Number($("#p2Amt").value), min = Number($("#p2Min").value) || 0;
      if (!price || price <= 0) return GP.toast("Enter a price.", "err");
      if (!amount || amount <= 0) return GP.toast("Enter an amount.", "err");
      const cur = $("#p2Cur").value;
      GP.state.p2pOffers.push({
        id: GP.uid("P2P"), userId: user.id, makerName: user.name,
        side: $("#p2Side").value, asset: $("#p2Asset").value, currency: cur,
        price, amount, min, max: price * amount, status: "open", ts: now()
      });
      GP.audit("P2P_AD_POSTED", `${$("#p2Side").value} ${$("#p2Asset").value} @ ${price} ${cur}`, user.email);
      GP.save(); GP.toast("Advertisement published.", "ok"); route("p2p");
    };
    $$("[data-close-ad]").forEach(b => b.onclick = () => {
      const o = GP.state.p2pOffers.find(x => x.id === b.getAttribute("data-close-ad"));
      if (!o) return;
      o.status = "closed"; GP.audit("P2P_AD_CLOSED", o.id, user.email);
      GP.save(); GP.toast("Advertisement closed.", "warn"); route("p2p");
    });
    $$("[data-take]").forEach(b => b.onclick = () => {
      const o = GP.state.p2pOffers.find(x => x.id === b.getAttribute("data-take"));
      if (!o) return;
      GP.modal({
        title: "Take P2P offer",
        body: `<div class="kv"><span>Offer</span><b>${esc(o.side)} ${esc(o.asset)}</b></div>
               <div class="kv"><span>Price</span><b>${fmtM(o.price, o.currency)}</b></div>
               <div class="kv"><span>Available</span><b>${fmtM(o.amount, o.asset)}</b></div>
               <div class="field mt8"><label>Amount of ${esc(o.asset)}</label><input id="tkAmt" type="number" min="0" step="0.00000001"></div>
               <div class="fs10 muted">Accepting opens an escrow record. Funds move only when the owner releases the escrow.</div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="tkGo">Accept</button>`
      });
      $("#tkGo").onclick = () => {
        const amount = Number($("#tkAmt").value);
        if (!amount || amount <= 0) return GP.toast("Enter an amount.", "err");
        if (amount > o.amount) return GP.toast("Amount exceeds the offer.", "err");
        const total = amount * o.price;
        GP.state.p2pTrades.push({
          id: GP.uid("P2T"), userId: user.id, offerId: o.id, side: o.side, asset: o.asset,
          amount, total, currency: o.currency, status: "awaiting_escrow", ts: now()
        });
        o.amount = Math.max(0, o.amount - amount);
        if (o.amount === 0) o.status = "filled";
        GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: null, title: "P2P offer accepted", body: user.name + " accepted " + o.side + " " + amount + " " + o.asset + " — escrow release required.", ts: now() });
        GP.audit("P2P_OFFER_TAKEN", `${o.id} ${amount} ${o.asset} total ${total} ${o.currency}`, user.email);
        GP.save(); GP.toast("Offer accepted — awaiting escrow release.", "ok");
        $(".modal-back").remove(); route("p2p");
      };
    });
  }

  /* ============================================================
     VIEW: COPY TRADING
     ============================================================ */
  function viewCopy() {
    const list = GP.state.strategies.filter(s => s.status === "published");
    const mine = GP.state.copySubs.filter(s => s.userId === user.id);
    return `
      <div class="notice notice-blue mb8">Strategy performance is computed from realised, reconciled trades only. Past results are not a promise of future profit, and no strategy is presented as guaranteed.</div>

      <div class="card">
        <div class="card-h"><h3>Published strategies</h3><span class="badge badge-blue">${list.length}</span></div>
        ${list.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>Strategy</th><th>Manager</th><th>Markets</th><th>Realised P&L</th><th>Risk</th><th>Followers</th><th></th></tr></thead>
          <tbody>${list.map(s => {
            const followers = GP.state.copySubs.filter(x => x.strategyId === s.id && x.status === "active").length;
            return `<tr>
              <td><b>${esc(s.name)}</b><div class="fs10 muted">${esc(s.description || "")}</div></td>
              <td>${esc(s.manager)}</td>
              <td class="fs10">${esc((s.markets || []).join(", "))}</td>
              <td class="mono ${s.realisedPnl >= 0 ? "pos" : "neg"}">${fmtM(s.realisedPnl || 0, s.currency || "USD")}</td>
              <td>${badge(s.risk || "medium")}</td>
              <td class="mono">${followers}</td>
              <td class="right"><button class="btn btn-gold btn-sm" data-follow="${esc(s.id)}">Follow</button></td>
            </tr>`;
          }).join("")}</tbody></table></div>` : emptyState("No strategies published", "The trading desk has not published a copy-trading strategy. Nothing is listed until a real, reconciled track record exists.", "chart")}
      </div>

      <div class="card">
        <div class="card-h"><h3>My subscriptions</h3><span class="badge badge-blue">${mine.length}</span></div>
        ${mine.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>Strategy</th><th>Allocation</th><th>Started</th><th>Status</th><th></th></tr></thead>
          <tbody>${mine.slice().reverse().map(s => `<tr>
            <td>${esc(s.strategyName)}</td>
            <td class="mono">${fmtM(s.allocation, s.currency)}</td>
            <td class="fs10">${GP.dt(s.ts)}</td>
            <td>${badge(s.status)}</td>
            <td class="right">${s.status === "active" ? `<button class="btn btn-ghost btn-sm" data-stop-copy="${esc(s.id)}">Stop</button>` : ""}</td>
          </tr>`).join("")}</tbody></table></div>` : `<div class="fs10 muted">You are not copying any strategy.</div>`}
      </div>`;
  }

  function wireCopy() {
    $$("[data-follow]").forEach(b => b.onclick = () => {
      const s = GP.state.strategies.find(x => x.id === b.getAttribute("data-follow"));
      if (!s) return;
      GP.modal({
        title: "Follow " + s.name,
        body: `<div class="kv"><span>Manager</span><b>${esc(s.manager)}</b></div>
               <div class="kv"><span>Markets</span><b>${esc((s.markets || []).join(", "))}</b></div>
               <div class="field mt8"><label>Allocation (${esc(s.currency || "USD")})</label><input id="cpAmt" type="number" min="0" step="0.01"></div>
               <div class="fs10 muted">The allocation is reserved from your trading balance once the owner approves the subscription. It is not debited on this page.</div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="cpGo">Request subscription</button>`
      });
      $("#cpGo").onclick = () => {
        const amt = Number($("#cpAmt").value);
        if (!amt || amt <= 0) return GP.toast("Enter an allocation.", "err");
        GP.state.copySubs.push({
          id: GP.uid("CPS"), userId: user.id, strategyId: s.id, strategyName: s.name,
          allocation: amt, currency: s.currency || "USD", status: "awaiting_approval", ts: now()
        });
        GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: null, title: "Copy subscription requested", body: user.name + " requested " + s.name + " with " + fmtM(amt, s.currency || "USD") + ".", ts: now() });
        GP.audit("COPY_SUBSCRIBE_REQUEST", `${s.name} ${amt} ${s.currency || "USD"}`, user.email);
        GP.save(); GP.toast("Subscription requested.", "ok");
        $(".modal-back").remove(); route("copy");
      };
    });
    $$("[data-stop-copy]").forEach(b => b.onclick = () => {
      const s = GP.state.copySubs.find(x => x.id === b.getAttribute("data-stop-copy"));
      if (!s) return;
      GP.confirm("Stop copying", "Stop copying " + s.strategyName + "?", () => {
        s.status = "stopped"; s.stoppedAt = now();
        GP.audit("COPY_SUBSCRIBE_STOP", s.strategyName, user.email);
        GP.save(); GP.toast("Subscription stopped.", "warn"); route("copy");
      });
    });
  }

  /* ============================================================
     VIEW: EARN
     ============================================================ */
  function viewEarn() {
    const products = GP.state.earnProducts.filter(p => p.status === "published" || p.status === "open");
    const mine = GP.state.earnSubs.filter(s => s.userId === user.id);
    return `
      <div class="notice notice-amber mb8">Yield is credited only from realised, reconciled earnings. Nothing here is a guaranteed return, and no interest is pre-computed or displayed as if already earned.</div>

      <div class="card">
        <div class="card-h"><h3>Earn products</h3><span class="badge badge-blue">${products.length}</span></div>
        ${products.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>Product</th><th>Type</th><th>Term</th><th>Indicative rate</th><th>Minimum</th><th></th></tr></thead>
          <tbody>${products.map(p => `<tr>
            <td><b>${esc(p.name)}</b><div class="fs10 muted">${esc(p.description || "")}</div></td>
            <td>${esc(p.type)}</td>
            <td>${p.termDays ? p.termDays + " days" : "Flexible"}</td>
            <td class="mono">${p.ratePct != null ? p.ratePct + "% p.a." : "Variable"}</td>
            <td class="mono">${fmtM(p.minAmount, p.currency)}</td>
            <td class="right"><button class="btn btn-gold btn-sm" data-earn="${esc(p.id)}">Subscribe</button></td>
          </tr>`).join("")}</tbody></table></div>` : emptyState("No earn products", "The treasury desk has not opened a product. Products appear here only when a real mandate exists.", "layers")}
      </div>

      <div class="card">
        <div class="card-h"><h3>My subscriptions</h3><span class="badge badge-blue">${mine.length}</span></div>
        ${mine.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>Product</th><th>Principal</th><th>Subscribed</th><th>Matures</th><th>Status</th></tr></thead>
          <tbody>${mine.slice().reverse().map(s => `<tr>
            <td>${esc(s.productName)}</td>
            <td class="mono">${fmtM(s.principal, s.currency)}</td>
            <td class="fs10">${GP.dt(s.ts)}</td>
            <td class="fs10">${s.maturesAt ? GP.date(s.maturesAt) : "—"}</td>
            <td>${badge(s.status)}</td>
          </tr>`).join("")}</tbody></table></div>` : `<div class="fs10 muted">No subscriptions.</div>`}
      </div>`;
  }

  function wireEarn() {
    $$("[data-earn]").forEach(b => b.onclick = () => {
      const p = GP.state.earnProducts.find(x => x.id === b.getAttribute("data-earn"));
      if (!p) return;
      GP.modal({
        title: "Subscribe to " + p.name,
        body: `<div class="kv"><span>Type</span><b>${esc(p.type)}</b></div>
               <div class="kv"><span>Term</span><b>${p.termDays ? p.termDays + " days" : "Flexible"}</b></div>
               <div class="kv"><span>Indicative rate</span><b>${p.ratePct != null ? p.ratePct + "% p.a." : "Variable"}</b></div>
               <div class="field mt8"><label>Principal (${esc(p.currency)})</label><input id="erAmt" type="number" min="0" step="0.01" value="${p.minAmount}"></div>
               <div class="fs10 muted">The principal is reserved once the owner approves. No interest is credited until it is actually earned.</div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="erGo">Request subscription</button>`
      });
      $("#erGo").onclick = () => {
        const amt = Number($("#erAmt").value);
        if (!amt || amt < p.minAmount) return GP.toast("Minimum is " + fmtM(p.minAmount, p.currency) + ".", "err");
        GP.state.earnSubs.push({
          id: GP.uid("ERN"), userId: user.id, productId: p.id, productName: p.name,
          principal: amt, currency: p.currency, status: "awaiting_approval",
          maturesAt: p.termDays ? now() + p.termDays * 86400000 : null, ts: now()
        });
        GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: null, title: "Earn subscription requested", body: user.name + " requested " + p.name + " with " + fmtM(amt, p.currency) + ".", ts: now() });
        GP.audit("EARN_SUBSCRIBE_REQUEST", `${p.name} ${amt} ${p.currency}`, user.email);
        GP.save(); GP.toast("Subscription requested.", "ok");
        $(".modal-back").remove(); route("earn");
      };
    });
  }

  /* ============================================================
     VIEW: NOTIFICATIONS
     ============================================================ */
  function viewNotifications() {
    const mine = GP.state.notifications.filter(n => n.userId === user.id || !n.userId);
    return `
      <div class="card">
        <div class="card-h"><h3>All notifications</h3>
          <div class="flex" style="gap:7px">
            <span class="badge badge-blue">${mine.length}</span>
            <button class="btn btn-ghost btn-sm" id="ntfRead">Mark all read</button>
          </div>
        </div>
        ${mine.length ? mine.map(n => `<div class="audit-row">
          <div class="flex-b"><b>${esc(n.title)}</b><span class="fs10 muted">${GP.dt(n.ts)}</span></div>
          <div class="fs10 muted mt8">${esc(n.body || "")}</div>
        </div>`).join("") : emptyState("No notifications", "Account alerts, approvals and security notices appear here.", "bell")}
      </div>`;
  }

  function wireNotifications() {
    const b = $("#ntfRead");
    if (b) b.onclick = () => {
      GP.state.notifications.forEach(n => { if (n.userId === user.id || !n.userId) n.read = true; });
      GP.save(); GP.toast("Marked as read.", "ok"); route("notifications");
    };
  }

  /* ============================================================
     VIEW: PROFILE
     ============================================================ */
  function viewProfile() {
    const accs = myAccounts();
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-h"><h3>Identity</h3>${badge(user.kyc || "pending")}</div>
          <div class="flex" style="gap:14px;align-items:center;margin-bottom:14px">
            <img src="assets/img/owner.jpg" alt="" style="width:56px;height:56px;border-radius:14px;object-fit:cover;object-position:center 18%;border:1px solid rgba(232,189,92,.3)">
            <div><div style="font-weight:700">${esc(user.name)}</div><div class="fs10 muted">${esc(user.email)}</div></div>
          </div>
          <div class="kv"><span>Customer ID</span><b class="mono fs10">${esc(user.id)}</b></div>
          <div class="kv"><span>Role</span><b>${esc(user.role)}</b></div>
          <div class="kv"><span>Status</span><b>${esc(user.status || "active")}</b></div>
          <div class="kv"><span>Accounts</span><b>${accs.length}</b></div>
          <div class="kv"><span>Member since</span><b>${GP.date(user.createdAt || now())}</b></div>
          <div class="fs10 muted mt8">Legal name and account numbers can only be changed by the owner. Contact support to request a change.</div>
        </div>

        <div class="card">
          <div class="card-h"><h3>Contact &amp; KYC</h3></div>
          <div class="field"><label>Phone</label><input id="pfPhone" value="${esc(user.phone || "")}" placeholder="+234..."></div>
          <div class="field"><label>Country</label><input id="pfCountry" value="${esc(user.country || "")}" placeholder="Nigeria"></div>
          <div class="field"><label>Residential address</label><textarea id="pfAddress" rows="2" placeholder="Street, city, state">${esc(user.address || "")}</textarea></div>
          <div class="grid-2">
            <div class="field"><label>BVN</label><input id="pfBvn" maxlength="11" value="${esc(user.bvn || "")}" placeholder="11 digits"></div>
            <div class="field"><label>NIN</label><input id="pfNin" maxlength="11" value="${esc(user.nin || "")}" placeholder="11 digits"></div>
          </div>
          <button class="btn btn-gold btn-block" id="pfSave">Save profile</button>
          <div class="fs10 muted mt8">BVN and NIN are stored for verification only. They are never displayed in full to any other customer.</div>
        </div>
      </div>`;
  }

  function wireProfile() {
    const b = $("#pfSave");
    if (!b) return;
    b.onclick = () => {
      const bvn = $("#pfBvn").value.trim(), nin = $("#pfNin").value.trim();
      if (bvn && !/^\d{11}$/.test(bvn)) return GP.toast("BVN must be 11 digits.", "err");
      if (nin && !/^\d{11}$/.test(nin)) return GP.toast("NIN must be 11 digits.", "err");
      user.phone = $("#pfPhone").value.trim() || null;
      user.country = $("#pfCountry").value.trim() || null;
      user.address = $("#pfAddress").value.trim() || null;
      user.bvn = bvn || null;
      user.nin = nin || null;
      GP.audit("PROFILE_UPDATED", user.email, user.email);
      GP.save(); GP.toast("Profile saved.", "ok");
    };
  }

  /* ============================================================
     ROUTER
     ============================================================ */
  const VIEWS = {
    overview: { title: "Overview", sub: "Account summary", render: viewOverview, wire: null },
    accounts: { title: "Accounts", sub: "Balances and account details", render: viewAccounts, wire: null },
    beneficiaries: { title: "Beneficiaries", sub: "Saved payees and past recipients", render: viewBeneficiaries, wire: wireBeneficiaries },
    transfer: { title: "Transfer", sub: "Send money internally or to another bank", render: viewTransfer, wire: wireTransfer },
    funding: { title: "Deposit & Funding", sub: "Fund your account from a bank or digital asset", render: viewFunding, wire: wireFunding },
    bills: { title: "Bills & Airtime", sub: "Airtime, data and utility payments", render: viewBills, wire: wireBills },
    cards: { title: "Cards & ATM", sub: "Card issuing and ATM services", render: viewCards, wire: wireCards },
    trading: { title: "Trading Terminal", sub: "Live markets, orders and positions", render: viewTrading, wire: wireTrading },
    p2p: { title: "P2P Trading", sub: "Peer-to-peer offers and escrow", render: viewP2P, wire: wireP2P },
    copy: { title: "Copy Trading", sub: "Follow reconciled strategies", render: viewCopy, wire: wireCopy },
    earn: { title: "Earn", sub: "Investment products and subscriptions", render: viewEarn, wire: wireEarn },
    mining: { title: "Pilgrim Coin", sub: "PGC mining engine and wallet", render: viewMining, wire: wireMining },
    wallet: { title: "Multi-Wallet", sub: "Currencies, digital assets and rates", render: viewWallet, wire: wireWallet },
    history: { title: "Transactions", sub: "Every posted transaction", render: viewHistory, wire: wireHistory },
    statements: { title: "Statements", sub: "Downloadable account statements", render: viewStatements, wire: wireStatements },
    notifications: { title: "Notifications", sub: "Account alerts and notices", render: viewNotifications, wire: wireNotifications },
    profile: { title: "Profile", sub: "Identity, contact and KYC details", render: viewProfile, wire: wireProfile },
    security: { title: "Security", sub: "Password, session and audit trail", render: viewSecurity, wire: wireSecurity },
    support: { title: "Support", sub: "Contact the platform team", render: viewSupport, wire: wireSupport }
  };

  function route(id) {
    const [path, qs] = String(id || "").split("?");
    const key = VIEWS[path] ? path : "overview";
    const v = VIEWS[key];
    const params = new URLSearchParams(qs || "");
    $("#pageTitle").textContent = v.title;
    $("#pageSub").textContent = v.sub;
    renderNav(key);
    $("#view").innerHTML = v.render(params);
    if (v.wire) v.wire(params);
    $("#sidebar").classList.remove("open");
    window.scrollTo(0, 0);
  }

  function fromHash() {
    const h = location.hash.replace(/^#\/?/, "");
    route(h || "overview");
  }
  window.addEventListener("hashchange", fromHash);

  /* ---------- boot ---------- */
  GP.market.start(GP_INSTRUMENTS.map(i => i.sym));
  fromHash();

  // keep prices flowing into any visible trading view
  GP.market.on((type) => {
    if (type === "prices" && location.hash.indexOf("trading") > -1) {
      paintPrice();
      const pos = GP.state.trading.positions.filter(p => p.userId === user.id && p.status === "open");
      if (pos.length) {
        const box = $(".pos-row");
        if (box) {
          const parent = box.parentElement;
          parent.innerHTML = pos.map(positionRow).join("");
          $$("[data-close-pos]").forEach(b => b.onclick = () => {
            const p = GP.state.trading.positions.find(x => x.id === b.getAttribute("data-close-pos"));
            if (p) closePosition(p);
          });
        }
      }
    }
  });
})();
