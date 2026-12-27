var K = "sxs-v2",
  TY = { region: "Region", dungeon: "Dungeon", event: "Event", season: "Season" },
  SCHEMA_V = 2,
  SEED = null,
  S = null;

function def() {
  var accountId = "demo",
    created = "2026-11-06",
    demoLog = {},
    openedZones = {},
    logs = {},
    cval = {},
    zoneOpened = {};
  DEMO_ACCOUNT_DATA.records.forEach(function (r, i) {
    var entry = {};
    if (r[0] != null) entry.cp = r[0];
    if (r[1] != null) entry.lv = r[1];
    if (r[2] != null) entry.dw = r[2];
    demoLog[i + 1] = entry;
  });
  DEMO_ACCOUNT_DATA.openedZones.forEach(function (id) {
    openedZones[id] = 1;
  });
  logs[accountId] = demoLog;
  cval[accountId] = DEMO_ACCOUNT_DATA.currency;
  zoneOpened[accountId] = openedZones;
  var two = DEMO_ACCOUNT_2,
    log2 = {},
    zones2 = {};
  two.records.forEach(function (r, i) {
    log2[i + 1] = { cp: r[0], lv: r[1], dw: r[2] };
  });
  two.openedZones.forEach(function (id) {
    zones2[id] = 1;
  });
  logs[two.account.id] = log2;
  cval[two.account.id] = JSON.parse(JSON.stringify(two.currency));
  zoneOpened[two.account.id] = zones2;
  return {
    accounts: [{ id: accountId, name: "Han", server: "", created: created, start: created, path: DEMO_ACCOUNT_DATA.path, stage: DEMO_ACCOUNT_DATA.stage, job: DEMO_ACCOUNT_DATA.job }, JSON.parse(JSON.stringify(two.account))],
    plan: [
      { id: "p1", day: 1, type: "region", name: "Verdantglade" },
      { id: "p2", day: 1, type: "dungeon", name: "Auroradrasil", tiers: [["Normal", 0], ["Hard", 36000]] },
      { id: "p3", day: 4, type: "region", name: "Cinder Ridge", note: "Estimasi" },
      { id: "p4", day: 4, type: "dungeon", name: "Mecha Summit", tiers: [["Normal", 0], ["Hard", 180000]] },
      { id: "p5", day: 8, type: "event", name: "Grand Treasure Hunt #1", note: "Pilihan hadiah: Mythic Relic Box (Cinder Ridge)" },
      { id: "p6", day: 15, type: "event", name: "Grand Treasure Hunt #2", note: "Pilihan hadiah: Lucky Idol" },
    ],
    jobs: [{ id: "j1", name: "2nd Job Change", lv: 44 }],
    log: logs,
    cval: cval,
    zoneOpened: zoneOpened,
    guildClash: JSON.parse(JSON.stringify(GUILD_CLASH_DEFAULT)),
    sel: accountId,
    tab: "prog",
    ahead: 10,
  };
}

try {
  S = JSON.parse(localStorage.getItem(K));
} catch (e) {}
if (!S || !S.accounts) {
  S = SEED && SEED.accounts ? JSON.parse(JSON.stringify(SEED)) : def();
  try {
    var o = JSON.parse(localStorage.getItem("sxs-tracker-v1"));
    if (o && o.accounts) {
      S.accounts = o.accounts;
      S.log = {};
      S.cval = {};
      S.zoneOpened = {};
      S.sel = S.accounts[0].id;
    }
  } catch (e) {}
}

