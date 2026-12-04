/* ============================================================
   GLOBAL PILGRIM — Live Market Data (multi-provider failover)
   Provider chain for spot/candles/depth/trades:
     1. Binance public market-data API (no key)
     2. CoinGecko public API (CORS-enabled, global)
     3. Coinbase Exchange public API (CORS-enabled)
   FX reference rates: open.er-api.com
   If every provider is unreachable the platform reports the feed
   as unavailable rather than inventing a price.
   ============================================================ */

GP_MARKET_MAP = {
  BTCUSDT:  { cg: "bitcoin",           cb: "BTC-USD" },
  ETHUSDT:  { cg: "ethereum",          cb: "ETH-USD" },
  SOLUSDT:  { cg: "solana",            cb: "SOL-USD" },
  BNBUSDT:  { cg: "binancecoin",       cb: null },
  XRPUSDT:  { cg: "ripple",            cb: "XRP-USD" },
  ADAUSDT:  { cg: "cardano",           cb: "ADA-USD" },
  DOGEUSDT: { cg: "dogecoin",          cb: "DOGE-USD" },
  TRXUSDT:  { cg: "tron",              cb: null },
  TONUSDT:  { cg: "the-open-network",  cb: null },
  AVAXUSDT: { cg: "avalanche-2",       cb: "AVAX-USD" },
  DOTUSDT:  { cg: "polkadot",          cb: "DOT-USD" },
  LTCUSDT:  { cg: "litecoin",          cb: "LTC-USD" }
};

GP.market = {
  prices: {},          // sym -> {last, chg, high, low, vol, quoteVol, ts}
  fx: {},              // USD-based rates
  fxTs: 0,
  ws: null,
  subs: [],
  status: "idle",      // idle | connecting | live | unavailable
  provider: "—",       // binance | coingecko | coinbase
  listeners: [],
  fxStatus: "idle",
  _poll: null,
  _binanceOk: null
};

GP.market.on = function (fn) { GP.market.listeners.push(fn); };
GP.market.emit = function (type, data) { GP.market.listeners.forEach(f => { try { f(type, data); } catch (e) { } }); };

GP.market.setStatus = function (s) {
  if (GP.market.status !== s) { GP.market.status = s; GP.market.emit("status", s); }
};

