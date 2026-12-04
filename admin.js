/* ============================================================
   GLOBAL PILGRIM — Owner Administration Controller (Section B)
   Owner: Olawale Abdul-Ganiyu Adeshina
   ============================================================ */
(function () {
  "use strict";

  const owner = GP.guard("owner");
  if (!owner) return;

  if (!GP.state.banks) GP.state.banks = [];
  if (!GP.state.projects) GP.state.projects = [];
  if (!GP.state.documents) GP.state.documents = [];
  if (!GP.state.support) GP.state.support = [];
  if (!GP.state.cards) GP.state.cards = [];
  if (!GP.state.mining) GP.state.mining = { wallets: {}, blocks: [], rewards: [] };
  if (!GP.state.trading) GP.state.trading = { positions: [], orders: [], profit: {}, history: [] };
  if (!GP.state.webmail) GP.state.webmail = [];
  if (!GP.state.cameras) GP.state.cameras = [];
  if (!GP.state.robotChat) GP.state.robotChat = [];
  if (!GP.state.invoices) GP.state.invoices = [];
  if (!GP.state.deposits) GP.state.deposits = [];
  if (!GP.state.p2pOffers) GP.state.p2pOffers = [];
  if (!GP.state.p2pTrades) GP.state.p2pTrades = [];
  if (!GP.state.strategies) GP.state.strategies = [];
  if (!GP.state.copySubs) GP.state.copySubs = [];
  if (!GP.state.earnProducts) GP.state.earnProducts = [];
  if (!GP.state.earnSubs) GP.state.earnSubs = [];
  if (!GP.state.providers) GP.state.providers = [];
  if (!GP.state.notifications) GP.state.notifications = [];
  if (!GP.state.mining.wallets) GP.state.mining.wallets = {};

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = GP.esc, fmt = GP.fmtMoney, fmtM = GP.fmtMajor;
  const now = () => Date.now();

  function allBanks() { return GP_BANKS.concat(GP.state.banks || []); }
  function customers() { return GP.state.users.filter(u => u.role === "customer"); }
  function accountsOf(u) { return GP.state.accounts.filter(a => a.userId === u.id); }
  function badge(status) {
    const map = {
      successful: "green", completed: "green", active: "green", live: "green", verified: "green", approved: "green", open: "green",
      pending: "amber", awaiting_approval: "amber", processing: "amber", requested: "amber", connecting: "amber",
      approved_pending_provider: "blue", idle: "grey", closed: "grey", suspended: "red",
      failed: "red", rejected: "red", unavailable: "red", reversed: "red", revoked: "red"
    };
    return `<span class="badge badge-${map[status] || "grey"}">${esc(String(status || "—").replace(/_/g, " "))}</span>`;
  }
  function empty(title, body, icon) {
    return `<div class="empty">${GP.icon(icon || "file", 30)}<h4>${esc(title)}</h4><p>${esc(body)}</p></div>`;
  }
  function signed(accountId) {
    return GP.state.ledger.reduce((s, e) => {
      e.lines.forEach(l => { if (l.account === accountId) s += (l.dr || 0) - (l.cr || 0); });
      return s;
    }, 0);
  }
  function pendingCount() {
    return GP.state.withdrawals.filter(w => w.status === "awaiting_approval").length;
  }

  /* ---------- nav ---------- */
  const NAV = [
    { group: "Institution", items: [
      { id: "overview", label: "Overview", icon: "home" },
      { id: "customers", label: "Customers", icon: "users" },
      { id: "approvals", label: "Approvals", icon: "check" },
      { id: "deposits", label: "Deposits & Funding", icon: "wallet" },
      { id: "p2p", label: "P2P Escrow", icon: "users" },
      { id: "transactions", label: "Transactions", icon: "activity" }
    ]},
    { group: "Engines", items: [
      { id: "trading", label: "Trading Control", icon: "chart" },
      { id: "mining", label: "Mining Control", icon: "cpu" },
      { id: "products", label: "Copy & Earn", icon: "layers" },
      { id: "banks", label: "Bank Directory", icon: "bank" },
      { id: "providers", label: "Payment Providers", icon: "network" },
      { id: "currencies", label: "Currencies & FX", icon: "globe" }
    ]},
    { group: "Records", items: [
      { id: "ledger", label: "General Ledger", icon: "layers" },
      { id: "statements", label: "Financial Statements", icon: "file" },
      { id: "audit", label: "Audit Trail", icon: "shield" }
    ]},
    { group: "Command", items: [
      { id: "webmail", label: "Webmail", icon: "mail" },
      { id: "broadcast", label: "Notifications", icon: "bell" },
      { id: "monitor", label: "Network Monitor", icon: "globe" },
      { id: "robot", label: "Human-Sense Robot", icon: "cpu" },
      { id: "invoices", label: "Invoices & Links", icon: "file" }
    ]},
    { group: "Infrastructure", items: [
      { id: "signals", label: "Signals & API", icon: "key" },
      { id: "documents", label: "Documents", icon: "award" },
      { id: "terminal", label: "Terminal", icon: "terminal" },
      { id: "support", label: "Support Inbox", icon: "mail" },
      { id: "settings", label: "Settings", icon: "settings" },
      { id: "backup", label: "Backup & Recovery", icon: "download" }
    ]}
  ];

  function renderNav(active) {
    $("#navList").innerHTML = NAV.map(g => `
      <div class="sb-group">${esc(g.group)}</div>
      ${g.items.map(it => `<a class="nav-item ${it.id === active ? "active" : ""}" href="#/${it.id}">
        ${GP.icon(it.icon, 17)}<span>${esc(it.label)}</span>
        ${it.id === "approvals" && pendingCount() ? `<span class="nav-badge">${pendingCount()}</span>` : ""}
      </a>`).join("")}`).join("");
  }

  $("#sbName").textContent = owner.name;
  $("#logoutBtn").onclick = () => GP.confirm("Sign out", "End the owner session on this device?", () => GP.logout(), true);
  $("#menuBtn").onclick = () => $("#sidebar").classList.toggle("open");

  function tick() {
    $("#clock").textContent = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }
  tick(); setInterval(tick, 1000);

  function feedPaint(s) {
    const map = { live: ["#17c98a", "Live market feed"], connecting: ["#f0a93b", "Connecting…"], unavailable: ["#ef4a55", "Feed unavailable"], idle: ["#7d8ba3", "Feed idle"] }[s] || ["#7d8ba3", "Feed"];
    $("#feedDot").style.background = map[0];
    $("#feedLabel").textContent = map[1];
  }
  GP.market.on((t, d) => { if (t === "status") feedPaint(d); });
  feedPaint(GP.market.status);

  function paintNotif() {
    const n = GP.state.notifications.length + pendingCount();
    $("#notifDot").classList.toggle("hidden", n === 0);
  }
  paintNotif();
  $("#notifBtn").onclick = () => {
    const list = GP.state.notifications.slice(0, 30);
    GP.modal({
      title: "Alerts",
      body: (pendingCount() ? `<div class="notice notice-amber mb8">${pendingCount()} payment instruction(s) awaiting your approval.</div>` : "") +
        (list.length ? list.map(n => `<div class="audit-row"><div class="flex-b"><b>${esc(n.title)}</b><span class="fs10 muted">${GP.ago(n.ts)}</span></div><div class="fs10 muted">${esc(n.body || "")}</div></div>`).join("") : empty("No alerts", "Platform alerts appear here.", "bell")),
      footer: `<button class="btn btn-ghost" data-close>Close</button>`
    });
  };

  /* ============================================================
     OVERVIEW
     ============================================================ */
  function viewOverview() {
    const chk = GP.ledgerIntegrity();
    const aud = GP.verifyAudit();
    const custAccs = GP.state.accounts.filter(a => a.userId);
    const liabilities = custAccs.reduce((s, a) => s + Math.max(0, -signed(a.id)), 0);
    const assets = Math.max(0, signed("GL-SETTLEMENT")) + Math.max(0, signed("GL-TRADING-PNL"));
    const fees = -signed("GL-FEE-INCOME");
    const pend = GP.state.withdrawals.filter(w => w.status === "awaiting_approval");
    const recent = GP.state.transactions.slice(0, 8);
    return `
      <div class="notice notice-blue mb8">
        <b>Owner session</b> · ${esc(owner.name)} · ${esc(owner.email)} · all monetary values derive from the posted ledger.
      </div>
      <div class="g4">
        <div class="stat"><div class="stat-k">Customer deposits (liability)</div><div class="stat-v">${fmt(liabilities, "NGN")}</div><div class="stat-s">${custAccs.length} customer accounts</div></div>
        <div class="stat"><div class="stat-k">Settlement assets</div><div class="stat-v">${fmt(assets, "NGN")}</div><div class="stat-s">Held at GL-SETTLEMENT</div></div>
        <div class="stat"><div class="stat-k">Fee income</div><div class="stat-v gold">${fmt(fees, "NGN")}</div><div class="stat-s">Realised charges only</div></div>
        <div class="stat"><div class="stat-k">Pending approvals</div><div class="stat-v ${pend.length ? "gold" : ""}">${pend.length}</div><div class="stat-s">External payments held</div></div>
      </div>

      <div class="g2 mt8">
        <div class="card">
          <div class="card-h"><h3>Engine status</h3></div>
          <div class="kv"><span>Banking ledger</span><b>${chk.ok ? badge("verified") : badge("failed")}</b></div>
          <div class="kv"><span>Audit chain</span><b>${aud.ok ? badge("verified") : badge("failed")}</b></div>
          <div class="kv"><span>Trading engine</span><b>${GP.state.settings.tradingEnabled ? badge("live") : badge("idle")}</b></div>
          <div class="kv"><span>Managed robot</span><b>${GP.state.settings.robotEnabled ? badge("live") : badge("idle")}</b></div>
          <div class="kv"><span>Mining engine</span><b>${GP.state.settings.miningEnabled ? badge("live") : badge("idle")}</b></div>
          <div class="kv"><span>Market feed</span><b>${badge(GP.market.status === "live" ? "live" : GP.market.status === "unavailable" ? "unavailable" : "connecting")}</b></div>
          <div class="kv"><span>FX reference</span><b>${badge(GP.market.fxStatus === "live" ? "live" : "unavailable")}</b></div>
        </div>
        <div class="card">
          <div class="card-h"><h3>Institution snapshot</h3></div>
          <div class="kv"><span>Customers</span><b>${customers().length}</b></div>
          <div class="kv"><span>Accounts</span><b>${GP.state.accounts.filter(a => a.userId).length}</b></div>
          <div class="kv"><span>Journal entries</span><b>${GP.state.ledger.length}</b></div>
          <div class="kv"><span>Transactions</span><b>${GP.state.transactions.length}</b></div>
          <div class="kv"><span>Registered projects</span><b>${GP.state.projects.length}</b></div>
          <div class="kv"><span>Documents on file</span><b>${GP.state.documents.length}</b></div>
          <div class="kv"><span>Base currency</span><b>${esc(GP.state.settings.baseCurrency)}</b></div>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Latest transactions</h3><a class="btn btn-ghost btn-sm" href="#/transactions">View all</a></div>
        ${recent.length ? txnTable(recent) : empty("No transactions", "Posted transactions appear here.", "activity")}
      </div>
    `;
  }

  function txnTable(list) {
    return `<div class="tbl-wrap"><table>
      <thead><tr><th>Date</th><th>Serial</th><th>Sender</th><th>Beneficiary</th><th class="right">Amount</th><th>Status</th><th></th></tr></thead>
      <tbody>${list.map(t => `<tr>
        <td class="nowrap"><div>${GP.date(t.ts)}</div><div class="fs10 muted">${GP.time(t.ts)}</div></td>
        <td class="mono fs10">${esc(t.serial)}</td>
        <td><div>${esc(t.senderName)}</div><div class="fs10 muted mono">${esc(t.senderAccount)}</div></td>
        <td><div>${esc(t.beneficiaryName)}</div><div class="fs10 muted">${esc(t.receivingBank)} · ${esc(t.beneficiaryAccount)}</div></td>
        <td class="right mono">${fmt(t.amount, t.currency)}</td>
        <td>${badge(t.status)}</td>
        <td><button class="btn btn-ghost btn-sm" data-receipt="${esc(t.id)}">Detail</button></td>
      </tr>`).join("")}</tbody></table></div>`;
  }

  document.addEventListener("click", e => {
    const b = e.target.closest("[data-receipt]");
    if (!b) return;
    const t = GP.state.transactions.find(x => x.id === b.getAttribute("data-receipt"));
    if (t) receipt(t);
  });

  function receipt(t) {
    GP.modal({
      title: "Transaction detail",
      wide: true,
      body: `<div class="receipt">
        <div class="receipt-head"><div><div class="brand-name" style="font-size:15px">GLOBAL PILGRIM</div><div class="fs10 muted">${esc(GP.state.settings.bankName)}</div></div>${badge(t.status)}</div>
        <div class="rrow"><span>Transaction ID</span><b class="mono">${esc(t.id)}</b></div>
        <div class="rrow"><span>Serial number</span><b class="mono">${esc(t.serial)}</b></div>
        <div class="rrow"><span>Sender</span><b>${esc(t.senderName)} · ${esc(t.senderAccount)}</b></div>
        <div class="rrow"><span>Sender bank</span><b>${esc(t.senderBank)}</b></div>
        <div class="rrow"><span>Beneficiary</span><b>${esc(t.beneficiaryName)} · ${esc(t.beneficiaryAccount)}</b></div>
        <div class="rrow"><span>Receiving bank</span><b>${esc(t.receivingBank)} (${esc(t.receivingBankCode)})</b></div>
        <div class="rrow"><span>Amount</span><b>${fmt(t.amount, t.currency)}</b></div>
        <div class="rrow"><span>Charges</span><b>${fmt(t.fee || 0, t.currency)}</b></div>
        <div class="rrow"><span>Date &amp; time</span><b>${GP.dt(t.ts)}</b></div>
        <div class="rrow"><span>Narration</span><b>${esc(t.narration || "—")}</b></div>
        <div class="rrow"><span>Provider reference</span><b class="mono">${esc(t.providerRef || "—")}</b></div>
        <div class="rrow"><span>Verification</span><b>${esc(t.verification || "—")}</b></div>
        <div class="rrow"><span>Signature</span><b class="mono fs10">${esc(t.signature)}</b></div>
        <div class="stamp">GLOBAL PILGRIM<br><span>Owned by Olawale Abdul-Ganiyu Adeshina</span></div>
      </div>`,
      footer: `<button class="btn btn-ghost" onclick="window.print()">Print</button><button class="btn btn-gold" data-close>Close</button>`
    });
  }

  /* ============================================================
     CUSTOMERS
     ============================================================ */
  function viewCustomers() {
    const list = customers();
    return `
      <div class="card">
        <div class="card-h"><h3>Customers</h3><button class="btn btn-gold btn-sm" id="newCust">${GP.icon("plus", 14)} Create customer</button></div>
        <div class="search-box mb8">${GP.icon("search", 15)}<input id="cSearch" placeholder="Search name, email or account number"></div>
        ${list.length ? `<div class="tbl-wrap"><table id="cTable">
          <thead><tr><th>Customer</th><th>Contact</th><th>Accounts</th><th class="right">Total (NGN)</th><th>KYC</th><th>Status</th><th></th></tr></thead>
          <tbody>${list.map(u => {
            const accs = accountsOf(u);
            const total = accs.reduce((s, a) => s + (a.currency === "NGN" ? GP.balance(a.id) : (GP.market.convert(GP.balance(a.id), a.currency, "NGN") || 0)), 0);
            return `<tr data-c="${esc((u.name + " " + u.email + " " + accs.map(a => a.number).join(" ")).toLowerCase())}">
              <td><b>${esc(u.name)}</b><div class="fs10 muted mono">${esc(u.id)}</div></td>
              <td><div>${esc(u.email)}</div><div class="fs10 muted">${esc(u.phone || "—")}</div></td>
              <td>${accs.length ? accs.map(a => `<div class="fs10 mono">${esc(a.number)} · ${esc(a.currency)} · ${fmt(GP.balance(a.id), a.currency)}</div>`).join("") : `<span class="fs10 muted">None</span>`}</td>
              <td class="right mono">${fmt(total, "NGN")}</td>
              <td>${badge(u.kyc === "verified" ? "verified" : "pending")}</td>
              <td>${badge(u.status)}</td>
              <td><button class="btn btn-ghost btn-sm" data-manage="${esc(u.id)}">Manage</button></td>
            </tr>`;
          }).join("")}</tbody></table></div>` : empty("No customers", "Create the first customer account to begin.", "users")}
      </div>
    `;
  }

  function wireCustomers() {
    const s = $("#cSearch");
    if (s) s.oninput = () => {
      const q = s.value.toLowerCase();
      $$("#cTable tbody tr").forEach(tr => tr.style.display = tr.getAttribute("data-c").includes(q) ? "" : "none");
    };
    $("#newCust").onclick = newCustomerModal;
    $$("[data-manage]").forEach(b => b.onclick = () => manageCustomer(b.getAttribute("data-manage")));
  }

  function newCustomerModal() {
    GP.modal({
      title: "Create customer account",
      body: `
        <div class="form-row"><div class="field"><label>Full name</label><input id="nName" placeholder="Customer legal name"></div>
        <div class="field"><label>Email</label><input id="nEmail" type="email" placeholder="customer@email.com"></div></div>
        <div class="form-row"><div class="field"><label>Phone</label><input id="nPhone" placeholder="+234…"></div>
        <div class="field"><label>Country</label><input id="nCountry" value="Nigeria"></div></div>
        <div class="form-row"><div class="field"><label>BVN (optional)</label><input id="nBvn" maxlength="11"></div>
        <div class="field"><label>KYC status</label><select id="nKyc"><option value="unverified">Unverified</option><option value="pending">Pending review</option><option value="verified">Verified</option></select></div></div>
        <div class="field"><label>Address</label><input id="nAddr" placeholder="Street, city, state"></div>
        <div class="form-row"><div class="field"><label>Initial currency</label><select id="nCur">${GP_CURRENCIES.map(c => `<option value="${esc(c.code)}" ${c.code === "NGN" ? "selected" : ""}>${esc(c.code)} — ${esc(c.name)}</option>`).join("")}</select></div>
        <div class="field"><label>Account type</label><select id="nType"><option>Current</option><option>Savings</option><option>Corporate</option><option>Domiciliary</option></select></div></div>
        <div class="field"><label>Temporary password</label><input id="nPass" placeholder="Minimum 10 characters"></div>
        <div class="notice notice-blue" style="font-size:11px">A 10-digit NUBAN-style account number is generated and checked for uniqueness. The customer must change this password at first sign-in.</div>`,
      footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="nGo">Create account</button>`
    });
    $("#nGo").onclick = async () => {
      const name = $("#nName").value.trim();
      const email = $("#nEmail").value.trim().toLowerCase();
      const pass = $("#nPass").value;
      if (!name) return GP.toast("Full name is required.", "err");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return GP.toast("Enter a valid email address.", "err");
      if (GP.findUser(email)) return GP.toast("A user with that email already exists.", "err");
      if (pass.length < 10) return GP.toast("Password must be at least 10 characters.", "err");
      const btn = $("#nGo"); btn.disabled = true; btn.textContent = "Creating…";
      try {
        const u = await GP.createUser({
          name, email, password: pass, phone: $("#nPhone").value.trim(),
          role: "customer", kyc: $("#nKyc").value, bvn: $("#nBvn").value.trim(),
          address: $("#nAddr").value.trim(), country: $("#nCountry").value.trim(),
          mustChange: true
        });
        const acc = GP.openAccount(u.id, $("#nCur").value, $("#nType").value);
        GP.audit("CUSTOMER_CREATED", u.email + " — account " + acc.number, owner.email);
        GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: u.id, title: "Welcome to Global Pilgrim", body: "Your account " + acc.number + " is open.", ts: now() });
        GP.save();
        GP.toast("Customer created · account " + acc.number, "ok");
        $(".modal-back").remove();
        route("customers");
      } catch (e) {
        btn.disabled = false; btn.textContent = "Create account";
        GP.toast(e.message || "Could not create customer.", "err");
      }
    };
  }

  function manageCustomer(userId) {
    const u = GP.state.users.find(x => x.id === userId);
    if (!u) return;
    const accs = accountsOf(u);
    GP.modal({
      title: u.name,
      wide: true,
      body: `
        <div class="g2">
          <div>
            <div class="kv"><span>Email</span><b>${esc(u.email)}</b></div>
            <div class="kv"><span>Phone</span><b>${esc(u.phone || "—")}</b></div>
            <div class="kv"><span>Country</span><b>${esc(u.country || "—")}</b></div>
            <div class="kv"><span>Address</span><b>${esc(u.address || "—")}</b></div>
            <div class="kv"><span>BVN</span><b class="mono">${esc(u.bvn || "—")}</b></div>
            <div class="kv"><span>KYC</span><b>${badge(u.kyc === "verified" ? "verified" : "pending")}</b></div>
            <div class="kv"><span>Status</span><b>${badge(u.status)}</b></div>
            <div class="kv"><span>Last login</span><b>${u.lastLogin ? GP.dt(u.lastLogin) : "Never"}</b></div>
          </div>
          <div>
            <div class="fs10 muted mb8">ACCOUNTS</div>
            ${accs.length ? accs.map(a => `<div class="audit-row">
              <div class="flex-b"><b class="mono">${esc(a.number)}</b><span class="mono">${fmt(GP.balance(a.id), a.currency)}</span></div>
              <div class="fs10 muted">${esc(a.type)} · ${esc(a.currency)} · ${esc(a.status)}</div>
            </div>`).join("") : `<div class="fs10 muted">No accounts.</div>`}
            <button class="btn btn-ghost btn-sm btn-block mt8" id="mOpen">Open additional account</button>
          </div>
        </div>
        <div class="divider"></div>
        <div class="flex wrap" style="gap:8px">
          <button class="btn btn-ghost btn-sm" id="mEdit">Edit profile</button>
          <button class="btn btn-ghost btn-sm" id="mPass">Reset password</button>
          <button class="btn btn-green btn-sm" id="mCredit">Credit</button>
          <button class="btn btn-red btn-sm" id="mDebit">Debit</button>
          <button class="btn btn-ghost btn-sm" id="mToggle">${u.status === "active" ? "Suspend" : "Activate"}</button>
        </div>`,
      footer: `<button class="btn btn-ghost" data-close>Close</button>`
    });

    $("#mOpen").onclick = () => {
      GP.modal({
        title: "Open additional account",
        body: `<div class="field"><label>Currency</label><select id="oCur">${GP_CURRENCIES.map(c => `<option value="${esc(c.code)}">${esc(c.code)} — ${esc(c.name)}</option>`).join("")}</select></div>
               <div class="field"><label>Type</label><select id="oType"><option>Current</option><option>Savings</option><option>Corporate</option><option>Domiciliary</option><option>Trading</option><option>Profit</option></select></div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="oGo">Open account</button>`
      });
      $("#oGo").onclick = () => {
        const a = GP.openAccount(u.id, $("#oCur").value, $("#oType").value);
        GP.audit("ACCOUNT_OPEN_OWNER", u.email + " — " + a.number, owner.email);
        GP.toast("Account " + a.number + " opened.", "ok");
        $(".modal-back").remove(); manageCustomer(userId);
      };
    };

    $("#mEdit").onclick = () => {
      GP.modal({
        title: "Edit profile",
        body: `<div class="field"><label>Full name</label><input id="eName" value="${esc(u.name)}"></div>
          <div class="field"><label>Phone</label><input id="ePhone" value="${esc(u.phone || "")}"></div>
          <div class="field"><label>Address</label><input id="eAddr" value="${esc(u.address || "")}"></div>
          <div class="field"><label>Country</label><input id="eCountry" value="${esc(u.country || "")}"></div>
          <div class="field"><label>BVN</label><input id="eBvn" value="${esc(u.bvn || "")}" maxlength="11"></div>
          <div class="field"><label>KYC</label><select id="eKyc">${["unverified", "pending", "verified"].map(k => `<option ${u.kyc === k ? "selected" : ""}>${k}</option>`).join("")}</select></div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="eGo">Save</button>`
      });
      $("#eGo").onclick = () => {
        u.name = $("#eName").value.trim() || u.name;
        u.phone = $("#ePhone").value.trim();
        u.address = $("#eAddr").value.trim();
        u.country = $("#eCountry").value.trim();
        u.bvn = $("#eBvn").value.trim();
        u.kyc = $("#eKyc").value;
        GP.audit("CUSTOMER_EDITED", u.email, owner.email);
        GP.save(); GP.toast("Profile updated.", "ok");
        $(".modal-back").remove(); manageCustomer(userId);
      };
    };

    $("#mPass").onclick = () => {
      GP.modal({
        title: "Reset password",
        body: `<div class="field"><label>New temporary password</label><input id="rPass" placeholder="Minimum 10 characters"></div>
               <div class="notice notice-amber" style="font-size:11px">The customer will be required to change this password at next sign-in.</div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="rGo">Reset</button>`
      });
      $("#rGo").onclick = async () => {
        const p = $("#rPass").value;
        if (p.length < 10) return GP.toast("Minimum 10 characters.", "err");
        u.salt = GP.uid("S");
        u.passwordHash = await GP.hashPassword(p, u.salt);
        u.mustChange = true;
        GP.audit("PASSWORD_RESET", u.email + " by owner", owner.email);
        GP.save(); GP.toast("Password reset.", "ok");
        $(".modal-back").remove();
      };
    };

    const adjust = (dir) => {
      const opts = accs.map(a => `<option value="${esc(a.id)}">${esc(a.number)} · ${esc(a.currency)} · ${fmt(GP.balance(a.id), a.currency)}</option>`).join("");
      if (!opts) return GP.toast("This customer has no account.", "err");
      GP.modal({
        title: (dir === "credit" ? "Credit" : "Debit") + " account",
        body: `<div class="field"><label>Account</label><select id="aAcc">${opts}</select></div>
          <div class="field"><label>Amount</label><input id="aAmt" inputmode="decimal" placeholder="0.00"></div>
          <div class="field"><label>Reason (recorded permanently)</label><input id="aWhy" placeholder="e.g. settlement of invoice GP-2291"></div>
          <div class="notice notice-amber" style="font-size:11px">This posts a balanced journal against GL-OWNER-EQUITY and is written to the audit chain with your identity.</div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn ${dir === "credit" ? "btn-green" : "btn-red"}" id="aGo">Post ${dir}</button>`
      });
      $("#aGo").onclick = () => {
        const acc = GP.acct($("#aAcc").value);
        const amt = GP.toMinor(parseFloat($("#aAmt").value || "0"), 2);
        const why = $("#aWhy").value.trim();
        if (!(amt > 0)) return GP.toast("Enter an amount.", "err");
        if (!why) return GP.toast("A reason is required.", "err");
        try {
          GP.adjustBalance(acc.id, amt, dir, why, owner.email);
          GP.toast("Posted.", "ok");
          $(".modal-back").remove(); manageCustomer(userId);
        } catch (e) { GP.toast(e.message, "err"); }
      };
    };
    $("#mCredit").onclick = () => adjust("credit");
    $("#mDebit").onclick = () => adjust("debit");

    $("#mToggle").onclick = () => {
      u.status = u.status === "active" ? "suspended" : "active";
      GP.audit("CUSTOMER_STATUS", u.email + " → " + u.status, owner.email);
      GP.save(); GP.toast("Customer " + u.status + ".", "ok");
      $(".modal-back").remove(); manageCustomer(userId);
    };
  }

  /* ============================================================
     APPROVALS
     ============================================================ */
  function viewApprovals() {
    const pend = GP.state.withdrawals.filter(w => w.status === "awaiting_approval");
    const hist = GP.state.withdrawals.filter(w => w.status !== "awaiting_approval").slice(0, 30);
    return `
      <div class="notice notice-amber mb8">Every external payment is held here. Approval posts the ledger entry and marks the instruction <b>approved — pending provider</b>. No provider settlement is claimed until a provider confirms it.</div>
      <div class="card">
        <div class="card-h"><h3>Awaiting approval</h3><span class="badge badge-amber">${pend.length}</span></div>
        ${pend.length ? pend.map(w => {
          const u = GP.state.users.find(x => x.id === w.userId);
          return `<div class="audit-row">
            <div class="flex-b"><b>${esc(w.beneficiaryName)} · ${esc(w.bankName)}</b><span class="mono">${fmt(w.amount, w.currency)}</span></div>
            <div class="fs10 muted">${esc(w.beneficiaryAccount)} · ${esc(w.narration || "")} · fee ${fmt(w.fee, w.currency)}</div>
            <div class="fs10 muted">Requested by ${esc(u ? u.name : w.requestedBy)} · ${GP.dt(w.requestedAt)} · ${esc(w.id)}</div>
            <div class="flex mt8" style="gap:7px">
              <button class="btn btn-green btn-sm" data-approve="${esc(w.id)}">Approve</button>
              <button class="btn btn-red btn-sm" data-reject="${esc(w.id)}">Reject</button>
            </div>
          </div>`;
        }).join("") : empty("Nothing awaiting approval", "New external payment instructions will appear here.", "check")}
      </div>
      <div class="card">
        <div class="card-h"><h3>Decision history</h3></div>
        ${hist.length ? hist.map(w => `<div class="audit-row">
          <div class="flex-b"><b>${esc(w.beneficiaryName)}</b><span>${badge(w.status)}</span></div>
          <div class="fs10 muted">${fmt(w.amount, w.currency)} · ${esc(w.bankName)} · ${esc(w.beneficiaryAccount)}</div>
          <div class="fs10 muted">${w.approvedBy ? "Decided by " + esc(w.approvedBy) + " · " + GP.dt(w.approvedAt) : ""} ${w.reason ? "· " + esc(w.reason) : ""}</div>
        </div>`).join("") : `<div class="fs10 muted">No decisions yet.</div>`}
      </div>
    `;
  }

  function wireApprovals() {
    $$("[data-approve]").forEach(b => b.onclick = () => {
      const w = GP.state.withdrawals.find(x => x.id === b.getAttribute("data-approve"));
      if (!w) return;
      GP.confirm("Approve external payment",
        `Approve ${fmt(w.amount, w.currency)} to ${w.beneficiaryName} at ${w.bankName} (${w.beneficiaryAccount})? This posts the ledger entry immediately.`,
        () => {
          try {
            GP.approveWithdrawal(w.id, owner.email);
            GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: w.userId, title: "Payment approved", body: fmt(w.amount, w.currency) + " to " + w.beneficiaryName + " approved, awaiting provider settlement.", ts: now() });
            GP.save(); GP.toast("Approved.", "ok"); route("approvals");
          } catch (e) { GP.toast(e.message, "err"); }
        });
    });
    $$("[data-reject]").forEach(b => b.onclick = () => {
      const w = GP.state.withdrawals.find(x => x.id === b.getAttribute("data-reject"));
      if (!w) return;
      GP.modal({
        title: "Reject payment",
        body: `<div class="field"><label>Reason (required)</label><input id="rjWhy" placeholder="Why is this rejected?"></div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-red" id="rjGo">Reject</button>`
      });
      $("#rjGo").onclick = () => {
        const why = $("#rjWhy").value.trim();
        if (!why) return GP.toast("A reason is required.", "err");
        GP.rejectWithdrawal(w.id, owner.email, why);
        GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: w.userId, title: "Payment rejected", body: fmt(w.amount, w.currency) + " to " + w.beneficiaryName + " — " + why, ts: now() });
        GP.save(); GP.toast("Rejected.", "warn");
        $(".modal-back").remove(); route("approvals");
      };
    });
  }

  /* ============================================================
     TRANSACTIONS
     ============================================================ */
  function viewTransactions() {
    const list = GP.state.transactions;
    return `
      <div class="card">
        <div class="card-h"><h3>All transactions</h3><button class="btn btn-ghost btn-sm" id="expTx">Export CSV</button></div>
        <div class="search-box mb8">${GP.icon("search", 15)}<input id="txS" placeholder="Search serial, sender, beneficiary, bank"></div>
        <div id="txWrap">${list.length ? txnTable(list) : empty("No transactions", "Nothing has been posted yet.", "activity")}</div>
      </div>`;
  }
  function wireTransactions() {
    const s = $("#txS");
    if (s) s.oninput = () => {
      const q = s.value.toLowerCase();
      $$("#txWrap tbody tr").forEach(tr => tr.style.display = tr.textContent.toLowerCase().includes(q) ? "" : "none");
    };
    $("#expTx").onclick = () => {
      const rows = [["Serial", "Date", "Time", "Type", "Sender", "Sender account", "Beneficiary", "Beneficiary account", "Bank", "Amount", "Currency", "Fee", "Status", "Provider ref", "Signature"]];
      GP.state.transactions.forEach(t => rows.push([t.serial, GP.date(t.ts), GP.time(t.ts), t.type, t.senderName, t.senderAccount, t.beneficiaryName, t.beneficiaryAccount, t.receivingBank, GP.money(t.amount), t.currency, GP.money(t.fee || 0), t.status, t.providerRef, t.signature]));
      GP.download("global-pilgrim-all-transactions.csv", GP.csv(rows), "text/csv");
    };
  }

  /* ============================================================
     TRADING CONTROL
     ============================================================ */
  function viewTrading() {
    const s = GP.state.settings;
    const pos = GP.state.trading.positions.filter(p => p.status === "open");
    const hist = GP.state.trading.history.slice(0, 20);
    const totalPnl = GP.state.trading.history.reduce((a, h) => a + (h.pnl || 0), 0);
    return `
      <div class="g3">
        <div class="stat"><div class="stat-k">Trading engine</div><div class="stat-v">${s.tradingEnabled ? "Enabled" : "Disabled"}</div><div class="stat-s">Customer order entry</div></div>
        <div class="stat"><div class="stat-k">Managed robot</div><div class="stat-v">${s.robotEnabled ? "Running" : "Stopped"}</div><div class="stat-s">6-second supervised cycle</div></div>
        <div class="stat"><div class="stat-k">Realised P&L</div><div class="stat-v ${totalPnl >= 0 ? "gold" : "down"}">${fmt(totalPnl, "NGN")}</div><div class="stat-s">${GP.state.trading.history.length} closed trades</div></div>
      </div>

      <div class="card mt8">
        <div class="card-h"><h3>Controls</h3></div>
        <div class="flex wrap" style="gap:9px">
          <button class="btn ${s.tradingEnabled ? "btn-red" : "btn-green"}" id="tToggle">${s.tradingEnabled ? "Disable trading" : "Enable trading"}</button>
          <button class="btn ${s.robotEnabled ? "btn-red" : "btn-gold"}" id="rToggle">${s.robotEnabled ? "Stop robot" : "Start robot"}</button>
          <button class="btn btn-ghost" id="commBtn">Commission: ${s.commissionPct}%</button>
          <button class="btn btn-ghost" id="feeBtn">Transfer fee: ${s.transferFeePct}%</button>
        </div>
        <div class="notice notice-blue mt8" style="font-size:11px">The robot trades the house book only. Customer balances are never used by the robot and robot profit is not credited to customers. Customer profit is credited only after a position is closed and reconciled, net of the ${s.commissionPct}% commission.</div>
      </div>

      <div class="g2 mt8">
        <div class="card">
          <div class="card-h"><h3>Open positions</h3><span class="badge badge-blue">${pos.length}</span></div>
          ${pos.length ? pos.map(p => {
            const u = GP.state.users.find(x => x.id === p.userId);
            return `<div class="pos-row"><div><b>${esc(p.symbol)}</b> <span class="badge badge-${p.side === "buy" ? "green" : "red"}">${p.side}</span><div class="fs10 muted">${esc(u ? u.name : "—")} · ${p.qty} @ ${p.entry} · ${p.leverage}×</div></div><div class="right mono">${fmt(p.margin, "NGN")}</div></div>`;
          }).join("") : `<div class="fs10 muted">No open positions.</div>`}
        </div>
        <div class="card">
          <div class="card-h"><h3>Closed trades</h3></div>
          ${hist.length ? hist.map(h => `<div class="audit-row"><div class="flex-b"><b>${esc(h.symbol)} ${esc(h.side)}</b><span class="mono ${h.pnl >= 0 ? "up" : "down"}">${fmt(h.pnl, "NGN")}</span></div><div class="fs10 muted">${h.qty} @ ${h.entry} → ${h.exit} · ${GP.dt(h.ts)}</div></div>`).join("") : `<div class="fs10 muted">No closed trades.</div>`}
        </div>
      </div>`;
  }
  function wireTrading() {
    $("#tToggle").onclick = () => {
      GP.state.settings.tradingEnabled = !GP.state.settings.tradingEnabled;
      GP.audit("TRADING_TOGGLE", String(GP.state.settings.tradingEnabled), owner.email);
      GP.save(); route("trading");
    };
    $("#rToggle").onclick = () => {
      GP.state.settings.robotEnabled = !GP.state.settings.robotEnabled;
      GP.audit("ROBOT_TOGGLE", String(GP.state.settings.robotEnabled), owner.email);
      GP.save(); route("trading");
    };
    $("#commBtn").onclick = () => {
      GP.modal({
        title: "Commission rate",
        body: `<div class="field"><label>Percent of realised profit</label><input id="cmVal" value="${GP.state.settings.commissionPct}" inputmode="decimal"></div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="cmGo">Save</button>`
      });
      $("#cmGo").onclick = () => {
        const v = parseFloat($("#cmVal").value);
        if (!(v >= 0 && v <= 50)) return GP.toast("Enter 0–50.", "err");
        GP.state.settings.commissionPct = v;
        GP.audit("COMMISSION_SET", v + "%", owner.email);
        GP.save(); $(".modal-back").remove(); route("trading");
      };
    };
    $("#feeBtn").onclick = () => {
      GP.modal({
        title: "Transfer fee rate",
        body: `<div class="field"><label>Percent of transfer</label><input id="feVal" value="${GP.state.settings.transferFeePct}" inputmode="decimal"></div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="feGo">Save</button>`
      });
      $("#feGo").onclick = () => {
        const v = parseFloat($("#feVal").value);
        if (!(v >= 0 && v <= 5)) return GP.toast("Enter 0–5.", "err");
        GP.state.settings.transferFeePct = v;
        GP.audit("FEE_SET", v + "%", owner.email);
        GP.save(); $(".modal-back").remove(); route("trading");
      };
    };
  }

  /* ============================================================
     MINING CONTROL
     ============================================================ */
  function viewMining() {
    const s = GP.state.settings;
    const rewards = GP.state.mining.rewards;
    const total = rewards.reduce((a, r) => a + r.amount, 0);
    const wallets = Object.keys(GP.state.mining.wallets).length;
    return `
      <div class="g3">
        <div class="stat"><div class="stat-k">Mining engine</div><div class="stat-v">${s.miningEnabled ? "Active" : "Idle"}</div><div class="stat-s">PGC chain · id 7777</div></div>
        <div class="stat"><div class="stat-k">Blocks produced</div><div class="stat-v">${GP.state.mining.blocks.length}</div><div class="stat-s">Chain height</div></div>
        <div class="stat"><div class="stat-k">Rewards distributed</div><div class="stat-v">${total.toFixed(8)}</div><div class="stat-s">${wallets} wallets</div></div>
      </div>
      <div class="card mt8">
        <div class="card-h"><h3>Controls</h3></div>
        <div class="flex wrap" style="gap:9px">
          <button class="btn ${s.miningEnabled ? "btn-red" : "btn-green"}" id="mToggle">${s.miningEnabled ? "Stop engine" : "Start engine"}</button>
          <button class="btn btn-ghost" id="mMint">Mint block</button>
        </div>
        <div class="notice notice-amber mt8" style="font-size:11px">Starting the engine activates the PGC chain module. A block reward is credited only when a block is actually produced and its hash recorded. No reward is ever pre-filled.</div>
      </div>
      <div class="card">
        <div class="card-h"><h3>Wallets</h3></div>
        ${wallets ? Object.keys(GP.state.mining.wallets).map(uid => {
          const u = GP.state.users.find(x => x.id === uid);
          const rw = rewards.filter(r => r.userId === uid).reduce((a, r) => a + r.amount, 0);
          return `<div class="audit-row"><div class="flex-b"><b>${esc(u ? u.name : uid)}</b><span class="mono">${rw.toFixed(8)} PGC</span></div><div class="fs10 mono muted">${esc(GP.state.mining.wallets[uid])}</div></div>`;
        }).join("") : `<div class="fs10 muted">No PGC wallets generated yet.</div>`}
      </div>
      <div class="card">
        <div class="card-h"><h3>Blocks</h3></div>
        ${GP.state.mining.blocks.length ? GP.state.mining.blocks.slice(0, 15).map(b => `<div class="audit-row"><div class="flex-b"><b>#${b.height}</b><span class="fs10 muted">${GP.dt(b.ts)}</span></div><div class="fs10 mono muted">${esc(b.hash)}</div></div>`).join("") : `<div class="fs10 muted">No blocks produced.</div>`}
      </div>`;
  }
  function wireMining() {
    $("#mToggle").onclick = () => {
      GP.state.settings.miningEnabled = !GP.state.settings.miningEnabled;
      GP.audit("MINING_TOGGLE", String(GP.state.settings.miningEnabled), owner.email);
      GP.save(); route("mining");
    };
    $("#mMint").onclick = () => {
      if (!GP.state.settings.miningEnabled) return GP.toast("Start the engine first.", "err");
      const height = GP.state.mining.blocks.length + 1;
      const prev = height > 1 ? GP.state.mining.blocks[0].hash : "0".repeat(64);
      const ts = now();
      const hash = GP_SHA256(prev + "|" + height + "|" + ts);
      const reward = 12.5;
      GP.state.mining.blocks.unshift({ height, hash, prev, ts, reward });
      const wallets = Object.keys(GP.state.mining.wallets);
      if (wallets.length) {
        const per = reward / wallets.length;
        wallets.forEach(uid => GP.state.mining.rewards.unshift({ id: GP.uid("RWD"), userId: uid, amount: per, block: height, hash: hash.slice(0, 24), ts }));
      }
      GP.audit("BLOCK_MINED", "#" + height + " " + hash.slice(0, 24), owner.email);
      GP.save(); GP.toast("Block #" + height + " produced.", "ok"); route("mining");
    };
  }

  /* ============================================================
     BANKS
     ============================================================ */
  function viewBanks() {
    const list = allBanks();
    const hidden = GP.state.settings.hiddenBanks || [];
    return `
      <div class="card">
        <div class="card-h"><h3>Bank directory</h3><button class="btn btn-gold btn-sm" id="addBank">${GP.icon("plus", 14)} Add institution</button></div>
        <div class="notice notice-blue mb8" style="font-size:11px">A bank is marked <b>live</b> only when a production adapter and credential are installed. Fidelity Bank (070) is retained for historical records but excluded from customer selection.</div>
        <div class="search-box mb8">${GP.icon("search", 15)}<input id="bS" placeholder="Search bank name or code"></div>
        <div class="tbl-wrap" style="max-height:560px;overflow:auto"><table id="bTable">
          <thead><tr><th>Bank</th><th>Code</th><th>NIP</th><th>SWIFT</th><th>Type</th><th>Customer visible</th><th>Connection</th><th></th></tr></thead>
          <tbody>${list.map(b => {
            const isHidden = hidden.indexOf(b.code) > -1;
            return `<tr data-b="${esc((b.name + " " + b.code).toLowerCase())}">
              <td><b>${esc(b.name)}</b></td>
              <td class="mono">${esc(b.code)}</td>
              <td class="mono fs10">${esc(b.nip || "—")}</td>
              <td class="mono fs10">${esc(b.swift || "—")}</td>
              <td>${esc(b.type || (b.internal ? "Internal" : "Commercial"))}</td>
              <td>${isHidden ? badge("revoked") : badge("active")}</td>
              <td>${b.live ? badge("live") : badge("pending")}</td>
              <td><button class="btn btn-ghost btn-sm" data-btoggle="${esc(b.code)}">${isHidden ? "Show" : "Hide"}</button></td>
            </tr>`;
          }).join("")}</tbody></table></div>
      </div>`;
  }
  function wireBanks() {
    const s = $("#bS");
    if (s) s.oninput = () => {
      const q = s.value.toLowerCase();
      $$("#bTable tbody tr").forEach(tr => tr.style.display = tr.getAttribute("data-b").includes(q) ? "" : "none");
    };
    if (!GP.state.settings.hiddenBanks) GP.state.settings.hiddenBanks = ["070"];
    $$("[data-btoggle]").forEach(btn => btn.onclick = () => {
      const code = btn.getAttribute("data-btoggle");
      const h = GP.state.settings.hiddenBanks;
      const i = h.indexOf(code);
      if (i > -1) h.splice(i, 1); else h.push(code);
      GP.audit("BANK_VISIBILITY", code + " → " + (i > -1 ? "visible" : "hidden"), owner.email);
      GP.save(); route("banks");
    });
    $("#addBank").onclick = () => {
      GP.modal({
        title: "Add institution",
        body: `<div class="field"><label>Bank name</label><input id="bkName"></div>
          <div class="form-row"><div class="field"><label>Code</label><input id="bkCode" maxlength="6"></div>
          <div class="field"><label>NIP code</label><input id="bkNip" maxlength="6"></div></div>
          <div class="field"><label>SWIFT / BIC</label><input id="bkSwift" maxlength="11"></div>
          <div class="field"><label>Type</label><select id="bkType"><option>Commercial</option><option>Microfinance</option><option>Payment Service Bank</option><option>Mobile Money</option><option>International</option></select></div>
          <div class="notice notice-amber" style="font-size:11px">Added institutions are directory entries only. They are not marked live until an adapter is certified.</div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="bkGo">Add</button>`
      });
      $("#bkGo").onclick = () => {
        const name = $("#bkName").value.trim(), code = $("#bkCode").value.trim();
        if (!name || !code) return GP.toast("Name and code are required.", "err");
        if (allBanks().some(b => b.code === code)) return GP.toast("That code already exists.", "err");
        GP.state.banks.push({ name, code, nip: $("#bkNip").value.trim(), swift: $("#bkSwift").value.trim().toUpperCase(), type: $("#bkType").value, live: false });
        GP.audit("BANK_ADDED", name + " " + code, owner.email);
        GP.save(); $(".modal-back").remove(); route("banks");
      };
    };
  }

  /* ============================================================
     CURRENCIES
     ============================================================ */
  function viewCurrencies() {
    return `
      <div class="card">
        <div class="card-h"><h3>Currency directory</h3><span class="fs10 muted">${GP_CURRENCIES.length} ISO 4217 entries · FX ${badge(GP.market.fxStatus === "live" ? "live" : "unavailable")}</span></div>
        <div class="search-box mb8">${GP.icon("search", 15)}<input id="cuS" placeholder="Search code or name"></div>
        <div class="tbl-wrap" style="max-height:520px;overflow:auto"><table id="cuT">
          <thead><tr><th>Code</th><th>Name</th><th>Symbol</th><th class="right">1 USD =</th><th>Accounts</th></tr></thead>
          <tbody>${GP_CURRENCIES.map(c => {
            const r = GP.market.rate(c.code);
            const n = GP.state.accounts.filter(a => a.currency === c.code).length;
            return `<tr data-cu="${esc((c.code + " " + c.name).toLowerCase())}">
              <td class="mono">${esc(c.code)}</td><td>${esc(c.name)}</td><td>${esc(c.symbol)}</td>
              <td class="right mono">${r ? r.toFixed(4) : "—"}</td><td>${n}</td></tr>`;
          }).join("")}</tbody></table></div>
      </div>`;
  }
  function wireCurrencies() {
    const s = $("#cuS");
    if (s) s.oninput = () => {
      const q = s.value.toLowerCase();
      $$("#cuT tbody tr").forEach(tr => tr.style.display = tr.getAttribute("data-cu").includes(q) ? "" : "none");
    };
  }

  /* ============================================================
     LEDGER
     ============================================================ */
  function viewLedger() {
    const tb = GP.trialBalance();
    const chk = GP.ledgerIntegrity();
    return `
      <div class="g3">
        <div class="stat"><div class="stat-k">Journal entries</div><div class="stat-v">${GP.state.ledger.length}</div><div class="stat-s">Immutable hash-chained</div></div>
        <div class="stat"><div class="stat-k">Debits = credits</div><div class="stat-v">${chk.ok ? "Yes" : "No"}</div><div class="stat-s">${chk.ok ? "Ledger is balanced" : "Imbalance " + chk.imbalance}</div></div>
        <div class="stat"><div class="stat-k">Accounts</div><div class="stat-v">${GP.state.accounts.length}</div><div class="stat-s">${GP.state.accounts.filter(a => a.control).length} control accounts</div></div>
      </div>
      <div class="card mt8">
        <div class="card-h"><h3>Trial balance</h3><button class="btn btn-ghost btn-sm" id="expTb">Export</button></div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Account</th><th>Name</th><th>Type</th><th class="right">Debit</th><th class="right">Credit</th></tr></thead>
          <tbody>${tb.rows.map(r => `<tr>
            <td class="mono fs10">${esc(r.account)}</td><td>${esc(r.name)}</td><td class="fs10">${esc(r.type)}</td>
            <td class="right mono">${r.dr ? GP.money(r.dr) : ""}</td>
            <td class="right mono">${r.cr ? GP.money(r.cr) : ""}</td></tr>`).join("")}</tbody>
          <tfoot><tr><th colspan="3">Totals</th><th class="right mono">${GP.money(tb.dr)}</th><th class="right mono">${GP.money(tb.cr)}</th></tr></tfoot>
        </table></div>
      </div>
      <div class="card">
        <div class="card-h"><h3>Recent journal entries</h3></div>
        ${GP.state.ledger.slice(-25).reverse().map(e => `<div class="audit-row">
          <div class="flex-b"><b>${esc(e.memo)}</b><span class="fs10 muted">${GP.dt(e.ts)}</span></div>
          <div class="fs10 mono muted">${e.lines.map(l => esc(l.account) + " " + (l.dr ? "DR " + GP.money(l.dr) : "CR " + GP.money(l.cr)) + " " + esc(l.currency)).join(" · ")}</div>
          <div class="fs10 mono muted">hash ${esc(e.hash.slice(0, 32))}…</div>
        </div>`).join("")}
      </div>`;
  }
  function wireLedger() {
    $("#expTb").onclick = () => {
      const tb = GP.trialBalance();
      const rows = [["Account", "Name", "Type", "Debit", "Credit"]];
      tb.rows.forEach(r => rows.push([r.account, r.name, r.type, GP.money(r.dr), GP.money(r.cr)]));
      rows.push(["", "", "TOTAL", GP.money(tb.dr), GP.money(tb.cr)]);
      GP.download("trial-balance.csv", GP.csv(rows), "text/csv");
    };
  }

  /* ============================================================
     STATEMENTS
     ============================================================ */
  function viewStatements() {
    const custAccs = GP.state.accounts.filter(a => a.userId);
    const liabilities = custAccs.reduce((s, a) => s + Math.max(0, -signed(a.id)), 0);
    const settlement = signed("GL-SETTLEMENT");
    const clearing = signed("GL-TRADING-PNL");
    const equity = -signed("GL-OWNER-EQUITY");
    const income = -signed("GL-FEE-INCOME");
    const assets = Math.max(0, settlement) + Math.max(0, clearing);
    return `
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>Statement of financial position</h3></div>
          <div class="kv"><span>Settlement assets</span><b class="mono">${fmt(Math.max(0, settlement), "NGN")}</b></div>
          <div class="kv"><span>Trading clearing</span><b class="mono">${fmt(clearing, "NGN")}</b></div>
          <div class="kv"><span><b>Total assets</b></span><b class="mono">${fmt(assets, "NGN")}</b></div>
          <div class="divider"></div>
          <div class="kv"><span>Customer deposits</span><b class="mono">${fmt(liabilities, "NGN")}</b></div>
          <div class="kv"><span>Owner equity</span><b class="mono">${fmt(equity, "NGN")}</b></div>
          <div class="kv"><span>Retained earnings</span><b class="mono">${fmt(income, "NGN")}</b></div>
          <div class="kv"><span><b>Total liabilities &amp; equity</b></span><b class="mono">${fmt(liabilities + equity + income, "NGN")}</b></div>
          <div class="notice ${Math.abs(assets - (liabilities + equity + income)) < 2 ? "notice-green" : "notice-red"} mt8" style="font-size:11px">
            ${Math.abs(assets - (liabilities + equity + income)) < 2 ? "Balance sheet reconciles to the ledger." : "Balance sheet does not reconcile — investigate the ledger."}
          </div>
        </div>
        <div class="card">
          <div class="card-h"><h3>Profit &amp; loss</h3></div>
          <div class="kv"><span>Fee income</span><b class="mono">${fmt(income, "NGN")}</b></div>
          <div class="kv"><span>Commission income</span><b class="mono">included above</b></div>
          <div class="kv"><span>Operating expenses</span><b class="mono">${fmt(0, "NGN")}</b></div>
          <div class="kv"><span><b>Net result</b></span><b class="mono gold">${fmt(income, "NGN")}</b></div>
          <div class="hint mt8">Income is recognised only when a fee or commission journal is posted. No projected or guaranteed profit is included.</div>
        </div>
      </div>
      <div class="card">
        <div class="card-h"><h3>Customer balances</h3></div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Customer</th><th>Account</th><th>Currency</th><th class="right">Balance</th></tr></thead>
          <tbody>${custAccs.map(a => {
            const u = GP.state.users.find(x => x.id === a.userId);
            return `<tr><td>${esc(u ? u.name : "—")}</td><td class="mono">${esc(a.number)}</td><td>${esc(a.currency)}</td><td class="right mono">${fmt(GP.balance(a.id), a.currency)}</td></tr>`;
          }).join("")}</tbody></table></div>
      </div>`;
  }

  /* ============================================================
     AUDIT
     ============================================================ */
  function viewAudit() {
    const chk = GP.verifyAudit();
    return `
      <div class="card">
        <div class="card-h"><h3>Tamper-evident audit chain</h3><span>${chk.ok ? badge("verified") : badge("failed")}</span></div>
        <div class="kv"><span>Entries</span><b>${chk.count}</b></div>
        <div class="kv"><span>Chain state</span><b>${chk.ok ? "Intact — every hash links to its predecessor" : "Broken at entry " + chk.brokenAt}</b></div>
        <div class="flex mt8" style="gap:8px"><button class="btn btn-ghost btn-sm" id="expAudit">Export audit log</button></div>
      </div>
      <div class="card">
        <div class="card-h"><h3>Audit log</h3></div>
        <div class="search-box mb8">${GP.icon("search", 15)}<input id="aS" placeholder="Search action, actor or detail"></div>
        <div style="max-height:600px;overflow:auto" id="aWrap">
          ${GP.state.audit.slice().reverse().map(a => `<div class="audit-row" data-a="${esc((a.action + " " + a.actor + " " + a.detail).toLowerCase())}">
            <div class="flex-b"><b>${esc(a.action.replace(/_/g, " "))}</b><span class="fs10 muted">${GP.dt(a.ts)}</span></div>
            <div class="fs10 muted">${esc(a.detail)}</div>
            <div class="fs10 mono muted">#${a.seq} · ${esc(a.actor)} · ${esc(a.hash.slice(0, 28))}…</div>
          </div>`).join("")}
        </div>
      </div>`;
  }
  function wireAudit() {
    const s = $("#aS");
    if (s) s.oninput = () => {
      const q = s.value.toLowerCase();
      $$("#aWrap .audit-row").forEach(r => r.style.display = r.getAttribute("data-a").includes(q) ? "" : "none");
    };
    $("#expAudit").onclick = () => {
      const rows = [["Seq", "Timestamp", "Actor", "Action", "Detail", "Prev hash", "Hash"]];
      GP.state.audit.forEach(a => rows.push([a.seq, GP.dt(a.ts), a.actor, a.action, a.detail, a.prev, a.hash]));
      GP.download("audit-log.csv", GP.csv(rows), "text/csv");
    };
  }

  /* ============================================================
     SIGNALS & API
     ============================================================ */
  const WORDS = ["pilgrim", "signal", "ledger", "north", "anchor", "vault", "orbit", "cipher", "harbor", "summit", "beacon", "falcon", "granite", "ivory", "juniper", "kestrel", "lantern", "meridian", "nebula", "onyx", "pioneer", "quartz", "raven", "sable", "tundra", "umber", "vertex", "willow", "xenon", "yarrow", "zephyr", "amber", "basalt", "cobalt", "delta", "ember", "flint", "garnet", "hollow", "indigo"];

  function makeToken() {
    const out = [];
    for (let i = 0; i < 15; i++) out.push(WORDS[Math.floor(Math.random() * WORDS.length)]);
    return out.join("-");
  }

  function viewSignals() {
    return `
      <div class="notice notice-blue mb8">A project receives a 15-word signal token and a project key. The token is embedded in the customer's page and validated against this registry on every request. Changing one word invalidates the token for that project only.</div>
      <div class="card">
        <div class="card-h"><h3>Registered projects</h3><button class="btn btn-gold btn-sm" id="newProj">${GP.icon("plus", 14)} Register project</button></div>
        ${GP.state.projects.length ? GP.state.projects.map(p => `
          <div class="audit-row">
            <div class="flex-b"><b>${esc(p.name)}</b>${badge(p.status)}</div>
            <div class="fs10 muted">${esc(p.domain)} · created ${GP.date(p.createdAt)} · expires ${p.expiresAt ? GP.date(p.expiresAt) : "never"}</div>
            <div class="fs10 mono" style="word-break:break-all;color:var(--gold)">${esc(p.token)}</div>
            <div class="fs10 mono muted">key ${esc(p.key)}</div>
            <div class="flex mt8" style="gap:7px;flex-wrap:wrap">
              <button class="btn btn-ghost btn-sm" data-snippet="${esc(p.id)}">Snippet</button>
              <button class="btn btn-ghost btn-sm" data-pstatus="${esc(p.id)}">${p.status === "approved" ? "Suspend" : "Approve"}</button>
              <button class="btn btn-red btn-sm" data-prevoke="${esc(p.id)}">Revoke</button>
            </div>
          </div>`).join("") : empty("No projects registered", "Register a project to issue its first signal token.", "key")}
      </div>
      <div class="card">
        <div class="card-h"><h3>Connection methods</h3></div>
        <div class="g2">
          <div><div class="kv"><span>HTTPS API</span><b>${badge("pending")}</b></div>
          <div class="kv"><span>Webhooks</span><b>${badge("pending")}</b></div>
          <div class="kv"><span>Email gateway</span><b>${badge("pending")}</b></div>
          <div class="kv"><span>Server-to-server</span><b>${badge("pending")}</b></div></div>
          <div><div class="kv"><span>Wi-Fi / Ethernet</span><b>${badge("pending")}</b></div>
          <div class="kv"><span>Bluetooth / radio</span><b>${badge("pending")}</b></div>
          <div class="kv"><span>Financial network adapters</span><b>${badge("pending")}</b></div>
          <div class="kv"><span>Master secret exposure</span><b>${badge("verified")} none in HTML</b></div></div>
        </div>
        <div class="hint mt8">Only the project token is ever placed in a customer page. The master secret stays on the server and is never rendered into public HTML.</div>
      </div>`;
  }

  function wireSignals() {
    $("#newProj").onclick = () => {
      GP.modal({
        title: "Register project",
        body: `<div class="field"><label>Project name</label><input id="pName" placeholder="e.g. Pilgrim Merchant Gateway"></div>
          <div class="field"><label>Domain / endpoint</label><input id="pDomain" placeholder="merchant.example.com"></div>
          <div class="field"><label>Token lifetime</label><select id="pLife"><option value="30">30 days</option><option value="90">90 days</option><option value="365">1 year</option><option value="0">No expiry</option></select></div>
          <div class="notice notice-blue" style="font-size:11px">The 15-word token is generated now and bound to this project. Approval is required before it becomes active.</div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="pGo">Generate token</button>`
      });
      $("#pGo").onclick = () => {
        const name = $("#pName").value.trim(), domain = $("#pDomain").value.trim();
        if (!name || !domain) return GP.toast("Name and domain are required.", "err");
        const days = parseInt($("#pLife").value, 10);
        const p = {
          id: GP.uid("PRJ"), name, domain, token: makeToken(),
          key: "gpk_" + GP_SHA256(name + domain + Date.now()).slice(0, 24),
          status: "pending", createdAt: now(),
          expiresAt: days ? now() + days * 86400000 : null,
          calls: 0, lastSeen: null
        };
        GP.state.projects.push(p);
        GP.audit("PROJECT_REGISTERED", name + " " + domain, owner.email);
        GP.save(); $(".modal-back").remove(); route("signals");
      };
    };
    $$("[data-snippet]").forEach(b => b.onclick = () => {
      const p = GP.state.projects.find(x => x.id === b.getAttribute("data-snippet"));
      if (!p) return;
      const snippet = `<script>GP_SIGNAL("${p.token}");</script>\n<script src="https://signal.globalpilgrim.example/gp.js" data-project="${p.key}" async></script>`;
      GP.modal({
        title: "Installation snippet",
        wide: true,
        body: `<div class="fs10 muted mb8">Paste this before the closing &lt;/body&gt; tag. The token is bound to ${esc(p.domain)}.</div>
          <pre class="term" style="white-space:pre-wrap;font-size:11px">${esc(snippet)}</pre>
          <div class="notice notice-amber mt8" style="font-size:11px">Replace the example host with the production signal host issued to you. The snippet carries only the project token — never the master secret.</div>`,
        footer: `<button class="btn btn-ghost" data-close>Close</button><button class="btn btn-gold" id="cpSnip">Copy</button>`
      });
      $("#cpSnip").onclick = () => GP.copy(snippet);
    });
    $$("[data-pstatus]").forEach(b => b.onclick = () => {
      const p = GP.state.projects.find(x => x.id === b.getAttribute("data-pstatus"));
      p.status = p.status === "approved" ? "suspended" : "approved";
      GP.audit("PROJECT_STATUS", p.name + " → " + p.status, owner.email);
      GP.save(); route("signals");
    });
    $$("[data-prevoke]").forEach(b => b.onclick = () => {
      const p = GP.state.projects.find(x => x.id === b.getAttribute("data-prevoke"));
      GP.confirm("Revoke project", "Revoke " + p.name + "? Its token will stop validating immediately.", () => {
        p.status = "revoked";
        GP.audit("PROJECT_REVOKED", p.name, owner.email);
        GP.save(); route("signals");
      }, true);
    });
  }

  /* ============================================================
     DOCUMENTS
     ============================================================ */
  const DOC_TYPES = [
    "Certificate of Incorporation", "Trademark Registration", "Tax Registration (TIN)",
    "Banking Licence", "Payment Provider Approval", "Card Network Agreement",
    "Blockchain Documentation", "Trading / Brokerage Authorisation",
    "Security Certification", "Regulatory Correspondence"
  ];

  function viewDocuments() {
    return `
      <div class="notice notice-amber mb8">This centre records documents that actually exist. No government approval, licence or court order is ever manufactured. A document shows <b>verified</b> only after its issuing authority and reference are checked.</div>
      <div class="card">
        <div class="card-h"><h3>Document register</h3><button class="btn btn-gold btn-sm" id="newDoc">${GP.icon("plus", 14)} Record document</button></div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Type</th><th>Issuing authority</th><th>Reference</th><th>Issued</th><th>Expires</th><th>Status</th></tr></thead>
          <tbody>${DOC_TYPES.map(t => {
            const d = GP.state.documents.find(x => x.type === t);
            return `<tr>
              <td><b>${esc(t)}</b></td>
              <td>${d ? esc(d.authority) : `<span class="muted">Not on file</span>`}</td>
              <td class="mono fs10">${d ? esc(d.reference) : "—"}</td>
              <td>${d ? esc(d.issued) : "—"}</td>
              <td>${d ? esc(d.expires || "—") : "—"}</td>
              <td>${d ? badge(d.status) : badge("unavailable")}</td>
            </tr>`;
          }).join("")}</tbody>
        </table></div>
      </div>
      <div class="card">
        <div class="card-h"><h3>Ownership record</h3></div>
        <div class="kv"><span>Institution</span><b>Global Pilgrim Bank Plc</b></div>
        <div class="kv"><span>Owner</span><b>Olawale Abdul-Ganiyu Adeshina</b></div>
        <div class="kv"><span>Platform</span><b>GLOBAL PILGRIM</b></div>
        <div class="kv"><span>Tagline</span><b>Global Financial, Trading &amp; Blockchain Infrastructure</b></div>
        <div class="kv"><span>Transaction stamp</span><b>Global Pilgrim — owned by Olawale Abdul-Ganiyu Adeshina</b></div>
        <div class="kv"><span>Contact</span><b>${esc(GP_CONFIG.ownerEmail)} · ${esc(GP_CONFIG.ownerPhone)}</b></div>
      </div>`;
  }

  function wireDocuments() {
    $("#newDoc").onclick = () => {
      GP.modal({
        title: "Record document",
        body: `<div class="field"><label>Document type</label><select id="dType">${DOC_TYPES.map(t => `<option>${esc(t)}</option>`).join("")}</select></div>
          <div class="field"><label>Issuing authority</label><input id="dAuth" placeholder="e.g. Corporate Affairs Commission"></div>
          <div class="field"><label>Registration reference</label><input id="dRef"></div>
          <div class="form-row"><div class="field"><label>Issue date</label><input type="date" id="dIss"></div>
          <div class="field"><label>Expiry date</label><input type="date" id="dExp"></div></div>
          <div class="field"><label>Verification status</label><select id="dStat"><option value="pending">Pending verification</option><option value="verified">Verified</option></select></div>
          <div class="notice notice-blue" style="font-size:11px">Only record documents you actually hold. Verification requires checking the reference with the issuing authority.</div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="dGo">Save record</button>`
      });
      $("#dGo").onclick = () => {
        const type = $("#dType").value, auth = $("#dAuth").value.trim(), ref = $("#dRef").value.trim();
        if (!auth || !ref) return GP.toast("Authority and reference are required.", "err");
        const existing = GP.state.documents.findIndex(x => x.type === type);
        const rec = { id: GP.uid("DOC"), type, authority: auth, reference: ref, issued: $("#dIss").value, expires: $("#dExp").value, status: $("#dStat").value, ts: now() };
        if (existing > -1) GP.state.documents[existing] = rec; else GP.state.documents.push(rec);
        GP.audit("DOCUMENT_RECORDED", type + " " + ref, owner.email);
        GP.save(); $(".modal-back").remove(); route("documents");
      };
    };
  }

  /* ============================================================
     TERMINAL
     ============================================================ */
  function viewTerminal() {
    return `
      <div class="card" style="padding:0;overflow:hidden">
        <div class="card-h" style="padding:14px 16px;margin:0"><h3>Pilgrim Terminal</h3><span class="fs10 muted">owner console · type <b>help</b></span></div>
        <div class="term" id="term">
          <div class="term-b" id="termOut">GLOBAL PILGRIM TERMINAL v1.0
Owner session established. Type "help" for the command list.
</div>
          <div class="term-input">
            <span class="cursor-blink">›</span>
            <input id="termIn" autocomplete="off" spellcheck="false" placeholder="enter command">
            <button class="btn btn-gold btn-sm" id="termSend">Send</button>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-h"><h3>Command reference</h3></div>
        <div class="g2 fs10 muted">
          <div><div class="kv"><span>help</span><b>list commands</b></div>
          <div class="kv"><span>status</span><b>engine and ledger status</b></div>
          <div class="kv"><span>users</span><b>list customers</b></div>
          <div class="kv"><span>accounts &lt;email&gt;</span><b>accounts and balances</b></div>
          <div class="kv"><span>balance &lt;number&gt;</span><b>account balance</b></div>
          <div class="kv"><span>ledger</span><b>trial balance summary</b></div></div>
          <div><div class="kv"><span>approve &lt;id&gt;</span><b>approve payment</b></div>
          <div class="kv"><span>reject &lt;id&gt; &lt;reason&gt;</span><b>reject payment</b></div>
          <div class="kv"><span>credit &lt;number&gt; &lt;amt&gt; &lt;reason&gt;</span><b>credit</b></div>
          <div class="kv"><span>debit &lt;number&gt; &lt;amt&gt; &lt;reason&gt;</span><b>debit</b></div>
          <div class="kv"><span>robot on|off</span><b>managed robot</b></div>
          <div class="kv"><span>mining on|off</span><b>mining engine</b></div></div>
        </div>
      </div>`;
  }

  function termPrint(text, cls) {
    const out = $("#termOut");
    const div = document.createElement("div");
    div.className = "term-line " + (cls || "");
    div.textContent = text;
    out.appendChild(div);
    out.scrollTop = out.scrollHeight;
  }

  function termRun(raw) {
    const line = raw.trim();
    if (!line) return;
    termPrint("› " + line, "cmd");
    const parts = line.split(/\s+/);
    const c = parts[0].toLowerCase();
    const args = parts.slice(1);
    try {
      switch (c) {
        case "help":
          termPrint("help · status · users · accounts <email> · balance <number> · ledger · approve <id> · reject <id> <reason> · credit <number> <amount> <reason> · debit <number> <amount> <reason> · robot on|off · mining on|off · trading on|off · integrity · backup · clear");
          break;
        case "status": {
          const chk = GP.ledgerIntegrity(), aud = GP.verifyAudit();
          termPrint("ledger: " + (chk.ok ? "balanced" : "IMBALANCE " + chk.imbalance) + " | entries " + GP.state.ledger.length);
          termPrint("audit chain: " + (aud.ok ? "intact" : "BROKEN") + " | entries " + aud.count);
          termPrint("trading " + (GP.state.settings.tradingEnabled ? "ON" : "OFF") + " | robot " + (GP.state.settings.robotEnabled ? "ON" : "OFF") + " | mining " + (GP.state.settings.miningEnabled ? "ON" : "OFF"));
          termPrint("customers " + customers().length + " | pending approvals " + pendingCount());
          break;
        }
        case "users":
          customers().forEach(u => termPrint(u.name + " · " + u.email + " · " + u.status + " · " + accountsOf(u).length + " accounts"));
          if (!customers().length) termPrint("no customers");
          break;
        case "accounts": {
          const u = GP.findUser(args[0]);
          if (!u) { termPrint("user not found", "err"); break; }
          accountsOf(u).forEach(a => termPrint(a.number + " · " + a.type + " · " + a.currency + " · " + fmt(GP.balance(a.id), a.currency)));
          break;
        }
        case "balance": {
          const a = GP.accountByNumber(args[0]);
          if (!a) { termPrint("account not found", "err"); break; }
          termPrint(a.number + " " + fmt(GP.balance(a.id), a.currency));
          break;
        }
        case "ledger": {
          const tb = GP.trialBalance();
          termPrint("debits " + GP.money(tb.dr) + " | credits " + GP.money(tb.cr) + " | balanced " + (tb.dr === tb.cr));
          break;
        }
        case "approve": {
          const w = GP.approveWithdrawal(args[0], owner.email);
          termPrint("approved " + w.id + " · " + fmt(w.amount, w.currency) + " → " + w.beneficiaryName);
          break;
        }
        case "reject": {
          const w = GP.rejectWithdrawal(args[0], owner.email, args.slice(1).join(" ") || "no reason");
          termPrint("rejected " + w.id);
          break;
        }
        case "credit":
        case "debit": {
          const a = GP.accountByNumber(args[0]);
          if (!a) { termPrint("account not found", "err"); break; }
          const amt = GP.toMinor(parseFloat(args[1] || "0"));
          const why = args.slice(2).join(" ") || "terminal adjustment";
          GP.adjustBalance(a.id, amt, c, why, owner.email);
          termPrint(c + " posted " + fmt(amt, a.currency) + " on " + a.number);
          break;
        }
        case "robot":
          GP.state.settings.robotEnabled = args[0] === "on";
          GP.audit("ROBOT_TOGGLE", String(GP.state.settings.robotEnabled), owner.email);
          GP.save(); termPrint("robot " + (GP.state.settings.robotEnabled ? "running" : "stopped"));
          break;
        case "mining":
          GP.state.settings.miningEnabled = args[0] === "on";
          GP.audit("MINING_TOGGLE", String(GP.state.settings.miningEnabled), owner.email);
          GP.save(); termPrint("mining " + (GP.state.settings.miningEnabled ? "active" : "idle"));
          break;
        case "trading":
          GP.state.settings.tradingEnabled = args[0] === "on";
          GP.audit("TRADING_TOGGLE", String(GP.state.settings.tradingEnabled), owner.email);
          GP.save(); termPrint("trading " + (GP.state.settings.tradingEnabled ? "enabled" : "disabled"));
          break;
        case "integrity": {
          const chk = GP.ledgerIntegrity(), aud = GP.verifyAudit();
          termPrint("ledger " + (chk.ok ? "OK" : "FAIL") + " · audit " + (aud.ok ? "OK" : "FAIL"));
          break;
        }
        case "backup":
          GP.download("global-pilgrim-backup-" + Date.now() + ".json", JSON.stringify(GP.state, null, 2), "application/json");
          termPrint("backup exported");
          break;
        case "clear":
          $("#termOut").innerHTML = "";
          break;
        default:
          termPrint("unknown command: " + c + " — type help", "err");
      }
    } catch (e) {
      termPrint("error: " + e.message, "err");
    }
  }

  function wireTerminal() {
    const input = $("#termIn");
    const send = () => { termRun(input.value); input.value = ""; input.focus(); };
    $("#termSend").onclick = send;
    input.onkeydown = e => { if (e.key === "Enter") send(); };
    input.focus();
  }

  /* ============================================================
     SUPPORT
     ============================================================ */
  function viewSupport() {
    const list = GP.state.support.slice().reverse();
    return `
      <div class="card">
        <div class="card-h"><h3>Support inbox</h3><span class="badge badge-gold">${list.length}</span></div>
        ${list.length ? list.map(s => `<div class="audit-row">
          <div class="flex-b"><b>${esc(s.subject)}</b>${badge(s.status)}</div>
          <div class="fs10 muted">${esc(s.name)} · ${esc(s.email)} · ${GP.dt(s.ts)}</div>
          <div class="fs10 mt8">${esc(s.message)}</div>
          ${s.status === "open" ? `<button class="btn btn-ghost btn-sm mt8" data-resolve="${esc(s.id)}">Mark resolved</button>` : ""}
        </div>`).join("") : empty("Inbox empty", "Customer messages arrive here.", "mail")}
      </div>`;
  }
  function wireSupport() {
    $$("[data-resolve]").forEach(b => b.onclick = () => {
      const s = GP.state.support.find(x => x.id === b.getAttribute("data-resolve"));
      s.status = "resolved";
      GP.audit("SUPPORT_RESOLVED", s.subject, owner.email);
      GP.save(); route("support");
    });
  }

  /* ============================================================
     BACKUP
     ============================================================ */
  function viewBackup() {
    const chk = GP.ledgerIntegrity(), aud = GP.verifyAudit();
    return `
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>Export</h3></div>
          <p class="fs11 muted" style="line-height:1.6">Export a complete JSON snapshot of users, accounts, ledger, transactions, audit chain, projects and documents. Store it offline; it contains password hashes, not plaintext passwords.</p>
          <button class="btn btn-gold btn-block mt8" id="bkExport">${GP.icon("download", 15)} Download full backup</button>
          <button class="btn btn-ghost btn-block mt8" id="bkLedger">Export ledger journal (CSV)</button>
        </div>
        <div class="card">
          <div class="card-h"><h3>Integrity before backup</h3></div>
          <div class="kv"><span>Ledger balanced</span><b>${chk.ok ? badge("verified") : badge("failed")}</b></div>
          <div class="kv"><span>Audit chain</span><b>${aud.ok ? badge("verified") : badge("failed")}</b></div>
          <div class="kv"><span>Users</span><b>${GP.state.users.length}</b></div>
          <div class="kv"><span>Accounts</span><b>${GP.state.accounts.length}</b></div>
          <div class="kv"><span>Ledger entries</span><b>${GP.state.ledger.length}</b></div>
          <div class="kv"><span>Transactions</span><b>${GP.state.transactions.length}</b></div>
          <div class="notice notice-amber mt8" style="font-size:11px">Restore is intentionally not exposed in the browser. Recovery is performed server-side against PostgreSQL with the backup file, so a stolen session cannot overwrite the institution.</div>
        </div>
      </div>`;
  }
  function wireBackup() {
    $("#bkExport").onclick = () => {
      GP.audit("BACKUP_EXPORT", "Full state export", owner.email);
      GP.download("global-pilgrim-backup-" + Date.now() + ".json", JSON.stringify(GP.state, null, 2), "application/json");
    };
    $("#bkLedger").onclick = () => {
      const rows = [["Entry", "Timestamp", "Memo", "Account", "Debit", "Credit", "Currency", "Hash"]];
      GP.state.ledger.forEach((e, i) => e.lines.forEach(l => rows.push([i + 1, GP.dt(e.ts), e.memo, l.account, l.dr ? GP.money(l.dr) : "", l.cr ? GP.money(l.cr) : "", l.currency, e.hash])));
      GP.download("ledger-journal.csv", GP.csv(rows), "text/csv");
    };
  }

  /* ============================================================
     ROUTER
     ============================================================ */
  /* ============================================================
     WEBMAIL
     ============================================================ */
  function viewWebmail() {
    const mails = (GP.state.webmail || []).slice().sort((a, b) => b.ts - a.ts);
    const unread = mails.filter(m => !m.read).length;
    return `
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>Owner inbox</h3><span class="fs10 muted">${mails.length} message(s) · ${unread} unread</span></div>
          ${mails.length ? mails.map(m => `
            <div class="audit-row" data-mail="${m.id}" style="cursor:pointer">
              <div class="flex-b"><b>${esc(m.subject)}</b><span class="fs10 muted">${GP.dt(m.ts)}</span></div>
              <div class="fs10 muted">${esc(m.from)} → ${esc(m.to)}</div>
            </div>`).join("") : empty("Inbox empty", "Mail addressed to the owner and system notices appear here.", "mail")}
        </div>
        <div class="card">
          <div class="card-h"><h3>Compose</h3></div>
          <div class="field"><label>To</label><input id="wmTo" placeholder="customer@email.com"></div>
          <div class="field"><label>Subject</label><input id="wmSub" placeholder="Subject line"></div>
          <div class="field"><label>Message</label><textarea id="wmBody" rows="7" placeholder="Write your message…"></textarea></div>
          <button class="btn btn-gold btn-block" id="wmSend">Send message</button>
          <div class="notice notice-blue mt8" style="font-size:11px">Mail is delivered to the recipient's Global Pilgrim inbox and mirrored to their notification feed. External SMTP relay is a pending integration.</div>
        </div>
      </div>`;
  }
  function wireWebmail() {
    $$("[data-mail]").forEach(el => el.onclick = () => {
      const m = GP.state.webmail.find(x => x.id === el.dataset.mail);
      if (!m) return;
      m.read = true; GP.save();
      GP.modal({
        title: m.subject,
        body: `<div class="kv"><span>From</span><b>${esc(m.from)}</b></div>
               <div class="kv"><span>To</span><b>${esc(m.to)}</b></div>
               <div class="kv"><span>Received</span><b>${GP.dt(m.ts)}</b></div>
               <div class="notice mt8" style="white-space:pre-wrap;font-size:12px">${esc(m.body)}</div>`,
        footer: `<button class="btn btn-ghost" data-close>Close</button>`
      });
    });
    $("#wmSend").onclick = () => {
      const to = $("#wmTo").value.trim(), sub = $("#wmSub").value.trim(), body = $("#wmBody").value.trim();
      if (!to || !sub || !body) return GP.toast("To, subject and message are required.", "err");
      GP.state.webmail.push({ id: GP.uid("MAIL"), from: owner.email, to, subject: sub, body, ts: now(), read: false, direction: "out" });
      const u = GP.findUser(to);
      if (u) GP.state.notifications.push({ id: GP.uid("NTF"), userId: u.id, title: "Message from Global Pilgrim", body: sub, ts: now(), read: false });
      GP.audit("MAIL_SENT", owner.email + " → " + to + " · " + sub, owner.email);
      GP.save(); GP.toast("Message sent.", "ok"); route("webmail");
    };
  }

  /* ============================================================
     NETWORK MONITOR — world map, camera grid, alarms
     ============================================================ */
  const MAP_NODES = [
    { name: "Abuja", x: 52, y: 52 }, { name: "Lagos", x: 49, y: 55 },
    { name: "London", x: 47, y: 30 }, { name: "Frankfurt", x: 51, y: 31 },
    { name: "New York", x: 27, y: 36 }, { name: "Toronto", x: 25, y: 32 },
    { name: "Dubai", x: 61, y: 45 }, { name: "Singapore", x: 76, y: 58 },
    { name: "Johannesburg", x: 55, y: 72 }, { name: "Sydney", x: 86, y: 74 }
  ];
  function viewMonitor() {
    const alarms = GP.state.audit.filter(a => /LOGIN|FAILED|SECURITY|REJECT|APPROV|REVOK|SUSPEND/.test(a.action)).slice(-12).reverse();
    const txns = GP.state.transactions.slice(-8).reverse();
    const cams = GP.state.cameras || [];
    return `
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>Live signal map</h3><span class="fs10 muted">Vacuum network · ${MAP_NODES.length} nodes</span></div>
          <div class="map-box">
            <svg viewBox="0 0 100 60" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;opacity:.18">
              <path d="M8 22 L18 14 L28 16 L32 24 L26 34 L18 36 Z" fill="#4d8dff"/>
              <path d="M22 40 L30 42 L34 54 L28 60 L22 50 Z" fill="#4d8dff"/>
              <path d="M42 16 L54 12 L62 18 L58 28 L48 30 L42 24 Z" fill="#4d8dff"/>
              <path d="M44 34 L56 32 L60 46 L54 60 L46 54 L42 42 Z" fill="#4d8dff"/>
              <path d="M62 20 L82 16 L92 28 L86 42 L74 44 L66 34 Z" fill="#4d8dff"/>
              <path d="M78 58 L90 56 L94 66 L82 68 Z" fill="#4d8dff"/>
            </svg>
            ${MAP_NODES.map(n => `<div class="map-node" style="left:${n.x}%;top:${n.y}%"><i></i><span>${n.name}</span></div>`).join("")}
            <div class="map-legend">Signal sources are derived from the registered location of each customer session. No camera feed is shown unless a camera is genuinely connected.</div>
          </div>
          <div class="flex mt8" style="gap:8px;flex-wrap:wrap">
            <button class="btn btn-ghost btn-sm" id="monRefresh">Refresh signals</button>
            <button class="btn btn-ghost btn-sm" id="monLocate">Locate latest signal</button>
            <span class="fs10 muted" id="monOut">—</span>
          </div>
        </div>
        <div class="card">
          <div class="card-h"><h3>Alarm feed</h3><span class="fs10 muted">24/7</span></div>
          ${alarms.length ? alarms.map(a => `<div class="audit-row"><div class="flex-b"><b>${esc(a.action)}</b><span class="fs10 muted">${GP.dt(a.ts)}</span></div><div class="fs10 muted">${esc(a.detail)}</div></div>`).join("") : empty("No alarms", "Security events appear here.", "shield")}
        </div>
      </div>

      <div class="card mt8">
        <div class="card-h"><h3>Camera network</h3><button class="btn btn-ghost btn-sm" id="camAdd">Connect camera</button></div>
        <div class="cam-grid">
          ${cams.length ? cams.map(c => `<div class="cam-tile"><div class="cam-feed">${c.status === "live" ? `<iframe src="${esc(c.url)}" allow="autoplay" style="width:100%;height:100%;border:0"></iframe>` : `<div class="cam-off">${GP.icon("eye", 26)}<span>${esc(c.status === "pending" ? "Awaiting stream handshake" : "No signal")}</span></div>`}</div><div class="cam-cap"><b>${esc(c.name)}</b><span class="fs10 muted">${esc(c.status)}</span></div></div>`).join("") : [1,2,3,4].map(i => `<div class="cam-tile"><div class="cam-feed"><div class="cam-off">${GP.icon("eye", 26)}<span>Camera ${String(i).padStart(2,"0")} — not connected</span></div></div><div class="cam-cap"><b>Slot ${String(i).padStart(2,"0")}</b><span class="fs10 muted">unavailable</span></div></div>`).join("")}
        </div>
        <div class="notice notice-amber mt8" style="font-size:11px">Camera feeds require a real RTSP/HLS source and lawful authority to access. The platform never fabricates video, and never accesses a camera without the owner's explicit connection.</div>
      </div>

      <div class="card mt8">
        <div class="card-h"><h3>Recent signal sources</h3></div>
        ${txns.length ? `<table class="tbl"><thead><tr><th>Time</th><th>Transaction</th><th>Customer</th><th>Location</th><th>Channel</th><th>Status</th></tr></thead><tbody>
          ${txns.map(t => { const u = GP.state.users.find(x => x.id === t.userId); return `<tr><td class="fs10 muted">${GP.dt(t.ts)}</td><td class="mono fs10">${esc(t.id)}</td><td>${esc(u ? u.name : "—")}</td><td>${esc(u && u.country ? u.country : "—")}</td><td class="fs10">Web session</td><td>${badge(t.status)}</td></tr>`; }).join("")}
        </tbody></table>` : empty("No signals yet", "Transaction signals appear here as they occur.", "activity")}
      </div>`;
  }
  function wireMonitor() {
    $("#monRefresh").onclick = () => { GP.toast("Signal map refreshed.", "ok"); route("monitor"); };
    $("#monLocate").onclick = () => {
      const t = GP.state.transactions[GP.state.transactions.length - 1];
      if (!t) return GP.toast("No transaction signals to locate.", "err");
      const u = GP.state.users.find(x => x.id === t.userId);
      $("#monOut").textContent = "Latest signal: " + t.id + " · " + (u ? u.name + " (" + (u.country || "—") + ")" : "system") + " · " + GP.dt(t.ts);
      GP.audit("SIGNAL_LOCATED", t.id, owner.email); GP.save();
    };
    $("#camAdd").onclick = () => {
      GP.modal({
        title: "Connect camera",
        body: `<div class="field"><label>Camera name</label><input id="camName" placeholder="Lagos HQ — entrance"></div>
               <div class="field"><label>Stream URL (HLS / RTSP gateway)</label><input id="camUrl" placeholder="https://…/stream.m3u8"></div>
               <div class="notice notice-amber" style="font-size:11px">Only connect cameras you are authorised to access. The feed is marked pending until the stream handshake succeeds.</div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-gold" id="camSave">Connect</button>`
      });
      $("#camSave").onclick = () => {
        const name = $("#camName").value.trim(), url = $("#camUrl").value.trim();
        if (!name || !url) return GP.toast("Name and stream URL are required.", "err");
        GP.state.cameras.push({ id: GP.uid("CAM"), name, url, status: "pending", ts: now() });
        GP.audit("CAMERA_REQUEST", name + " · " + url, owner.email);
        GP.save(); GP.toast("Camera registered — awaiting stream handshake.", "ok"); route("monitor");
      };
    };
  }

  /* ============================================================
     HUMAN-SENSE ROBOT — conversational owner assistant
     ============================================================ */
  function robotReply(text) {
    const q = text.toLowerCase();
    const cust = customers();
    const pending = GP.state.withdrawals.filter(w => w.status === "awaiting_approval");
    if (/^(hi|hello|hey|good (morning|afternoon|evening))/.test(q)) return "Good day, Olawale Abdul-Ganiyu Adeshina. I am connected to GPB-CORE-01. Ask me for balances, customers, approvals, ledger integrity, mining or trading status — or tell me to credit or debit an account.";
    if (/balance|position|how much/.test(q)) {
      const dep = GP.state.accounts.filter(a => a.type !== "control").reduce((s, a) => s + GP.balance(a.id), 0);
      return "Customer deposit liability is " + fmt(dep, "NGN") + " across " + GP.state.accounts.length + " accounts. Settlement assets and fee income are on the Financial Statements page.";
    }
    if (/customer|users/.test(q)) return "There are " + cust.length + " customer(s) and " + GP.state.accounts.length + " account(s) on the platform.";
    if (/approv|withdraw/.test(q)) return pending.length ? pending.length + " payment instruction(s) await your approval: " + pending.map(w => w.id + " " + fmt(w.amount, w.currency)).join(", ") + "." : "No payment instructions are awaiting approval.";
    if (/ledger|integrity|audit/.test(q)) { const c = GP.ledgerIntegrity(), a = GP.verifyAudit(); return "Ledger is " + (c.ok ? "balanced" : "IMBALANCED by " + c.imbalance) + " across " + c.entries + " journal entries. Audit chain is " + (a.ok ? "intact" : "broken at entry " + a.brokenAt) + " (" + a.count + " entries)."; }
    if (/mining|pilgrim coin|pgc/.test(q)) return "Mining engine is " + (GP.state.settings.miningEnabled ? "enabled" : "disabled") + ". " + (GP.state.mining.blocks || []).length + " block(s) produced. PGC remains a separate chain from BTC/ETH/LTC/USDT.";
    if (/trading|robot|pnl|profit/.test(q)) return "Trading engine is " + (GP.state.settings.tradingEnabled ? "enabled" : "disabled") + ", robot is " + (GP.state.settings.robotEnabled ? "running" : "stopped") + ", commission is " + GP.state.settings.commissionPct + "%. Only realised, reconciled profit is credited.";
    if (/help|what can you do|command/.test(q)) return "I can report balances, customer counts, pending approvals, ledger and audit integrity, mining and trading status. I can also execute: credit <account> <amount> <reason> · debit <account> <amount> <reason> · approve <withdrawal-id> · robot on|off · mining on|off. High-risk actions always ask for confirmation.";
    const m = q.match(/^(credit|debit)\s+(\d{10})\s+([\d,]+(?:\.\d+)?)\s*(.*)$/);
    if (m) {
      const acc = GP.accountByNumber(m[2]);
      if (!acc) return "I could not find account " + m[2] + ".";
      const amt = GP.toMinor(m[3], acc.currency);
      return "__ACTION__" + JSON.stringify({ dir: m[1], account: acc.id, amount: amt, reason: m[4] || "Owner instruction via robot" });
    }
    const ap = q.match(/^approve\s+(\S+)/);
    if (ap) return "__APPROVE__" + ap[1];
    const tg = q.match(/^(robot|mining|trading)\s+(on|off)/);
    if (tg) return "__TOGGLE__" + JSON.stringify({ key: tg[1], on: tg[2] === "on" });
    return "I did not recognise that instruction. Try “balance”, “customers”, “approvals”, “ledger”, “mining”, “trading”, or “credit 0123456789 50000 reason”.";
  }
  function viewRobot() {
    const chat = GP.state.robotChat || [];
    return `
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>Pilgrim Human-Sense Robot</h3><span class="fs10 muted">connected · GPB-CORE-01</span></div>
          <div class="robot-id">
            <img src="assets/img/owner.jpg" alt="">
            <div><b>Olawale Abdul-Ganiyu Adeshina</b><div class="fs10 muted">Owner · session verified · full institutional context loaded</div></div>
          </div>
          <div class="chat" id="chatLog">
            ${chat.length ? chat.map(m => `<div class="bubble ${m.role}"><div class="bubble-b">${esc(m.text)}</div><span class="fs10 muted">${GP.time(m.ts)}</span></div>`).join("") : `<div class="bubble bot"><div class="bubble-b">Good day, Olawale Abdul-Ganiyu Adeshina. I am connected to the central server and I can see the full institution: customers, accounts, approvals, ledger, mining and trading. What would you like me to do?</div><span class="fs10 muted">now</span></div>`}
          </div>
          <div class="flex mt8" style="gap:8px">
            <input id="robotIn" class="w100" placeholder="Ask the robot or give it an instruction…">
            <button class="btn btn-gold" id="robotSend">Send</button>
          </div>
          <div class="flex mt8" style="gap:6px;flex-wrap:wrap">
            ${["balance","customers","approvals","ledger","mining","trading","help"].map(c => `<button class="chip" data-cmd="${c}">${c}</button>`).join("")}
          </div>
        </div>
        <div class="card">
          <div class="card-h"><h3>Robot context</h3></div>
          <div class="kv"><span>Identity</span><b>${esc(owner.name)}</b></div>
          <div class="kv"><span>Role</span><b>Owner — full access</b></div>
          <div class="kv"><span>Server</span><b>GPB-CORE-01</b></div>
          <div class="kv"><span>Customers</span><b>${customers().length}</b></div>
          <div class="kv"><span>Accounts</span><b>${GP.state.accounts.length}</b></div>
          <div class="kv"><span>Pending approvals</span><b>${pendingCount()}</b></div>
          <div class="kv"><span>Ledger</span><b>${GP.ledgerIntegrity().ok ? "Balanced" : "Imbalance"}</b></div>
          <div class="kv"><span>Audit chain</span><b>${GP.verifyAudit().ok ? "Intact" : "Broken"}</b></div>
          <div class="notice notice-blue mt8" style="font-size:11px">The robot executes only within your owner permissions. Every action it takes is written to the tamper-evident audit chain. It never moves funds without an explicit confirmation.</div>
        </div>
      </div>`;
  }
  function wireRobot() {
    const push = (role, text) => { GP.state.robotChat.push({ role, text, ts: now() }); GP.save(); };
    const addBubble = (role, text) => {
      const log = $("#chatLog");
      const d = document.createElement("div");
      d.className = "bubble " + role;
      d.innerHTML = `<div class="bubble-b">${esc(text)}</div><span class="fs10 muted">${GP.time(now())}</span>`;
      log.appendChild(d); log.scrollTop = log.scrollHeight;
    };
    const send = (text) => {
      if (!text) return;
      push("owner", text); addBubble("owner", text);
      const reply = robotReply(text);
      if (reply.startsWith("__ACTION__")) {
        const a = JSON.parse(reply.slice(10));
        GP.confirm("Confirm " + a.dir, a.dir.toUpperCase() + " " + fmt(a.amount, "NGN") + " on account " + GP.acct(a.account).number + "?", () => {
          GP.adjustBalance(a.account, a.amount, a.dir, a.reason, owner.email);
          const msg = "Done. " + a.dir + " of " + fmt(a.amount, "NGN") + " posted. New balance " + fmt(GP.balance(a.account), "NGN") + ".";
          push("bot", msg); addBubble("bot", msg);
        }, a.dir === "debit");
        return;
      }
      if (reply.startsWith("__APPROVE__")) {
        const id = reply.slice(11);
        GP.confirm("Approve payment", "Authorise withdrawal " + id + "?", () => {
          try { GP.approveWithdrawal(id, owner.email); const msg = "Approved " + id + ". It is now pending provider settlement."; push("bot", msg); addBubble("bot", msg); }
          catch (e) { addBubble("bot", "Could not approve: " + e.message); }
        });
        return;
      }
      if (reply.startsWith("__TOGGLE__")) {
        const t = JSON.parse(reply.slice(10));
        const key = t.key === "robot" ? "robotEnabled" : t.key === "mining" ? "miningEnabled" : "tradingEnabled";
        GP.state.settings[key] = t.on; GP.audit("ROBOT_TOGGLE", t.key + " " + (t.on ? "on" : "off"), owner.email); GP.save();
        const msg = t.key + " is now " + (t.on ? "ON" : "OFF") + ".";
        push("bot", msg); addBubble("bot", msg);
        return;
      }
      push("bot", reply); addBubble("bot", reply);
    };
    $("#robotSend").onclick = () => { const v = $("#robotIn").value.trim(); $("#robotIn").value = ""; send(v); };
    $("#robotIn").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#robotSend").click(); } };
    $$("[data-cmd]").forEach(b => b.onclick = () => send(b.dataset.cmd));
    const log = $("#chatLog"); log.scrollTop = log.scrollHeight;
  }

  /* ============================================================
     INVOICES & PAYMENT LINKS
     ============================================================ */
  function invoicePayload(inv) {
    return btoa(unescape(encodeURIComponent(JSON.stringify({
      id: inv.id, amt: inv.amount, cur: inv.currency, desc: inv.description,
      buyer: inv.buyer, contract: inv.contract, product: inv.product,
      due: inv.due, owner: GP_CONFIG.owner, email: GP_CONFIG.ownerEmail, phone: GP_CONFIG.ownerPhone
    }))));
  }
  function viewInvoices() {
    const invs = (GP.state.invoices || []).slice().reverse();
    return `
      <div class="g2">
        <div class="card">
          <div class="card-h"><h3>New invoice / payment request</h3></div>
          <div class="field"><label>Buyer name</label><input id="ivBuyer" placeholder="Company or person"></div>
          <div class="g2" style="gap:10px">
            <div class="field"><label>Amount</label><input id="ivAmt" inputmode="decimal" placeholder="0.00"></div>
            <div class="field"><label>Currency</label><select id="ivCur">${GP_CURRENCIES.slice(0, 30).map(c => `<option value="${c.code}" ${c.code === "NGN" ? "selected" : ""}>${c.code}</option>`).join("")}</select></div>
          </div>
          <div class="field"><label>Description</label><input id="ivDesc" placeholder="Services rendered"></div>
          <div class="g2" style="gap:10px">
            <div class="field"><label>Invoice / contract no.</label><input id="ivContract" placeholder="INV-2026-001"></div>
            <div class="field"><label>Product</label><input id="ivProduct" placeholder="Product or service"></div>
          </div>
          <div class="field"><label>Due date</label><input id="ivDue" type="date"></div>
          <button class="btn btn-gold btn-block" id="ivMake">Generate invoice &amp; payment link</button>
          <div class="notice notice-blue mt8" style="font-size:11px">The payment link carries no account number. It resolves to the owner's settlement instructions server-side, so the account is never exposed in the URL.</div>
        </div>
        <div class="card">
          <div class="card-h"><h3>Issued invoices</h3><span class="fs10 muted">${invs.length}</span></div>
          ${invs.length ? invs.map(v => `<div class="audit-row">
            <div class="flex-b"><b class="mono fs10">${esc(v.id)}</b>${badge(v.status)}</div>
            <div class="fs10 muted">${esc(v.buyer)} · ${fmt(v.amount, v.currency)} · ${esc(v.description)}</div>
            <div class="flex mt8" style="gap:6px;flex-wrap:wrap">
              <button class="btn btn-ghost btn-sm" data-ivcopy="${v.id}">Copy link</button>
              <button class="btn btn-ghost btn-sm" data-ivview="${v.id}">Open</button>
              <button class="btn btn-ghost btn-sm" data-ivpaid="${v.id}">Mark paid</button>
            </div>
          </div>`).join("") : empty("No invoices", "Generate your first invoice and payment link.", "file")}
        </div>
      </div>`;
  }
  function wireInvoices() {
    $("#ivMake").onclick = () => {
      const buyer = $("#ivBuyer").value.trim(), amt = $("#ivAmt").value.trim(), cur = $("#ivCur").value;
      const desc = $("#ivDesc").value.trim() || "Payment request";
      if (!buyer || !amt) return GP.toast("Buyer and amount are required.", "err");
      const amount = GP.toMinor(amt, 2);
      if (!amount || amount <= 0) return GP.toast("Enter a valid amount.", "err");
      const inv = {
        id: "INV-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
        buyer, amount, currency: cur, description: desc,
        contract: $("#ivContract").value.trim(), product: $("#ivProduct").value.trim(),
        due: $("#ivDue").value || "", status: "issued", ts: now()
      };
      GP.state.invoices.push(inv);
      GP.audit("INVOICE_CREATED", inv.id + " · " + fmt(inv.amount, inv.currency) + " · " + buyer, owner.email);
      GP.save(); GP.toast("Invoice created.", "ok"); route("invoices");
    };
    $$("[data-ivcopy]").forEach(b => b.onclick = () => {
      const inv = GP.state.invoices.find(x => x.id === b.dataset.ivcopy);
      const link = location.origin + location.pathname.replace(/admin\.html$/, "") + "pay.html#/" + invoicePayload(inv);
      GP.copy(link);
    });
    $$("[data-ivview]").forEach(b => b.onclick = () => {
      const inv = GP.state.invoices.find(x => x.id === b.dataset.ivview);
      window.open("pay.html#/" + invoicePayload(inv), "_blank");
    });
    $$("[data-ivpaid]").forEach(b => b.onclick = () => {
      const inv = GP.state.invoices.find(x => x.id === b.dataset.ivpaid);
      if (inv.status === "paid") return GP.toast("Already marked paid.", "err");
      GP.confirm("Mark invoice paid", "Record " + fmt(inv.amount, inv.currency) + " from " + inv.buyer + " as received?", () => {
        GP.post("Invoice settlement — " + inv.id, [
          { account: "GL-SETTLEMENT", dr: inv.amount, currency: inv.currency },
          { account: "GL-OWNER-EQUITY", cr: inv.amount, currency: inv.currency }
        ], { type: "invoice", invoice: inv.id });
        inv.status = "paid"; inv.paidAt = now();
        GP.audit("INVOICE_PAID", inv.id + " · " + fmt(inv.amount, inv.currency), owner.email);
        GP.save(); GP.toast("Invoice marked paid and posted to the ledger.", "ok"); route("invoices");
      });
    });
  }

  /* ============================================================
     DEPOSITS & FUNDING QUEUE
     ============================================================ */
  function viewDeposits() {
    const list = (GP.state.deposits || []).slice().reverse();
    const open = list.filter(d => d.status === "awaiting_confirmation").length;
    return `
      <div class="grid-3">
        <div class="stat"><div class="stat-k">Deposit instructions</div><div class="stat-v">${list.length}</div><div class="stat-s">Recorded by customers</div></div>
        <div class="stat"><div class="stat-k">Awaiting confirmation</div><div class="stat-v">${open}</div><div class="stat-s">Requires treasury action</div></div>
        <div class="stat"><div class="stat-k">Confirmed value</div><div class="stat-v">${fmtM(list.filter(d => d.status === "confirmed").reduce((s, d) => s + (d.amount || 0), 0), "NGN")}</div><div class="stat-s">Posted to the ledger</div></div>
      </div>
      <div class="card">
        <div class="card-h"><h3>Funding queue</h3><span class="badge badge-gold">${open} open</span></div>
        ${list.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>Reference</th><th>Customer</th><th>Amount</th><th>Method</th><th>Their reference</th><th>Status</th><th></th></tr></thead>
          <tbody>${list.map(d => {
            const u = GP.state.users.find(x => x.id === d.userId);
            return `<tr>
              <td class="mono">${esc(d.id)}</td>
              <td>${esc(u ? u.name : "—")}<div class="fs10 muted">${esc(u ? u.email : "")}</div></td>
              <td class="mono">${fmtM(d.amount, d.currency)}</td>
              <td>${esc(d.method || "—")}</td>
              <td class="mono">${esc(d.reference || "—")}</td>
              <td>${badge(d.status)}</td>
              <td class="right nowrap">${d.status === "awaiting_confirmation" ? `
                <button class="btn btn-gold btn-sm" data-confirm-dep="${esc(d.id)}">Confirm &amp; credit</button>
                <button class="btn btn-ghost btn-sm" data-reject-dep="${esc(d.id)}">Reject</button>` : ""}</td>
            </tr>`;
          }).join("")}</tbody></table></div>` : empty("No deposit instructions", "Customer funding instructions arrive here for confirmation.", "wallet")}
      </div>`;
  }
  function wireDeposits() {
    $$("[data-confirm-dep]").forEach(b => b.onclick = () => {
      const d = GP.state.deposits.find(x => x.id === b.getAttribute("data-confirm-dep"));
      if (!d) return;
      const u = GP.state.users.find(x => x.id === d.userId);
      if (!u) return GP.toast("Customer record not found.", "err");
      const acc = accountsOf(u).find(a => a.currency === d.currency) || accountsOf(u)[0];
      if (!acc) return GP.toast("Customer has no account in " + d.currency + ".", "err");
      GP.confirm("Confirm deposit", "Credit " + fmtM(d.amount, d.currency) + " to " + u.name + " (" + acc.number + ")?", () => {
        GP.adjustBalance(acc.id, GP.toMinor(d.amount, 2), "credit", "Deposit " + d.id + (d.reference ? " ref " + d.reference : ""), owner.email);
        d.status = "confirmed"; d.confirmedAt = now(); d.confirmedBy = owner.email; d.creditedAccount = acc.number;
        GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: d.userId, title: "Deposit confirmed", body: fmtM(d.amount, d.currency) + " has been credited to " + acc.number + ".", ts: now() });
        GP.audit("DEPOSIT_CONFIRMED", d.id + " " + fmtM(d.amount, d.currency) + " → " + acc.number, owner.email);
        GP.save(); GP.toast("Deposit confirmed and posted to the ledger.", "ok"); route("deposits");
      });
    });
    $$("[data-reject-dep]").forEach(b => b.onclick = () => {
      const d = GP.state.deposits.find(x => x.id === b.getAttribute("data-reject-dep"));
      if (!d) return;
      GP.confirm("Reject deposit", "Mark " + d.id + " as rejected? No funds will move.", () => {
        d.status = "rejected"; d.rejectedAt = now();
        GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: d.userId, title: "Deposit rejected", body: "Instruction " + d.id + " was rejected. No funds were credited.", ts: now() });
        GP.audit("DEPOSIT_REJECTED", d.id, owner.email);
        GP.save(); GP.toast("Deposit instruction rejected.", "warn"); route("deposits");
      });
    });
  }

  /* ============================================================
     P2P ESCROW
     ============================================================ */
  function viewP2P() {
    const offers = (GP.state.p2pOffers || []).slice().reverse();
    const trades = (GP.state.p2pTrades || []).slice().reverse();
    const openTrades = trades.filter(t => t.status === "awaiting_escrow").length;
    return `
      <div class="grid-3">
        <div class="stat"><div class="stat-k">Live advertisements</div><div class="stat-v">${offers.filter(o => o.status === "open").length}</div><div class="stat-s">${offers.length} total</div></div>
        <div class="stat"><div class="stat-k">Escrow releases pending</div><div class="stat-v">${openTrades}</div><div class="stat-s">Owner authorisation</div></div>
        <div class="stat"><div class="stat-k">Settled trades</div><div class="stat-v">${trades.filter(t => t.status === "released").length}</div><div class="stat-s">Escrow released</div></div>
      </div>
      <div class="card">
        <div class="card-h"><h3>Escrow queue</h3><span class="badge badge-gold">${openTrades} open</span></div>
        ${trades.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>Trade</th><th>Counterparty</th><th>Side</th><th>Amount</th><th>Total</th><th>Status</th><th></th></tr></thead>
          <tbody>${trades.map(t => {
            const u = GP.state.users.find(x => x.id === t.userId);
            return `<tr>
              <td class="mono">${esc(t.id)}</td>
              <td>${esc(u ? u.name : "—")}</td>
              <td>${esc(t.side)} ${esc(t.asset)}</td>
              <td class="mono">${esc(String(t.amount))}</td>
              <td class="mono">${fmtM(t.total, t.currency)}</td>
              <td>${badge(t.status)}</td>
              <td class="right nowrap">${t.status === "awaiting_escrow" ? `
                <button class="btn btn-gold btn-sm" data-release="${esc(t.id)}">Release escrow</button>
                <button class="btn btn-ghost btn-sm" data-refund="${esc(t.id)}">Cancel</button>` : ""}</td>
            </tr>`;
          }).join("")}</tbody></table></div>` : empty("No P2P trades", "Accepted offers appear here for escrow release.", "users")}
      </div>
      <div class="card">
        <div class="card-h"><h3>Advertisements</h3><span class="badge badge-blue">${offers.length}</span></div>
        ${offers.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>ID</th><th>Maker</th><th>Side</th><th>Price</th><th>Available</th><th>Status</th></tr></thead>
          <tbody>${offers.map(o => `<tr>
            <td class="mono">${esc(o.id)}</td><td>${esc(o.makerName || "—")}</td>
            <td>${esc(o.side)} ${esc(o.asset)}</td>
            <td class="mono">${fmtM(o.price, o.currency)}</td>
            <td class="mono">${esc(String(o.amount))}</td>
            <td>${badge(o.status)}</td>
          </tr>`).join("")}</tbody></table></div>` : empty("No advertisements", "Customer P2P advertisements appear here.", "users")}
      </div>`;
  }
  function wireP2P() {
    $$("[data-release]").forEach(b => b.onclick = () => {
      const t = GP.state.p2pTrades.find(x => x.id === b.getAttribute("data-release"));
      if (!t) return;
      GP.confirm("Release escrow", "Release " + t.id + " for " + fmtM(t.total, t.currency) + "?", () => {
        t.status = "released"; t.releasedAt = now(); t.releasedBy = owner.email;
        GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: t.userId, title: "P2P escrow released", body: "Trade " + t.id + " has been released.", ts: now() });
        GP.audit("P2P_ESCROW_RELEASED", t.id + " " + fmtM(t.total, t.currency), owner.email);
        GP.save(); GP.toast("Escrow released.", "ok"); route("p2p");
      });
    });
    $$("[data-refund]").forEach(b => b.onclick = () => {
      const t = GP.state.p2pTrades.find(x => x.id === b.getAttribute("data-refund"));
      if (!t) return;
      GP.confirm("Cancel trade", "Cancel " + t.id + "? Nothing will be released.", () => {
        t.status = "cancelled"; t.cancelledAt = now();
        GP.audit("P2P_TRADE_CANCELLED", t.id, owner.email);
        GP.save(); GP.toast("Trade cancelled.", "warn"); route("p2p");
      });
    });
  }

  /* ============================================================
     COPY STRATEGIES & EARN PRODUCTS
     ============================================================ */
  function viewProducts() {
    const strategies = GP.state.strategies || [];
    const products = GP.state.earnProducts || [];
    const subs = (GP.state.copySubs || []).filter(s => s.status === "awaiting_approval")
      .concat((GP.state.earnSubs || []).filter(s => s.status === "awaiting_approval"));
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-h"><h3>Publish copy strategy</h3></div>
          <div class="field"><label>Strategy name</label><input id="stName" placeholder="e.g. Pilgrim FX Momentum"></div>
          <div class="field"><label>Manager</label><input id="stMgr" placeholder="Desk / manager name" value="Global Pilgrim Desk"></div>
          <div class="field"><label>Markets (comma separated)</label><input id="stMk" placeholder="EURUSD, XAUUSD, BTCUSDT"></div>
          <div class="grid-2">
            <div class="field"><label>Currency</label><input id="stCur" value="USD" maxlength="6"></div>
            <div class="field"><label>Realised P&amp;L (%)</label><input id="stPnl" type="number" step="0.01" value="0"></div>
          </div>
          <div class="field"><label>Risk level</label><select id="stRisk"><option>Low</option><option selected>Moderate</option><option>High</option></select></div>
          <button class="btn btn-gold btn-block" id="stSave">Publish strategy</button>
          <div class="fs10 muted mt8">Only realised, reconciled performance may be published. Never advertise guaranteed returns.</div>
        </div>
        <div class="card">
          <div class="card-h"><h3>Create earn product</h3></div>
          <div class="field"><label>Product name</label><input id="epName" placeholder="e.g. 30-Day Treasury Note"></div>
          <div class="field"><label>Type</label><select id="epType"><option>Flexible</option><option>Fixed term</option><option>Staking</option><option>Liquidity</option></select></div>
          <div class="grid-2">
            <div class="field"><label>Currency</label><input id="epCur" value="NGN" maxlength="6"></div>
            <div class="field"><label>Indicative rate (% p.a.)</label><input id="epRate" type="number" step="0.01" value="0"></div>
          </div>
          <div class="grid-2">
            <div class="field"><label>Term (days, 0 = flexible)</label><input id="epTerm" type="number" value="0"></div>
            <div class="field"><label>Minimum</label><input id="epMin" type="number" value="10000"></div>
          </div>
          <button class="btn btn-gold btn-block" id="epSave">Create product</button>
          <div class="fs10 muted mt8">Rates are indicative only. Interest is credited only when actually earned.</div>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><h3>Subscription requests</h3><span class="badge badge-gold">${subs.length}</span></div>
        ${subs.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>ID</th><th>Customer</th><th>Product</th><th>Amount</th><th>Status</th><th></th></tr></thead>
          <tbody>${subs.map(s => {
            const u = GP.state.users.find(x => x.id === s.userId);
            const isCopy = !!s.strategyId;
            const amt = isCopy ? s.allocation : s.principal;
            return `<tr>
              <td class="mono">${esc(s.id)}</td>
              <td>${esc(u ? u.name : "—")}</td>
              <td>${esc(isCopy ? s.strategyName : s.productName)}</td>
              <td class="mono">${fmtM(amt, s.currency)}</td>
              <td>${badge(s.status)}</td>
              <td class="right nowrap">
                <button class="btn btn-gold btn-sm" data-approve-sub="${esc(s.id)}" data-kind="${isCopy ? "copy" : "earn"}">Approve</button>
                <button class="btn btn-ghost btn-sm" data-decline-sub="${esc(s.id)}" data-kind="${isCopy ? "copy" : "earn"}">Decline</button>
              </td>
            </tr>`;
          }).join("")}</tbody></table></div>` : empty("No pending subscriptions", "Copy and earn subscription requests appear here.", "layers")}
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-h"><h3>Published strategies</h3><span class="badge badge-blue">${strategies.length}</span></div>
          ${strategies.length ? strategies.map(s => `<div class="audit-row">
            <div class="flex-b"><b>${esc(s.name)}</b><span class="badge badge-grey">${esc(s.risk || "—")}</span></div>
            <div class="fs10 muted">${esc(s.manager)} · ${esc((s.markets || []).join(", "))} · realised ${esc(String(s.pnlPct || 0))}%</div>
            <button class="btn btn-ghost btn-sm mt8" data-unpublish="${esc(s.id)}">Unpublish</button>
          </div>`).join("") : empty("No strategies", "Publish a strategy to make it available to customers.", "activity")}
        </div>
        <div class="card">
          <div class="card-h"><h3>Earn products</h3><span class="badge badge-blue">${products.length}</span></div>
          ${products.length ? products.map(p => `<div class="audit-row">
            <div class="flex-b"><b>${esc(p.name)}</b><span class="badge badge-grey">${esc(p.type)}</span></div>
            <div class="fs10 muted">${fmtM(p.minAmount, p.currency)} min · ${p.ratePct || 0}% p.a. · ${p.termDays ? p.termDays + " days" : "flexible"}</div>
            <button class="btn btn-ghost btn-sm mt8" data-del-product="${esc(p.id)}">Remove</button>
          </div>`).join("") : empty("No products", "Create an earn product to make it available to customers.", "lock")}
        </div>
      </div>`;
  }
  function wireProducts() {
    const st = $("#stSave");
    if (st) st.onclick = () => {
      const name = $("#stName").value.trim();
      if (!name) return GP.toast("Enter a strategy name.", "err");
      GP.state.strategies.push({
        id: GP.uid("STR"), name, manager: $("#stMgr").value.trim() || "Global Pilgrim Desk",
        markets: $("#stMk").value.split(",").map(s => s.trim()).filter(Boolean),
        currency: ($("#stCur").value || "USD").toUpperCase(),
        pnlPct: Number($("#stPnl").value) || 0, risk: $("#stRisk").value,
        status: "published", ts: now()
      });
      GP.audit("STRATEGY_PUBLISHED", name, owner.email);
      GP.save(); GP.toast("Strategy published.", "ok"); route("products");
    };
    const ep = $("#epSave");
    if (ep) ep.onclick = () => {
      const name = $("#epName").value.trim();
      if (!name) return GP.toast("Enter a product name.", "err");
      const min = Number($("#epMin").value) || 0;
      if (min <= 0) return GP.toast("Enter a minimum amount.", "err");
      GP.state.earnProducts.push({
        id: GP.uid("PRD"), name, type: $("#epType").value,
        currency: ($("#epCur").value || "NGN").toUpperCase(),
        ratePct: Number($("#epRate").value) || 0,
        termDays: Number($("#epTerm").value) || 0,
        minAmount: min, status: "published", ts: now()
      });
      GP.audit("EARN_PRODUCT_CREATED", name, owner.email);
      GP.save(); GP.toast("Earn product created.", "ok"); route("products");
    };
    $$("[data-approve-sub]").forEach(b => b.onclick = () => {
      const kind = b.getAttribute("data-kind");
      const list = kind === "copy" ? GP.state.copySubs : GP.state.earnSubs;
      const s = list.find(x => x.id === b.getAttribute("data-approve-sub"));
      if (!s) return;
      GP.confirm("Approve subscription", "Approve " + s.id + "?", () => {
        s.status = "approved"; s.approvedAt = now(); s.approvedBy = owner.email;
        GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: s.userId, title: "Subscription approved", body: s.id + " has been approved.", ts: now() });
        GP.audit("SUBSCRIPTION_APPROVED", kind + " " + s.id, owner.email);
        GP.save(); GP.toast("Subscription approved.", "ok"); route("products");
      });
    });
    $$("[data-decline-sub]").forEach(b => b.onclick = () => {
      const kind = b.getAttribute("data-kind");
      const list = kind === "copy" ? GP.state.copySubs : GP.state.earnSubs;
      const s = list.find(x => x.id === b.getAttribute("data-decline-sub"));
      if (!s) return;
      s.status = "declined"; s.declinedAt = now();
      GP.audit("SUBSCRIPTION_DECLINED", kind + " " + s.id, owner.email);
      GP.save(); GP.toast("Subscription declined.", "warn"); route("products");
    });
    $$("[data-unpublish]").forEach(b => b.onclick = () => {
      const s = GP.state.strategies.find(x => x.id === b.getAttribute("data-unpublish"));
      if (!s) return;
      s.status = "unpublished";
      GP.state.strategies = GP.state.strategies.filter(x => x.id !== s.id);
      GP.audit("STRATEGY_UNPUBLISHED", s.name, owner.email);
      GP.save(); GP.toast("Strategy unpublished.", "warn"); route("products");
    });
    $$("[data-del-product]").forEach(b => b.onclick = () => {
      const p = GP.state.earnProducts.find(x => x.id === b.getAttribute("data-del-product"));
      if (!p) return;
      GP.state.earnProducts = GP.state.earnProducts.filter(x => x.id !== p.id);
      GP.audit("EARN_PRODUCT_REMOVED", p.name, owner.email);
      GP.save(); GP.toast("Product removed.", "warn"); route("products");
    });
  }

  /* ============================================================
     PAYMENT PROVIDERS & RAILS
     ============================================================ */
  function viewProviders() {
    const custom = GP.state.providers || [];
    const rails = [
      { name: "NIBSS NIP", kind: "Instant payments (NGN)", status: "pending_integration", note: "Requires NIBSS institution onboarding and production credentials." },
      { name: "NIBSS Name Enquiry", kind: "Account name lookup", status: "pending_integration", note: "Requires live NIBSS credential." },
      { name: "ISO 20022", kind: "Messaging standard", status: "available", note: "Message schema supported for outbound files." },
      { name: "SWIFT (FIN / MX)", kind: "Cross-border", status: "pending_integration", note: "Requires SWIFT membership and BIC." },
      { name: "SEPA", kind: "Euro payments", status: "pending_integration", note: "Requires SEPA scheme participation." },
      { name: "ACH / FedNow / Fedwire", kind: "United States rails", status: "pending_integration", note: "Requires US sponsor bank." },
      { name: "Faster Payments / CHAPS", kind: "United Kingdom rails", status: "pending_integration", note: "Requires UK sponsor bank." },
      { name: "Visa", kind: "Card network", status: "pending_integration", note: "Requires Visa principal membership." },
      { name: "Mastercard", kind: "Card network", status: "pending_integration", note: "Requires Mastercard membership." },
      { name: "Open Banking (PSD2 / FDX)", kind: "Account information", status: "pending_integration", note: "Requires TPP licence and bank agreements." }
    ];
    return `
      <div class="card">
        <div class="card-h"><h3>Rails and networks</h3><span class="fs10 muted">Only genuinely connected rails show as live</span></div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Rail</th><th>Type</th><th>Status</th><th>Requirement</th></tr></thead>
          <tbody>${rails.map(r => `<tr>
            <td><b>${esc(r.name)}</b></td><td>${esc(r.kind)}</td>
            <td>${badge(r.status)}</td><td class="fs10 muted">${esc(r.note)}</td>
          </tr>`).join("")}</tbody></table></div>
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="card-h"><h3>Register a provider</h3></div>
          <div class="field"><label>Provider name</label><input id="pvName" placeholder="e.g. Wise Platform"></div>
          <div class="field"><label>Capability</label><input id="pvKind" placeholder="e.g. Cross-border payout"></div>
          <div class="field"><label>Environment</label><select id="pvEnv"><option value="sandbox">Sandbox</option><option value="production">Production</option></select></div>
          <div class="field"><label>Reference / account ID</label><input id="pvRef" placeholder="Provider-side identifier"></div>
          <button class="btn btn-gold btn-block" id="pvSave">Register provider</button>
          <div class="fs10 muted mt8">Registering a provider does not connect it. Connection requires credentials and a successful certification test.</div>
        </div>
        <div class="card">
          <div class="card-h"><h3>Registered providers</h3><span class="badge badge-blue">${custom.length}</span></div>
          ${custom.length ? custom.map(p => `<div class="audit-row">
            <div class="flex-b"><b>${esc(p.name)}</b>${badge(p.status)}</div>
            <div class="fs10 muted">${esc(p.kind)} · ${esc(p.env)} · ${esc(p.ref || "no reference")}</div>
            <button class="btn btn-ghost btn-sm mt8" data-del-provider="${esc(p.id)}">Remove</button>
          </div>`).join("") : empty("No custom providers", "Register a provider to track onboarding.", "network")}
        </div>
      </div>`;
  }
  function wireProviders() {
    const save = $("#pvSave");
    if (save) save.onclick = () => {
      const name = $("#pvName").value.trim();
      if (!name) return GP.toast("Enter a provider name.", "err");
      GP.state.providers.push({
        id: GP.uid("PVP"), name, kind: $("#pvKind").value.trim() || "—",
        env: $("#pvEnv").value, ref: $("#pvRef").value.trim() || null,
        status: "pending_integration", ts: now()
      });
      GP.audit("PROVIDER_REGISTERED", name + " (" + $("#pvEnv").value + ")", owner.email);
      GP.save(); GP.toast("Provider registered as pending integration.", "ok"); route("providers");
    };
    $$("[data-del-provider]").forEach(b => b.onclick = () => {
      const p = GP.state.providers.find(x => x.id === b.getAttribute("data-del-provider"));
      if (!p) return;
      GP.state.providers = GP.state.providers.filter(x => x.id !== p.id);
      GP.audit("PROVIDER_REMOVED", p.name, owner.email);
      GP.save(); GP.toast("Provider removed.", "warn"); route("providers");
    });
  }

  /* ============================================================
     NOTIFICATIONS BROADCAST
     ============================================================ */
  function viewBroadcast() {
    const list = (GP.state.notifications || []).slice(0, 60);
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-h"><h3>Broadcast a notice</h3></div>
          <div class="field"><label>Audience</label><select id="bcTo">
            <option value="all">All customers</option>
            <option value="owner">Owner only</option>
          </select></div>
          <div class="field"><label>Title</label><input id="bcTitle" placeholder="Short headline"></div>
          <div class="field"><label>Message</label><textarea id="bcBody" rows="5" placeholder="What should customers know?"></textarea></div>
          <button class="btn btn-gold btn-block" id="bcSend">Send notification</button>
        </div>
        <div class="card">
          <div class="card-h"><h3>Recent notifications</h3><span class="badge badge-blue">${list.length}</span></div>
          ${list.length ? list.map(n => `<div class="audit-row">
            <div class="flex-b"><b>${esc(n.title)}</b><span class="fs10 muted">${GP.dt(n.ts)}</span></div>
            <div class="fs10">${esc(n.body)}</div>
            <div class="fs10 muted">${n.userId ? "Customer-specific" : "Broadcast"}</div>
          </div>`).join("") : empty("No notifications", "Notices you send appear here.", "bell")}
        </div>
      </div>`;
  }
  function wireBroadcast() {
    const send = $("#bcSend");
    if (send) send.onclick = () => {
      const title = $("#bcTitle").value.trim();
      const body = $("#bcBody").value.trim();
      if (!title || !body) return GP.toast("Enter a title and message.", "err");
      const to = $("#bcTo").value;
      if (to === "all") {
        customers().forEach(u => GP.state.notifications.unshift({
          id: GP.uid("NTF"), userId: u.id, title, body, ts: now()
        }));
      } else {
        GP.state.notifications.unshift({ id: GP.uid("NTF"), userId: owner.id, title, body, ts: now() });
      }
      GP.audit("NOTIFICATION_BROADCAST", title + " → " + to, owner.email);
      GP.save(); GP.toast("Notification sent.", "ok"); route("broadcast");
    };
  }

  /* ============================================================
     INSTITUTION SETTINGS
     ============================================================ */
  function viewSettings() {
    const s = GP.state.settings;
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-h"><h3>Institution</h3></div>
          <div class="field"><label>Bank name</label><input id="seBank" value="${esc(s.bankName)}"></div>
          <div class="field"><label>Base currency</label><input id="seBase" value="${esc(s.baseCurrency)}" maxlength="6"></div>
          <div class="grid-2">
            <div class="field"><label>Commission (%)</label><input id="seComm" type="number" step="0.1" value="${s.commissionPct}"></div>
            <div class="field"><label>Transfer fee (%)</label><input id="seFee" type="number" step="0.01" value="${s.transferFeePct}"></div>
          </div>
          <div class="grid-2">
            <div class="field"><label>Minimum transfer fee</label><input id="seMinFee" type="number" value="${s.minTransferFee}"></div>
            <div class="field"><label>Withdrawal limit / txn</label><input id="seLimit" type="number" value="${s.withdrawalLimitPerTxn}"></div>
          </div>
          <button class="btn btn-gold btn-block" id="seSave">Save settings</button>
        </div>
        <div class="card">
          <div class="card-h"><h3>Controls</h3></div>
          ${[
            ["tradingEnabled", "Trading engine enabled"],
            ["miningEnabled", "Mining engine enabled"],
            ["robotEnabled", "Automated robot enabled"],
            ["requireDualApproval", "Require dual approval for high-risk operations"],
            ["maintenanceMode", "Maintenance mode"]
          ].map(([k, label]) => `<label class="switch-row">
            <span>${esc(label)}</span>
            <input type="checkbox" data-toggle="${k}" ${s[k] ? "checked" : ""}>
          </label>`).join("")}
          <div class="field mt16"><label>Owner PIN (4–8 digits)</label><input id="sePin" type="password" inputmode="numeric" placeholder="${s.ownerPin ? "•••• set" : "not set"}"></div>
          <button class="btn btn-ghost btn-block" id="sePinSave">Set PIN</button>
          <div class="fs10 muted mt8">The PIN gates high-value owner actions on this device. It is stored hashed, never in plain text.</div>
        </div>
      </div>
      <div class="card">
        <div class="card-h"><h3>Session and integrity</h3></div>
        <div class="kv"><span>Owner</span><b>${esc(owner.name)}</b></div>
        <div class="kv"><span>Email</span><b>${esc(owner.email)}</b></div>
        <div class="kv"><span>Audit entries</span><b>${GP.state.audit.length}</b></div>
        <div class="kv"><span>Audit chain</span><b>${GP.verifyAudit() ? "Intact" : "BROKEN"}</b></div>
        <div class="kv"><span>Ledger integrity</span><b>${GP.ledgerIntegrity() ? "Balanced" : "IMBALANCE"}</b></div>
        <div class="kv"><span>State version</span><b>${esc(String(GP.state.version))}</b></div>
      </div>`;
  }
  function wireSettings() {
    const save = $("#seSave");
    if (save) save.onclick = () => {
      const s = GP.state.settings;
      s.bankName = $("#seBank").value.trim() || s.bankName;
      s.baseCurrency = ($("#seBase").value || s.baseCurrency).toUpperCase();
      s.commissionPct = Number($("#seComm").value) || 0;
      s.transferFeePct = Number($("#seFee").value) || 0;
      s.minTransferFee = Number($("#seMinFee").value) || 0;
      s.withdrawalLimitPerTxn = Number($("#seLimit").value) || 0;
      GP.audit("SETTINGS_UPDATED", "Institution settings saved", owner.email);
      GP.save(); GP.toast("Settings saved.", "ok"); route("settings");
    };
    $$("[data-toggle]").forEach(cb => cb.onchange = () => {
      const k = cb.getAttribute("data-toggle");
      GP.state.settings[k] = cb.checked;
      GP.audit("SETTING_TOGGLED", k + " = " + cb.checked, owner.email);
      GP.save(); GP.toast(k + (cb.checked ? " enabled." : " disabled."), cb.checked ? "ok" : "warn");
    });
    const pin = $("#sePinSave");
    if (pin) pin.onclick = async () => {
      const v = $("#sePin").value.trim();
      if (!/^\d{4,8}$/.test(v)) return GP.toast("PIN must be 4–8 digits.", "err");
      GP.state.settings.ownerPin = await GP.hashPassword(v);
      GP.audit("OWNER_PIN_SET", "Owner PIN updated", owner.email);
      GP.save(); GP.toast("Owner PIN set.", "ok"); route("settings");
    };
  }

  const VIEWS = {
    overview: { title: "Owner Overview", sub: "Institution-wide position", render: viewOverview },
    customers: { title: "Customers", sub: "Create, edit and control customer accounts", render: viewCustomers, wire: wireCustomers },
    approvals: { title: "Approvals", sub: "External payment authorisation", render: viewApprovals, wire: wireApprovals },
    deposits: { title: "Deposits & Funding", sub: "Confirm customer funding instructions", render: viewDeposits, wire: wireDeposits },
    p2p: { title: "P2P Escrow", sub: "Release or cancel peer-to-peer escrow", render: viewP2P, wire: wireP2P },
    products: { title: "Copy & Earn Products", sub: "Strategies, products and subscriptions", render: viewProducts, wire: wireProducts },
    transactions: { title: "Transactions", sub: "Every posted transaction", render: viewTransactions, wire: wireTransactions },
    trading: { title: "Trading Control", sub: "Engine, robot and commission", render: viewTrading, wire: wireTrading },
    mining: { title: "Mining Control", sub: "Pilgrim Coin engine", render: viewMining, wire: wireMining },
    banks: { title: "Bank Directory", sub: "Institutions and connection state", render: viewBanks, wire: wireBanks },
    providers: { title: "Payment Providers", sub: "Rails, networks and onboarding state", render: viewProviders, wire: wireProviders },
    currencies: { title: "Currencies & FX", sub: "ISO 4217 directory and rates", render: viewCurrencies, wire: wireCurrencies },
    ledger: { title: "General Ledger", sub: "Trial balance and journal", render: viewLedger, wire: wireLedger },
    statements: { title: "Financial Statements", sub: "Position, P&L and customer balances", render: viewStatements },
    audit: { title: "Audit Trail", sub: "Tamper-evident chain", render: viewAudit, wire: wireAudit },
    webmail: { title: "Webmail", sub: "Owner inbox and outbound mail", render: viewWebmail, wire: wireWebmail },
    broadcast: { title: "Notifications", sub: "Broadcast notices to customers", render: viewBroadcast, wire: wireBroadcast },
    settings: { title: "Institution Settings", sub: "Controls, fees and owner PIN", render: viewSettings, wire: wireSettings },
    monitor: { title: "Network Monitor", sub: "Signal map, cameras and alarms", render: viewMonitor, wire: wireMonitor },
    robot: { title: "Human-Sense Robot", sub: "Conversational owner assistant", render: viewRobot, wire: wireRobot },
    invoices: { title: "Invoices & Payment Links", sub: "Issue and settle payment requests", render: viewInvoices, wire: wireInvoices },
    signals: { title: "Signals & API", sub: "Project tokens and connections", render: viewSignals, wire: wireSignals },
    documents: { title: "Documents", sub: "Certificates, licences and ownership", render: viewDocuments, wire: wireDocuments },
    terminal: { title: "Terminal", sub: "Direct owner console", render: viewTerminal, wire: wireTerminal },
    support: { title: "Support Inbox", sub: "Customer messages", render: viewSupport, wire: wireSupport },
    backup: { title: "Backup & Recovery", sub: "Export and integrity", render: viewBackup, wire: wireBackup }
  };

  function route(id) {
    const key = VIEWS[id] ? id : "overview";
    const v = VIEWS[key];
    $("#pageTitle").textContent = v.title;
    $("#pageSub").textContent = v.sub;
    renderNav(key);
    $("#view").innerHTML = v.render();
    if (v.wire) v.wire();
    $("#sidebar").classList.remove("open");
    window.scrollTo(0, 0);
    paintNotif();
  }

  function fromHash() {
    route(location.hash.replace(/^#\/?/, "") || "overview");
  }
  window.addEventListener("hashchange", fromHash);

  GP.market.start(GP_INSTRUMENTS.map(i => i.sym));
  fromHash();
})();
