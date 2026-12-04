/* ============================================================
   GLOBAL PILGRIM — Reference Data
   Bank directory (Nigeria + international), ISO 4217 currencies,
   crypto assets and networks.
   NOTE: Bank codes are the published CBN / NIBSS identifiers.
   Presence in this directory does NOT imply a live connection.
   ============================================================ */

const GP_BANKS = [
  /* ---------------- NIGERIAN COMMERCIAL BANKS ---------------- */
  {name:"Access Bank", code:"044", nip:"000014", cat:"Commercial", country:"NG", swift:"ABNGNGLA", cur:["NGN","USD","EUR","GBP"], iban:false, live:false},
  {name:"Access Bank (Diamond)", code:"063", nip:"000005", cat:"Commercial", country:"NG", swift:"ABNGNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Citibank Nigeria", code:"023", nip:"000009", cat:"Commercial", country:"NG", swift:"CITINGLA", cur:["NGN","USD","EUR","GBP"], iban:false, live:false},
  {name:"Ecobank Nigeria", code:"050", nip:"000010", cat:"Commercial", country:"NG", swift:"ECOCNGLA", cur:["NGN","USD","EUR","GBP"], iban:false, live:false},
  {name:"First Bank of Nigeria", code:"011", nip:"000016", cat:"Commercial", country:"NG", swift:"FBNINGLA", cur:["NGN","USD","EUR","GBP"], iban:false, live:false},
  {name:"First City Monument Bank (FCMB)", code:"214", nip:"000003", cat:"Commercial", country:"NG", swift:"FCMBNGLA", cur:["NGN","USD"], iban:false, live:false},
  {name:"Globus Bank", code:"00103", nip:"000027", cat:"Commercial", country:"NG", swift:"GLBBNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Guaranty Trust Bank (GTBank)", code:"058", nip:"000013", cat:"Commercial", country:"NG", swift:"GTBINGLA", cur:["NGN","USD","EUR","GBP"], iban:false, live:false},
  {name:"Jaiz Bank", code:"301", nip:"000006", cat:"Non-Interest", country:"NG", swift:"JAIZNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Keystone Bank", code:"082", nip:"000002", cat:"Commercial", country:"NG", swift:"KEYSNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Lotus Bank", code:"303", nip:"000029", cat:"Non-Interest", country:"NG", swift:"LOTUNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Optimus Bank", code:"107", nip:"000036", cat:"Commercial", country:"NG", swift:"OPTINGLA", cur:["NGN"], iban:false, live:false},
  {name:"Parallex Bank", code:"104", nip:"000030", cat:"Commercial", country:"NG", swift:"PARLNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Polaris Bank", code:"076", nip:"000008", cat:"Commercial", country:"NG", swift:"POLRNGLA", cur:["NGN"], iban:false, live:false},
  {name:"PremiumTrust Bank", code:"105", nip:"000031", cat:"Commercial", country:"NG", swift:"PRTMNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Providus Bank", code:"101", nip:"000023", cat:"Commercial", country:"NG", swift:"PROVNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Signature Bank", code:"106", nip:"000034", cat:"Commercial", country:"NG", swift:"SIGTNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Stanbic IBTC Bank", code:"221", nip:"000012", cat:"Commercial", country:"NG", swift:"SBICNGLA", cur:["NGN","USD","GBP"], iban:false, live:false},
  {name:"Standard Chartered Bank Nigeria", code:"068", nip:"000021", cat:"Commercial", country:"NG", swift:"SCBLNGLA", cur:["NGN","USD","EUR","GBP"], iban:false, live:false},
  {name:"Sterling Bank", code:"232", nip:"000001", cat:"Commercial", country:"NG", swift:"NAMENGLA", cur:["NGN"], iban:false, live:false},
  {name:"SunTrust Bank", code:"100", nip:"000022", cat:"Commercial", country:"NG", swift:"SUTGNGLA", cur:["NGN"], iban:false, live:false},
  {name:"TAJBank", code:"302", nip:"000026", cat:"Non-Interest", country:"NG", swift:"TAJBNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Titan Trust Bank", code:"102", nip:"000025", cat:"Commercial", country:"NG", swift:"TITNNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Union Bank of Nigeria", code:"032", nip:"000018", cat:"Commercial", country:"NG", swift:"UBNINGLA", cur:["NGN","USD"], iban:false, live:false},
  {name:"United Bank for Africa (UBA)", code:"033", nip:"000004", cat:"Commercial", country:"NG", swift:"UNAFNGLA", cur:["NGN","USD","EUR","GBP"], iban:false, live:false},
  {name:"Unity Bank", code:"215", nip:"000011", cat:"Commercial", country:"NG", swift:"UNITYNGLA", cur:["NGN"], iban:false, live:false},
  {name:"Wema Bank / ALAT", code:"035", nip:"000017", cat:"Commercial", country:"NG", swift:"WEMANGLA", cur:["NGN"], iban:false, live:false},
  {name:"Zenith Bank", code:"057", nip:"000015", cat:"Commercial", country:"NG", swift:"ZEIBNGLA", cur:["NGN","USD","EUR","GBP"], iban:false, live:false},

  /* ---------------- MICROFINANCE BANKS ---------------- */
  {name:"Moniepoint MFB", code:"50515", nip:"090405", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Kuda Bank (Kuda MFB)", code:"50211", nip:"090267", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"VFD Microfinance Bank", code:"566", nip:"090110", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"FairMoney MFB", code:"51318", nip:"090551", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Carbon", code:"565", nip:"100026", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Eyowo", code:"50126", nip:"090328", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Rubies MFB", code:"125", nip:"090175", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Sparkle Microfinance Bank", code:"51310", nip:"090325", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Mint Finex MFB", code:"50304", nip:"090281", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Mkobo MFB", code:"50521", nip:"090455", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Accion Microfinance Bank", code:"602", nip:"090134", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"LAPO Microfinance Bank", code:"50547", nip:"090177", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"AB Microfinance Bank", code:"51204", nip:"090270", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"NPF Microfinance Bank", code:"50629", nip:"070001", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Safe Haven MFB", code:"51113", nip:"090286", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Renmoney MFB", code:"50767", nip:"090198", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"IBILE Microfinance Bank", code:"090115", nip:"090115", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Corestep Microfinance Bank", code:"090365", nip:"090365", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Cintrust Microfinance Bank", code:"090480", nip:"090480", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Megapraise Microfinance Bank", code:"090280", nip:"090280", cat:"Microfinance", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},

  /* ---------------- PAYMENT SERVICE BANKS / MMOs ---------------- */
  {name:"OPay (Paycom)", code:"999992", nip:"100004", cat:"Payment Service Bank", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"PalmPay", code:"999991", nip:"100033", cat:"Payment Service Bank", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Paga", code:"100002", nip:"100002", cat:"Payment Service Bank", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"9mobile 9PSB", code:"120001", nip:"120001", cat:"Payment Service Bank", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"HopePSB", code:"120002", nip:"120002", cat:"Payment Service Bank", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"MTN MoMo PSB", code:"120003", nip:"120003", cat:"Payment Service Bank", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Airtel SmartCash PSB", code:"120004", nip:"120004", cat:"Payment Service Bank", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},
  {name:"Glo MoneyMaster PSB", code:"120005", nip:"120005", cat:"Payment Service Bank", country:"NG", swift:"", cur:["NGN"], iban:false, live:false},

  /* ---------------- INTERNATIONAL ---------------- */
  {name:"JPMorgan Chase Bank", code:"US-CHAS", nip:"", cat:"International", country:"US", swift:"CHASUS33", cur:["USD"], iban:false, live:false, routing:"021000021"},
  {name:"Bank of America", code:"US-BOFA", nip:"", cat:"International", country:"US", swift:"BOFAUS3N", cur:["USD"], iban:false, live:false, routing:"026009593"},
  {name:"Wells Fargo Bank", code:"US-WELLS", nip:"", cat:"International", country:"US", swift:"WFBIUS6S", cur:["USD"], iban:false, live:false, routing:"121000248"},
  {name:"Citibank N.A. (New York)", code:"US-CITI", nip:"", cat:"International", country:"US", swift:"CITIUS33", cur:["USD"], iban:false, live:false, routing:"021000089"},
  {name:"Barclays Bank UK", code:"GB-BARC", nip:"", cat:"International", country:"GB", swift:"BARCGB22", cur:["GBP","EUR","USD"], iban:true, live:false, sort:"20-00-00"},
  {name:"HSBC UK", code:"GB-HSBC", nip:"", cat:"International", country:"GB", swift:"HBUKGB4B", cur:["GBP","EUR","USD"], iban:true, live:false, sort:"40-05-15"},
  {name:"Lloyds Bank", code:"GB-LLOY", nip:"", cat:"International", country:"GB", swift:"LOYDGB2L", cur:["GBP"], iban:true, live:false, sort:"30-00-02"},
  {name:"Deutsche Bank", code:"DE-DEUT", nip:"", cat:"International", country:"DE", swift:"DEUTDEFF", cur:["EUR","USD"], iban:true, live:false},
  {name:"BNP Paribas", code:"FR-BNPP", nip:"", cat:"International", country:"FR", swift:"BNPAFRPP", cur:["EUR","USD"], iban:true, live:false},
  {name:"Société Générale", code:"FR-SOGE", nip:"", cat:"International", country:"FR", swift:"SOGEFRPP", cur:["EUR"], iban:true, live:false},
  {name:"Standard Chartered (Singapore)", code:"SG-SCBL", nip:"", cat:"International", country:"SG", swift:"SCBLSG22", cur:["SGD","USD"], iban:false, live:false},
  {name:"DBS Bank", code:"SG-DBS", nip:"", cat:"International", country:"SG", swift:"DBSSSGSG", cur:["SGD","USD"], iban:false, live:false},
  {name:"Emirates NBD", code:"AE-EBIL", nip:"", cat:"International", country:"AE", swift:"EBILAEAD", cur:["AED","USD"], iban:true, live:false},
  {name:"First Abu Dhabi Bank", code:"AE-FAB", nip:"", cat:"International", country:"AE", swift:"NBADAEAA", cur:["AED","USD"], iban:true, live:false},
  {name:"Standard Bank South Africa", code:"ZA-SBZA", nip:"", cat:"International", country:"ZA", swift:"SBZAZAJJ", cur:["ZAR","USD"], iban:false, live:false},
  {name:"Mizuho Bank", code:"JP-MHCB", nip:"", cat:"International", country:"JP", swift:"MHCBJPJT", cur:["JPY","USD"], iban:false, live:false},
  {name:"MUFG Bank", code:"JP-BOTK", nip:"", cat:"International", country:"JP", swift:"BOTKJPJT", cur:["JPY","USD"], iban:false, live:false},
  {name:"Royal Bank of Canada", code:"CA-ROYC", nip:"", cat:"International", country:"CA", swift:"ROYCCAT2", cur:["CAD","USD"], iban:false, live:false},
  {name:"Commonwealth Bank of Australia", code:"AU-CTBA", nip:"", cat:"International", country:"AU", swift:"CTBAAU2S", cur:["AUD","USD"], iban:false, live:false},
  {name:"Banco Santander", code:"ES-BSAB", nip:"", cat:"International", country:"ES", swift:"BSCHESMM", cur:["EUR"], iban:true, live:false},
  {name:"UniCredit", code:"IT-UNCR", nip:"", cat:"International", country:"IT", swift:"UNCRITMM", cur:["EUR"], iban:true, live:false},
  {name:"ABN AMRO Bank", code:"NL-ABNA", nip:"", cat:"International", country:"NL", swift:"ABNANL2A", cur:["EUR"], iban:true, live:false},
  {name:"DBS Bank India", code:"IN-DBSS", nip:"", cat:"International", country:"IN", swift:"DBSSINBB", cur:["INR","USD"], iban:false, live:false},
  {name:"State Bank of India", code:"IN-SBIN", nip:"", cat:"International", country:"IN", swift:"SBININBB", cur:["INR"], iban:false, live:false},
  {name:"China Construction Bank", code:"CN-PCB", nip:"", cat:"International", country:"CN", swift:"PCBCCNBJ", cur:["CNY","USD"], iban:false, live:false},
  {name:"Bank of China", code:"CN-BOCH", nip:"", cat:"International", country:"CN", swift:"BKCHCNBJ", cur:["CNY","USD"], iban:false, live:false},
  {name:"Banco do Brasil", code:"BR-BBAS", nip:"", cat:"International", country:"BR", swift:"BRASBRRJ", cur:["BRL","USD"], iban:false, live:false},

  /* ---------------- GLOBAL PILGRIM (own institution) ---------------- */
  {name:"Global Pilgrim Bank (GPB)", code:"999", nip:"000213", cat:"Global Pilgrim", country:"NG", swift:"GPBINGLA", cur:["NGN","USD","EUR","GBP","JPY","AED","ZAR","CNY","INR","CAD","AUD","CHF"], iban:true, live:true, internal:true}
];

/* Fidelity Bank is retained in the master directory for audit and compliance
   purposes but is excluded from the customer-facing selection list. */
const GP_HIDDEN_BANK_CODES = ["070"];

const GP_CURRENCIES = [
  {code:"NGN",name:"Nigerian Naira",symbol:"₦",flag:"🇳🇬",type:"fiat"},
  {code:"USD",name:"US Dollar",symbol:"$",flag:"🇺🇸",type:"fiat"},
  {code:"EUR",name:"Euro",symbol:"€",flag:"🇪🇺",type:"fiat"},
  {code:"GBP",name:"Pound Sterling",symbol:"£",flag:"🇬🇧",type:"fiat"},
  {code:"JPY",name:"Japanese Yen",symbol:"¥",flag:"🇯🇵",type:"fiat"},
  {code:"CNY",name:"Chinese Yuan",symbol:"¥",flag:"🇨🇳",type:"fiat"},
  {code:"CAD",name:"Canadian Dollar",symbol:"$",flag:"🇨🇦",type:"fiat"},
  {code:"AUD",name:"Australian Dollar",symbol:"$",flag:"🇦🇺",type:"fiat"},
  {code:"CHF",name:"Swiss Franc",symbol:"Fr",flag:"🇨🇭",type:"fiat"},
  {code:"AED",name:"UAE Dirham",symbol:"د.إ",flag:"🇦🇪",type:"fiat"},
  {code:"ZAR",name:"South African Rand",symbol:"R",flag:"🇿🇦",type:"fiat"},
  {code:"INR",name:"Indian Rupee",symbol:"₹",flag:"🇮🇳",type:"fiat"},
  {code:"SGD",name:"Singapore Dollar",symbol:"$",flag:"🇸🇬",type:"fiat"},
  {code:"HKD",name:"Hong Kong Dollar",symbol:"$",flag:"🇭🇰",type:"fiat"},
  {code:"BRL",name:"Brazilian Real",symbol:"R$",flag:"🇧🇷",type:"fiat"},
  {code:"MXN",name:"Mexican Peso",symbol:"$",flag:"🇲🇽",type:"fiat"},
  {code:"SEK",name:"Swedish Krona",symbol:"kr",flag:"🇸🇪",type:"fiat"},
  {code:"NOK",name:"Norwegian Krone",symbol:"kr",flag:"🇳🇴",type:"fiat"},
  {code:"DKK",name:"Danish Krone",symbol:"kr",flag:"🇩🇰",type:"fiat"},
  {code:"PLN",name:"Polish Zloty",symbol:"zł",flag:"🇵🇱",type:"fiat"},
  {code:"CZK",name:"Czech Koruna",symbol:"Kč",flag:"🇨🇿",type:"fiat"},
  {code:"HUF",name:"Hungarian Forint",symbol:"Ft",flag:"🇭🇺",type:"fiat"},
  {code:"RON",name:"Romanian Leu",symbol:"lei",flag:"🇷🇴",type:"fiat"},
  {code:"TRY",name:"Turkish Lira",symbol:"₺",flag:"🇹🇷",type:"fiat"},
  {code:"ILS",name:"Israeli New Shekel",symbol:"₪",flag:"🇮🇱",type:"fiat"},
  {code:"SAR",name:"Saudi Riyal",symbol:"﷼",flag:"🇸🇦",type:"fiat"},
  {code:"QAR",name:"Qatari Riyal",symbol:"﷼",flag:"🇶🇦",type:"fiat"},
  {code:"KWD",name:"Kuwaiti Dinar",symbol:"د.ك",flag:"🇰🇼",type:"fiat"},
  {code:"KES",name:"Kenyan Shilling",symbol:"KSh",flag:"🇰🇪",type:"fiat"},
  {code:"GHS",name:"Ghanaian Cedi",symbol:"₵",flag:"🇬🇭",type:"fiat"},
  {code:"EGP",name:"Egyptian Pound",symbol:"E£",flag:"🇪🇬",type:"fiat"},
  {code:"MAD",name:"Moroccan Dirham",symbol:"د.م.",flag:"🇲🇦",type:"fiat"},
  {code:"TND",name:"Tunisian Dinar",symbol:"د.ت",flag:"🇹🇳",type:"fiat"},
  {code:"XOF",name:"West African CFA Franc",symbol:"CFA",flag:"🌍",type:"fiat"},
  {code:"XAF",name:"Central African CFA Franc",symbol:"FCFA",flag:"🌍",type:"fiat"},
  {code:"KRW",name:"South Korean Won",symbol:"₩",flag:"🇰🇷",type:"fiat"},
  {code:"THB",name:"Thai Baht",symbol:"฿",flag:"🇹🇭",type:"fiat"},
  {code:"IDR",name:"Indonesian Rupiah",symbol:"Rp",flag:"🇮🇩",type:"fiat"},
  {code:"MYR",name:"Malaysian Ringgit",symbol:"RM",flag:"🇲🇾",type:"fiat"},
  {code:"PHP",name:"Philippine Peso",symbol:"₱",flag:"🇵🇭",type:"fiat"},
  {code:"VND",name:"Vietnamese Dong",symbol:"₫",flag:"🇻🇳",type:"fiat"},
  {code:"PKR",name:"Pakistani Rupee",symbol:"₨",flag:"🇵🇰",type:"fiat"},
  {code:"BDT",name:"Bangladeshi Taka",symbol:"৳",flag:"🇧🇩",type:"fiat"},
  {code:"NPR",name:"Nepalese Rupee",symbol:"₨",flag:"🇳🇵",type:"fiat"},
  {code:"LKR",name:"Sri Lankan Rupee",symbol:"₨",flag:"🇱🇰",type:"fiat"},
  {code:"RUB",name:"Russian Ruble",symbol:"₽",flag:"🇷🇺",type:"fiat"},
  {code:"UAH",name:"Ukrainian Hryvnia",symbol:"₴",flag:"🇺🇦",type:"fiat"},
  {code:"ARS",name:"Argentine Peso",symbol:"$",flag:"🇦🇷",type:"fiat"},
  {code:"CLP",name:"Chilean Peso",symbol:"$",flag:"🇨🇱",type:"fiat"},
  {code:"COP",name:"Colombian Peso",symbol:"$",flag:"🇨🇴",type:"fiat"},
  {code:"PEN",name:"Peruvian Sol",symbol:"S/",flag:"🇵🇪",type:"fiat"},
  {code:"UYU",name:"Uruguayan Peso",symbol:"$U",flag:"🇺🇾",type:"fiat"},
  {code:"NZD",name:"New Zealand Dollar",symbol:"$",flag:"🇳🇿",type:"fiat"},
  {code:"TWD",name:"New Taiwan Dollar",symbol:"NT$",flag:"🇹🇼",type:"fiat"},
  {code:"JOD",name:"Jordanian Dinar",symbol:"د.ا",flag:"🇯🇴",type:"fiat"},
  {code:"OMR",name:"Omani Rial",symbol:"﷼",flag:"🇴🇲",type:"fiat"},
  {code:"BHD",name:"Bahraini Dinar",symbol:"ب.د",flag:"🇧🇭",type:"fiat"},
  {code:"ISK",name:"Icelandic Krona",symbol:"kr",flag:"🇮🇸",type:"fiat"},
  {code:"BGN",name:"Bulgarian Lev",symbol:"лв",flag:"🇧🇬",type:"fiat"},
  {code:"HRK",name:"Croatian Kuna",symbol:"kn",flag:"🇭🇷",type:"fiat"},
  {code:"RSD",name:"Serbian Dinar",symbol:"дин",flag:"🇷🇸",type:"fiat"},
  {code:"ETB",name:"Ethiopian Birr",symbol:"Br",flag:"🇪🇹",type:"fiat"},
  {code:"TZS",name:"Tanzanian Shilling",symbol:"TSh",flag:"🇹🇿",type:"fiat"},
  {code:"UGX",name:"Ugandan Shilling",symbol:"USh",flag:"🇺🇬",type:"fiat"},
  {code:"RWF",name:"Rwandan Franc",symbol:"FRw",flag:"🇷🇼",type:"fiat"},
  {code:"ZMW",name:"Zambian Kwacha",symbol:"ZK",flag:"🇿🇲",type:"fiat"},
  {code:"ZWG",name:"Zimbabwe Gold",symbol:"ZiG",flag:"🇿🇼",type:"fiat"},
  {code:"MZN",name:"Mozambican Metical",symbol:"MT",flag:"🇲🇿",type:"fiat"},
  {code:"AOA",name:"Angolan Kwanza",symbol:"Kz",flag:"🇦🇴",type:"fiat"},
  {code:"AFN",name:"Afghan Afghani",symbol:"؋",flag:"🇦🇫",type:"fiat"},
  {code:"IQD",name:"Iraqi Dinar",symbol:"ع.د",flag:"🇮🇶",type:"fiat"},
  {code:"IRR",name:"Iranian Rial",symbol:"﷼",flag:"🇮🇷",type:"fiat"},
  {code:"TMT",name:"Turkmenistan Manat",symbol:"m",flag:"🇹🇲",type:"fiat"},
  {code:"UZS",name:"Uzbekistan Som",symbol:"so'm",flag:"🇺🇿",type:"fiat"},
  {code:"VUV",name:"Vanuatu Vatu",symbol:"VT",flag:"🇻🇺",type:"fiat"},
  {code:"VES",name:"Venezuelan Bolívar",symbol:"Bs",flag:"🇻🇪",type:"fiat"},
  {code:"XAU",name:"Gold (troy ounce)",symbol:"oz",flag:"🥇",type:"metal"},
  {code:"XAG",name:"Silver (troy ounce)",symbol:"oz",flag:"🥈",type:"metal"}
];

const GP_CRYPTO = [
  {sym:"BTC", name:"Bitcoin",        network:"Bitcoin",           binance:"BTCUSDT", color:"#f7931a", decimals:8},
  {sym:"ETH", name:"Ethereum",       network:"Ethereum (ERC-20)", binance:"ETHUSDT", color:"#627eea", decimals:8},
  {sym:"BNB", name:"BNB",            network:"BNB Smart Chain",   binance:"BNBUSDT", color:"#f3ba2f", decimals:8},
  {sym:"SOL", name:"Solana",         network:"Solana",            binance:"SOLUSDT", color:"#14f195", decimals:6},
  {sym:"XRP", name:"XRP",            network:"XRP Ledger",        binance:"XRPUSDT", color:"#23292f", decimals:6},
  {sym:"ADA", name:"Cardano",        network:"Cardano",           binance:"ADAUSDT", color:"#0033ad", decimals:6},
  {sym:"DOGE",name:"Dogecoin",       network:"Dogecoin",          binance:"DOGEUSDT",color:"#c2a633", decimals:6},
  {sym:"TRX", name:"TRON",           network:"TRON",              binance:"TRXUSDT", color:"#ff060a", decimals:6},
  {sym:"TON", name:"Toncoin",        network:"TON",               binance:"TONUSDT", color:"#0098ea", decimals:6},
  {sym:"DOT", name:"Polkadot",       network:"Polkadot",          binance:"DOTUSDT", color:"#e6007a", decimals:6},
  {sym:"AVAX",name:"Avalanche",      network:"Avalanche C-Chain", binance:"AVAXUSDT",color:"#e84142", decimals:6},
  {sym:"LTC", name:"Litecoin",       network:"Litecoin",          binance:"LTCUSDT", color:"#bfbbbb", decimals:8},
  {sym:"USDT",name:"Tether USD",     network:"Multi-chain",       binance:"USDCUSDT",color:"#26a17b", decimals:6, stable:true},
  {sym:"USDC",name:"USD Coin",       network:"Multi-chain",       binance:"USDCUSDT",color:"#2775ca", decimals:6, stable:true},
  {sym:"PGC", name:"Pilgrim Coin",   network:"Pilgrim Blockchain",binance:null,      color:"#e8bd5c", decimals:8, native:true}
];

const GP_INSTRUMENTS = [
  {sym:"BTCUSDT", label:"BTC/USDT", kind:"crypto", base:"BTC", quote:"USDT"},
  {sym:"ETHUSDT", label:"ETH/USDT", kind:"crypto", base:"ETH", quote:"USDT"},
  {sym:"SOLUSDT", label:"SOL/USDT", kind:"crypto", base:"SOL", quote:"USDT"},
  {sym:"BNBUSDT", label:"BNB/USDT", kind:"crypto", base:"BNB", quote:"USDT"},
  {sym:"XRPUSDT", label:"XRP/USDT", kind:"crypto", base:"XRP", quote:"USDT"},
  {sym:"ADAUSDT", label:"ADA/USDT", kind:"crypto", base:"ADA", quote:"USDT"},
  {sym:"DOGEUSDT",label:"DOGE/USDT",kind:"crypto", base:"DOGE",quote:"USDT"},
  {sym:"TRXUSDT", label:"TRX/USDT", kind:"crypto", base:"TRX", quote:"USDT"},
  {sym:"TONUSDT", label:"TON/USDT", kind:"crypto", base:"TON", quote:"USDT"},
  {sym:"AVAXUSDT",label:"AVAX/USDT",kind:"crypto", base:"AVAX",quote:"USDT"},
  {sym:"DOTUSDT", label:"DOT/USDT", kind:"crypto", base:"DOT", quote:"USDT"},
  {sym:"LTCUSDT", label:"LTC/USDT", kind:"crypto", base:"LTC", quote:"USDT"}
];

const GP_TELECOMS = [
  {id:"mtn", name:"MTN Nigeria", color:"#ffcb05"},
  {id:"airtel", name:"Airtel Nigeria", color:"#e40000"},
  {id:"glo", name:"Globacom", color:"#00a651"},
  {id:"9mobile", name:"9mobile", color:"#006f51"}
];

const GP_BILLERS = {
  electricity:["Eko Electricity (EKEDC)","Ikeja Electric (IKEDC)","Abuja Electricity (AEDC)","Port Harcourt Electric (PHED)","Kano Electricity (KEDCO)","Enugu Electricity (EEDC)","Benin Electricity (BEDC)","Jos Electricity (JED)"],
  television:["DStv","GOtv","StarTimes","Showmax"],
  internet:["Spectranet","Smile","ipNX","Starlink"]
};

const GP_CONFIG = {
  platform: "GLOBAL PILGRIM",
  legal: "GLOBAL PILGRIM BANK PLC",
  tagline: "Global Financial, Trading & Blockchain Infrastructure",
  owner: "Olawale Abdul-Ganiyu Adeshina",
  ownerEmail: "adeganglobal@gmail.com",
  ownerPhone: "+2349030277275",
  offices: ["Abuja", "Lagos", "Port Harcourt", "Calabar"],
  version: "1.0.0"
};
   {
      
// =============================================
// GLOBAL PILGRIM UNIVERSAL FILE INTELLIGENCE
// =============================================

// Global Pilgrim project registry
this.globalProjects = [
  "Global Pilgrim Bank",
  "Global Pilgrim Trade",
  "Pilgrim Coin",
  "Global Pilgrim Cloud",
  "Adegan Global Enterprise",
  "Global Pilgrim AI",
  "Global Pilgrim Robotics"
];

// Supported file formats
this.supportedFormats = [
  "pdf", "zip", "rar", "7z",
  "doc", "docx", "odt", "rtf",
  "xls", "xlsx", "csv", "ods",
  "ppt", "pptx", "odp",
  "txt", "md", "html", "htm",
  "css", "js", "json", "xml",
  "sql", "py", "java", "php",
  "jpg", "jpeg", "png", "webp",
  "svg", "log", "yaml", "yml"
];

// Calculate a unique file fingerprint.
async fingerprint(file) {
  const data = await file.arrayBuffer();
  const hash = await crypto.subtle.digest(
    "SHA-256",
    data
  );

  return Array.from(new Uint8Array(hash))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

// Upload a file for intelligent processing.
async processFile(file) {
  if (!(file instanceof File)) {
    throw new Error("Invalid file.");
  }

  if (file.size > 100 * 1024 * 1024) {
    throw new Error(
      "File exceeds the 100 MB browser upload limit."
    );
  }

  const extension = file.name
    .split(".").pop().toLowerCase();

  if (!this.supportedFormats.includes(extension)) {
    throw new Error(
      "Unsupported file format: " + extension
    );
  }

  const fingerprint = await this.fingerprint(file);

  const form = new FormData();

  form.append("file", file);
  form.append("filename", file.name);
  form.append("sha256", fingerprint);
  form.append("projects",
    JSON.stringify(this.globalProjects)
  );

  const response = await fetch(
    CONFIG.api + "/files/analyse",
    {
      method: "POST",
      credentials: "same-origin",
      body: form
    }
  );

  if (!response.ok) {
    throw new Error("File analysis failed.");
  }

  return await response.json();
}

// Search connected repositories for matching files.
async findMatchingFiles(file) {
  const fingerprint = await this.fingerprint(file);

  return await this.request(
    "/files/global-search",
    {
      method: "POST",
      body: JSON.stringify({
        filename: file.name,
        sha256: fingerprint,
        search: "exact-and-similar",
        repositories: "authorized",
        worldwide: true
      })
    }
  );
}

// Compare multiple versions of a document.
async compareFiles(fileIds) {
  return await this.request(
    "/files/compare",
    {
      method: "POST",
      body: JSON.stringify({
        fileIds,
        compare: [
          "content",
          "structure",
          "dates",
          "missing-information",
          "technical-errors",
          "duplicates"
        ]
      })
    }
  );
}

// Request an AI correction without changing originals.
async correctFile(fileId) {
  return await this.request(
    "/files/correct",
    {
      method: "POST",
      body: JSON.stringify({
        fileId,
        preserveOriginal: true,
        createBackup: true,
        verifyFacts: true,
        generateCorrectedCopy: true,
        requireApproval: true
      })
    }
  );
}

// Search authorised satellite and scientific datasets.
async satelliteResearch(query) {
  return await this.request(
    "/research/satellite",
    {
      method: "POST",
      body: JSON.stringify({
        query,
        providers: [
          "NASA",
          "USGS",
          "ESA",
          "NOAA"
        ],
        publicAndAuthorizedDataOnly: true
      })
    }
  );
}

// Check all connected Global Pilgrim projects.
async inspectGlobalProjects() {
  return await this.request(
    "/projects/global-inspection",
    {
      method: "POST",
      body: JSON.stringify({
        projects: this.globalProjects,
        inspect: [
          "missing-files",
          "broken-links",
          "incomplete-information",
          "duplicate-files",
          "programming-errors",
          "outdated-records"
        ],
        preserveOriginals: true
      })
    }
  );
                  }
   