/* Fetch with a hard timeout so a blocked provider fails fast. */
function gpFetch(url, ms) {
  return new Promise((resolve, reject) => {
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const t = setTimeout(() => { if (ctl) ctl.abort(); reject(new Error("timeout")); }, ms || 8000);
    fetch(url, ctl ? { signal: ctl.signal } : undefined)
      .then(r => { clearTimeout(t); if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(j => { clearTimeout(t); resolve(j); })
      .catch(e => { clearTimeout(t); reject(e); });
  });
}

/* ---------- Spot snapshot ---------- */
GP.market.fetchSnapshot = async function (symbols) {
  /* 1. Binance */
  try {
    const q = encodeURIComponent(JSON.stringify(symbols));
    const arr = await gpFetch("https://api.binance.com/api/v3/ticker/24hr?symbols=" + q, 6000);
    arr.forEach(t => {
      GP.market.prices[t.symbol] = {
        last: parseFloat(t.lastPrice), chg: parseFloat(t.priceChangePercent),
        high: parseFloat(t.highPrice), low: parseFloat(t.lowPrice),
        vol: parseFloat(t.volume), quoteVol: parseFloat(t.quoteVolume),
        open: parseFloat(t.openPrice), ts: Date.now()
      };
    });
    GP.market.provider = "binance";
    GP.market.emit("prices", GP.market.prices);
    return "binance";
  } catch (e) { /* fall through */ }

  /* 2. CoinGecko */
  try {
    const ids = symbols.map(s => (GP_MARKET_MAP[s] || {}).cg).filter(Boolean).join(",");
    const j = await gpFetch("https://api.coingecko.com/api/v3/simple/price?ids=" + ids +
      "&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true", 8000);
    let any = false;
    symbols.forEach(sym => {
      const id = (GP_MARKET_MAP[sym] || {}).cg;
      const row = id && j[id];
      if (!row || row.usd == null) return;
      any = true;
      const prev = GP.market.prices[sym] || {};
      const last = row.usd;
      const chg = row.usd_24h_change != null ? row.usd_24h_change : (prev.chg || 0);
      const open = chg ? last / (1 + chg / 100) : (prev.open || last);
      GP.market.prices[sym] = {
        last, chg, open,
        high: prev.high || Math.max(last, open),
        low: prev.low || Math.min(last, open),
        vol: prev.vol || null,
        quoteVol: row.usd_24h_vol || prev.quoteVol || null,
        ts: Date.now()
      };
    });
    if (!any) throw new Error("no rows");
    GP.market.provider = "coingecko";
    GP.market.emit("prices", GP.market.prices);
    return "coingecko";
  } catch (e) { /* fall through */ }

  /* 3. Coinbase (one call per product) */
  try {
    let any = false;
    await Promise.all(symbols.map(async sym => {
      const prod = (GP_MARKET_MAP[sym] || {}).cb;
      if (!prod) return;
      try {
        const j = await gpFetch("https://api.coinbase.com/v2/prices/" + prod + "/spot", 6000);
        const last = parseFloat(j.data.amount);
        if (!isFinite(last)) return;
        any = true;
        const prev = GP.market.prices[sym] || {};
        GP.market.prices[sym] = {
          last, chg: prev.chg || 0, open: prev.open || last,
          high: prev.high || last, low: prev.low || last,
          vol: prev.vol || null, quoteVol: prev.quoteVol || null, ts: Date.now()
        };
      } catch (e) { }
    }));
    if (!any) throw new Error("no rows");
    GP.market.provider = "coinbase";
    GP.market.emit("prices", GP.market.prices);
    return "coinbase";
  } catch (e) {
    throw new Error("all market providers unavailable");
  }
};

/* ---------- WebSocket stream (Binance only; optional) ---------- */
GP.market.connect = function (symbols) {
  if (GP.market._binanceOk === false) return;
  const list = symbols.map(s => s.toLowerCase() + "@ticker");
  const url = "wss://stream.binance.com:9443/stream?streams=" + list.join("/");
  GP.market.setStatus("connecting");
  try {
    const ws = new WebSocket(url);
    GP.market.ws = ws;
    ws.onopen = () => { GP.market._binanceOk = true; GP.market.provider = "binance"; GP.market.setStatus("live"); };
    ws.onmessage = ev => {
      try {
        const d = JSON.parse(ev.data).data;
        if (!d || !d.s) return;
        GP.market.prices[d.s] = {
          last: parseFloat(d.c), chg: parseFloat(d.P),
          high: parseFloat(d.h), low: parseFloat(d.l),
          vol: parseFloat(d.v), quoteVol: parseFloat(d.q),
          open: parseFloat(d.o), ts: Date.now()
        };
        GP.market.emit("prices", GP.market.prices);
      } catch (e) { }
    };
    ws.onerror = () => { GP.market._binanceOk = false; if (Object.keys(GP.market.prices).length) GP.market.setStatus("live"); };
    ws.onclose = () => {
      if (GP.market._binanceOk !== true) { if (Object.keys(GP.market.prices).length) GP.market.setStatus("live"); return; }
      setTimeout(() => { if (GP.market.subs.length) GP.market.connect(GP.market.subs); }, 8000);
    };
  } catch (e) { GP.market._binanceOk = false; }
};

GP.market.start = async function (symbols) {
  GP.market.subs = symbols;
  try {
    await GP.market.fetchSnapshot(symbols);
    GP.market.setStatus("live");
  } catch (e) {
    GP.market.setStatus("unavailable");
  }
  GP.market.connect(symbols);
  GP.market.loadFx();

  /* Continuous polling — 6s cycle — keeps prices live even without a socket. */
  if (GP.market._poll) clearInterval(GP.market._poll);
  GP.market._poll = setInterval(async () => {
    if (GP.market.ws && GP.market.ws.readyState === 1) return; /* socket is live */
    try {
      await GP.market.fetchSnapshot(symbols);
      GP.market.setStatus("live");
    } catch (e) {
      GP.market.setStatus("unavailable");
    }
  }, 6000);

  setInterval(() => GP.market.loadFx(), 300000);
};

/* ---------- FX reference rates ---------- */
GP.market.loadFx = async function () {
  try {
    const j = await gpFetch("https://open.er-api.com/v6/latest/USD", 8000);
    if (j && j.rates) {
      GP.market.fx = j.rates;
      GP.market.fxTs = (j.time_last_update_unix || Date.now() / 1000) * 1000;
      GP.market.fxStatus = "live";
      GP.market.emit("fx", j.rates);
      return;
    }
    throw new Error("no rates");
  } catch (e) {
    GP.market.fxStatus = "unavailable";
    GP.market.emit("fx", null);
  }
};

/* USD → target */
GP.market.rate = function (code) {
  if (code === "USD") return 1;
  return GP.market.fx[code] || null;
};

/* Convert minor units of one currency to another via USD */
GP.market.convert = function (amountMinor, from, to) {
  if (from === to) return amountMinor;
  const rf = GP.market.rate(from), rt = GP.market.rate(to);
  if (!rf || !rt) return null;
  return Math.round(amountMinor / rf * rt);
};

/* ---------- Candles ---------- */
GP.market.candles = async function (symbol, interval, limit) {
  /* 1. Binance */
  try {
    const arr = await gpFetch("https://api.binance.com/api/v3/klines?symbol=" + symbol +
      "&interval=" + (interval || "1m") + "&limit=" + (limit || 300), 7000);
    return arr.map(k => ({
      time: Math.floor(k[0] / 1000), open: parseFloat(k[1]), high: parseFloat(k[2]),
      low: parseFloat(k[3]), close: parseFloat(k[4]), volume: parseFloat(k[5])
    }));
  } catch (e) { /* fall through */ }

  /* 2. Coinbase candles */
  const prod = (GP_MARKET_MAP[symbol] || {}).cb;
  if (prod) {
    const granMap = { "1m": 60, "5m": 300, "15m": 900, "30m": 900, "1h": 3600, "2h": 3600, "4h": 21600, "1d": 86400, "1w": 86400, "1M": 86400 };
    const gran = granMap[interval] || 300;
    try {
      const arr = await gpFetch("https://api.exchange.coinbase.com/products/" + prod +
        "/candles?granularity=" + gran, 8000);
      return arr.slice().reverse().map(k => ({
        time: k[0], open: k[3], high: k[2], low: k[1], close: k[4], volume: k[5]
      }));
    } catch (e) { /* fall through */ }
  }

  /* 3. CoinGecko OHLC */
  const id = (GP_MARKET_MAP[symbol] || {}).cg;
  if (id) {
    const arr = await gpFetch("https://api.coingecko.com/api/v3/coins/" + id + "/ohlc?vs_currency=usd&days=1", 8000);
    return arr.map(k => ({
      time: Math.floor(k[0] / 1000), open: k[1], high: k[2], low: k[3], close: k[4], volume: 0
    }));
  }
  throw new Error("candles unavailable");
};

/* ---------- Order book ---------- */
GP.market.depth = async function (symbol, limit) {
  try {
    const j = await gpFetch("https://api.binance.com/api/v3/depth?symbol=" + symbol + "&limit=" + (limit || 12), 6000);
    return {
      bids: j.bids.map(b => ({ price: parseFloat(b[0]), qty: parseFloat(b[1]) })),
      asks: j.asks.map(a => ({ price: parseFloat(a[0]), qty: parseFloat(a[1]) }))
    };
  } catch (e) { /* fall through */ }

  const prod = (GP_MARKET_MAP[symbol] || {}).cb;
  if (prod) {
    const j = await gpFetch("https://api.exchange.coinbase.com/products/" + prod + "/book?level=2", 8000);
    const n = limit || 12;
    return {
      bids: (j.bids || []).slice(0, n).map(b => ({ price: parseFloat(b[0]), qty: parseFloat(b[1]) })),
      asks: (j.asks || []).slice(0, n).map(a => ({ price: parseFloat(a[0]), qty: parseFloat(a[1]) }))
    };
  }
  throw new Error("depth unavailable");
};

/* ---------- Recent trades ---------- */
GP.market.trades = async function (symbol, limit) {
  try {
    const arr = await gpFetch("https://api.binance.com/api/v3/trades?symbol=" + symbol + "&limit=" + (limit || 20), 6000);
    return arr.map(t => ({ price: parseFloat(t.price), qty: parseFloat(t.qty), time: t.time, buyer: t.isBuyerMaker === false }));
  } catch (e) { /* fall through */ }

  const prod = (GP_MARKET_MAP[symbol] || {}).cb;
  if (prod) {
    const arr = await gpFetch("https://api.exchange.coinbase.com/products/" + prod + "/trades", 8000);
    return (arr || []).slice(0, limit || 20).map(t => ({
      price: parseFloat(t.price), qty: parseFloat(t.size), time: new Date(t.time).getTime(), buyer: t.side === "buy"
    }));
  }
  throw new Error("trades unavailable");
};

/* ---------- Formatting ---------- */
GP.market.fmt = function (v) {
  if (v == null || isNaN(v)) return "—";
  if (v >= 1000) return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (v >= 1) return v.toFixed(4);
  if (v >= 0.01) return v.toFixed(5);
  return v.toFixed(8);
};