function migrate() {
  (S.accounts || []).forEach(function (a) {
    if (a.id === "demo" && (a.name === "Demo Account" || a.name === "Akun Demo")) a.name = "Han";
    if (a.id === "demo" && (a.server === "Demo Server" || a.server === "Server Demo")) a.server = "";
  });
  S.seasonStarts = S.seasonStarts || {};
  S.guildClash = S.guildClash && typeof S.guildClash === "object" ? S.guildClash : JSON.parse(JSON.stringify(GUILD_CLASH_DEFAULT));
  S.guildClash.weekdays = GUILD_CLASH_DEFAULT.weekdays.slice();
  S.guildClash.start = S.guildClash.start || GUILD_CLASH_DEFAULT.start;
  S.guildClash.end = S.guildClash.end || GUILD_CLASH_DEFAULT.end;
  S.guildClash.timezone = S.guildClash.timezone || GUILD_CLASH_DEFAULT.timezone;
  S.guildClash.attempts = GUILD_CLASH_DEFAULT.attempts;
  var mirailLegacy = (S.accounts || []).filter(function (a) { return a.id === "a1" || /^Mirail$/i.test(a.name || ""); })[0],
    season2Legacy = (S.plan || []).filter(function (p) { return p.type === "season" && (/Season\s*2/i.test(p.name || "") || /S2/i.test(p.id || "")); })[0];
  if (mirailLegacy && season2Legacy) {
    S.seasonStarts[mirailLegacy.id] = S.seasonStarts[mirailLegacy.id] || {};
    S.seasonStarts[mirailLegacy.id][season2Legacy.id] = S.seasonStarts[mirailLegacy.id][season2Legacy.id] || {};
    if (S.seasonStarts[mirailLegacy.id][season2Legacy.id].cp == null) S.seasonStarts[mirailLegacy.id][season2Legacy.id].cp = 1480000;
    [46,47].forEach(function (day) {
      if (S.log && S.log[mirailLegacy.id] && S.log[mirailLegacy.id][day]) delete S.log[mirailLegacy.id][day].baseCp;
    });
  }
  if (S.v === SCHEMA_V) return;
  S.plan = (S.plan || []).filter(function (x) { return x && !/^\d+$/.test(x.name); });
  S.plan.forEach(function (x) {
    if (x.type === "season" && /^Launch Window/.test(x.name)) { x.name = "Pre-Season"; x.end = 10; }
    if (x.type === "dungeon" && !x.tiers && (x.hard || x.normal)) {
      x.tiers = [["Normal", +x.normal || 0], ["Hard", +x.hard || 0]];
      delete x.hard;
      delete x.normal;
    }
    if (/Loong Heaven/.test(x.name || "")) x.name = x.name.replace(/Loong Heaven/g, "Loong Haven");
    if (/Loong Heaven/.test(x.note || "")) x.note = x.note.replace(/Loong Heaven/g, "Loong Haven");
  });
  if (S.cnote) {
    S.cval = S.cval || {};
    Object.keys(S.cnote).forEach(function (a) {
      Object.keys(S.cnote[a]).forEach(function (r) {
        var v = pn(S.cnote[a][r]);
        if (typeof v === "number" && !isNaN(v)) (S.cval[a] = S.cval[a] || {})[r] = v;
      });
    });
    delete S.cnote;
  }
  S.plan.forEach(function (p) {
    if (p.tiers) p.tiers.forEach(function (t) { if (/^inferno$/i.test(t[0])) t[0] = "Purgatory"; });
    if (p.name === "Acme Nexus" && p.day === 71) { p.day = 61; p.note = "Seasonal map terbuka"; }
  });
  S.v = SCHEMA_V;
}
migrate();
S.codes = S.codes || [];

function backupObj() {
  var o = JSON.parse(JSON.stringify(S));
  delete o.tab;
  delete o.sel;
  delete o.pall;
  delete o.more;
  delete o.back;
  delete o._t;
  return o;
}

function mergeIn(o) {
  var cur = S;
  S = o;
  S.plan = S.plan || [];
  S.jobs = S.jobs || [];
  S.log = S.log || {};
  if (!Array.isArray(S.codes)) {
    S.codes = cur.codes || [];
    if (cur.seedC) S.seedC = cur.seedC;
  } else {
    S.seedC = 1;
  }
  S.tab = cur.tab;
  S.pall = cur.pall;
  S.more = cur.more;
  S.sel = S.accounts && S.accounts.some(function (x) { return x.id === cur.sel; }) ? cur.sel : S.accounts && S.accounts[0] ? S.accounts[0].id : cur.sel;
  seedCodes();
  seedDailyTasks();
  migrate();
}
