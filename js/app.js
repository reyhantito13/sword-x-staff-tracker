var K = "sxs-v2",
  TY = { region: "Region", dungeon: "Dungeon", event: "Event", season: "Season" };
function uid() {
  return Math.random().toString(36).slice(2, 9);
}
function gd() {
  return new Date(Date.now() + 36e5).toISOString().slice(0, 10);
}
function addD(d, n) {
  return new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
}
function diff(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
}
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function pn(s) {
  s = String(s).trim().toLowerCase().replace(/,/g, "");
  if (!s) return null;
  var m = s.match(/^(\d+\.?\d*)\s*([kmb])?$/);
  if (!m) return NaN;
  return +m[1] * ({ k: 1e3, m: 1e6, b: 1e9 }[m[2]] || 1);
}
function fmt(n) {
  if (n == null || n === "") return "";
  var u = [
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ];
  for (var i = 0; i < 3; i++) if (n >= u[i][0]) return +(n / u[i][0]).toFixed(3) + u[i][1];
  return String(n);
}
function fmtIn(n) {
  if (n == null || n === "") return "";
  if (typeof n !== "number") return String(n);
  return Math.round(pn(fmt(n))) !== n ? String(n) : fmt(n);
}
function findById(list, id) {
  return (list || []).filter(function (x) {
    return x.id === id;
  })[0];
}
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
  return {
    accounts: [
      {
        id: accountId,
        name: TX("Akun Demo"),
        server: TX("Server Demo"),
        created: created,
        start: created,
        path: DEMO_ACCOUNT_DATA.path,
        stage: DEMO_ACCOUNT_DATA.stage,
        job: DEMO_ACCOUNT_DATA.job,
      },
    ],
    plan: [
      { id: "p1", day: 1, type: "region", name: "Verdantglade" },
      {
        id: "p2",
        day: 1,
        type: "dungeon",
        name: "Auroradrasil",
        tiers: [
          ["Normal", 0],
          ["Hard", 36000],
        ],
      },
      { id: "p3", day: 4, type: "region", name: "Cinder Ridge", note: "Estimasi" },
      {
        id: "p4",
        day: 4,
        type: "dungeon",
        name: "Mecha Summit",
        tiers: [
          ["Normal", 0],
          ["Hard", 180000],
        ],
      },
      {
        id: "p5",
        day: 8,
        type: "event",
        name: "Grand Treasure Hunt #1",
        note: "Pilihan hadiah: Mythic Relic Box (Cinder Ridge)",
      },
      { id: "p6", day: 15, type: "event", name: "Grand Treasure Hunt #2", note: "Pilihan hadiah: Lucky Idol" },
    ],
    jobs: [{ id: "j1", name: "2nd Job Change", lv: 44 }],
    log: logs,
    cval: cval,
    zoneOpened: zoneOpened,
    sel: accountId,
    tab: "prog",
    ahead: 10,
  };
}
var SEED = null; /*DATA_AWAL: tempel objek backup di sini agar ikut terbawa di file*/
var S = null;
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
var SCHEMA_V = 2;
function migrate() {
  S.seasonStarts = S.seasonStarts || {};
  var mirailLegacy = (S.accounts || []).filter(function (a) { return a.id === "a1" || /^Mirail$/i.test(a.name || ""); })[0],
    season2Legacy = (S.plan || []).filter(function (p) { return p.type === "season" && (/Season\s*2/i.test(p.name || "") || /S2/i.test(p.id || "")); })[0];
  if (mirailLegacy && season2Legacy) {
    S.seasonStarts[mirailLegacy.id] = S.seasonStarts[mirailLegacy.id] || {};
    S.seasonStarts[mirailLegacy.id][season2Legacy.id] = S.seasonStarts[mirailLegacy.id][season2Legacy.id] || {};
    if (S.seasonStarts[mirailLegacy.id][season2Legacy.id].cp == null)
      S.seasonStarts[mirailLegacy.id][season2Legacy.id].cp = 1480000;
    [46,47].forEach(function (day) {
      if (S.log && S.log[mirailLegacy.id] && S.log[mirailLegacy.id][day]) delete S.log[mirailLegacy.id][day].baseCp;
    });
  }
  if (S.v === SCHEMA_V) return;
  S.plan = (S.plan || []).filter(function (x) {
    return x && !/^\d+$/.test(x.name);
  });
  S.plan.forEach(function (x) {
    if (x.type === "season" && /^Launch Window/.test(x.name)) {
      x.name = "Pre-Season";
      x.end = 10;
    }
    if (x.type === "dungeon" && !x.tiers && (x.hard || x.normal)) {
      x.tiers = [
        ["Normal", +x.normal || 0],
        ["Hard", +x.hard || 0],
      ];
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
        if (typeof v === "number" && !isNaN(v)) {
          (S.cval[a] = S.cval[a] || {})[r] = v;
        }
      });
    });
    delete S.cnote;
  }
  S.plan.forEach(function (p) {
    if (p.tiers)
      p.tiers.forEach(function (t) {
        if (/^inferno$/i.test(t[0])) t[0] = "Purgatory";
      });
    if (p.name === "Acme Nexus" && p.day === 71) {
      p.day = 61;
      p.note = "Seasonal map terbuka";
    }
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
  S.sel =
    S.accounts && S.accounts.some(function (x) {
      return x.id === cur.sel;
    })
      ? cur.sel
      : S.accounts && S.accounts[0]
        ? S.accounts[0].id
        : cur.sel;
  seedCodes();
  seedDailyTasks();
  migrate();
}
function seedCodes() {
  S.codes = S.codes || [];
  if (S.seedC) return;
  S.seedC = 1;
  [
    "SXSWITHYOU",
    "SXSFACEBOOK",
    "LEVELUPNOW",
    "LUCKYGACHA",
    "YUMMYVIP",
    "PETLOVE",
    "SUPERSKILL",
    "NPC2026",
    "WORLDOPEN",
    "SSYTPRE",
    "WELCOME03",
    "memolkim",
    "sunba",
    "testerhoon",
    "angrihyung",
  ].forEach(function (c) {
    addCodeObj(c, "", "");
  });
  ["WELCOME01", "WELCOME02"].forEach(function (c) {
    if (addCodeObj(c, "", "") > 0) S.codes[S.codes.length - 1].forced = true;
  });
}
seedCodes();
var DEDIT = null;
function seedDailyTasks() {
  S.dailyTasks = S.dailyTasks || [];
  S.dailyDone = S.dailyDone || {};
  if (S.seedD) return;
  S.seedD = 1;
  [
    { id: "dt_conquest", name: "Conquest", time: "19:00" },
    { id: "dt_akane", name: "Klaim stamina Akane", time: "" },
    { id: "dt_dungeon", name: "Daily Dungeon", time: "" },
    { id: "dt_boss", name: "Guild Boss", time: "" },
  ].forEach(function (t) {
    S.dailyTasks.push(t);
  });
}
seedDailyTasks();
function dailyDoneMap(accId) {
  var rec = (S.dailyDone || {})[accId];
  return rec && rec.date === gd() && rec.done ? rec.done : {};
}
function dailyTimeTag(timeStr, isDone) {
  var m = /^(\d{1,2}):(\d{2})$/.exec(String(timeStr || "").trim());
  if (!m) return "";
  var hh = +m[1],
    mm = +m[2],
    label = (hh < 10 ? "0" : "") + hh + ":" + m[2] + " WIB";
  if (isDone) return ' <span class="tag">' + label + "</span>";
  var wib = new Date(Date.now() + 7 * 36e5),
    nowMin = wib.getUTCHours() * 60 + wib.getUTCMinutes(),
    toSrv = function (x) {
      return (x - 360 + 1440) % 1440;
    },
    diffMin = toSrv(hh * 60 + mm) - toSrv(nowMin);
  if (diffMin > 0) {
    var dh = Math.floor(diffMin / 60),
      dm = diffMin % 60;
    return (
      ' <span class="tag warn">' +
      label +
      " · " +
      (dh ? dh + TX(" j ") : "") +
      dm +
      TX(" m lagi") +
      "</span>"
    );
  }
  return ' <span class="tag live">' + label + " · " + TX("Aktif / lewat") + "</span>";
}
function dailyChecklistHtml(a) {
  var tasks = S.dailyTasks || [],
    doneMap = dailyDoneMap(a.id),
    editing = DEDIT === a.id,
    doneN = tasks.filter(function (t) {
      return !!doneMap[t.id];
    }).length;
  if (!tasks.length && !editing) return "";
  var h =
    '<details class="all-section daily-box"><summary>' +
    TX("Daily checklist") +
    " (" +
    doneN +
    "/" +
    tasks.length +
    ") · " +
    TX("Reset 06:00 WIB") +
    '</summary><div class="daily-head"><button class="ib" data-a="editDaily" data-id="' +
    a.id +
    '" title="' +
    TX(editing ? "Tutup" : "Atur daily checklist") +
    '" aria-label="' +
    TX(editing ? "Tutup" : "Atur daily checklist") +
    '">' +
    (editing ? "✕" : "✎") +
    "</button></div>";
  h += tasks
    .map(function (t) {
      var checked = !!doneMap[t.id];
      return (
        '<div class="row"><label style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;cursor:pointer"><input type="checkbox" data-daily-done="' +
        esc(t.id) +
        '" data-ac="' +
        esc(a.id) +
        '"' +
        (checked ? " checked" : "") +
        ' style="width:20px;height:20px"><span class="t"' +
        (checked ? ' style="text-decoration:line-through;color:var(--mu)"' : "") +
        ">" +
        esc(TX(t.name)) +
        dailyTimeTag(t.time, checked) +
        "</span></label>" +
        (editing
          ? '<button class="ib" data-a="delDaily" data-id="' +
            esc(t.id) +
            '" title="' +
            TX("Hapus") +
            '" aria-label="' +
            TX("Hapus") +
            '">✕</button>'
          : "") +
        "</div>"
      );
    })
    .join("");
  if (editing) {
    h +=
      '<div class="form" style="margin:6px 0 0"><input type="text" id="dt_name_' +
      a.id +
      '" placeholder="' +
      TX("Tambah daily task") +
      '"><input type="time" id="dt_time_' +
      a.id +
      '" style="width:120px"><button class="ib" data-a="addDaily" data-id="' +
      a.id +
      '" title="' +
      TX("Tambah") +
      '" aria-label="' +
      TX("Tambah") +
      '">+</button></div>';
  }
  return h + "</details>";
}
var PEND = null,
  PENDT = 0,
  TT = null,
  UNSNAP = null,
  UNDOS = null;
function setPend(m) {
  PEND = m;
  PENDT = Date.now();
}
function copyWithToast(txt, okMsg, fallbackEl, onFail) {
  var fail = function () {
    if (onFail) {
      onFail();
      return;
    }
    if (fallbackEl) {
      fallbackEl.select();
      toast(TX("Pilih semua lalu salin manual"), 1);
      return;
    }
    toast(TX("Gagal menyalin"), 1);
  };
  try {
    navigator.clipboard.writeText(txt).then(function () {
      toast(okMsg);
    }, fail);
  } catch (e) {
    fail();
  }
}
function readNumFields(prefix, fields) {
  var vals = {};
  for (var i = 0; i < fields.length; i++) {
    var f = fields[i],
      v = pn(val(prefix + f));
    if (typeof v === "number" && isNaN(v)) return null;
    vals[f] = v;
  }
  return vals;
}
function pushTodo(accId, text, region, tool) {
  S.todo = S.todo || [];
  S.todo.push({
    id: uid(),
    acc: accId,
    text: text,
    done: false,
    region: region,
    tool: tool || guessTool(text),
  });
}
function revealDay(day) {
  var t = Math.max(tdOf(), 0);
  if (day > t + Math.max(S.ahead, 14)) S.ahead = day - t;
  if (day < t - 30 - (S.more || 0)) S.more = t - day;
  OPEN[day] = true;
  SCRT = "day" + day;
}
function restoreFromJson(raw) {
  try {
    UNSNAP = JSON.stringify(S);
    var ct = importAny(JSON.parse(raw));
    setPend(catMsg(ct) || TX("Data dipulihkan"));
    return true;
  } catch (e) {
    toast(TX("Teks backup tidak valid."), 1);
    return false;
  }
}
function toast(m, bad, u) {
  var e = document.getElementById("toast");
  if (!e) return;
  e.innerHTML =
    esc(m) +
    (u
      ? ' <button class="ib" data-a="undo" style="margin-left:8px;color:var(--tx)">' + TX("Urungkan") + "</button>"
      : "");
  e.className = "on" + (bad ? " bad" : "") + (u ? " u" : "");
  clearTimeout(TT);
  TT = setTimeout(
    function () {
      e.className = "";
    },
    u ? 6000 : 2200,
  );
}
function msgFor(d) {
  var m = {
    saveDay: TX("Data harian tersimpan"),
    saveQuick: TX("Data akun tersimpan"),
    saveAcc: TX("Akun tersimpan"),
    addAcc: TX("Akun baru dibuat"),
    delAcc: TX("Akun dihapus"),
    addPlan2: TX("Jadwal ditambahkan"),
    savePlan: TX("Jadwal diperbarui"),
    addJob2: TX("Job change ditambahkan"),
    saveJob: TX("Job change diperbarui"),
    addTodo: TX("To-do ditambahkan"),
    addTodoQ: TX("To-do ditambahkan"),
    saveTodo: TX("To-do diperbarui"),
    clearCurrency: TX("Currency region dihapus"),
    impIdeal: TX("Tips diimpor"),
    impPlan: TX("Impor jadwal selesai"),
    imp: TX("Data dipulihkan"),
    clearDone: TX("To-do selesai dihapus"),
    checkZones: TX("Area yang tampil ditandai dibuka"),
    uncheckZones: TX("Area yang tampil ditandai belum dibuka"),
    addDaily: TX("Daily task ditambahkan"),
    delDaily: TX("Daily task dihapus"),
  };
  if (d.delplan) return TX("Jadwal dihapus");
  if (d.deljob) return TX("Job change dihapus");
  if (d.deltodo) return TX("To-do dihapus");
  if (d.a === "addCode") return TX("Kode ditambahkan");
  if (d.a === "addCodes") return TX("Kode diimpor");
  if (d.a === "saveCode") return TX("Kode diperbarui");
  if (d.a === "delCode") return TX("Kode dihapus");
  return m[d.a] || null;
}
function save(skipSync) {
  S._t = Date.now();
  try {
    localStorage.setItem(K, JSON.stringify(S));
  } catch (e) {
    toast(TX("Gagal menyimpan ke browser"), 1);
    return;
  }
  if (!skipSync && typeof SxsSync !== "undefined") SxsSync.markDirty();
  if (PEND && Date.now() - PENDT < 300) {
    UNDOS = UNSNAP;
    toast(PEND, 0, !!UNDOS);
    PEND = null;
    UNSNAP = null;
  }
}
function acc() {
  return findById(S.accounts, S.sel) || S.accounts[0];
}
function L(a, d) {
  return (S.log[a] || {})[d] || {};
}
function setL(a, d, f, v) {
  S.log[a] = S.log[a] || {};
  S.log[a][d] = S.log[a][d] || {};
  S.log[a][d][f] = v;
}
function last(a, f) {
  var l = S.log[a] || {},
    r = null;
  Object.keys(l)
    .map(Number)
    .sort(function (x, y) {
      return y - x;
    })
    .some(function (d) {
      var v = l[d][f];
      if (v != null && v !== "") {
        r = v;
        return true;
      }
    });
  return r;
}
function tabs() {
  var T = [
    ["all", TX("Semua akun")],
    ["prog", TX("Progres")],
    ["xp", "XP Counter"],
    ["cal", TX("Kalender")],
    ["todo", TX("Area Dibuka")],
    ["codes", "Gift Code"],
    ["plan", TX("Jadwal")],
    ["setup", TX("Accounts Backup")],
    ["set", TX("Pengaturan")],
  ];
  document.getElementById("tabs").innerHTML =
    '<div class="side-brand"><b>Sword x Staff</b><strong>Progression</strong><span class="side-reset" id="clock"></span>' +
    '<span class="side-storage" id="lsnote">' + TX("Data tersimpan di browser ini.") + "</span></div>" +
    T.map(function (t) {
    return (
      '<button role="tab" aria-selected="' +
      (S.tab === t[0] ? "true" : "false") +
      '" data-tab="' +
      t[0] +
      '" class="' +
      (S.tab === t[0] ? "on" : "") +
      '">' +
      t[1] +
      "</button>"
    );
  }).join("");
  document.getElementById("accs").innerHTML =
    ["all", "tbl", "plan", "set", "setup", "codes"].indexOf(S.tab) >= 0
      ? ""
      : S.accounts
          .map(function (a) {
            return (
              '<button data-acc="' +
              a.id +
              '" class="' +
              (a.id === S.sel && !(S.tab === "prog" && S.pall) ? "on" : "") +
              '">' +
              esc(a.name) +
              "</button>"
            );
          })
          .join("") +
        (S.tab === "prog"
          ? '<button data-a="pall" class="' + (S.pall ? "on" : "") + '">' + TX("Semua akun") + "</button>"
          : "");
}
function tierHtml(p, d) {
  var a = acc().id,
    cp = progressionCp(a, d),
    lv = d ? eff(a, d, "lv") : last(a, "lv"),
    h = '<div style="margin-top:3px">';
  if (p.lv)
    h +=
      '<span class="tag ' + (lv != null && lv >= p.lv ? "live" : "warn") + '">' + TX("Butuh Lv ") + p.lv + "</span> ";
  p.tiers.forEach(function (t) {
    h +=
      '<span class="tag ' +
      (t[1] && cp != null && cp >= t[1] ? "live" : "") +
      '">' +
      esc(t[0]) +
      " · " +
      (t[1] ? fmt(t[1]) : TX("tanpa CP")) +
      "</span> ";
  });
  return h + "</div>";
}
function eff(a, d, f) {
  var l = S.log[a] || {};
  for (var k = d; k >= 1; k--) {
    var v = l[k] && l[k][f];
    if (v != null && v !== "") return v;
  }
  return null;
}
function progressionCp(a, d) {
  var cp = d != null ? eff(a, d, "cp") : last(a, "cp");
  if (d != null) {
    var seasons = (S.plan || [])
        .filter(function (p) {
          return p.type === "season" && p.day <= d;
        })
        .sort(function (x, y) {
          return y.day - x.day;
        }),
      season = seasons[0];
    if (season) {
      var l = S.log[a] || {},
        seasonCp = null,
        start = seasonStart(a, season);
      Object.keys(l)
        .map(Number)
        .filter(function (day) {
          return day >= season.day && day <= d;
        })
        .sort(function (x, y) {
          return y - x;
        })
        .some(function (day) {
          var v = l[day].cp;
          if (v != null && v !== "") {
            seasonCp = v;
            return true;
          }
          return false;
        });
      cp = seasonCp != null ? seasonCp : start.cp;
      return cp == null ? null : cp;
    }
  }
  return cp;
}
function seasonStart(a, season) {
  S.seasonStarts = S.seasonStarts || {};
  S.seasonStarts[a] = S.seasonStarts[a] || {};
  return S.seasonStarts[a][season.id] || {};
}
var OPEN = {},
  EDIT = null,
  SCRT = "day" + tdOf();
function tdOf() {
  return diff(acc().created, gd()) + 1;
}
function fdate(s, lg) {
  return new Date(s).toLocaleDateString(
    LOC(),
    lg
      ? { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }
      : { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" },
  );
}
function fdateCustom(s) {
  return new Date(s).toLocaleDateString(
    LOC(),
    { day:"numeric", month:"short", year:"numeric", timeZone:"UTC" },
  );
}
var TRENDM = "cp",
  TRENDSEASON = "all",
  ALLVIEW = "compact",
  PROGVIEW = "table",
  PROGSORT = "asc",
  PROGFUTURE = false,
  PROGSEASONCOLLAPSED = {},
  PROGFUTURESEASONS = {},
  RTOP = false;
function progTrendHtml(a) {
  var selectedSeason = TRENDSEASON === "all"
      ? null
      : (S.plan || []).filter(function (p) {
          return p.type === "season" && p.id === TRENDSEASON;
        })[0],
    seasonEnd = selectedSeason
      ? (selectedSeason.end >= selectedSeason.day ? selectedSeason.end : tdOf())
      : null,
    seasonStartDay = selectedSeason ? selectedSeason.day : null;
  var logs = S.log[a.id] || {},
    pts = Object.keys(logs)
      .map(Number)
      .sort(function (x, y) {
        return x - y;
      })
      .filter(function (d) {
        if (selectedSeason && (d < seasonStartDay || d > seasonEnd)) return false;
        if (TRENDM === "cp") {
          var cp = logs[d][TRENDM],
            seasonStartCp = selectedSeason ? (seasonStart(a.id, selectedSeason).cp) : null;
          return (cp != null && cp !== "") || (seasonStartCp != null && d === selectedSeason.day);
        }
        var v = logs[d][TRENDM];
        return v != null && v !== "";
      })
      .map(function (d) {
        return { d: d, v: TRENDM === "cp" ? +progressionCp(a.id, d) : +logs[d][TRENDM] };
      });
  if (selectedSeason) {
    var start = seasonStart(a.id, selectedSeason);
    if (TRENDM === "cp" && start.cp != null && !pts.some(function (p) { return p.d === selectedSeason.day; })) {
      pts.unshift({ d: selectedSeason.day, v: +start.cp });
      pts.sort(function (x, y) { return x.d - y.d; });
    }
  }
  var tabsHtml = [
    ["cp", "CP"],
    ["lv", "Level"],
    ["dw", "Dawnium"],
  ]
    .map(function (m) {
      return (
        '<button class="btn' +
        (TRENDM === m[0] ? "" : " o") +
        '" data-a="trendM" data-k="' +
        m[0] +
        '">' +
        m[1] +
        "</button>"
      );
    })
    .join("");
  var seasonOptions = '<option value="all"' + (TRENDSEASON === "all" ? " selected" : "") + ">" +
    TX("Semua season") + "</option>" +
    (S.plan || []).filter(function (p) { return p.type === "season"; }).sort(function (x, y) { return x.day - y.day; })
    .map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (TRENDSEASON === p.id ? " selected" : "") + ">" +
        esc(p.name) + "</option>";
    }).join("");
  if (pts.length < 2) {
    return (
      '<details class="trend-box prog-trend" open><summary>' + TX("Progress trend") +
      '</summary><div class="trend-head"><div class="trend-tabs">' +
    tabsHtml + '</div></div><div class="form"><label class="fl"><span>' + TX("Season") +
    '</span><select id="trendSeason">' + seasonOptions + '</select></label></div><div class="mu">' +
    TX("Minimal butuh 2 catatan harian untuk menampilkan grafik.") + "</div></details>"
    );
  }
  var minD = pts[0].d,
    maxD = pts[pts.length - 1].d,
    spanD = Math.max(1, maxD - minD),
    minV = pts[0].v,
    maxV = pts[0].v;
  pts.forEach(function (p) {
    if (p.v < minV) minV = p.v;
    if (p.v > maxV) maxV = p.v;
  });
  var spanV = maxV - minV || 1,
    W = 600,
    H = 150,
    px0 = 56,
    px1 = W - 12,
    py0 = 12,
    py1 = H - 16,
    xOf = function (d) {
      return px0 + ((d - minD) / spanD) * (px1 - px0);
    },
    yOf = function (v) {
      return py1 - ((v - minV) / spanV) * (py1 - py0);
    },
    fmtV = function (v) {
      return TRENDM === "lv" ? String(Math.round(v)) : fmt(Math.round(v));
    };
  var polyPts = pts
    .map(function (p) {
      return xOf(p.d).toFixed(1) + "," + yOf(p.v).toFixed(1);
    })
    .join(" ");
  var areaPts =
    xOf(pts[0].d).toFixed(1) +
    "," +
    py1 +
    " " +
    polyPts +
    " " +
    xOf(pts[pts.length - 1].d).toFixed(1) +
    "," +
    py1;
  var milestones = {};
  S.plan.forEach(function (p) {
    if (p.type === "dungeon" && p.day >= minD && p.day <= maxD) {
      milestones[p.day] = milestones[p.day] || { color: "var(--rd)", labels: [] };
      milestones[p.day].labels.push("Dungeon: " + p.name);
    }
  });
  S.jobs.forEach(function (j) {
    if (j.day >= minD && j.day <= maxD) {
      milestones[j.day] = milestones[j.day] || { color: "var(--ok)", labels: [] };
      milestones[j.day].color = "var(--ok)";
      milestones[j.day].labels.push("Job: " + j.name);
    }
  });
  var grid = [0, 0.5, 1]
    .map(function (r) {
      var v = minV + r * spanV,
        y = yOf(v).toFixed(1);
      return (
        '<line x1="' +
        px0 +
        '" y1="' +
        y +
        '" x2="' +
        px1 +
        '" y2="' +
        y +
        '" stroke="var(--bd)" stroke-width="1"/>' +
        '<text x="' +
        (px0 - 6) +
        '" y="' +
        (+y + 3) +
        '" text-anchor="end" font-size="10" fill="var(--mu)">' +
        esc(fmtV(v)) +
        "</text>"
      );
    })
    .join("");
  var mLines = Object.keys(milestones)
    .map(function (d) {
      var x = xOf(+d).toFixed(1),
        ms = milestones[d];
      return (
        '<line x1="' +
        x +
        '" y1="' +
        py0 +
        '" x2="' +
        x +
        '" y2="' +
        py1 +
        '" stroke="' +
        ms.color +
        '" stroke-dasharray="3,3" stroke-width="1.2"><title>Day ' +
        d +
        " · " +
        esc(ms.labels.join(", ")) +
        "</title></line>"
      );
    })
    .join("");
  var dots = pts
    .map(function (p) {
      var ms = milestones[p.d],
        r = ms ? 4 : 2.5,
        col = ms ? ms.color : "var(--ac)",
        tip = "Day " + p.d + ": " + fmtV(p.v) + (ms ? " · " + ms.labels.join(", ") : "");
      return (
        '<circle cx="' +
        xOf(p.d).toFixed(1) +
        '" cy="' +
        yOf(p.v).toFixed(1) +
        '" r="' +
        r +
        '" fill="' +
        col +
        '"><title>' +
        esc(tip) +
        "</title></circle>"
      );
    })
    .join("");
  return (
    '<details class="trend-box prog-trend" open><summary>' + TX("Progress trend") +
    '</summary><div class="trend-head"><div class="trend-tabs">' +
    tabsHtml +
    '</div></div><div class="form"><label class="fl"><span>' + TX("Season") +
    '</span><select id="trendSeason">' + seasonOptions + '</select></label></div><svg class="trend-svg" viewBox="0 0 ' +
    W +
    " " +
    H +
    '" role="img" aria-label="' +
    TX("Grafik tren") +
    '">' +
    grid +
    mLines +
    '<polygon points="' +
    areaPts +
    '" fill="var(--ac)" opacity="0.12"/>' +
    '<polyline points="' +
    polyPts +
    '" fill="none" stroke="var(--ac)" stroke-width="2.2" stroke-linejoin="round"/>' +
    dots +
    '</svg><div class="trend-leg mu"><span><span style="color:var(--rd)">●</span> ' +
    TX("Dungeon baru") +
    ' <span style="color:var(--ok);margin-left:6px">●</span> Job change</span><span>Day ' +
    minD +
    " → Day " +
    maxD +
    "</span></div></details>"
  );
}
function seasonCompareHtml(a, td) {
  var seasons = S.plan
    .filter(function (p) {
      return p.type === "season" && p.day <= Math.max(td, 1);
    })
    .sort(function (x, y) {
      return x.day - y.day;
    });
  if (!seasons.length) return "";
  var logs = S.log[a.id] || {},
    days = Object.keys(logs)
      .map(Number)
      .sort(function (x, y) {
        return x - y;
      });
  var rows = seasons.map(function (s) {
    var endD = s.end >= s.day ? s.end : td,
      inRange = days.filter(function (d) {
        return d >= s.day && d <= endD;
      });
    function dawniumUsed() {
      var used = 0,
        previous = null;
      inRange.forEach(function (d) {
        var value = logs[d].dw;
        if (value == null || value === "") return;
        if (previous != null && previous > value) used += previous - value;
        previous = value;
      });
      return used ? fmt(used) : "0";
    }
    function firstLast(f) {
      var vals = inRange
        .map(function (d) {
          return logs[d][f];
        })
        .filter(function (v) {
          return v != null && v !== "";
        });
      if (!vals.length) return "-";
      var f1 = f === "lv" ? vals[0] : fmt(vals[0]),
        f2 = f === "lv" ? vals[vals.length - 1] : fmt(vals[vals.length - 1]);
      return vals.length === 1 || f1 === f2 ? String(f1) : f1 + " → " + f2;
    }
    function finalValue(f) {
      var val = null;
      inRange
        .slice()
        .sort(function (x, y) {
          return y - x;
        })
        .some(function (d) {
          var v = logs[d][f];
          if (v != null && v !== "") {
            val = v;
            return true;
          }
          return false;
        });
      return val == null ? "-" : f === "lv" ? String(val) : fmt(val);
    }
    return (
      "<tr><td style=\"text-align:left\"><b>" +
      esc(s.name) +
      '</b><div class="mu">Day ' +
      s.day +
      "–" +
      endD +
      " (" +
      Dn(endD - s.day + 1) +
      ")</div></td><td>" +
      esc(firstLast("lv")) +
      "</td><td>" +
      esc(firstLast("cp")) +
      "</td><td>" +
      esc(firstLast("baseCp")) +
      "</td><td>" +
      esc(finalValue("lv")) +
      "</td><td>" +
      esc(finalValue("cp")) +
      "</td><td>" +
      esc(dawniumUsed()) +
      "</td></tr>"
    );
  });
  return (
    '<details class="zone-regions"><summary>' +
    TX("Season recap") +
    " (" +
    seasons.length +
    ')</summary><p class="mu">' + TX("Dawnium used dihitung dari penurunan saldo Dawnium antar catatan harian dalam season. Angka dapat tidak akurat jika refill, reward, atau Dawnium yang digunakan dan didapat dicatat pada periode yang sama.") +
    '</p><div class="tbw"><table class="tb"><thead><tr><th>Season</th><th>Level</th><th>CP</th><th>Base CP</th><th>' +
    TX("Final Level") +
    '</th><th>' +
    TX("Final CP") +
    '</th><th>Dawnium used</th></tr></thead><tbody>' +
    rows.join("") +
    "</tbody></table></div></details>"
  );
}
function seasonStartsHtml(a) {
  var td = diff(a.created, gd()) + 1,
    allSeasons = (S.plan || []).filter(function (p) { return p.type === "season"; }).sort(function (x, y) { return x.day - y.day; }),
    active = allSeasons.filter(function (p) { return p.day <= td && (p.end >= p.day ? td <= p.end : td === p.day); }).sort(function (x,y) { return y.day-x.day; })[0],
    current = active || allSeasons.filter(function (p) { return p.day <= td; }).sort(function (x,y) { return y.day-x.day; })[0] || allSeasons[0],
    currentIndex = allSeasons.indexOf(current),
    seasons = currentIndex > 0 ? [allSeasons[currentIndex-1], current] : (current ? [current] : []);
  if (!seasons.length) return "";
  S.seasonStarts = S.seasonStarts || {};
  S.seasonStarts[a.id] = S.seasonStarts[a.id] || {};
  var finalSeasons = [];
  allSeasons.forEach(function (s) {
    if (/Pre[- ]?Season/i.test(s.name || "") || seasons.indexOf(s) >= 0) {
      if (!/Pre[- ]?Season/i.test(s.name || "") || !finalSeasons.some(function (x) { return /Pre[- ]?Season/i.test(x.name || ""); })) finalSeasons.push(s);
    }
  });
  var finalInfo = finalSeasons.map(function (s) {
    var logs = S.log[a.id] || {},
      endD = s.end >= s.day ? s.end : td,
      days = Object.keys(logs).map(Number).filter(function (d) { return d >= s.day && d <= endD; }).sort(function (x, y) { return y - x; }),
      finalLv = null,
      finalCp = null;
    days.some(function (d) {
      if (finalLv == null && logs[d].lv != null && logs[d].lv !== "") finalLv = logs[d].lv;
      if (finalCp == null && logs[d].cp != null && logs[d].cp !== "") finalCp = logs[d].cp;
      return finalLv != null && finalCp != null;
    });
    return '<div class="box" style="flex:1 1 220px"><b>' + esc(s.name) + '</b><div class="mu">' +
      TX("Final Level") + ': <b>' + (finalLv == null ? "-" : esc(finalLv)) + '</b> · ' +
      TX("Final CP") + ': <b>' + (finalCp == null ? "-" : fmt(finalCp)) + '</b></div></div>';
  }).join("");
  var hasBaseline = seasons.some(function (s) {
    var m = /Season\s*(\d+)/i.exec(s.name || "");
    return (parseInt(m && m[1], 10) || 0) >= 2;
  });
  return '<details class="zone-regions"><summary>' + TX("Base Level & CP saat awal season") +
    '</summary><p class="mu">' + TX("Base Level & CP adalah nilai karakter saat season baru dimulai, digunakan sebagai titik awal progression setelah reset. Seasonal power dimulai dari Season 1, jadi field ini tersedia mulai Season 2.") +
    '</p>' + (hasBaseline ? '<div class="form">' + seasons.map(function (s) {
      var m = /Season\s*(\d+)/i.exec(s.name || "");
      if ((parseInt(m && m[1], 10) || 0) < 2) return "";
      var st = S.seasonStarts[a.id][s.id] || {};
      return '<div class="box" style="flex:1 1 220px"><b>' + esc(s.name) + '</b><div class="in3">' +
        '<label>Base Level<input data-season-start="' + esc(s.id) + '" data-season-field="lv" value="' +
        (st.lv == null ? "" : esc(st.lv)) + '" inputmode="numeric" placeholder="' + TX("Belum diisi") + '"></label>' +
        '<label>Base CP<input data-season-start="' + esc(s.id) + '" data-season-field="cp" value="' +
        (st.cp == null ? "" : fmtIn(st.cp)) + '" inputmode="decimal" placeholder="' + TX("Belum diisi") + '"></label></div></div>';
    }).join("") + "</div>" : "") + '<p class="mu">' + TX("Final Level & CP diambil otomatis dari catatan terakhir season aktif.") +
    '</p><div class="form">' + finalInfo + "</div></details>";
}
function xpState(a) {
  var lv = last(a.id, "lv") || 1;
  S.xp = S.xp || {};
  if (!S.xp[a.id]) {
    S.xp[a.id] = {
      season: "s2",
      curLv: lv,
      targetLv: lv + 10,
      xpPct: 0,
      exactXp: 0,
      useExact: false,
      bedXpHr: 0,
      charPts: lv * 100,
      customNextXp: 0,
    };
  }
  return S.xp[a.id];
}
function xpCounterConfiguredXp(st) {
  if (st.useExact) return Math.max(0, +st.exactXp || 0);
  var nextXp = xpForLevel(st.curLv, +st.customNextXp || 0) || 0;
  return Math.max(0, (+st.xpPct || 0) * 0.01 * nextXp);
}
function resetXpCounter(st, baseXp) {
  st.counterBaseXp = baseXp == null ? xpCounterConfiguredXp(st) : Math.max(0, +baseXp || 0);
  st.counterStartedAt = Date.now();
}
function xpCounterNow(st, now) {
  var elapsedHours = Math.max(0, ((now == null ? Date.now() : now) - (+st.counterStartedAt || Date.now())) / 36e5);
  return Math.max(0, (+st.counterBaseXp || 0) + elapsedHours * (+st.bedXpHr || 0));
}
function fmtHours(h) {
  if (h == null || !isFinite(h)) return "-";
  var totalMin = Math.max(0, Math.round(h * 60)),
    days = Math.floor(totalMin / 1440),
    hrs = Math.floor((totalMin % 1440) / 60),
    mins = totalMin % 60,
    parts = [];
  if (days) parts.push(Dn(days));
  if (hrs || days) parts.push(hrs + TX(" j "));
  parts.push(mins + " m");
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
function xpEtaInfo(a, targetLv) {
  var st = xpState(a);
  if (!(st.bedXpHr > 0) || targetLv <= st.curLv) return null;
  var res = calcXpPlan(Object.assign({}, st, { targetLv: targetLv }));
  if (res.hoursToTarget == null) return null;
  var days = Math.ceil(res.hoursToTarget / 24),
    srvDay = diff(a.created, gd()) + 1;
  return {
    hours: res.hoursToTarget,
    text: fmtHours(res.hoursToTarget),
    day: srvDay + days,
  };
}
function xpUpcomingTargets(a) {
  var st = xpState(a),
    cur = st.curLv,
    out = [];
  S.plan
    .filter(function (p) {
      return p.type === "dungeon" && p.lv > cur;
    })
    .sort(function (x, y) {
      return x.lv - y.lv;
    })
    .slice(0, 2)
    .forEach(function (p) {
      out.push({ kind: "dungeon", label: "Dungeon: " + p.name, lv: p.lv });
    });
  S.jobs
    .filter(function (j) {
      return j.lv > cur;
    })
    .sort(function (x, y) {
      return x.lv - y.lv;
    })
    .slice(0, 2)
    .forEach(function (j) {
      out.push({ kind: "job", label: j.name, lv: j.lv });
    });
  return out.sort(function (x, y) {
    return x.lv - y.lv;
  });
}
function xpAccountEtaHtml(a) {
  var st = xpState(a);
  if (!(st.bedXpHr > 0)) return "";
  var h = '<details class="zone-regions all-eta"' + (ALLVIEW === "full" ? " open" : "") +
    '><summary>ETA · ' + TX("10 level berikutnya") + '</summary><div style="margin-top:6px">';
  for (var i = 1; i <= 10; i++) {
    var targetLv = st.curLv + i,
      eta = xpEtaInfo(a, targetLv);
    if (!eta) continue;
    h += '<div class="ms"><span class="mu">ETA Lv ' + targetLv +
      '</span> <span class="tag ' + (i === 1 ? "live" : "warn") + '">' +
      esc(eta.text) + " · Day " + eta.day + "</span></div>";
  }
  return h + "</div></details>";
}
function xpMaxLevel(st) {
  var season = XP_SEASONS.filter(function (s) { return s.id === st.season; })[0] || XP_SEASONS[1];
  return season.max || 500;
}
function xpEstimatedState(st, now) {
  var legacy = !st.updatedAt,
    cur = Math.max(1, Math.floor(+st.curLv || 1)),
    req0 = xpForLevel(cur, +st.customNextXp || 0),
    baseXp = st.useExact ? Math.max(0, +st.exactXp || 0) : Math.max(0, +st.xpPct || 0) * 0.01 * req0,
    rate = Math.max(0, +st.bedXpHr || 0),
    elapsed = legacy || rate <= 0 ? 0 : Math.max(0, ((now == null ? Date.now() : now) - +st.updatedAt) / 36e5),
    gain = elapsed * rate,
    lv = cur,
    xp = baseXp + gain,
    max = xpMaxLevel(st);
  while (lv < max) {
    var req = xpForLevel(lv, lv === cur ? +st.customNextXp || 0 : 0);
    if (xp < req) break;
    xp -= req;
    lv++;
  }
  if (lv >= max) xp = Math.min(xp, xpForLevel(max, 0));
  return { lv: lv, xp: xp, legacy: legacy, gain: gain };
}
function xpPlanForEstimated(st, estimated) {
  var cur = estimated.lv,
    xp = estimated.xp,
    target = Math.max(cur + 1, Math.floor(+st.targetLv || cur + 1)),
    reqNext = xpForLevel(cur, cur === +st.curLv ? +st.customNextXp || 0 : 0),
    remNext = Math.max(0, reqNext - xp),
    toTarget = remNext;
  for (var lv = cur + 1; lv < target; lv++) toTarget += xpForLevel(lv, 0);
  return { cur: cur, xp: xp, reqNext: reqNext, remNext: remNext, toTarget: Math.max(0, toTarget), target: target };
}
function fmtXpDuration(hours) {
  if (hours == null || !isFinite(hours)) return "-";
  var total = Math.max(0, Math.round(hours * 60)),
    days = Math.floor(total / 1440),
    hrs = Math.floor((total % 1440) / 60),
    mins = total % 60,
    parts = [];
  if (days) parts.push(days + " " + (days === 1 ? TX("hari") : TX("hari")));
  if (hrs || days) parts.push(hrs + " " + TX("jam"));
  parts.push(mins + " " + TX("menit"));
  return parts.join(", ");
}
function xpArrival(hours) {
  if (hours == null || !isFinite(hours)) return "-";
  var d = new Date(Date.now() + hours * 36e5);
  return d.toLocaleString(LANG === "id" ? "id-ID" : "en-US", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " WIB";
}
function xpTargetPlan(st) {
  var est = xpEstimatedState(st, Date.now()),
    plan = xpPlanForEstimated(st, est),
    rate = Math.max(0, +st.bedXpHr || 0),
    reached = est.lv >= +st.targetLv;
  if (reached) {
    plan.toTarget = 0;
  }
  return {
    est: est,
    plan: plan,
    reached: reached,
    nextHours: rate > 0 ? plan.remNext / rate : null,
    targetHours: rate > 0 ? plan.toTarget / rate : null,
  };
}
function xpUpcomingItems(st) {
  var est = xpEstimatedState(st, Date.now()),
    cur = est.lv,
    out = [];
  (S.plan || []).filter(function (p) { return p.type === "dungeon" && +p.lv > cur; }).forEach(function (p) {
    out.push({ category: "Dungeon", name: p.name, req: +p.lv, rank: null, source: p });
  });
  (S.jobs || []).filter(function (j) { return +j.lv > cur; }).forEach(function (j) {
    out.push({ category: "Job", name: j.name, req: +j.lv, rank: null, source: j });
  });
  (typeof ZONES !== "undefined" ? ZONES : []).forEach(function (z) {
    var level = +z.level || (z.unlock && z.unlock.level_gate) || null,
      rankText = z.unlock && z.unlock.rank,
      unlockText = z.unlock_raw || z.unlock || "";
    if (!level && !rankText) {
      var lm = String(unlockText).match(/level\s*(\d+)/i);
      level = lm ? +lm[1] : null;
    }
    if (z.type === "Rank Gate" || z.gate_type === "Rank Gate") {
      if (level && level > cur) out.push({ category: "Rank Ascension", name: z.name, req: level, rank: rankText || unlockText, source: z });
      else if (!level) out.push({ category: "Rank Ascension", name: z.name, req: null, rank: rankText || unlockText, source: z });
    } else if (level && level > cur) {
      out.push({ category: "Opened Area", name: z.name, req: level, rank: null, source: z });
    }
  });
  var nearest = {};
  out.forEach(function (item) {
    var key = item.category,
      current = nearest[key],
      score = item.req == null ? 1e9 : item.req;
    if (!current || score < (current.req == null ? 1e9 : current.req)) nearest[key] = item;
  });
  return ["Dungeon", "Job", "Rank Ascension", "Opened Area"].filter(function (c) { return nearest[c]; }).map(function (c) { return nearest[c]; });
}
function xpRemainingToLevel(st, target) {
  var result = xpTargetPlan(st),
    estLv = result.est.lv,
    estXp = result.est.xp,
    remaining = 0;
  if (target <= estLv) return 0;
  remaining = Math.max(0, xpForLevel(estLv, 0) - estXp);
  for (var lv = estLv + 1; lv < target; lv++) remaining += xpForLevel(lv, 0);
  return remaining;
}
function xpSummaryHtml(a, st) {
  var result = xpTargetPlan(st),
    plan = result.plan,
    rate = +st.bedXpHr || 0,
    nextEta = result.nextHours,
    targetEta = result.targetHours,
    updated = st.updatedAt ? new Date(+st.updatedAt).toLocaleString(LANG === "id" ? "id-ID" : "en-US", { timeZone: "Asia/Jakarta" }) + " WIB" : TX("Belum disimpan"),
    status = result.reached ? '<span class="xp-status achieved">' + TX("Tercapai") + "</span>" : "";
  var noRate = rate <= 0,
    nextBody = noRate ? "" : '<b>' + plan.remNext.toLocaleString(LOC()) + ' XP tersisa</b><span>' + fmtXpDuration(nextEta) + "</span><small>" + xpArrival(nextEta) + "</small>",
    targetBody = noRate ? "" : '<b>' + plan.toTarget.toLocaleString(LOC()) + ' XP tersisa</b><span>' + fmtXpDuration(targetEta) + "</span><small>" + xpArrival(targetEta) + "</small>";
  return (noRate ? '<p class="xp-no-rate">' + TX("Isi Bed XP/jam untuk melihat estimasi waktu") + "</p>" : "") +
    '<div class="xp-results">' +
    '<div class="xp-result-card"><h3>' + TX("Next level") + '</h3>' + (nextBody || '<b>' + plan.remNext.toLocaleString(LOC()) + ' XP</b>') + "</div>" +
    '<div class="xp-result-card"><h3>' + TX("Target level") + '</h3>' + (targetBody || '<b>' + plan.toTarget.toLocaleString(LOC()) + ' XP</b>') + "</div></div>" +
    status +
    '<div class="xp-estimate-note"><span>' + TX("Estimasi, terakhir diperbarui:") + " " + esc(updated) + "</span>" +
    '<button class="btn o xp-refresh" data-a="xpRefresh">' + TX("Refresh actual data") + "</button></div>" +
    (result.est.legacy ? '<p class="xp-validation">' + TX("Data lama belum memiliki waktu penyimpanan. Simpan ulang untuk mulai estimasi.") + "</p>" : "");
}
function vXp() {
  var a = acc(),
    st = xpState(a),
    max = xpMaxLevel(st),
    filter = S.xpCategory || "All",
    items = xpUpcomingItems(st).filter(function (item) { return filter === "All" || item.category === filter; }),
    modePct = !st.useExact;
  return '<section class="xp-form-card box"><div class="xp-form-grid">' +
    '<label class="fl"><span>' + TX("Current Level") + '</span><input id="xp_cur" type="number" min="1" max="' + max + '" value="' + esc(st.curLv) + '"><small id="xp_cur_err" class="xp-error"></small></label>' +
    '<label class="fl"><span>' + TX("Target Level") + '</span><input id="xp_tgt" type="number" min="2" max="' + max + '" value="' + esc(st.targetLv) + '"><small id="xp_tgt_err" class="xp-error"></small></label>' +
    '<div class="xp-current-xp"><div class="xp-segment" role="group" aria-label="' + TX("XP saat ini") + '">' +
    '<button type="button" class="' + (modePct ? "on" : "") + '" data-xp-mode="pct">XP bar %</button><button type="button" class="' + (!modePct ? "on" : "") + '" data-xp-mode="exact">Exact XP</button></div>' +
    '<label class="fl" id="xp_pct_wrap" style="' + (st.useExact ? "display:none" : "") + '"><span>' + TX("XP saat ini") + '</span><input id="xp_pct" type="number" min="0" max="100" value="' + esc(st.xpPct) + '"><small id="xp_pct_err" class="xp-error"></small></label>' +
    '<label class="fl" id="xp_exact_wrap" style="' + (!st.useExact ? "display:none" : "") + '"><span>' + TX("XP saat ini") + '</span><input id="xp_exact" type="number" min="0" value="' + esc(st.exactXp) + '"><small id="xp_exact_err" class="xp-error"></small></label></div>' +
    '<label class="fl"><span>Bed XP / ' + TX("jam") + '</span><input id="xp_bed" value="' + esc(fmtIn(st.bedXpHr || "")) + '" inputmode="decimal"><small id="xp_bed_err" class="xp-error"></small></label>' +
    '<button class="btn xp-save" data-a="xpSave">' + TX("Save & update") + "</button></div></section>" +
    '<section id="xp_res" class="xp-output">' + xpSummaryHtml(a, st) + "</section>" +
    '<section class="xp-upcoming box"><div class="xp-upcoming-head"><h3>' + TX("Upcoming Targets") + '</h3><select id="xpCategory">' +
    ["All", "Dungeon", "Job", "Rank Ascension", "Opened Area"].map(function (c) {
      return '<option value="' + esc(c) + '"' + (filter === c ? " selected" : "") + ">" + TX(c) + "</option>";
    }).join("") + '</select></div><div class="xp-target-list">' +
    (items.length ? items.map(function (item) {
      var remaining = item.req == null ? null : xpRemainingToLevel(st, item.req),
        hours = remaining != null && +st.bedXpHr > 0 ? remaining / (+st.bedXpHr || 1) : null,
        reached = item.req != null ? xpTargetPlan(st).est.lv >= item.req : false,
        targetReached = item.req != null && +st.targetLv >= item.req;
      return '<article class="xp-target-card"><div><span class="xp-category">' + TX(item.category) + '</span><b>' + esc(item.name) + '</b><small>' +
        (item.req != null ? TX("Level") + " " + item.req : esc(item.rank || TX("Syarat rank"))) + "</small></div>" +
        '<div class="xp-target-meta"><span>' + (remaining == null ? "" : remaining.toLocaleString(LOC()) + " XP") + "</span>" +
        '<span>' + (hours == null ? "" : fmtXpDuration(hours)) + "</span>" +
        (reached ? '<span class="xp-status achieved">' + TX("Tercapai") + "</span>" : "") +
        (targetReached ? '<span class="xp-status">' + TX("Tercapai pada Target") + "</span>" : "") + "</div></article>";
    }).join("") : '<div class="empty">' + TX("Tidak ada target yang sesuai.") + "</div>") +
    "</div></section>";
}
function primoDaysLeftDefault(a) {
  var td = diff(a.created, gd()) + 1,
    cs = S.plan.filter(function (p) {
      return p.type === "season" && p.day <= td && (p.end >= p.day ? td <= p.end : td === p.day);
    })[0];
  return cs && cs.end >= td ? cs.end - td : 14;
}
function primoState(a) {
  var xs = xpState(a);
  S.primo = S.primo || {};
  if (!S.primo[a.id]) {
    S.primo[a.id] = {
      charLv: xs.curLv,
      gearLv: 0,
      skillsLv: 0,
      relicsLv: 0,
      fantomonLv: 0,
      cartPtsDay: 0,
      bagPts: 0,
      dailyBuyPts: 0,
      daysLeft: primoDaysLeftDefault(a),
      targetPrimo: 1000,
    };
  }
  return S.primo[a.id];
}
function vPrimo() {
  var a = acc(),
    xs = xpState(a),
    st = primoState(a),
    res = calcPrimostarPlan(st, xs),
    w = PRIMOSTAR_CFG.weights;
  return (
    "<h2>Primostar Planner · " +
    esc(a.name) +
    '</h2><p class="mu">' +
    TX("Proyeksi Season Score dan Primostar saat reset season (berdasarkan Levels, Bed & Cart, Bag, dan Daily Buys).") +
    "</p>" +
    '<div class="stats">' +
    '<div class="st"><b>' +
    res.currentPoints.toLocaleString(LOC()) +
    '</b><span class="mu">' +
    TX("Poin saat ini") +
    " (" +
    res.currentPrimostars +
    ' Primostar)</span></div>' +
    '<div class="st"><b>' +
    res.projectedPoints.toLocaleString(LOC()) +
    '</b><span class="mu">' +
    TX("Proyeksi akhir season") +
    '</span></div>' +
    '<div class="st"><b>' +
    res.projectedPrimostars.toLocaleString(LOC()) +
    '</b><span class="mu">' +
    TX("Proyeksi Primostar") +
    '</span></div>' +
    '<div class="st"><b>' +
    (res.pointGap === 0 ? "0" : res.pointGap.toLocaleString(LOC())) +
    '</b><span class="mu">' +
    (res.pointGap === 0
      ? TX("Target tercapai")
      : TX("Sisa poin ke target") + " (" + res.dailyGap + "/" + TX("hari") + ")") +
    "</span></div></div>" +
    '<div class="box" style="padding:10px 12px;margin-top:10px"><b>' +
    TX("1. Levels (Season Score)") +
    '</b><div class="form" style="margin-top:6px">' +
    '<label class="fl" style="flex:1 1 110px"><span>Character (' +
    w.char +
    'pt)</span><input id="pm_charLv" type="number" min="0" value="' +
    esc(st.charLv) +
    '"></label>' +
    '<label class="fl" style="flex:1 1 130px"><span>Character points</span><input id="pm_charPts" type="number" min="0" value="' +
    esc(Math.round(st.charLv * w.char + (+xs.xpPct || 0))) +
    '"></label>' +
    '<label class="fl" style="flex:1 1 110px"><span>Gear (' +
    w.gear +
    'pt)</span><input id="pm_gearLv" type="number" min="0" value="' +
    esc(st.gearLv) +
    '"></label>' +
    '<label class="fl" style="flex:1 1 110px"><span>Skills (' +
    w.skills +
    'pt)</span><input id="pm_skillsLv" type="number" min="0" value="' +
    esc(st.skillsLv) +
    '"></label>' +
    '<label class="fl" style="flex:1 1 110px"><span>Relics (' +
    w.relics +
    'pt)</span><input id="pm_relicsLv" type="number" min="0" value="' +
    esc(st.relicsLv) +
    '"></label>' +
    '<label class="fl" style="flex:1 1 110px"><span>Fantomon (' +
    w.fantomon +
    'pt)</span><input id="pm_fantomonLv" type="number" min="0" value="' +
    esc(st.fantomonLv) +
    '"></label></div>' +
    '<p class="mu" style="margin:0">' +
    TX("XP bar % diambil otomatis dari tab XP Counter: ") +
    "<b>" +
    esc(xs.xpPct) +
    "%</b></p></div>" +
    '<div class="box" style="padding:10px 12px;margin-top:10px"><b>' +
    TX("2. Bed & Cart, Your Bag, & Daily Buys") +
    '</b><div class="form" style="margin-top:6px">' +
    '<label class="fl" style="flex:1 1 120px"><span>' +
    TX("Sisa hari season") +
    '</span><input id="pm_daysLeft" type="number" min="0" value="' +
    esc(st.daysLeft) +
    '"></label>' +
    '<label class="fl" style="flex:1 1 140px"><span>' +
    TX("Cart (poin/hari)") +
    '</span><input id="pm_cartPtsDay" type="number" min="0" value="' +
    esc(st.cartPtsDay) +
    '"></label>' +
    '<label class="fl" style="flex:1 1 140px"><span>' +
    TX("Your bag (total poin)") +
    '</span><input id="pm_bagPts" type="number" min="0" value="' +
    esc(st.bagPts) +
    '"></label>' +
    '<label class="fl" style="flex:1 1 140px"><span>' +
    TX("Daily buys (poin/hari)") +
    '</span><input id="pm_dailyBuyPts" type="number" min="0" value="' +
    esc(st.dailyBuyPts) +
    '"></label>' +
    '<label class="fl" style="flex:1 1 140px"><span>' +
    TX("Target Primostar") +
    '</span><input id="pm_targetPrimo" type="number" min="200" value="' +
    esc(st.targetPrimo) +
    '"></label></div>' +
    '<p class="mu" style="margin:0">' +
    TX("Tambahan proyeksi: Bed +") +
    res.bedCharPoints +
    " pt · Cart +" +
    res.cartPoints +
    " pt · Bag +" +
    res.bagPoints +
    " pt · Daily +" +
    res.dailyBuyPoints +
    " pt</p></div>"
  );
}
function progCalendarHtml(a) {
  var p = CAL.m.split("-"),
    y = +p[0],
    mo = +p[1],
    first = new Date(Date.UTC(y, mo - 1, 1)),
    wd = (first.getUTCDay() + 6) % 7,
    nd = new Date(Date.UTC(y, mo, 0)).getUTCDate(),
    today = gd(),
    h =
      '<div class="form prog-calendar-head" style="align-items:center"><button class="btn o" data-a="calprev">‹</button><b style="flex:1;text-align:center">' +
      first.toLocaleDateString(LOC(), { month: "long", year: "numeric", timeZone: "UTC" }) +
      '</b><button class="btn o" data-a="calnext">›</button><button class="btn o" data-a="caltoday">' +
      TX("Hari ini") + "</button></div><div class='cal prog-calendar'>";
  [TX("Sen"), TX("Sel"), TX("Rab"), TX("Kam"), TX("Jum"), TX("Sab"), TX("Min")].forEach(function (n) {
    h += '<div class="mu cw">' + n + "</div>";
  });
  for (var i = 0; i < wd; i++) h += "<div></div>";
  for (var k = 1; k <= nd; k++) {
    var ds = CAL.m + "-" + (k < 10 ? "0" + k : k),
      d = diff(a.created, ds) + 1,
      cp = d >= 1 ? progressionCp(a.id, d) : null,
      lv = d >= 1 ? eff(a.id, d, "lv") : null,
      hasData = cp != null || lv != null;
    h +=
      '<div class="cd prog-calendar-day' +
      (ds === today ? " t" : "") +
      (ds === CAL.sel ? " s" : "") +
      (d < 1 ? " muted" : "") +
      '" data-cal="' + ds + '" role="button" tabindex="0">' +
      '<div class="cn"><b>' + k + "</b>" + (hasData ? '<span class="prog-data-dot" title="' + TX("Ada data") + '">✓</span>' : "") + "</div>" +
      (d >= 1 ? '<div class="mu prog-day-no">D' + d + "</div>" : "") +
      (d >= 1
        ? '<div class="prog-calendar-metrics"><span><small>CP</small><b>' + (cp == null ? "-" : esc(fmt(cp))) +
          '</b></span><span><small>Lv</small><b>' + (lv == null ? "-" : esc(lv)) + "</b></span></div>"
        : "") +
      "</div>";
  }
  h += "</div>";
  var sd = diff(a.created, CAL.sel) + 1;
  if (sd >= 1) {
    OPEN[sd] = true;
    h += "<h2>" + fdate(CAL.sel, 1) + " · Day " + sd + "</h2>";
  } else {
    h += '<div class="box"><div class="empty">' + TX("Server belum dibuka pada tanggal ini.") + "</div></div>";
  }
  return h;
}
function progLastAtOrBefore(a, f, day) {
  var logs = S.log[a] || {};
  for (var d = day; d >= 1; d--) {
    var v = logs[d] && logs[d][f];
    if (v != null && v !== "") return v;
  }
  return null;
}
function progChange(a, f, day) {
  if (day === 1) {
    var first = progLastAtOrBefore(a, f, day);
    if (first == null) return null;
    return f === "lv" ? +first : pn(first);
  }
  var seasons = (S.plan || []).filter(function(p) {
      return p.type === "season" && p.day <= day;
    }).sort(function(x,y) { return y.day-x.day; }),
    season = seasons[0];
  var seasonNumber = season ? parseInt((/Season\s*(\d+)/i.exec(season.name || "") || [0,0])[1],10) : 0;
  if (season && day === season.day && seasonNumber >= 2) {
    var base = seasonStart(a, season),
      cur = L(a, day)[f];
    if (base[f] == null || cur == null) return null;
    return f === "lv" ? +cur - +base[f] : pn(cur) - pn(base[f]);
  }
  var cur = progLastAtOrBefore(a, f, day),
    prev = progLastAtOrBefore(a, f, day - 1),
    curDay = progLastDayAtOrBefore(a, f, day),
    prevDay = progLastDayAtOrBefore(a, f, day - 1);
  if (cur == null || prev == null) return null;
  if (curDay == prevDay) return null;
  return f === "lv" ? +cur - +prev : pn(cur) - pn(prev);
}
function progLastDayAtOrBefore(a, f, day) {
  var logs = S.log[a] || {};
  for (var d = day; d >= 1; d--) {
    var v = logs[d] && logs[d][f];
    if (v != null && v !== "") return d;
  }
  return null;
}
function progEvents(day) {
  var out = [];
  (S.plan || []).filter(function (p) { return p.type !== "season" && hit(p, day); }).forEach(function (p) { out.push(p.name); });
  (S.jobs || []).filter(function (j) { return j.day === day; }).forEach(function (j) { out.push(j.name); });
  return out;
}
function progTableHtml(a, td) {
  var selected = TRENDSEASON === "all" ? null : (S.plan||[]).filter(function(p){return p.type==="season" && p.id===TRENDSEASON;})[0],
    from = selected ? selected.day : 1,
    top = selected ? (selected.end >= selected.day ? Math.min(td,selected.end) : td) : td,
    rows = [],
    days = [];
  for (var d = top; d >= from; d--) days.push(d);
  if (PROGSORT === "asc") days.sort(function(x,y){ return x-y; });
  else days.sort(function(x,y){ return y-x; });
  days.forEach(function (d) {
    var l = L(a.id,d),
      has = l.lv != null || l.cp != null || l.dw != null || l.note,
      events = progEvents(d);
    if (!has && !events.length) {
      var start = d;
      while (start >= from) {
        var prev = start - 1,
          pl = prev >= 1 ? L(a.id,prev) : {},
          pe = prev >= 1 ? progEvents(prev) : [];
        if ((pl.lv != null || pl.cp != null || pl.dw != null || pl.note) || pe.length) break;
        start--;
      }
      if (d - start >= 2) {
        rows.push('<tr class="prog-empty-row"><td colspan="8">' + TX("Hari kosong") + " " + (start+1) + "–" + d + "</td></tr>");
        return;
      }
    }
    var cp = progressionCp(a.id,d),
      lv = l.lv != null ? l.lv : eff(a.id,d,"lv"),
      dw = l.dw != null ? l.dw : null,
      diffLv = progChange(a.id,"lv",d),
      diffCp = progChange(a.id,"cp",d),
      diffDw = progChange(a.id,"dw",d);
    rows.push('<tr' + (d===td?' class="prog-today"':'') + '><td><button class="prog-day-link" data-a="fillProgDay" data-d="' + d + '">' + (d===td?'<b>'+TX("Hari ini")+'</b><br>':'') + "D" + d + '</button></td><td>' + esc(fdate(addD(a.created,d-1),false)) +
      '</td><td>' + (lv == null ? "" : esc(lv)) + '</td><td>' + (cp == null ? "" : esc(fmt(cp))) + '</td><td>' + (dw == null ? "" : esc(fmt(dw))) +
      '</td><td>' + (diffLv == null && diffCp == null && diffDw == null ? "" : "Lv " + (diffLv == null ? "—" : (diffLv>0?"+":"")+diffLv) + " · CP " + (diffCp == null ? "—" : (diffCp>=0?"+":"")+fmt(Math.abs(diffCp)))) +
      '</td><td>' + esc(events.slice(0,2).join(", ")) + (events.length>2?" +"+(events.length-2):"") +
      '</td><td><button class="ib" data-a="editDay" data-d="' + d + '" aria-label="' + TX("Edit") + '">✎</button></td></tr>');
  });
  return '<div class="prog-table-wrap"><table class="prog-table"><thead><tr><th>Day</th><th>' + TX("Tanggal") + '</th><th>Level</th><th>CP</th><th>Dawnium</th><th>' + TX("Selisih") + '</th><th>' + TX("Event") + '</th><th></th></tr></thead><tbody>' + rows.join("") + '</tbody></table></div>';
}
function vProg() {
  if (S.pall) return vTbl();
  var a = acc(),
    today = gd(),
    td = diff(a.created,today)+1,
    lv = progLastAtOrBefore(a.id,"lv",td),
    cp = progressionCp(a.id,td),
    dw = progLastAtOrBefore(a.id,"dw",td),
    lv7 = progChange(a.id,"lv",td), cp7=progChange(a.id,"cp",td), dw7=progChange(a.id,"dw",td),
    nx = (S.plan||[]).filter(function(p){ return p.type==="region" && p.day>td; }).sort(function(x,y){return x.day-y.day;})[0],
    nj = (S.jobs||[]).filter(function(j){return j.day>td;}).sort(function(x,y){return x.day-y.day;})[0],
    cs = (S.plan||[]).filter(function(p){return p.type==="season" && p.day<=td && (p.end>=p.day?td<=p.end:td===p.day);})[0],
    change = function(v){ return v==null?"":' <small class="prog-change">'+(v>0?"+":"")+ (typeof v==="number" ? fmt(v) : v)+"</small>"; };
  var h='<div class="prog-summary"><div class="st"><b>'+ (td<1?"-":td)+'</b><span class="mu">'+TX("Hari server")+'</span></div>'+
    '<div class="st"><b>'+ (lv==null?"":esc(lv))+change(lv7)+'</b><span class="mu">'+TX("Level")+'</span></div>'+
    '<div class="st"><b>'+ (cp==null?"":esc(fmt(cp)))+change(cp7)+'</b><span class="mu">CP</span></div>'+
    '<div class="st"><b>'+ (dw==null?"":esc(fmt(dw)))+change(dw7)+'</b><span class="mu">Dawnium</span></div></div>';
  h+='<div class="prog-info"><span>'+TX("Region berikutnya")+': <b>'+ (nx?esc(nx.name)+" (Day "+nx.day+")":TX("Tidak ada"))+'</b></span><span>'+TX("Job change")+': <b>'+ (nj?esc(nj.name)+" (Day "+nj.day+")":TX("Tidak ada"))+'</b></span><span>'+TX("Season aktif")+': <b>'+ (cs?esc(cs.name):TX("Tidak ada"))+"</b></span></div>";
  h+='<div class="prog-trend-wrapper">'+progTrendHtml(a)+"</div>";
  h+='<div class="prog-toolbar"><div class="prog-view-switch"><button class="btn '+(PROGVIEW==="table"? "":"o")+'" data-a="progView" data-view="table">Tabel</button><button class="btn '+(PROGVIEW==="cards"? "":"o")+'" data-a="progView" data-view="cards">'+TX("Kartu")+'</button></div>'+
    '<select id="progSeasonFilter"><option value="all"'+(TRENDSEASON==="all"?' selected': "")+'>'+TX("Semua season")+'</option>'+(S.plan||[]).filter(function(p){return p.type==="season";}).map(function(p){return '<option value="'+esc(p.id)+'"'+(TRENDSEASON===p.id?' selected': '')+'>'+esc(p.name)+"</option>";}).join("")+'</select>' +
    '<select id="progSort" aria-label="' + TX("Urutan Day") + '"><option value="desc"' +(PROGSORT==="desc"?" selected":"")+">"+TX("Day terbesar")+'</option><option value="asc"' +(PROGSORT==="asc"?" selected":"")+">"+TX("Day terkecil")+"</option></select>" +
    '<button class="ib" data-a="goto">'+TX("Hari ini")+'</button><input class="s" id="jd" type="number" min="1" placeholder="Day"><button class="ib" data-a="jump">→</button>'+
    '<button class="btn" data-a="fillToday">'+TX("Isi data hari ini")+'</button></div>';
  var sd=a.start?Math.max(1,diff(a.created,a.start)+1):1, from=Math.max(sd,td-60);
  if(PROGVIEW==="cards"){
    h+='<div class="prog-cards">';
    var allSeasons=(S.plan||[]).filter(function(p){return p.type==="season";}).sort(function(x,y){return x.day-y.day;}),
      prePlan=allSeasons.filter(function(p){return /Pre[- ]?Season/i.test(p.name||"");})[0],
      seasons=allSeasons.filter(function(p){return !/Pre[- ]?Season/i.test(p.name||"");}),
      selected=TRENDSEASON==="all"?null:(allSeasons.filter(function(p){return p.id===TRENDSEASON;})[0]),
      cardFrom=selected?selected.day:from,
      cardTo=selected?(selected.end>=selected.day?selected.end:td):td,
      preEnd=prePlan?(prePlan.end>=prePlan.day?prePlan.end:prePlan.day):(seasons.length?seasons[0].day-1:td),
      groups=[];
    if(cardFrom<=preEnd && (!selected || selected.day<=preEnd)) groups.push({id:"pre",name:(prePlan&&prePlan.name)||"Pre-Season",start:prePlan?prePlan.day:1,end:preEnd});
    seasons.forEach(function(s){ if(!selected || s.id===selected.id) groups.push({id:s.id,name:s.name,start:s.day,end:s.end>=s.day?s.end:s.day}); });
    if(PROGSORT==="asc") groups.sort(function(x,y){return x.start-y.start;}); else groups.sort(function(x,y){return y.start-x.start;});
    groups.forEach(function(g){
      var duration=Math.max(1,g.end-g.start+1),
        active=td>=g.start && td<=g.end,
        completed=td>g.end,
        upcoming=td<g.start,
        status=active?TX("Aktif"):completed?TX("Selesai"):TX("Akan datang"),
        currentDay=active?td-g.start+1:null,
        remaining=active?Math.max(0,duration-currentDay):null,
        startDate=fdateCustom(addD(a.created,g.start-1)),
        endDate=fdateCustom(addD(a.created,g.end-1)),
        statusClass=active?"active":completed?"done":"upcoming";
      if(upcoming && PROGSEASONCOLLAPSED[g.id] == null) PROGSEASONCOLLAPSED[g.id] = true;
      h += '<details class="prog-season-card ' + statusClass + '" data-prog-season="' + esc(g.id) + '"' + (PROGSEASONCOLLAPSED[g.id] ? "" : " open") + '>';
      h += '<summary class="prog-season-ban"><div class="prog-season-ban-content"><div class="prog-season-title"><b>' + esc(g.name) + '</b><span class="prog-season-status ' + statusClass + '">' + status + '</span></div>' +
        '<div class="prog-season-ban-meta">Day ' + g.start + "–" + g.end + " · " + esc(startDate) + " – " + esc(endDate) + "</div>" +
        (active?'<div class="prog-season-active"><span>'+TX("Hari ke")+" "+currentDay+" "+TX("dari")+" "+duration+" · "+TX("sisa")+" "+remaining+" "+TX("hari")+'</span><div class="prog-season-progress"><i style="width:' + Math.min(100,Math.max(0,currentDay/duration*100)).toFixed(1)+'%"></i></div></div>':"") +
        "</div>" + ((active||upcoming)?'<button type="button" class="btn o prog-show-future" data-a="progShowFuture" data-id="'+esc(g.id)+'">'+TX(PROGFUTURESEASONS[g.id]?"Sembunyikan hari mendatang":"Tampilkan hari mendatang")+"</button>":"") + "</summary>";
      var ds=[];
      if(upcoming) {
        if(PROGFUTURESEASONS[g.id]) for(var d=g.start;d<=g.end;d++) ds.push(d);
      } else if(td>=g.start) {
        for(var d=g.start;d<=Math.min(g.end,td);d++) ds.push(d);
        if(active&&PROGFUTURESEASONS[g.id]) for(var d=td+1;d<=g.end;d++) ds.push(d);
      }
      if(PROGSORT==="asc") ds.sort(function(x,y){return x-y;}); else ds.sort(function(x,y){return y-x;});
      ds.forEach(function(d){ h+='<div class="prog-season-day">'+dayRow(a,d,td)+"</div>"; });
      h+="</details>";
    });
    h+="</div>";
  } else h+=progTableHtml(a,td);
  h+='<details class="xp-upcoming prog-upcoming box"' + (PROGSEASONCOLLAPSED.upcomingEvents ? "" : " open") + '><summary class="xp-upcoming-head"><h3>' + TX("Upcoming Events") + "</h3></summary>";
  h+='<div class="xp-target-list">' +
    (function () {
      var plans = (S.plan||[]).filter(function(p){ return p.type==="region" || p.type==="dungeon" || p.type==="event"; }),
        nearest = [],
        types = ["event","region","dungeon"];
      types.forEach(function(type) {
        var p = plans.filter(function(x){ return x.type===type && x.day>=td; }).sort(function(x,y){return x.day-y.day;})[0];
        if(p) nearest.push(p);
      });
      (S.jobs||[]).filter(function(j){return j.day>=td;}).sort(function(x,y){return x.day-y.day;}).slice(0,1).forEach(function(j){
        nearest.push({type:"job", name:j.name, day:j.day, note:j.req||""});
      });
      return nearest.map(function(p){
        return '<article class="xp-target-card"><div><span class="xp-category">' + TX(p.type==="job"?"Job change":TY[p.type] || p.type) + '</span><b>' + esc(p.name) + '</b><small>Day ' + p.day + "</small></div>" +
          '<div class="xp-target-meta"><span>' + (p.day-td) + " " + TX("hari") + "</span>" + (p.note?'<span>'+esc(p.note)+"</span>":"")+"</div></article>";
      }).join("");
    })() + "</div></details>";
  h+='<div class="prog-bottom">'+seasonStartsHtml(a)+seasonCompareHtml(a,td)+"</div>";
  return h;
}
var CAL = { m: gd().slice(0, 7), sel: gd(), view: null, filters: { season: true, dungeon: true, region: true, job: true, event: true } },
  CC = { region: "var(--wa)", dungeon: "var(--rd)", event: "var(--ac)", job: "var(--ok)" };
function shiftM(m, n) {
  var p = m.split("-");
  return new Date(Date.UTC(+p[0], +p[1] - 1 + n, 1)).toISOString().slice(0, 7);
}
function itemsOn(d) {
  var it = S.plan
    .filter(function (p) {
      return p.type !== "season" && hit(p, d);
    })
    .map(function (p) {
      return { t: p.type, n: p.name };
    });
  S.jobs.forEach(function (j) {
    if (j.day === d) it.push({ t: "job", n: j.name });
  });
  return it;
}
function calCategoryItems(a, d) {
  var out = [];
  (S.plan || []).filter(function (p) { return p.type === "season" && d >= p.day && d <= (p.end >= p.day ? p.end : d) && CAL.filters.season; }).forEach(function (p) { out.push({ t:"season", n:p.name, start:p.day }); });
  (S.plan || []).filter(function (p) { return p.type !== "season" && hit(p, d); }).forEach(function (p) {
    var kind = p.type === "dungeon" ? "dungeon" : p.type === "region" ? "region" : "event";
    if (CAL.filters[kind]) out.push({ t:kind, n:p.name, start:p.day });
  });
  (S.jobs || []).filter(function (j) { return j.day === d && CAL.filters.job; }).forEach(function (j) { out.push({ t:"job", n:j.name, start:j.day }); });
  var rank = { season:0, dungeon:1, region:2, job:3, event:4 };
  return out.sort(function (x, y) { return (rank[x.t] == null ? 9 : rank[x.t]) - (rank[y.t] == null ? 9 : rank[y.t]); });
}
function vCal() {
  var a = acc(),
    today = gd(),
    td = diff(a.created, today) + 1,
    isMobile = window.matchMedia && window.matchMedia("(max-width: 767px)").matches,
    view = CAL.view || (isMobile ? "agenda" : "month"),
    p = CAL.m.split("-"),
    y = +p[0],
    mo = +p[1],
    first = new Date(Date.UTC(y, mo - 1, 1)),
    wd = (first.getUTCDay() + 6) % 7,
    nd = new Date(Date.UTC(y, mo, 0)).getUTCDate(),
    active = (S.plan || []).filter(function (x) { return x.type === "season" && td >= x.day && td <= (x.end >= x.day ? x.end : td); }).sort(function (x,y) { return y.day-x.day; })[0];
  var seasonText = active ? esc(active.name) + " · " + Math.max(0, (active.end || active.day) - td + 1) + " " + TX("hari") : TX("Tidak ada season aktif"),
    moments = [];
  (S.plan || []).filter(function (p) { return p.type === "season"; }).forEach(function (p) { moments.push({ day:p.day, t:"season", n:p.name }); });
  (S.plan || []).filter(function (p) { return p.type !== "season"; }).forEach(function (p) {
    moments.push({ day:p.day, t:p.type === "dungeon" ? "dungeon" : p.type === "region" ? "region" : "event", n:p.name });
  });
  (S.jobs || []).forEach(function (j) { moments.push({ day:j.day, t:"job", n:j.name }); });
  moments = moments.filter(function (m) { return m.day >= td; }).sort(function (x,y) { return x.day-y.day; }).slice(0,5);
  var h = '<div class="cal-summary"><div class="cal-season"><span class="mu">' + TX("Season aktif") + '</span><b>' + seasonText + "</b></div><div class=\"cal-moments\">" +
    (moments.length ? moments.map(function (m) {
      var label = m.t === "job" ? "Job change" : m.t === "season" ? "Season" : (TY[m.t] || m.t);
      return '<div class="cal-moment cal-' + m.t + '"><span>' + TX(label) + '</span><b>' + esc(m.n) + '</b><small>D' + m.day + " · " + (m.day-td) + " " + TX("hari") + "</small></div>";
    }).join("") : '<span class="mu">' + TX("Tidak ada momen terdekat") + "</span>") + "</div></div>";
  h += '<div class="cal-toolbar"><div class="cal-nav"><button class="btn o" data-a="calprev" aria-label="' + TX("Bulan sebelumnya") + '">‹</button><b>' +
    first.toLocaleDateString(LOC(), { month:"long", year:"numeric", timeZone:"UTC" }) + '</b><button class="btn o" data-a="calnext" aria-label="' + TX("Bulan berikutnya") + '">›</button><button class="btn o" data-a="caltoday">' + TX("Hari ini") + "</button></div>" +
    '<div class="cal-view-segment" role="group" aria-label="' + TX("Tampilan") + '"><button class="' + (view==="month"?"on":"") + '" data-a="calview" data-view="month">Month</button><button class="' + (view==="agenda"?"on":"") + '" data-a="calview" data-view="agenda">Agenda</button></div></div>' +
    '<div class="cal-filter-chips">' + ["season","dungeon","region","job","event"].map(function (k) {
      return '<button class="' + (CAL.filters[k]?"on":"") + '" data-a="calfilter" data-kind="' + k + '">' + TX(k==="job"?"Job change":k==="season"?"Season":k[0].toUpperCase()+k.slice(1)) + "</button>";
    }).join("") + "</div>";
  if (view === "agenda") {
    h += '<div class="cal-agenda">';
    for (var ad=1; ad<=nd; ad++) {
      var ads = CAL.m+"-"+(ad<10?"0"+ad:ad), serverDay=diff(a.created,ads)+1, items=serverDay>=1?calCategoryItems(a,serverDay):[];
      if (!items.length && ads !== today) continue;
      h += '<button class="cal-agenda-row' + (ads===today?" today":"") + '" data-cal="' + ads + '"><b>' + ad + '</b><span class="mu">' + (serverDay>=1?"D"+serverDay:TX("Belum aktif")) + '</span><div>' +
        (items.length ? items.slice(0,3).map(function(x){ return '<i class="cal-label cal-'+x.t+'">'+esc(x.n)+"</i>"; }).join("")+(items.length>3?'<span class="cal-more">+'+(items.length-3)+"</span>":"") : '<span class="mu">'+TX("Tidak ada acara")+"</span>") + "</div></button>";
    }
    h += "</div>";
  } else {
    h += '<div class="cal cal-month">';
    [TX("Sen"),TX("Sel"),TX("Rab"),TX("Kam"),TX("Jum"),TX("Sab"),TX("Min")].forEach(function(n){ h+='<div class="mu cw">'+n+"</div>"; });
    for (var i=0;i<wd;i++) h+="<div></div>";
    for (var k=1;k<=nd;k++) {
      var ds=CAL.m+"-"+(k<10?"0"+k:k), sd=diff(a.created,ds)+1, items=sd>=1?calCategoryItems(a,sd):[];
      h += '<button class="cd cal-month-day' + (ds===today?" t":"") + (ds===CAL.sel?" s":"") + '" data-cal="' + ds + '"><div class="cn"><b>'+k+"</b>"+(sd>=1?' <span class="mu cal-day-num">D'+sd+"</span>":"")+"</div><div class='cal-items'>" +
        items.slice(0,3).map(function(x){ return '<i class="cal-label cal-'+x.t+' '+((x.t==="season"||x.t==="event")?"span":"")+'">'+esc(x.n)+"</i>"; }).join("")+(items.length>3?'<span class="cal-more">+'+(items.length-3)+"</span>":"")+"</div></button>";
    }
    h += "</div>";
  }
  return h;
}
function vCalLegacy() {
  var a = acc(),
    today = gd(),
    p = CAL.m.split("-"),
    y = +p[0],
    mo = +p[1],
    first = new Date(Date.UTC(y, mo - 1, 1)),
    wd = (first.getUTCDay() + 6) % 7,
    nd = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  var d1 = diff(a.created, CAL.m + "-01") + 1,
    d2 = d1 + nd - 1,
    sn = S.plan
      .filter(function (x) {
        return x.type === "season" && x.day <= d2 && (x.end >= x.day ? x.end : x.day) >= d1;
      })
      .map(function (x) {
        return esc(x.name) + " (Day " + x.day + (x.end > x.day ? "-" + x.end : "") + ")";
      });
  var h =
    '<div class="form" style="align-items:center"><button class="btn o" data-a="calprev">‹</button><b style="flex:1;text-align:center">' +
    first.toLocaleDateString(LOC(), { month: "long", year: "numeric", timeZone: "UTC" }) +
    '</b><button class="btn o" data-a="calnext">›</button><button class="btn o" data-a="caltoday">' +
    TX("Hari ini") +
    "</button></div>";
  h +=
    '<p class="mu">' +
    (sn.length ? TX("Season bulan ini: ") + sn.join(", ") : TX("Tidak ada season pada bulan ini.")) +
    '</p><p class="mu"><span style="color:var(--wa)">●</span> Region <span style="color:var(--rd)">●</span> Dungeon <span style="color:var(--ac)">●</span> Event <span style="color:var(--ok)">●</span>' +
    TX(" Job change · Dnn = hari server akun ini") +
    '</p><div class="cal">';
  [TX("Sen"), TX("Sel"), TX("Rab"), TX("Kam"), TX("Jum"), TX("Sab"), TX("Min")].forEach(function (n) {
    h += '<div class="mu cw">' + n + "</div>";
  });
  for (var i = 0; i < wd; i++) h += "<div></div>";
  for (var k = 1; k <= nd; k++) {
    var ds = CAL.m + "-" + (k < 10 ? "0" + k : k),
      d = diff(a.created, ds) + 1,
      it = d >= 1 ? itemsOn(d) : [],
      ss =
        d >= 1
          ? S.plan.filter(function (x) {
              return x.type === "season" && x.day === d;
            })
          : [],
      l = d >= 1 ? L(a.id, d) : {},
      fl = l.cp != null || l.lv != null || l.dw != null;
    var tt = [fdate(ds, 1) + (d >= 1 ? " · Day " + d : TX(" · sebelum server dibuka"))]
      .concat(
        ss.map(function (x) {
          return x.name + TX(" (mulai)");
        }),
      )
      .concat(
        it.map(function (x) {
          return (TY[x.t] || "Job change") + ": " + x.n;
        }),
      );
    h +=
      '<div class="cd' +
      (ds === today ? " t" : "") +
      (ds === CAL.sel ? " s" : "") +
      '" data-cal="' +
      ds +
      '" role="button" tabindex="0" title="' +
      esc(tt.join("\n")) +
      '"><div class="cn"><b>' +
      k +
      "</b>" +
      (fl ? '<span style="color:var(--ok)">✓</span>' : "") +
      "</div>" +
      (d >= 1 ? '<div class="mu" style="font-size:10px">D' + d + "</div>" : "") +
      '<div class="cal-events">' +
      (ss.length ? '<i class="cal-dot" style="background:var(--mu)" title="' + esc(ss.map(function (x) { return x.name; }).join(", ")) + '"></i>' : "") +
      it
        .slice(0, 5)
        .map(function (x) {
          return '<i class="cal-dot" style="background:' + CC[x.t] + '" title="' + esc((TY[x.t] || "Job change") + ": " + x.n) + '"></i>';
        })
        .join("") +
      (it.length > 5 ? '<span class="cal-count">+' + (it.length - 5) + "</span>" : "") +
      "</div>" +
      "</div>";
  }
  h += "</div>";
  var sd = diff(a.created, CAL.sel) + 1;
  h += "<h2>" + fdate(CAL.sel, 1) + (sd >= 1 ? " · Day " + sd : "") + "</h2>";
  if (sd < 1)
    return h + '<div class="box"><div class="empty">' + TX("Server belum dibuka pada tanggal ini.") + "</div></div>";
  var l2 = L(a.id, sd);
  S.plan
    .filter(function (x) {
      return x.type === "season" && sd >= x.day && sd <= (x.end >= x.day ? x.end : x.day);
    })
    .forEach(function (x) {
      h +=
        '<div class="ms season"><span class="mu">Season</span> <b>' +
        esc(x.name) +
        '</b> <span class="mu">Day ' +
        x.day +
        (x.end > x.day ? "-" + x.end : "") +
        "</span></div>";
    });
  if ((S.tips || {})[sd])
    h += '<div class="ms"><span class="mu">' + TX("Tips hari ini") + "</span><div>" + esc(S.tips[sd]) + "</div></div>";
  S.plan
    .filter(function (x) {
      return x.type !== "season" && hit(x, sd);
    })
    .forEach(function (x) {
      h += msHtml(x, sd);
    });
  S.jobs.forEach(function (j) {
    if (j.day === sd)
      h +=
        '<div class="ms job"><span class="mu">Job change</span> <b>' +
        esc(j.name) +
        "</b>" +
        (j.req ? ' <span class="mu">' + esc(j.req) + "</span>" : "") +
        "</div>";
  });
  h +=
    '<div class="in3 sv"><div class="st"><b>' +
    (l2.cp != null ? fmt(l2.cp) : "-") +
    dayGain(a.id, sd, "cp") +
    '</b><span class="mu">CP</span></div><div class="st"><b>' +
    (l2.lv != null ? l2.lv : "-") +
    dayGain(a.id, sd, "lv") +
    '</b><span class="mu">Level</span></div><div class="st"><b>' +
    (l2.dw != null ? fmt(l2.dw) : "-") +
    dayGain(a.id, sd, "dw") +
    '</b><span class="mu">Dawnium</span></div></div>' +
    (l2.note ? '<div style="white-space:pre-wrap">' + esc(l2.note) + "</div>" : "") +
    '<div class="form"><button class="btn o" data-a="calgo" data-d="' +
    sd +
    '">' +
    TX("Buka di Progres") +
    "</button></div>";
  return h;
}
var DELC = null;
var SEDIT = null;
function saveAccForm(id) {
  var t0 = gd(),
    a = findById(S.accounts, id);
  if (!a) return;
  function g(f) {
    return val("s_" + a.id + "_" + f);
  }
  a.name = g("name") || a.name;
  a.server = g("server");
  var nc = g("created") || a.created;
  if (validDate(nc) && nc !== a.created) {
    if (S.log[a.id] && Object.keys(S.log[a.id]).length) {
      var sh = diff(nc, a.created),
        nl = {};
      Object.keys(S.log[a.id]).forEach(function (k) {
        var nd = +k + sh;
        if (nd >= 1) nl[nd] = S.log[a.id][k];
      });
      S.log[a.id] = nl;
      setPend(TX("Day 1 berubah; catatan harian digeser mengikuti tanggal."));
    }
    a.created = nc;
  }
  a.start = g("start") || a.start || t0;
  var pe = document.getElementById("s_" + id + "_path"),
    se = document.getElementById("s_" + id + "_stage");
  if (pe) {
    a.path = pe.value;
    a.stage = +(se && se.value) || 1;
    var c = CLS[a.path];
    if (c) {
      a.sv = 2;
      a.job = jobName(c, a.stage);
    }
  }
  var dy = diff(a.created, t0) + 1;
  if (dy < 1) return;
  ["lv", "cp", "dw"].forEach(function (f) {
    var v = pn(g(f));
    if (v != null && !isNaN(v) && v !== eff(a.id, dy, f)) setL(a.id, dy, f, v);
  });
}
function vSetup() {
  var today = gd();
  return (
    "<h2>" +
    TX("Akun") +
    '</h2><p class="mu">' +
    TX(
      "Ketuk ✎ untuk mengubah data akun. Day 1 adalah tanggal server dibuka, sedangkan Mulai dicatat adalah tanggal Anda mulai mengisi data. Level, CP, dan Dawnium yang diubah tersimpan sebagai data hari ini.",
    ) +
    "</p>" +
    S.accounts
      .map(function (a) {
        var ed = SEDIT === a.id,
          td = diff(a.created, today) + 1,
          w = 'style="width:100%;display:block"',
          g = function (f) {
            return eff(a.id, td >= 1 ? td : 1, f);
          };
        var btns =
          (ed
            ? '<button class="ib" data-a="saveAcc" data-id="' +
              a.id +
              '" title="' +
              TX("Simpan") +
              '" aria-label="' +
              TX("Simpan") +
              '">✓</button><button class="ib" data-a="cancelAcc" title="' +
              TX("Batal") +
              '" aria-label="' +
              TX("Batal") +
              '">✕</button>'
            : '<button class="ib" data-a="editAcc" data-id="' + a.id + '" title="Edit" aria-label="Edit">✎</button>') +
          (S.accounts.length > 1
            ? '<button class="ib" data-a="delAcc" data-id="' +
              a.id +
              '" title="' +
              TX("Hapus") +
              '" aria-label="' +
              TX("Hapus") +
              '">' +
              (DELC === a.id ? TX("Hapus?") : "🗑") +
              "</button>"
            : "");
        var body = ed
          ? '<div class="g2" style="margin-top:8px"><label class="mu">' +
            TX("Nama") +
            "<input " +
            w +
            ' id="s_' +
            a.id +
            '_name" value="' +
            esc(a.name) +
            '"></label><label class="mu">Server<input ' +
            w +
            ' id="s_' +
            a.id +
            '_server" value="' +
            esc(a.server) +
            '"></label><label class="mu">' +
            TX("Path job") +
            "<select " +
            w +
            ' id="s_' +
            a.id +
            '_path"><option value="">' +
            TX("- pilih -") +
            "</option>" +
            pathOpts(a.path) +
            '</select></label><label class="mu">' +
            TX("Job saat ini") +
            "<select " +
            w +
            ' id="s_' +
            a.id +
            '_stage">' +
            stageOpts(CLS[a.path], a.stage || 1) +
            '</select></label><label class="mu">' +
            TX("Day 1 (server dibuka)") +
            "<input " +
            w +
            ' type="date" id="s_' +
            a.id +
            '_created" value="' +
            a.created +
            '"></label><label class="mu">' +
            TX("Mulai dicatat") +
            "<input " +
            w +
            ' type="date" id="s_' +
            a.id +
            '_start" value="' +
            (a.start || today) +
            '"></label></div><div class="in3"><label>Level<input id="s_' +
            a.id +
            '_lv" value="' +
            (g("lv") == null ? "" : g("lv")) +
            '" inputmode="numeric"></label><label>CP<input id="s_' +
            a.id +
            '_cp" value="' +
            fmtIn(g("cp")) +
            '" inputmode="decimal" placeholder="' +
            TX("mis. 180K") +
            '"></label><label>Dawnium<input id="s_' +
            a.id +
            '_dw" value="' +
            fmtIn(g("dw")) +
            '" inputmode="decimal"></label></div>'
          : '<div class="mu">' +
            (a.server ? "Server " + esc(a.server) + " · " : "") +
            "Day 1: " +
            a.created +
            TX(" · Mulai dicatat: ") +
            (a.start || "-") +
            '</div><div class="in3 sv"><div class="st"><b>' +
            (last(a.id, "lv") || "-") +
            '</b><span class="mu">' +
            TX("Level terakhir") +
            '</span></div><div class="st"><b>' +
            (fmt(progressionCp(a.id, td >= 1 ? td : 1)) || "-") +
            '</b><span class="mu">' +
            TX("CP terakhir") +
            '</span></div><div class="st"><b>' +
            (fmt(last(a.id, "dw")) || "-") +
            '</b><span class="mu">' +
            TX("Dawnium terakhir") +
            "</span></div></div>";
        return (
          '<div class="box" style="margin-bottom:10px;padding:10px 12px"><div class="dh"><div><b>' +
          esc(a.name) +
          "</b>" +
          (a.job ? ' <span class="mu">' + esc(a.job) + "</span>" : "") +
          '</div><div style="display:flex;gap:6px">' +
          btns +
          "</div></div>" +
          body +
          "</div>"
        );
      })
      .join("") +
    '<div class="box" style="margin-bottom:10px;padding:10px 12px"><b>' +
    TX("Backup") +
    '</b><p class="mu">' + TX("Pilih cakupan backup akun.") + "</p>" +
    '<div class="form"><button class="btn" data-a="setupAccountsSave">' +
    TX("Backup semua akun") +
    '</button><button class="btn o" data-a="openload">' +
    TX("Pulihkan backup") +
    "</button></div>" +
    '<div class="form" style="align-items:end"><label class="fl" style="flex:1 1 180px"><span>' +
    TX("Akun") +
    '</span><select id="setupBackupAccount">' +
    S.accounts
      .map(function (a) {
        return '<option value="' + esc(a.id) + '">' + esc(a.name) + "</option>";
      })
      .join("") +
    '</select></label><button class="btn o" data-a="setupAccountSave">' +
    TX("Backup akun dipilih") +
    "</button></div></div>" +
    '<div class="form"><button class="btn o" data-a="addAcc">' +
    TX("+ Tambah akun") +
    "</button></div>"
  );
}
var QEDIT = null;
function vAll() {
  var today = gd(),
    h =
      "<h2>" +
      TX("Ringkasan hari ini") +
      '</h2><p class="mu">' +
      TX("Ketuk ✎ untuk memperbarui CP, level, Dawnium, dan currency region. Nilai awal diambil dari data terakhir.") +
      '</p><div class="form" style="align-items:center"><label class="fl"><span>' +
      TX("Tampilan semua akun") +
      '</span><select id="allView"><option value="compact"' +
      (ALLVIEW === "compact" ? " selected" : "") +
      ">" +
      TX("Ringkas") +
      '</option><option value="full"' +
      (ALLVIEW === "full" ? " selected" : "") +
      ">" +
      TX("Lengkap") +
      '</option><option value="minimal"' +
      (ALLVIEW === "minimal" ? " selected" : "") +
      ">" +
      TX("Minimal") +
      "</option></select></label></div>";
  if (!S.bk || diff(S.bk, gd()) >= 7)
    h +=
      '<div class="ban"><div class="mu">' +
      TX("Data hanya tersimpan di browser ini. Belum ada backup terbaru.") +
      ' <button class="btn o" data-a="gotoset" style="padding:1px 8px">' +
      TX("Buat backup") +
      "</button></div></div>";
  S.accounts.forEach(function (a) {
    var td = diff(a.created, today) + 1,
      l = L(a.id, td),
      fl = l.cp != null || l.lv != null || l.dw != null,
      ed = QEDIT === a.id && td >= 1,
      g = function (f) {
        return eff(a.id, td, f);
      },
      mc = fl ? "" : "color:var(--mu)";
    var btns =
      td < 1
        ? ""
        : ed
          ? '<button class="ib" data-a="saveQuick" data-id="' +
            a.id +
            '" title="' +
            TX("Simpan") +
            '" aria-label="' +
            TX("Simpan") +
            '">✓</button><button class="ib" data-a="cancelQ" title="' +
            TX("Batal") +
            '" aria-label="' +
            TX("Batal") +
            '">✕</button>'
          : '<button class="ib" data-a="editQ" data-id="' + a.id + '" title="Edit" aria-label="Edit">✎</button>';
    h +=
      '<div class="box" style="margin-bottom:10px;padding:10px 12px"><div class="dh"><div><b>' +
      esc(a.name) +
      "</b>" +
      (a.job ? ' <span class="mu">' + esc(a.job) + "</span>" : "") +
      '<div class="mu">' +
      (td < 1 ? TX("Server belum dibuka") : "Day " + td + " · " + (fl ? TX("sudah diisi") : TX("belum diisi"))) +
      '</div></div><div style="display:flex;gap:6px">' +
      btns +
      "</div></div>";
    if (td >= 1) {
      if (ed)
        h +=
          '<div class="in3"><label>CP<input id="q_' +
          a.id +
          '_cp" value="' +
          fmtIn(g("cp")) +
          '" inputmode="decimal"></label><label>Level<input id="q_' +
          a.id +
          '_lv" value="' +
          (g("lv") == null ? "" : g("lv")) +
          '" inputmode="numeric"></label><label>Dawnium<input id="q_' +
          a.id +
          '_dw" value="' +
          fmtIn(g("dw")) +
          '" inputmode="decimal"></label></div>' +
          curInputs(a);
      else
        h +=
          '<div class="in3 sv"><div class="st"><b style="' +
          mc +
          '">' +
          (g("cp") != null ? fmt(g("cp")) : "-") +
          dayGain(a.id, td, "cp") +
          '</b><span class="mu">CP</span></div><div class="st"><b style="' +
          mc +
          '">' +
          (g("lv") != null ? g("lv") : "-") +
          dayGain(a.id, td, "lv") +
          '</b><span class="mu">Level</span></div><div class="st"><b style="' +
          mc +
          '">' +
          (g("dw") != null ? fmt(g("dw")) : "-") +
          dayGain(a.id, td, "dw") +
          '</b><span class="mu">Dawnium</span></div></div>';
      var rd = ready(a, td),
        tdy = "";
      if (ALLVIEW !== "minimal") h += rd + xpAccountEtaHtml(a);
      var op = S.plan
        .filter(function (p) {
          return (
            hit(p, td) &&
            !(p.type === "dungeon" && rd) &&
            (td - p.day) % (p.every > 0 ? p.every : 1e9) === 0 &&
            !(p.type === "event" && p.end > p.day)
          );
        })
        .map(function (p) {
          return { t: p.type, l: TY[p.type] || "", n: p.name };
        });
      S.jobs.forEach(function (j) {
        if (j.day === td) {
          var jt = jobTarget(a, j);
          op.push({ t: "job", l: "Job change", n: j.name + (jt ? " → " + jt : "") });
        }
      });
      op.forEach(function (x) {
        tdy +=
          '<div class="ms ' +
          x.t +
          ' up"><span class="mu">' +
          x.l +
          "</span> <b>" +
          esc(x.n) +
          '</b> <span class="tag live">' +
          TX("hari ini") +
          "</span></div>";
      });
      var run = S.plan
        .filter(function (p) {
          return plen(p) > 1 && isMulti(p) && (p.type === "season" ? endsOn(p, td) : startsOn(p, td) || endsOn(p, td));
        })
        .map(function (p) {
          return {
            t: p.type,
            l: TY[p.type] || "",
            n: p.name,
            s: p.type !== "season" && startsOn(p, td),
            e: endsOn(p, td),
            len: plen(p),
          };
        });
      run.forEach(function (r) {
        tdy +=
          '<div class="ms ' +
          r.t +
          ' up"><span class="mu">' +
          r.l +
          "</span> <b>" +
          esc(r.n) +
          "</b> " +
          (r.s ? '<span class="tag live">' + TX("mulai hari ini · ") + Nn(r.len, "hari") + "</span>" : "") +
          (r.e ? '<span class="tag warn">' + TX("berakhir hari ini") + "</span>" : "") +
          "</div>";
      });
      if (ALLVIEW === "full") {
        h += ed ? tdy : upCur(a, td, tdy);
        h += stamHtml(td);
        h += dailyChecklistHtml(a);
      } else if (ALLVIEW === "compact") {
        h += ed ? tdy : upCur(a, td, tdy);
      }
    }
    h += "</div>";
  });
  return h;
}

var CEDIT = null,
  CBULK = false;
function codeExpired(c) {
  return !!c.forced || (!!c.exp && c.exp < gd());
}
function codeTag(c) {
  if (c.forced) return '<span class="tag rd">' + TX("ditandai kedaluwarsa") + "</span>";
  if (!c.exp) return '<span class="tag live">' + TX("tanpa batas") + "</span>";
  var n = diff(gd(), c.exp);
  if (n < 0) return '<span class="tag rd">' + TX("berakhir ") + fdate(c.exp) + "</span>";
  return (
    '<span class="tag ' +
    (n <= 3 ? "warn" : "live") +
    '">' +
    (n === 0 ? TX("berakhir hari ini") : Dn(n) + TX(" lagi")) +
    '</span> <span class="mu">' +
    TX("s/d ") +
    fdate(c.exp, 1) +
    "</span>"
  );
}
function codeCard(c) {
  if (CEDIT === c.id)
    return (
      '<div class="box" style="margin-bottom:10px;padding:10px 12px"><div class="g2"><label class="mu">' +
      TX("Kode") +
      '<input style="width:100%;display:block" id="ce_code" value="' +
      esc(c.code) +
      '"></label><label class="mu">' +
      TX("Hadiah") +
      '<input style="width:100%;display:block" id="ce_rw" value="' +
      esc(c.reward || "") +
      '"></label><label class="mu">' +
      TX("Berlaku sampai") +
      '<input style="width:100%;display:block" type="date" id="ce_exp" value="' +
      esc(c.exp || "") +
      '"></label></div><div class="form"><button class="btn" data-a="saveCode" data-id="' +
      c.id +
      '">' +
      TX("Simpan") +
      '</button><button class="btn o" data-a="cancelCode">' +
      TX("Batal") +
      "</button></div></div>"
    );
  return (
    '<div class="row" style="flex-wrap:wrap"><span class="cdc" style="flex:1 1 120px;user-select:all">' +
    esc(c.code) +
    "</span>" +
    (c.reward ? '<span class="mu">' + esc(c.reward) + "</span>" : "") +
    codeTag(c) +
    '<button class="ib" data-a="copyCode" data-id="' +
    c.id +
    '" title="' +
    TX("Salin kode") +
    '" aria-label="' +
    TX("Salin kode") +
    '">⧉</button><button class="ib" data-a="editCode" data-id="' +
    c.id +
    '" title="Edit" aria-label="Edit">✎</button><button class="ib" data-a="togExp" data-id="' +
    c.id +
    '" title="' +
    (c.forced ? TX("Aktifkan lagi") : TX("Tandai kedaluwarsa")) +
    '" aria-label="' +
    (c.forced ? TX("Aktifkan lagi") : TX("Tandai kedaluwarsa")) +
    '">' +
    (c.forced ? "↺" : "⌛") +
    '</button><button class="ib" data-a="delCode" data-id="' +
    c.id +
    '" title="' +
    TX("Hapus") +
    '" aria-label="' +
    TX("Hapus") +
    '">🗑</button></div>'
  );
}
function vCodes() {
  var cs = S.codes,
    act = cs
      .filter(function (c) {
        return !codeExpired(c);
      })
      .sort(function (x, y) {
        return (x.exp || "9999") < (y.exp || "9999") ? -1 : 1;
      }),
    exp = cs.filter(codeExpired).sort(function (x, y) {
      return (y.exp || "") < (x.exp || "") ? -1 : 1;
    });
  var h =
    '<h2>Gift Code</h2><p class="mu">' +
    TX("Daftar kode aktif dan kedaluwarsa. Salin satu kode dengan ⧉, atau salin semua kode aktif sekaligus.") +
    "</p>";
  h +=
    '<div class="form"><input type="text" id="cn_code" placeholder="' +
    TX("Kode") +
    '"><input type="text" id="cn_rw" placeholder="' +
    TX("Hadiah (opsional)") +
    '"><input type="date" id="cn_exp" title="' +
    TX("Berlaku sampai (kosongkan jika tanpa batas)") +
    '"><button class="btn" data-a="addCode">' +
    TX("Tambah") +
    "</button></div>";
  h +=
    '<div class="form"><button class="btn o" data-a="cbulkT">' +
    (CBULK ? TX("Tutup tambah banyak") : TX("Tambah banyak")) +
    '</button><button class="btn o" data-a="copyCodes"' +
    (act.length ? "" : " disabled") +
    ">" +
    TX("Salin semua kode aktif") +
    "</button></div>";
  if (CBULK)
    h +=
      '<p class="mu">' +
      TX("Satu kode per baris: ") +
      "<b>" +
      TX("KODE | hadiah | YYYY-MM-DD") +
      "</b>" +
      TX(" (hadiah dan tanggal opsional).") +
      '</p><textarea id="cn_bulk" placeholder="WELCOME2026 | 500 Dawnium | 2026-12-31"></textarea><div class="form"><button class="btn" data-a="addCodes">' +
      TX("Tambahkan") +
      "</button></div>";
  h +=
    "<h2>" +
    TX("Aktif (") +
    act.length +
    ")</h2>" +
    (act.length
      ? '<div class="box">' + act.map(codeCard).join("") + "</div>"
      : '<div class="box"><div class="empty">' + TX("Belum ada kode aktif.") + "</div></div>");
  h +=
    "<h2>" +
    TX("Kedaluwarsa (") +
    exp.length +
    ")</h2>" +
    (exp.length
      ? '<div class="box">' + exp.map(codeCard).join("") + "</div>"
      : '<div class="box"><div class="empty">' + TX("Belum ada kode kedaluwarsa.") + "</div></div>");
  return h;
}
function addCodeObj(code, rw, exp) {
  code = (code || "").trim();
  if (!code) return 0;
  if (
    S.codes.some(function (c) {
      return c.code.toLowerCase() === code.toLowerCase();
    })
  )
    return -1;
  S.codes.push({
    id: uid(),
    code: code,
    reward: (rw || "").trim(),
    exp: /^\d{4}-\d{2}-\d{2}$/.test(exp || "") ? exp : "",
    added: gd(),
    red: {},
  });
  return 1;
}
var PEDIT = null,
  PQ = "",
  TEDIT = null;
function tierStr(p) {
  return p.tiers
    ? p.tiers
        .map(function (t) {
          return t[0] + "=" + (t[1] ? fmtIn(t[1]) : "-");
        })
        .join(", ")
    : "";
}
function parseTiers(s) {
  return s
    ? s
        .split(",")
        .map(function (x) {
          var q = x.split("="),
            v = pn(q[1] || "");
          return [q[0].trim(), v == null || isNaN(v) ? 0 : v];
        })
        .filter(function (t) {
          return t[0];
        })
    : null;
}
var CLS = {
  knight: { c: "Warrior", n: "Knight Path", t: ["Knight", "Paladin", "Guardian", "Templar", "Empyrean", "Seraph"] },
  duelist: {
    c: "Warrior",
    n: "Duelist Path",
    t: ["Duelist", "Berserker", "Conqueror", "Ravager", "Reaver", "Annihilator"],
  },
  sage: { c: "Mage", n: "Sage Path", t: ["Sage", "Arcanist", "Dominator", "Prophet", "Oracle", "Ascendant"] },
  sorcerer: {
    c: "Mage",
    n: "Sorcerer Path",
    t: ["Sorcerer", "Archmage", "Destroyer", "Magister", "Cataclyst", "Voidcaller"],
  },
};
function jobName(c, st) {
  var nm = [c.c].concat(c.t)[Math.min(st, 7) - 1];
  return (st > 1 ? nm + " · " + c.c : c.c) + " (" + c.n + ")";
}
seedRegions();
seedEvents();
if (S.tab === "area") S.tab = "all";
if (S.tab === "tbl") {
  S.tab = "prog";
  S.pall = true;
}
S.accounts.forEach(function (a) {
  if (a.path && !a.sv) {
    a.stage = (a.stage || 1) + 1;
    a.sv = 2;
    var c = CLS[a.path];
    if (c) a.job = jobName(c, a.stage);
  }
});
var PADD = false,
  PIMP = false,
  PO = {},
  JEDIT = null;
var PF = "all",
  PCATS = [
    ["all", "Semua"],
    ["region", "Region"],
    ["dungeon", "Dungeon"],
    ["gt", "Grand Treasure"],
    ["mini", "Mini Game"],
    ["job", "Job change"],
    ["smap", "Seasonal maps"],
    ["relic", "Relics"],
    ["myth", "Mythics"],
  ];
function catOf(p) {
  var n = p.name || "",
    t = p.note || "";
  if (/^Grand Treasure/i.test(n)) return "gt";
  if (/^Mythic Fantomon/i.test(n)) return "myth";
  if (/Relics$/i.test(n)) return "relic";
  if (/mini-?game/i.test(t)) return "mini";
  if (p.type === "region") return /seasonal/i.test(t) ? "smap" : "region";
  if (p.type === "dungeon") return "dungeon";
  return "other";
}
function pathOpts(sel) {
  var g = {};
  Object.keys(CLS).forEach(function (k) {
    (g[CLS[k].c] = g[CLS[k].c] || []).push(k);
  });
  return Object.keys(g)
    .map(function (c) {
      return (
        '<optgroup label="' +
        c +
        '">' +
        g[c]
          .map(function (k) {
            return '<option value="' + k + '"' + (sel === k ? " selected" : "") + ">" + CLS[k].n + "</option>";
          })
          .join("") +
        "</optgroup>"
      );
    })
    .join("");
}
function stageOpts(cl, sel) {
  if (!cl) return '<option value="1">' + TX("Pilih path dulu") + "</option>";
  var o = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th"];
  return [cl.c]
    .concat(cl.t)
    .map(function (n, i) {
      return (
        '<option value="' +
        (i + 1) +
        '"' +
        (sel === i + 1 ? " selected" : "") +
        ">" +
        o[i] +
        " Job · " +
        n +
        "</option>"
      );
    })
    .join("");
}
function jobTarget(a, j) {
  var m = /^(\d+)/.exec(j.name),
    c = CLS[a.path];
  var nm = m && c ? [c.c].concat(c.t)[+m[1] - 1] : null;
  return nm || "";
}
var TBLORDER = "asc",
  TBLMETRIC = "all",
  TBLACCOUNTS = null;
function tblMetrics() {
  return TBLMETRIC === "all"
    ? [
        ["cp", "CP"],
        ["lv", "Lv"],
        ["dw", "DW"],
      ]
    : [[TBLMETRIC, { cp: "CP", lv: "Lv", dw: "DW" }[TBLMETRIC]]];
}
function tblLatestDay(a, currentDay) {
  var logs = S.log[a.id] || {};
  return (
    Object.keys(logs)
      .map(Number)
      .filter(function (d) {
        var l = logs[d];
        return d >= 1 && d <= currentDay && l && (l.cp != null || l.lv != null || l.dw != null);
      })
      .sort(function (x, y) {
        return y - x;
      })[0] || 0
  );
}
function vTbl() {
  var today = gd(),
    selected = TBLACCOUNTS === null
      ? S.accounts.slice()
      : S.accounts.filter(function (a) {
          return TBLACCOUNTS.indexOf(a.id) >= 0;
        }),
    metrics = tblMetrics(),
    max = 0;
  selected.forEach(function (a) {
    max = Math.max(max, diff(a.created, today) + 1);
  });
  var h =
    "<h2>" +
    TX("Perbandingan semua akun") +
    '</h2><p class="mu">' +
    TX(
      "Satu baris per hari server (Day). Tanda — berarti tracking belum dimulai atau hari belum terjadi; tanda - berarti belum ada catatan. Sel berlatar menandai hari ini untuk akun itu. Tanda \u25b2 dan \u25bc menunjukkan perubahan dari catatan sebelumnya.",
    ) +
    '</p><div class="compare-controls"><div class="compare-control"><span class="compare-control-title">' +
    TX("Akun ditampilkan") +
    '</span><span class="compare-account-options"><label class="compare-chip"><input type="checkbox" id="tableAllAccounts"' +
    (TBLACCOUNTS === null ? " checked" : "") +
    "> " +
    TX("Semua akun") +
    "</label>" +
    S.accounts
      .map(function (a) {
        return (
          '<label class="compare-chip"><input type="checkbox" data-table-account="' +
          esc(a.id) +
          '"' +
          (selected.some(function (x) {
            return x.id === a.id;
          })
            ? " checked"
            : "") +
          "> " +
          esc(a.name) +
          "</label>"
        );
      })
      .join("") +
    '</span></div><label class="compare-control">' +
    TX("Tampilkan") +
    '<select id="tableMetric"><option value="all"' +
    (TBLMETRIC === "all" ? " selected" : "") +
    ">" +
    TX("Semua metrik") +
    '</option><option value="cp"' +
    (TBLMETRIC === "cp" ? " selected" : "") +
    '>CP</option><option value="lv"' +
    (TBLMETRIC === "lv" ? " selected" : "") +
    '>Lv</option><option value="dw"' +
    (TBLMETRIC === "dw" ? " selected" : "") +
    '>DW</option></select></label><label class="compare-control">' +
    TX("Urutan hari") +
    '<select id="tableOrder"><option value="asc"' +
    (TBLORDER === "asc" ? " selected" : "") +
    ">" +
    TX("Day 1 di atas") +
    '</option><option value="desc"' +
    (TBLORDER === "desc" ? " selected" : "") +
    ">" +
    TX("Terbaru di atas") +
    "</option></select></label></div>";
  if (!selected.length) return h + '<div class="empty">' + TX("Pilih setidaknya satu akun.") + "</div>";
  if (max < 1) return h + '<div class="empty">' + TX("Belum ada server yang dibuka.") + "</div>";
  h += '<h3 class="compare-summary-title">' + TX("Ringkasan terbaru") + "</h3><div class=\"compare-summary\">";
  selected.forEach(function (a) {
    var currentDay = diff(a.created, today) + 1,
      latestDay = tblLatestDay(a, currentDay);
    h +=
      '<section class="compare-card"><div class="compare-card-head"><b>' +
      esc(a.name) +
      '</b><span class="mu">' +
      (latestDay ? TX("Catatan terakhir") + " · Day " + latestDay : TX("Belum ada catatan")) +
      '</span></div><div class="compare-card-metrics">';
    [
      ["cp", "CP"],
      ["lv", "Lv"],
      ["dw", "DW"],
    ].forEach(function (m) {
      var value = latestDay ? eff(a.id, latestDay, m[0]) : null;
      h +=
        '<div><span class="mu">' +
        m[1] +
        '</span><b>' +
        (value == null ? "-" : m[0] === "cp" || m[0] === "dw" ? fmt(value) : esc(value)) +
        (latestDay && value != null ? dayGain(a.id, latestDay, m[0]) : "") +
        "</b></div>";
    });
    h += '</div></section>';
  });
  h += '</div><div class="compare-table-wrap"><table class="tb compare-table"><thead><tr><th rowspan="2" class="compare-day-head">Day</th>';
  selected.forEach(function (a) {
    h += '<th colspan="' + metrics.length + '">' + esc(a.name) + "</th>";
  });
  h += "</tr><tr>";
  selected.forEach(function () {
    metrics.forEach(function (m) {
      h += "<th>" + m[1] + "</th>";
    });
  });
  h += "</tr></thead><tbody>";
  for (var row = 0; row < max; row++) {
    var d = TBLORDER === "asc" ? row + 1 : max - row;
    h += '<tr><td class="dy">' + d + "</td>";
    selected.forEach(function (a) {
      var l = L(a.id, d),
        todayDay = diff(a.created, today) + 1,
        startDay = a.start ? Math.max(1, diff(a.created, a.start) + 1) : 1,
        isToday = d === todayDay,
        noRecordLabel =
          todayDay < 1
            ? TX("Server belum dibuka")
            : d > todayDay
              ? TX("Hari belum terjadi")
              : d < startDay
                ? TX("Belum mulai dicatat")
                : TX("Belum ada catatan");
      metrics.forEach(function (m) {
        var value = l[m[0]],
          content =
            value == null
              ? '<span class="compare-empty" title="' + noRecordLabel + '">' + (d > todayDay || d < startDay || todayDay < 1 ? "—" : "-") + "</span>"
              : m[0] === "cp" || m[0] === "dw"
                ? fmt(value)
                : esc(value);
        h +=
          '<td' +
          (isToday ? ' class="tt"' : "") +
          ">" +
          content +
          (value != null ? dayGain(a.id, d, m[0]) : "") +
          "</td>";
      });
    });
    h += "</tr>";
  }
  return h + "</tbody></table></div>";
}
function ready(a, td) {
  var cp = progressionCp(a.id, td);
  if (cp == null) return "";
  var rows = S.plan
    .filter(function (p) {
      return p.type === "dungeon" && p.tiers && p.day <= td;
    })
    .sort(function (x, y) {
      return y.day - x.day;
    });
  if (rows.length)
    rows = rows.filter(function (p) {
      return p.day === rows[0].day;
    });
  var out = rows
    .map(function (p) {
      var nx = null;
      p.tiers.forEach(function (t) {
        if (t[1] > cp && !nx) nx = t;
      });
      return nx
        ? '<div class="ms dungeon"><span class="mu">Dungeon</span> <b>' +
            esc(p.name) +
            '</b> <span class="tag warn">' +
            esc(nx[0]) +
            TX(" kurang ") +
            fmt(nx[1] - cp) +
            " CP</span></div>"
        : "";
    })
    .join("");
  return out ? '<div style="margin-top:6px">' + out + "</div>" : "";
}
var BKCAT = "schedule",
  BKACCOUNT = null,
  CATN = {
    schedule: "Jadwal (semua)",
    sch_region: "Region",
    sch_dungeon: "Dungeon",
    sch_gt: "Grand Treasure",
    sch_mini: "Mini Game",
    sch_smap: "Seasonal maps",
    sch_relic: "Relics",
    sch_myth: "Mythics",
    sch_other: "Event lainnya",
    sch_season: "Season",
    sch_job: "Job change",
    sch_tips: "Tips harian",
    accounts: "Informasi akun",
    account: "Backup per akun",
    codes: "Gift Code",
  };
var PSUBS = ["region", "dungeon", "gt", "mini", "smap", "relic", "myth", "other", "season"];
function planSub(p) {
  return p.type === "season" ? "season" : catOf(p);
}
function catCount(k) {
  if (k === "schedule") return S.plan.length + S.jobs.length;
  if (k === "sch_job") return S.jobs.length;
  if (k === "sch_tips") return Object.keys(S.tips || {}).length;
  if (k === "accounts") return S.accounts.length;
  if (k === "account") return S.accounts.length;
  if (k === "codes") return (S.codes || []).length;
  var sb = k.slice(4);
  return S.plan.filter(function (p) {
    return planSub(p) === sb;
  }).length;
}
function catOpt(k) {
  return (
    '<option value="' +
    k +
    '"' +
    (BKCAT === k ? " selected" : "") +
    ">" +
    TX(CATN[k]) +
    " (" +
    catCount(k) +
    ")</option>"
  );
}
function catOptions() {
  var sub = [
    "sch_region",
    "sch_dungeon",
    "sch_gt",
    "sch_mini",
    "sch_smap",
    "sch_relic",
    "sch_myth",
    "sch_other",
    "sch_season",
    "sch_job",
    "sch_tips",
  ];
  return (
    catOpt("schedule") +
    '<optgroup label="' +
    TX("Jadwal") +
    '">' +
    sub.map(catOpt).join("") +
    "</optgroup>" +
    catOpt("accounts") +
    catOpt("account") +
    catOpt("codes")
  );
}
function bkAccount() {
  return findById(S.accounts, BKACCOUNT) || findById(S.accounts, S.sel) || S.accounts[0];
}
function catData(c) {
  if (c === "account") {
    var a = bkAccount(),
      logs = {},
      currencies = {},
      opened = {};
    logs[a.id] = (S.log || {})[a.id] || {};
    currencies[a.id] = (S.cval || {})[a.id] || {};
    opened[a.id] = (S.zoneOpened || {})[a.id] || {};
    return {
      _cat: "account",
      accounts: [a],
      log: logs,
      cval: currencies,
      todo: (S.todo || []).filter(function (x) {
        return x.acc === a.id;
      }),
      zoneOpened: opened,
      seasonStarts: (S.seasonStarts || {})[a.id] ? (function () { var o={}; o[a.id]=(S.seasonStarts||{})[a.id]; return o; })() : {},
    };
  }
  if (c === "accounts")
    return {
      _cat: "accounts",
      accounts: S.accounts,
      log: S.log,
      cval: S.cval || {},
      todo: S.todo || [],
      zoneOpened: S.zoneOpened || {},
      seasonStarts: S.seasonStarts || {},
    };
  if (c === "codes") return { _cat: "codes", codes: S.codes || [] };
  if (c === "sch_job") return { _cat: "schedule", _sub: "job", jobs: S.jobs };
  if (c === "sch_tips") return { _cat: "schedule", _sub: "tips", tips: S.tips || {} };
  if (c.indexOf("sch_") === 0) {
    var sb = c.slice(4);
    return {
      _cat: "schedule",
      _sub: sb,
      plan: S.plan.filter(function (p) {
        return planSub(p) === sb;
      }),
    };
  }
  return { _cat: "schedule", plan: S.plan, jobs: S.jobs, tips: S.tips || {} };
}
function applyCat(o) {
  var c = o._cat;
  if (c === "schedule") {
    var sb = o._sub;
    if (!sb) {
      if (!Array.isArray(o.plan) || !Array.isArray(o.jobs)) throw 0;
      S.plan = o.plan;
      S.jobs = o.jobs;
      S.tips = o.tips || {};
      S.seedR = 1;
      S.seedE = 1;
      return "schedule";
    }
    if (sb === "job") {
      if (!Array.isArray(o.jobs)) throw 0;
      S.jobs = o.jobs;
    } else if (sb === "tips") {
      if (!o.tips || typeof o.tips !== "object" || Array.isArray(o.tips)) throw 0;
      S.tips = o.tips;
    } else {
      if (!Array.isArray(o.plan) || PSUBS.indexOf(sb) < 0) throw 0;
      var its = o.plan.filter(function (x) {
        return x && typeof x === "object" && x.name != null && +x.day > 0 && planSub(x) === sb;
      });
      if (o.plan.length && !its.length) throw 0;
      S.plan = S.plan.filter(function (x) {
        return planSub(x) !== sb;
      });
      its.forEach(function (x) {
        if (
          !x.id ||
          S.plan.some(function (y) {
            return y.id === x.id;
          })
        )
          x.id = uid();
        S.plan.push(x);
      });
    }
    S.seedR = 1;
    S.seedE = 1;
    return "sch_" + sb;
  } else if (c === "account") {
    if (!Array.isArray(o.accounts) || o.accounts.length !== 1 || !o.accounts[0] || !o.accounts[0].id) throw 0;
    var one = o.accounts[0],
      index = S.accounts.findIndex(function (a) {
        return a.id === one.id;
      });
    if (index < 0) S.accounts.push(one);
    else S.accounts[index] = one;
    S.log = S.log || {};
    S.cval = S.cval || {};
    S.zoneOpened = S.zoneOpened || {};
    if ((o.seasonStarts || {})[one.id]) {
      S.seasonStarts = S.seasonStarts || {};
      S.seasonStarts[one.id] = o.seasonStarts[one.id];
    }
    S.log[one.id] = (o.log || {})[one.id] || {};
    if ((o.cval || {})[one.id]) S.cval[one.id] = o.cval[one.id];
    else delete S.cval[one.id];
    if ((o.zoneOpened || {})[one.id]) S.zoneOpened[one.id] = o.zoneOpened[one.id];
    else delete S.zoneOpened[one.id];
    S.todo = (S.todo || []).filter(function (t) {
      return t.acc !== one.id;
    });
    S.todo = S.todo.concat(
      (o.todo || []).filter(function (t) {
        return t && t.acc === one.id;
      }),
    );
    S.sel = one.id;
  } else if (c === "accounts") {
    if (!Array.isArray(o.accounts) || !o.accounts.length) throw 0;
    S.accounts = o.accounts;
    S.log = o.log || {};
    S.cval = o.cval || {};
    S.todo = o.todo || [];
    S.zoneOpened = o.zoneOpened || {};
    S.seasonStarts = o.seasonStarts || S.seasonStarts || {};
    S.sel = S.accounts.some(function (x) {
      return x.id === S.sel;
    })
      ? S.sel
      : S.accounts[0].id;
  } else if (c === "codes") {
    if (!Array.isArray(o.codes)) throw 0;
    S.codes = o.codes;
    S.seedC = 1;
  } else throw 0;
  return c;
}
function safeId(id) {
  return typeof id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(id);
}
/* Reject unsafe ids from imported files so they are safe in HTML attributes. */
function sanitizeImport(o) {
  if (!o || typeof o !== "object") return o;
  var map = {};
  function fix(list, pre) {
    if (!Array.isArray(list)) return;
    list.forEach(function (x) {
      if (!x || typeof x !== "object") return;
      if (!safeId(x.id)) {
        var nid = pre + uid();
        map[x.id] = nid;
        x.id = nid;
      }
    });
  }
  fix(o.accounts, "a");
  fix(o.plan, "p");
  fix(o.jobs, "j");
  fix(o.todo, "t");
  fix(o.codes, "c");
  function remap(id) {
    return map[id] || id;
  }
  ["log", "cval", "cnote"].forEach(function (k) {
    if (o[k] && typeof o[k] === "object") {
      var nk = {};
      Object.keys(o[k]).forEach(function (a) {
        nk[remap(a)] = o[k][a];
      });
      o[k] = nk;
    }
  });
  if (o.zoneOpened && typeof o.zoneOpened === "object") {
    var nz = {};
    Object.keys(o.zoneOpened).forEach(function (a) {
      nz[remap(a)] = o.zoneOpened[a];
    });
    o.zoneOpened = nz;
  }
  (o.todo || []).forEach(function (t) {
    if (t && t.acc) t.acc = remap(t.acc);
  });
  (o.codes || []).forEach(function (c) {
    if (c && c.red && typeof c.red === "object") {
      var nr = {};
      Object.keys(c.red).forEach(function (a) {
        nr[remap(a)] = c.red[a];
      });
      c.red = nr;
    }
  });
  if (o.sel && map[o.sel]) o.sel = map[o.sel];
  return o;
}
function importAny(o) {
  if (!o || typeof o !== "object") throw 0;
  o = sanitizeImport(o);
  if (o._cat) return applyCat(o);
  if (!o.accounts) throw 0;
  mergeIn(o);
  return null;
}
function catMsg(ct) {
  return ct
    ? TX("Kategori dipulihkan:") + " " + (ct.indexOf("sch_") === 0 ? TX("Jadwal") + " \u00b7 " : "") + TX(CATN[ct])
    : null;
}
function catHint(c) {
  return c === "account"
    ? TX(
        "Berisi hanya data akun yang dipilih: profil, progres harian, currency region, checklist area dibuka, dan to-do. Akun lain, jadwal, dan Gift Code tidak disertakan.",
      )
    : c === "accounts"
      ? TX("Berisi: semua akun, progres harian, currency region, checklist area dibuka, dan to-do.")
    : c === "codes"
      ? TX("Berisi: daftar gift code dan status redeem tiap akun.")
      : c === "sch_job"
        ? TX("Berisi: semua jadwal job change.")
        : c === "sch_tips"
          ? TX("Berisi: tips harian per Day.")
          : c === "sch_season"
            ? TX("Berisi: daftar season.")
            : c === "schedule"
              ? TX("Berisi: jadwal event, region, dan dungeon, job change, serta tips harian.")
              : TX("Berisi: hanya jadwal pada kategori ini. Kategori jadwal lain tidak berubah.");
}
/* ===== Backup: editable tables + save/load dialogs ===== */
var BKACC = "acc",
  DLG = null,
  CONFIRM_ACTION = null,
  LD = { txt: "", stage: 1, err: "", sum: null, ct: null },
  TBSC = null;
function byDay(a, b) {
  return (a.day || 0) - (b.day || 0);
}
function tbN(v) {
  return v == null || v === 0 || v === "" ? "" : v;
}
function accOpts() {
  return S.accounts.map(function (a) {
    return [a.id, a.name];
  });
}
function validDate(v) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));
}
function delAccount(id) {
  S.accounts = S.accounts.filter(function (x) {
    return x.id !== id;
  });
  delete S.log[id];
  if (S.cval) delete S.cval[id];
  if (S.zoneOpened) delete S.zoneOpened[id];
  (S.codes || []).forEach(function (c) {
    if (c.red) delete c.red[id];
  });
  S.todo = (S.todo || []).filter(function (x) {
    return x.acc !== id;
  });
  if (S.sel === id) S.sel = S.accounts[0].id;
}
function specPlan(sb) {
  var rows = S.plan
    .filter(function (p) {
      return planSub(p) === sb;
    })
    .sort(byDay);
  return {
    rows: rows,
    cols: [
      { f: "day", l: "Day", t: "n", w: 54 },
      { f: "end", l: "Akhir", t: "n", w: 54 },
      { f: "every", l: "Ulang", t: "n", w: 54 },
      { f: "until", l: "Berhenti", t: "n", w: 58 },
      {
        f: "type",
        l: "Tipe",
        t: "s",
        o: [
          ["region", "Region"],
          ["dungeon", "Dungeon"],
          ["event", "Event"],
          ["season", "Season"],
        ],
        w: 92,
      },
      { f: "name", l: "Nama", t: "t", w: 190 },
      { f: "note", l: "Catatan", t: "t", w: 150 },
      { f: "tiers", l: "Tingkat CP", t: "t", w: 120 },
      { f: "lv", l: "Lv", t: "n", w: 46 },
    ],
    get: function (r, f) {
      return f === "tiers" ? tierStr(r) : f === "name" || f === "note" ? r[f] || "" : f === "type" ? r.type : tbN(r[f]);
    },
    set: function (r, f, v) {
      if (f === "name") {
        if (!v.trim()) return "Nama tidak boleh kosong.";
        r.name = v.trim();
      } else if (f === "note") r.note = v.trim();
      else if (f === "type") r.type = v;
      else if (f === "tiers") r.tiers = parseTiers(v);
      else {
        var n = Math.floor(+v) || 0;
        if (f === "day" && n < 1) return "Day harus 1 atau lebih.";
        r[f] = n;
      }
      return null;
    },
    add: function () {
      var b = {
        id: uid(),
        type: "event",
        day: 1,
        name: "New",
        note: "",
        end: 0,
        every: 0,
        until: 0,
        tiers: null,
        lv: 0,
      };
      if (sb === "region") b.type = "region";
      else if (sb === "dungeon") b.type = "dungeon";
      else if (sb === "season") b.type = "season";
      else if (sb === "gt") b.name = "Grand Treasure Hunt";
      else if (sb === "mini") b.note = "Mini-game";
      else if (sb === "smap") {
        b.type = "region";
        b.note = "Seasonal map";
      } else if (sb === "relic") b.name = "New Relics";
      else if (sb === "myth") b.name = "Mythic Fantomon";
      S.plan.push(b);
    },
    del: function (r) {
      S.plan = S.plan.filter(function (x) {
        return x !== r;
      });
      return null;
    },
  };
}
function specJobs() {
  var rows = S.jobs.slice().sort(function (a, b) {
    return (a.day || 1e9) - (b.day || 1e9);
  });
  return {
    rows: rows,
    cols: [
      { f: "name", l: "Nama", t: "t", w: 190 },
      { f: "day", l: "Day", t: "n", w: 54 },
      { f: "lv", l: "Lv", t: "n", w: 46 },
      { f: "req", l: "Syarat", t: "t", w: 230 },
    ],
    get: function (r, f) {
      return f === "name" || f === "req" ? r[f] || "" : tbN(r[f]);
    },
    set: function (r, f, v) {
      if (f === "name") {
        if (!v.trim()) return "Nama tidak boleh kosong.";
        r.name = v.trim();
      } else if (f === "req") r.req = v.trim();
      else r[f] = Math.floor(+v) || 0;
      return null;
    },
    add: function () {
      S.jobs.push({ id: uid(), name: "New job change", day: 0, lv: 0, req: "" });
    },
    del: function (r) {
      S.jobs = S.jobs.filter(function (x) {
        return x !== r;
      });
      return null;
    },
  };
}
function specTips() {
  S.tips = S.tips || {};
  var rows = Object.keys(S.tips)
    .map(Number)
    .sort(function (a, b) {
      return a - b;
    })
    .map(function (d) {
      return { day: d, text: S.tips[d] };
    });
  return {
    rows: rows,
    cols: [
      { f: "day", l: "Day", t: "n", w: 54 },
      { f: "text", l: "Teks tips", t: "t", w: 420 },
    ],
    get: function (r, f) {
      return r[f];
    },
    set: function (r, f, v) {
      if (f === "day") {
        var n = Math.floor(+v);
        if (!n || n < 1) return "Day harus 1 atau lebih.";
        if (n !== r.day && S.tips[n] != null) return "Tips untuk Day itu sudah ada.";
        var t = S.tips[r.day];
        delete S.tips[r.day];
        S.tips[n] = t;
      } else S.tips[r.day] = v;
      return null;
    },
    add: function () {
      var m = 0;
      Object.keys(S.tips).forEach(function (k) {
        m = Math.max(m, +k);
      });
      S.tips[m + 1] = "";
    },
    del: function (r) {
      delete S.tips[r.day];
      return null;
    },
  };
}
function specCodes() {
  var rows = S.codes || [],
    cols = [
      { f: "code", l: "Kode", t: "t", w: 130 },
      { f: "reward", l: "Hadiah", t: "t", w: 130 },
      { f: "exp", l: "Berlaku sampai", t: "d", w: 130 },
      { f: "forced", l: "Kedaluwarsa", t: "c", w: 30 },
      { f: "st", l: "Status", t: "r", w: 60 },
    ];
  S.accounts.forEach(function (a) {
    cols.push({ f: "red:" + a.id, l: a.name, raw: 1, t: "c", w: 30 });
  });
  return {
    rows: rows,
    cols: cols,
    get: function (r, f) {
      if (f === "forced") return !!r.forced;
      if (f === "st") return codeExpired(r) ? TX("Kedaluwarsa") : TX("Aktif");
      if (f.indexOf("red:") === 0) return !!(r.red && r.red[f.slice(4)]);
      return r[f] || "";
    },
    set: function (r, f, v) {
      if (f === "code") {
        v = v.trim();
        if (!v) return "Kode tidak boleh kosong.";
        if (
          S.codes.some(function (c) {
            return c !== r && c.code.toLowerCase() === v.toLowerCase();
          })
        )
          return "Kode itu sudah ada.";
        r.code = v;
      } else if (f === "reward") r.reward = v.trim();
      else if (f === "exp") {
        if (v && !validDate(v)) return "Tanggal tidak valid.";
        r.exp = v;
      } else if (f === "forced") r.forced = !!v;
      else if (f.indexOf("red:") === 0) {
        r.red = r.red || {};
        if (v) r.red[f.slice(4)] = 1;
        else delete r.red[f.slice(4)];
      }
      return null;
    },
    add: function () {
      var n = S.codes.length + 1;
      while (addCodeObj("NEWCODE" + n, "", "") < 1) n++;
    },
    del: function (r) {
      S.codes = S.codes.filter(function (x) {
        return x !== r;
      });
      return null;
    },
  };
}
function specAcc() {
  var po = [["", "-"]].concat(
    Object.keys(CLS).map(function (k) {
      return [k, CLS[k].n];
    }),
  );
  return {
    rows: S.accounts,
    cols: [
      { f: "name", l: "Nama", t: "t", w: 130 },
      { f: "server", l: "Server", t: "t", w: 80 },
      { f: "created", l: "Day 1", t: "d", w: 130 },
      { f: "start", l: "Mulai", t: "d", w: 130 },
      { f: "path", l: "Path", t: "s", o: po, w: 130 },
      { f: "stage", l: "Tahap", t: "n", w: 46 },
      { f: "job", l: "Job", t: "r", w: 150 },
    ],
    get: function (r, f) {
      return f === "stage" ? r.stage || "" : r[f] || "";
    },
    set: function (r, f, v) {
      if (f === "name") {
        if (!v.trim()) return "Nama tidak boleh kosong.";
        r.name = v.trim();
      } else if (f === "server") r.server = v.trim();
      else if (f === "created" || f === "start") {
        if (!validDate(v)) return "Tanggal tidak valid.";
        r[f] = v;
      } else if (f === "path") {
        r.path = v;
        if (CLS[v]) {
          r.sv = 2;
          r.stage = r.stage || 1;
          r.job = jobName(CLS[v], r.stage);
        }
      } else if (f === "stage") {
        r.stage = Math.max(1, Math.min(7, Math.floor(+v) || 1));
        if (CLS[r.path]) {
          r.sv = 2;
          r.job = jobName(CLS[r.path], r.stage);
        }
      }
      return null;
    },
    add: function () {
      S.accounts.push({ id: "a" + uid(), name: AccN(S.accounts.length + 1), server: "", created: gd(), start: gd() });
    },
    del: function (r) {
      if (S.accounts.length < 2) return "Minimal harus ada satu akun.";
      delAccount(r.id);
      return null;
    },
  };
}
function specProg() {
  var rows = [];
  S.accounts.forEach(function (a) {
    Object.keys(S.log[a.id] || {})
      .map(Number)
      .sort(function (x, y) {
        return x - y;
      })
      .forEach(function (d) {
        rows.push({ acc: a.id, day: d });
      });
  });
  return {
    rows: rows,
    cols: [
      { f: "acc", l: "Nama akun", t: "s", o: accOpts(), w: 110 },
      { f: "day", l: "Day", t: "n", w: 54 },
      { f: "cp", l: "CP", t: "t", w: 80 },
      { f: "lv", l: "Lv", t: "n", w: 50 },
      { f: "dw", l: "Dawnium", t: "t", w: 80 },
      { f: "note", l: "Catatan", t: "t", w: 260 },
    ],
    get: function (r, f) {
      if (f === "acc" || f === "day") return r[f];
      var e = (S.log[r.acc] || {})[r.day] || {},
        v = e[f];
      if (f === "cp" || f === "dw") return v == null || v === "" ? "" : fmtIn(v);
      return v == null ? "" : v;
    },
    set: function (r, f, v) {
      if (f === "acc" || f === "day") {
        var na = f === "acc" ? v : r.acc,
          nd = f === "day" ? Math.floor(+v) : r.day;
        if (
          !S.accounts.some(function (x) {
            return x.id === na;
          })
        )
          return "Akun tidak ditemukan.";
        if (!nd || nd < 1) return "Day harus 1 atau lebih.";
        if (na === r.acc && nd === r.day) return null;
        if ((S.log[na] || {})[nd]) return "Data untuk Day itu sudah ada.";
        S.log[na] = S.log[na] || {};
        S.log[na][nd] = S.log[r.acc][r.day];
        delete S.log[r.acc][r.day];
        return null;
      }
      var e = S.log[r.acc] && S.log[r.acc][r.day];
      if (!e) return null;
      if (f === "cp" || f === "dw") {
        var n = pn(v);
        if (typeof n === "number" && isNaN(n)) return "Isi angka yang valid, misalnya 36K atau 1.8B.";
        if (n == null) delete e[f];
        else e[f] = n;
      } else if (f === "lv") {
        var l = Math.floor(+v);
        if (!v.trim()) delete e.lv;
        else if (!l || l < 0) return "Isi level yang valid.";
        else e.lv = l;
      } else {
        if (v.trim()) e.note = v;
        else delete e.note;
      }
      return null;
    },
    add: function () {
      var a = acc().id,
        d = Math.max(1, tdOf()),
        l = S.log[a] || {};
      while (l[d]) d++;
      setL(a, d, "note", "");
    },
    del: function (r) {
      delete S.log[r.acc][r.day];
      return null;
    },
  };
}
function specCur() {
  var rows = [];
  S.accounts.forEach(function (a) {
    Object.keys((S.cval || {})[a.id] || {}).forEach(function (g) {
      rows.push({ acc: a.id, region: g });
    });
  });
  return {
    rows: rows,
    cols: [
      { f: "acc", l: "Nama akun", t: "s", o: accOpts(), w: 110 },
      { f: "region", l: "Region", t: "t", w: 150 },
      { f: "val", l: "Nilai", t: "t", w: 100 },
    ],
    get: function (r, f) {
      return f === "val" ? fmtIn(S.cval[r.acc][r.region]) : r[f];
    },
    set: function (r, f, v) {
      if (f === "val") {
        var n = pn(v);
        if (n == null) return "Nilai tidak boleh kosong. Hapus baris untuk menghapus.";
        if (isNaN(n)) return "Isi angka yang valid, misalnya 36K atau 1.8B.";
        S.cval[r.acc][r.region] = n;
        return null;
      }
      var na = f === "acc" ? v : r.acc,
        ng = f === "region" ? v.trim() : r.region;
      if (!ng) return "Nama tidak boleh kosong.";
      if (na === r.acc && ng === r.region) return null;
      if ((S.cval[na] || {})[ng] != null) return "Data untuk region itu sudah ada.";
      S.cval[na] = S.cval[na] || {};
      S.cval[na][ng] = S.cval[r.acc][r.region];
      delete S.cval[r.acc][r.region];
      return null;
    },
    add: function () {
      S.cval = S.cval || {};
      var a = acc().id;
      S.cval[a] = S.cval[a] || {};
      var g =
          regionFor(acc()).filter(function (x) {
            return S.cval[a][x] == null;
          })[0] || "New region",
        n = 1,
        g0 = g;
      while (S.cval[a][g] != null) g = g0 + " " + ++n;
      S.cval[a][g] = 0;
    },
    del: function (r) {
      delete S.cval[r.acc][r.region];
      return null;
    },
  };
}
function specTodo() {
  return {
    rows: S.todo || [],
    cols: [
      { f: "acc", l: "Nama akun", t: "s", o: accOpts(), w: 110 },
      { f: "text", l: "Teks", t: "t", w: 230 },
      { f: "region", l: "Region", t: "t", w: 120 },
      {
        f: "tool",
        l: "Tool",
        t: "s",
        o: [["", "-"]].concat(
          TOOLS.map(function (x) {
            return [x, x];
          }),
        ),
        w: 80,
      },
      { f: "done", l: "Selesai", t: "c", w: 30 },
    ],
    get: function (r, f) {
      return f === "done" ? !!r.done : r[f] || "";
    },
    set: function (r, f, v) {
      if (f === "text") {
        if (!v.trim()) return "Nama tidak boleh kosong.";
        r.text = v.trim();
      } else if (f === "done") r.done = !!v;
      else if (f === "region") r.region = v.trim();
      else r[f] = v;
      return null;
    },
    add: function () {
      S.todo = S.todo || [];
      S.todo.push({ id: uid(), acc: acc().id, text: "New to-do", done: false, region: "", tool: "" });
    },
    del: function (r) {
      S.todo = (S.todo || []).filter(function (x) {
        return x !== r;
      });
      return null;
    },
  };
}
function tbSpec() {
  var k = BKCAT;
  if (k === "codes") return specCodes();
  if (k === "sch_job") return specJobs();
  if (k === "sch_tips") return specTips();
  if (k === "accounts") return { acc: specAcc, progress: specProg, currency: specCur, todo: specTodo }[BKACC]();
  if (k.indexOf("sch_") === 0) return specPlan(k.slice(4));
  return null;
}
function tbHtml(sp) {
  var h =
    '<div class="tbw" id="tbw"><table class="bt"><thead><tr>' +
    sp.cols
      .map(function (c) {
        return "<th>" + (c.raw ? esc(c.l) : TX(c.l)) + "</th>";
      })
      .join("") +
    "<th></th></tr></thead><tbody>";
  sp.rows.forEach(function (r, i) {
    h +=
      "<tr>" +
      sp.cols
        .map(function (c) {
          var v = sp.get(r, c.f),
            a = ' data-tc="' + c.f + '" data-i="' + i + '"';
          if (c.t === "r") return '<td class="mu">' + esc(v) + "</td>";
          if (c.t === "c")
            return '<td style="text-align:center"><input type="checkbox"' + a + (v ? " checked" : "") + "></td>";
          if (c.t === "s")
            return (
              "<td><select" +
              a +
              ">" +
              c.o
                .map(function (o) {
                  return (
                    '<option value="' +
                    esc(o[0]) +
                    '"' +
                    (String(v) === String(o[0]) ? " selected" : "") +
                    ">" +
                    esc(o[1]) +
                    "</option>"
                  );
                })
                .join("") +
              "</select></td>"
            );
          return (
            "<td><input" +
            a +
            (c.t === "d" ? ' type="date"' : c.t === "n" ? ' inputmode="numeric"' : "") +
            ' value="' +
            esc(v) +
            '" style="width:' +
            (c.w || 80) +
            'px"></td>'
          );
        })
        .join("") +
      '<td><button class="ib" data-a="tbdel" data-i="' +
      i +
      '" title="' +
      TX("Hapus") +
      '" aria-label="' +
      TX("Hapus") +
      '">\ud83d\uddd1</button></td></tr>';
  });
  if (!sp.rows.length)
    h += '<tr><td colspan="' + (sp.cols.length + 1) + '" class="empty">' + TX("Belum ada data.") + "</td></tr>";
  return (
    h +
    '</tbody></table></div><div class="form"><button class="btn o" data-a="tbadd">' +
    TX("+ Tambah baris") +
    "</button></div>"
  );
}
function sumRows(full) {
  var r = [];
  if (full) {
    r.push([TX("Jadwal"), S.plan.length]);
    r.push([TX("Job change"), S.jobs.length]);
    r.push([TX("Tips harian"), Object.keys(S.tips || {}).length]);
    r.push([TX("Akun"), S.accounts.length]);
    var p = 0,
      c = 0;
    Object.keys(S.log || {}).forEach(function (a) {
      p += Object.keys(S.log[a]).length;
    });
    Object.keys(S.cval || {}).forEach(function (a) {
      c += Object.keys(S.cval[a]).length;
    });
    r.push([TX("Progres harian"), p]);
    r.push(["Currency region", c]);
    var z = 0;
    Object.keys(S.zoneOpened || {}).forEach(function (a) {
      z += Object.keys(S.zoneOpened[a] || {}).filter(function (id) {
        return !!S.zoneOpened[a][id];
      }).length;
    });
    r.push([TX("Area dibuka"), z]);
    r.push([TX("To-do"), (S.todo || []).length]);
    r.push([TX("Gift Code"), (S.codes || []).length]);
  } else
    Object.keys(CATN)
      .filter(function (k) {
        return k.indexOf("sch_") === 0;
      })
      .forEach(function (k) {
        r.push([TX(CATN[k]), catCount(k)]);
      });
  return r;
}
function accountBackupRows(id) {
  var zones = (S.zoneOpened || {})[id] || {};
  return [
    [TX("Akun"), 1],
    [TX("Progres harian"), Object.keys((S.log || {})[id] || {}).length],
    ["Currency region", Object.keys((S.cval || {})[id] || {}).length],
    [TX("Area dibuka"), Object.keys(zones).filter(function (zoneId) {
      return !!zones[zoneId];
    }).length],
    [TX("To-do"), (S.todo || []).filter(function (t) {
      return t.acc === id;
    }).length],
  ];
}
function sumTable(rows) {
  return (
    '<div class="tbw"><table class="bt"><thead><tr><th>' +
    TX("Data") +
    "</th><th>" +
    TX("Jumlah") +
    "</th></tr></thead><tbody>" +
    rows
      .map(function (x) {
        return "<tr><td>" + esc(x[0]) + "</td><td>" + x[1] + "</td></tr>";
      })
      .join("") +
    "</tbody></table></div>"
  );
}
function tbEdit(t) {
  var sp = tbSpec();
  if (!sp) return;
  var r = sp.rows[+t.dataset.i];
  if (!r) return;
  var v = t.type === "checkbox" ? t.checked : t.value,
    snap = JSON.stringify(S),
    w = document.getElementById("tbw"),
    sc = w ? [w.scrollTop, w.scrollLeft] : null,
    err = sp.set(r, t.dataset.tc, v);
  TBSC = sc;
  if (err) {
    toast(TX(err), 1);
    render();
    return;
  }
  UNDOS = snap;
  save();
  render();
  toast(TX("Tabel diperbarui"), 0, true);
}
function bkRemindHtml() {
  if (!S.bk)
    return (
      '<p class="mu" style="color:var(--wa)">' +
      TX("Anda belum pernah membuat backup. Semua data hanya tersimpan di browser ini.") +
      "</p>"
    );
  var n = diff(S.bk, gd());
  if (n >= 7)
    return (
      '<p class="mu" style="color:var(--wa)">' +
      TX("Backup terakhir: ") +
      S.bk +
      " (" +
      Dn(n) +
      TX(" lalu). Buat backup lagi agar data aman.") +
      "</p>"
    );
  return '<p class="mu">' + TX("Backup terakhir: ") + S.bk + "</p>";
}
function vSet() {
  var full = sumTable(sumRows(true)),
    sp = tbSpec(),
    acs = "",
    selectedAccount = null;
  if (BKCAT === "account") {
    selectedAccount = bkAccount();
    BKACCOUNT = selectedAccount.id;
    acs =
      '<label class="fl"><span>' +
      TX("Pilih akun") +
      '</span><select id="bkAccount">' +
      S.accounts
        .map(function (a) {
          return (
            '<option value="' +
            esc(a.id) +
            '"' +
            (a.id === selectedAccount.id ? " selected" : "") +
            ">" +
            esc(a.name) +
            "</option>"
          );
        })
        .join("") +
      "</select></label>";
  }
  if (BKCAT === "accounts")
    acs =
      '<div class="tabs">' +
      [
        ["acc", "Akun"],
        ["progress", "Progres harian"],
        ["currency", "Currency region"],
        ["todo", "To-do"],
      ]
        .map(function (x) {
          return (
            '<button data-a="bkacc" data-k="' +
            x[0] +
            '" class="' +
            (BKACC === x[0] ? "on" : "") +
            '">' +
            TX(x[1]) +
            "</button>"
          );
        })
        .join("") +
      "</div>";
  return (
    "<h2>" +
    TX("Tampilan") +
    '</h2><label class="row"><input type="checkbox" data-stam="1"' +
    (S.stamOff ? "" : " checked") +
    ' style="width:20px;height:20px"><span class="t">' +
    TX("Tampilkan strategi stamina GTH di kartu hari") +
    "</span></label>" +
    "<h2>" +
    TX("Backup keseluruhan") +
    '</h2><p class="mu">' +
    TX(
      "Data tersimpan di browser ini. Simpan sebagai teks atau file untuk backup, atau muat dari teks atau file untuk memulihkan.",
    ) +
    "</p>" +
    bkRemindHtml() +
    full +
    '<div class="form"><button class="btn" data-a="opensave" data-k="full">' +
    TX("Simpan data sebagai teks") +
    '</button><button class="btn o" data-a="openload">' +
    TX("Muat data dari teks") +
    "</button></div>" +
    '<details><summary class="mu">' +
    TX("Data mentah (JSON)") +
    '</summary><textarea id="bk" style="min-height:120px">' +
    esc(JSON.stringify(backupObj())) +
    '</textarea><div class="form"><button class="btn" data-a="imp">' +
    TX("Muat dari teks") +
    '</button><button class="btn o" data-a="bkcopy">' +
    TX("Salin backup") +
    "</button></div></details>" +
    "<h2>" +
    TX("Backup per kategori") +
    '</h2><p class="mu">' +
    TX(
      "Backup atau pulihkan satu kategori saja. Memuat akan mengganti data kategori itu saja, data lain tidak berubah.",
    ) +
    "</p>" +
    '<label class="fl"><span>' +
    TX("Kategori") +
    '</span><select id="bkc">' +
    catOptions() +
    "</select></label>" +
    acs +
    '<p class="mu" style="margin:4px 0">' +
    catHint(BKCAT) +
    "</p>" +
    (sp
      ? '<p class="mu" style="margin:4px 0">' +
        TX("Tabel di bawah bisa diedit langsung. Perubahan tersimpan otomatis dan bisa diurungkan.") +
        "</p>" +
        tbHtml(sp)
      : BKCAT === "account"
        ? sumTable(accountBackupRows(selectedAccount.id))
        : '<p class="mu" style="margin:4px 0">' +
          TX("Pilih sub-kategori jadwal untuk mengedit tabelnya.") +
          "</p>" +
          sumTable(sumRows(false))) +
    '<div class="form"><button class="btn" data-a="opensave" data-k="cat">' +
    TX("Simpan data sebagai teks") +
    '</button><button class="btn o" data-a="openload">' +
    TX("Muat data dari teks") +
    "</button></div>" +
    '<details><summary class="mu">' +
    TX("Data mentah (JSON)") +
    '</summary><textarea id="bkc2" style="min-height:110px">' +
    esc(JSON.stringify(catData(BKCAT))) +
    '</textarea><div class="form"><button class="btn" data-a="impc">' +
    TX("Muat kategori") +
    '</button><button class="btn o" data-a="bkcat">' +
    TX("Salin backup") +
    "</button></div></details>"
  );
}
/* --- dialogs --- */
function ctLabel(ct) {
  return ct ? (ct.indexOf("sch_") === 0 ? TX("Jadwal") + " \u00b7 " : "") + TX(CATN[ct]) : TX("Backup keseluruhan");
}
function savePayload() {
  return DLG && DLG.scope === "full" ? backupObj() : catData(BKCAT);
}
function saveName(ext) {
  var name = DLG && DLG.scope === "full" ? "full" : BKCAT.replace("_", "-");
  if (BKCAT === "account" && !(DLG && DLG.scope === "full")) {
    var accountName = bkAccount().name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (accountName) name += "-" + accountName;
  }
  return "sxs-" + name + "-" + gd() + ext;
}
function tsvText() {
  var cell = function (v) {
      return String(v == null ? "" : v === true ? "TRUE" : v === false ? "FALSE" : v).replace(/[\t\r\n]+/g, " ");
    },
    sp = DLG && DLG.scope === "full" ? null : tbSpec();
  if (!sp) {
    var r =
      DLG && DLG.scope === "full"
        ? sumRows(true)
        : BKCAT === "account"
          ? accountBackupRows(bkAccount().id)
          : sumRows(false);
    return (
      [TX("Data"), TX("Jumlah")].join("\t") +
      "\n" +
      r
        .map(function (x) {
          return x.map(cell).join("\t");
        })
        .join("\n")
    );
  }
  return (
    sp.cols
      .map(function (c) {
        return cell(c.raw ? c.l : TX(c.l));
      })
      .join("\t") +
    "\n" +
    sp.rows
      .map(function (r) {
        return sp.cols
          .map(function (c) {
            return cell(sp.get(r, c.f));
          })
          .join("\t");
      })
      .join("\n")
  );
}
function dlFile(ext) {
  try {
    var bl = new Blob([JSON.stringify(savePayload(), null, 2)], {
        type: ext === ".json" ? "application/json" : "text/plain",
      }),
      ur = URL.createObjectURL(bl),
      an = document.createElement("a");
    an.href = ur;
    an.download = saveName(ext);
    document.body.appendChild(an);
    an.click();
    an.remove();
    setTimeout(function () {
      URL.revokeObjectURL(ur);
    }, 1000);
    toast(TX("Mengunduh file…"));
  } catch (e) {
    toast(TX("Gagal mengunduh. Pakai Salin sebagai teks."), 1);
  }
}
function markBackup() {
  S.bk = gd();
  save();
}
function copyText(txt) {
  copyWithToast(txt, TX("Disalin ke clipboard"), null, function () {
    if (DLG) {
      DLG.fb = txt;
      dlgOpen();
    }
    toast(TX("Pilih semua lalu salin manual"), 1);
  });
}
function dsets(X) {
  var m = {};
  function add(name, list, kf, lf) {
    var o = {};
    list.forEach(function (it) {
      var k = kf(it);
      while (o[k] !== undefined) k += "~";
      o[k] = { l: lf(it), j: JSON.stringify(it) };
    });
    m[name] = o;
  }
  function nm(a) {
    var x = findById(X.accounts, a);
    return x ? x.name : a;
  }
  add(
    "Jadwal",
    X.plan || [],
    function (p) {
      return p.day + "|" + p.name;
    },
    function (p) {
      return "Day " + p.day + " " + p.name;
    },
  );
  add(
    "Job change",
    X.jobs || [],
    function (j) {
      return j.name;
    },
    function (j) {
      return j.name;
    },
  );
  add(
    "Tips harian",
    Object.keys(X.tips || {}).map(function (d) {
      return { day: d, text: X.tips[d] };
    }),
    function (t) {
      return t.day;
    },
    function (t) {
      return "Day " + t.day;
    },
  );
  add(
    "Akun",
    X.accounts || [],
    function (a) {
      return a.id;
    },
    function (a) {
      return a.name;
    },
  );
  var pr = [],
    cu = [];
  Object.keys(X.log || {}).forEach(function (a) {
    Object.keys(X.log[a] || {}).forEach(function (d) {
      pr.push({ a: a, d: d, v: X.log[a][d] });
    });
  });
  Object.keys(X.cval || {}).forEach(function (a) {
    Object.keys(X.cval[a] || {}).forEach(function (g) {
      cu.push({ a: a, g: g, v: X.cval[a][g] });
    });
  });
  add(
    "Progres harian",
    pr,
    function (x) {
      return x.a + "|" + x.d;
    },
    function (x) {
      return nm(x.a) + " Day " + x.d;
    },
  );
  add(
    "Currency region",
    cu,
    function (x) {
      return x.a + "|" + x.g;
    },
    function (x) {
      return nm(x.a) + " " + x.g;
    },
  );
  var zones = [];
  Object.keys(X.zoneOpened || {}).forEach(function (a) {
    Object.keys(X.zoneOpened[a] || {}).forEach(function (z) {
      if (X.zoneOpened[a][z]) zones.push({ a: a, z: z });
    });
  });
  add(
    "Area dibuka",
    zones,
    function (x) {
      return x.a + "|" + x.z;
    },
    function (x) {
      return nm(x.a) + " " + x.z;
    },
  );
  add(
    "To-do",
    X.todo || [],
    function (t) {
      return t.id;
    },
    function (t) {
      return t.text;
    },
  );
  add(
    "Gift Code",
    X.codes || [],
    function (c) {
      return String(c.code).toLowerCase();
    },
    function (c) {
      return c.code;
    },
  );
  return m;
}
function ldDiff(a, b) {
  var rows = [];
  Object.keys(a).forEach(function (n) {
    var A = a[n],
      B = b[n] || {},
      ad = [],
      rm = [],
      ch = [];
    Object.keys(B).forEach(function (k) {
      if (A[k] === undefined) ad.push(B[k].l);
      else if (A[k].j !== B[k].j) ch.push(B[k].l);
    });
    Object.keys(A).forEach(function (k) {
      if (B[k] === undefined) rm.push(A[k].l);
    });
    if (ad.length || rm.length || ch.length)
      rows.push({ n: n, a: Object.keys(A).length, b: Object.keys(B).length, ad: ad, rm: rm, ch: ch });
  });
  return rows;
}
function ldPreview() {
  LD.err = "";
  LD.sum = null;
  var o;
  try {
    o = JSON.parse(
      String(LD.txt)
        .replace(/^\uFEFF/, "")
        .trim(),
    );
  } catch (e) {
    LD.err = "Teks bukan JSON yang valid.";
    LD.stage = 1;
    dlgOpen();
    return;
  }
  var cur = S,
    before = dsets(cur),
    aft = null,
    ct = null,
    bad = false;
  S = JSON.parse(JSON.stringify(cur));
  try {
    ct = importAny(JSON.parse(JSON.stringify(o)));
    aft = dsets(S);
  } catch (e) {
    bad = true;
  } finally {
    S = cur;
  }
  if (bad) {
    LD.err = "Format data tidak dikenali atau tidak lengkap.";
    LD.stage = 1;
  } else {
    LD.sum = ldDiff(before, aft);
    LD.ct = ct;
    LD.stage = 2;
  }
  dlgOpen();
}
function lst(a) {
  return a.slice(0, 8).map(esc).join(", ") + (a.length > 8 ? " \u2026 +" + (a.length - 8) : "");
}
function dlgHtml() {
  if (!DLG) return "";
  if (DLG.kind === "progday") {
    var day = DLG.day,
      a = acc(),
      l = L(a.id, day),
      get = function (f) {
        if (l[f] != null && l[f] !== "") return l[f];
        return eff(a.id, day, f);
      },
      cp = get("cp"),
      lv = get("lv"),
      dw = get("dw");
    return '<div class="dlgc prog-day-sheet"><h2>' + TX("Isi data hari ini") + " · Day " + day + '</h2>' +
      '<div class="in3"><label>CP<input id="e_cp" value="' + (cp == null ? "" : esc(fmtIn(cp))) + '"></label><label>Level<input id="e_lv" type="number" value="' + (lv == null ? "" : esc(lv)) + '"></label><label>Dawnium<input id="e_dw" value="' + (dw == null ? "" : esc(fmtIn(dw))) + '"></label></div>' +
      '<label class="fl">' + TX("Catatan") + '<textarea id="e_note">' + esc(l.note || "") + "</textarea></label>" +
      '<div class="form"><button class="btn" data-a="saveProgDay" data-d="' + day + '">' + TX("Simpan") + '</button><button class="btn o" data-a="dlgx">' + TX("Batal") + "</button></div></div>";
  }
  if (DLG.kind === "calendar") {
    var date = DLG.date,
      a = acc(),
      sd = diff(a.created, date) + 1,
      l = sd >= 1 ? L(a.id, sd) : {},
      items = sd >= 1 ? calCategoryItems(a, sd) : [];
    var detail = items.map(function (x) {
      var p = (S.plan || []).filter(function (q) {
        return q.name === x.n;
      })[0],
        reward = p && p.reward ? esc(p.reward) : "";
      return '<div class="cal-detail-item"><span class="cal-label cal-' + x.t + '">' + TX(x.t === "job" ? "Job change" : x.t[0].toUpperCase()+x.t.slice(1)) + "</span><b>" + esc(x.n) + "</b>" +
        (p && p.note ? '<small>' + esc(p.note) + "</small>" : "") + (reward ? '<small>' + TX("Reward") + ": " + reward + "</small>" : "") + "</div>";
    }).join("");
    return '<div class="dlgc cal-sheet"><h2>' + esc(fdate(date,1)) + (sd>=1?" · Day "+sd:"") + '</h2>' +
      (detail || '<p class="mu">' + TX("Tidak ada acara pada tanggal ini.") + "</p>") +
      '<details class="cal-notes"><summary>' + TX("Catatan hari ini") + '</summary><div class="cal-note-fields"><label>CP<input id="cal_cp" value="' + (l.cp == null ? "" : esc(fmtIn(l.cp))) + '"></label><label>Level<input id="cal_lv" type="number" value="' + (l.lv == null ? "" : esc(l.lv)) + '"></label><label>Dawnium<input id="cal_dw" value="' + (l.dw == null ? "" : esc(fmtIn(l.dw))) + '"></label><label>' + TX("Catatan") + '<textarea id="cal_note">' + esc(l.note || "") + "</textarea></label></div></details>" +
      '<div class="form"><button class="btn" data-a="calsave" data-day="' + sd + '">' + TX("Simpan") + '</button><button class="btn o" data-a="dlgx">' + TX("Tutup") + "</button></div></div>";
  }
  if (DLG.kind === "confirm")
    return (
      '<div class="dlgc"><h2>' +
      TX("Konfirmasi tindakan") +
      '</h2><p class="mu">' +
      esc(DLG.message) +
      '</p><div class="form"><button class="btn" data-a="confirmAction">' +
      TX("Ya, lanjutkan") +
      '</button><button class="btn o" data-a="cancelConfirm">' +
      TX("Batal") +
      "</button></div></div>"
    );
  if (DLG.kind === "save") {
    var full = DLG.scope === "full";
    return (
      '<div class="dlgc"><h2>' +
      TX("Simpan data sebagai teks") +
      '</h2><p class="mu">' +
      TX("Data:") +
      " <b>" +
      esc(full ? TX("Backup keseluruhan") : ctLabel(BKCAT)) +
      "</b></p>" +
      (DLG.fb
        ? '<p class="mu">' +
          TX("Pilih semua lalu salin manual") +
          '</p><textarea id="fbt" readonly>' +
          esc(DLG.fb) +
          "</textarea>"
        : '<div class="opt"><button class="btn" data-a="sv_json">' +
          TX("Simpan sebagai JSON") +
          '</button> <span class="tag live">' +
          TX("Disarankan") +
          '</span><div class="mu">' +
          TX("File .json berisi data lengkap dan bisa dimuat kembali dengan akurat.") +
          "</div></div>" +
          '<div class="opt"><button class="btn o" data-a="sv_txt">' +
          TX("Simpan sebagai TXT") +
          '</button><div class="mu">' +
          TX("File .txt berisi data yang sama (format JSON), mudah dibuka di editor teks.") +
          "</div></div>" +
          '<div class="opt"><button class="btn o" data-a="sv_copy">' +
          TX("Salin sebagai teks") +
          '</button><div class="mu">' +
          TX("Salin ke clipboard untuk ditempel di catatan, chat, atau kotak muat.") +
          "</div></div>" +
          '<div class="opt"><button class="btn o" data-a="sv_tsv">' +
          TX("Salin sebagai tabel (TSV)") +
          '</button><div class="mu">' +
          TX("Untuk ditempel ke spreadsheet. Hanya untuk dibaca, tidak bisa dimuat kembali.") +
          "</div></div>" +
          '<p class="mu">' +
          TX("Jika unduhan tidak berjalan di halaman ini, pakai Salin sebagai teks.") +
          "</p>") +
      '<div class="form"><button class="btn o" data-a="dlgx">' +
      TX("Tutup") +
      "</button></div></div>"
    );
  }
  if (LD.stage === 2) {
    var sm = LD.sum || [];
    return (
      '<div class="dlgc"><h2>' +
      TX("Ringkasan perubahan") +
      '</h2><p class="mu">' +
      TX("Yang akan dimuat:") +
      " <b>" +
      esc(ctLabel(LD.ct)) +
      "</b></p>" +
      (sm.length
        ? '<div class="tbw"><table class="bt"><thead><tr><th>' +
          TX("Data") +
          "</th><th>" +
          TX("Sekarang") +
          "</th><th>" +
          TX("Sesudah") +
          "</th><th>" +
          TX("Ditambah") +
          "</th><th>" +
          TX("Dihapus") +
          "</th><th>" +
          TX("Diubah") +
          "</th></tr></thead><tbody>" +
          sm
            .map(function (r) {
              return (
                "<tr><td>" +
                TX(r.n) +
                "</td><td>" +
                r.a +
                "</td><td>" +
                r.b +
                "</td><td>" +
                r.ad.length +
                "</td><td>" +
                r.rm.length +
                "</td><td>" +
                r.ch.length +
                "</td></tr>"
              );
            })
            .join("") +
          "</tbody></table></div>" +
          sm
            .map(function (r) {
              return (
                '<div class="mu" style="margin:6px 0"><b>' +
                TX(r.n) +
                "</b>" +
                (r.ad.length ? "<div>+ " + lst(r.ad) + "</div>" : "") +
                (r.rm.length ? "<div>\u2212 " + lst(r.rm) + "</div>" : "") +
                (r.ch.length ? "<div>~ " + lst(r.ch) + "</div>" : "") +
                "</div>"
              );
            })
            .join("")
        : '<div class="empty">' + TX("Tidak ada perubahan pada data saat ini.") + "</div>") +
      '<p class="mu">' +
      TX("Setelah dimuat, Anda masih bisa membatalkannya dengan tombol Undo.") +
      "</p>" +
      '<div class="form"><button class="btn o" data-a="ldback">' +
      TX("Kembali") +
      '</button><button class="btn" data-a="ldgo">' +
      TX("Muat data") +
      '</button><button class="btn o" data-a="dlgx">' +
      TX("Batal") +
      "</button></div></div>"
    );
  }
  return (
    '<div class="dlgc"><h2>' +
    TX("Muat data dari teks") +
    '</h2><p class="mu">' +
    TX("Tempel data backup di sini, atau unggah file (.json / .txt).") +
    "</p>" +
    '<textarea id="ld_txt" placeholder="' +
    TX("Tempel teks backup di sini") +
    '">' +
    esc(LD.txt) +
    "</textarea>" +
    '<label class="fl"><span>' +
    TX("Atau unggah file backup") +
    '</span><input type="file" id="ld_file" accept=".json,.txt,application/json,text/plain"></label>' +
    (LD.err ? '<p style="color:var(--rd)">' + TX(LD.err) + "</p>" : "") +
    '<div class="form"><button class="btn" data-a="ldprev">' +
    TX("Pratinjau") +
    '</button><button class="btn o" data-a="dlgx">' +
    TX("Batal") +
    "</button></div></div>"
  );
}
var DLGFOC = null;
function dlgOpen() {
  var d = document.getElementById("dlg");
  if (!d) {
    DLGFOC = document.activeElement;
    d = document.createElement("div");
    d.id = "dlg";
    d.className = "dlgb";
    document.body.appendChild(d);
  }
  d.innerHTML = dlgHtml();
  var f = d.querySelector(".dlgc button, .dlgc textarea, .dlgc input");
  if (f && f.focus)
    try {
      f.focus();
    } catch (e) {}
}
function dlgClose() {
  var d = document.getElementById("dlg");
  if (d) d.remove();
  DLG = null;
  if (DLGFOC && DLGFOC.focus) {
    try {
      DLGFOC.focus();
    } catch (e) {}
  }
  DLGFOC = null;
}
document.addEventListener("keydown", function (ev) {
  var d = document.getElementById("dlg");
  if (!d) return;
  if (ev.key === "Escape") {
    dlgClose();
    return;
  }
  if (ev.key !== "Tab") return;
  var f = [].slice
    .call(d.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
    .filter(function (x) {
      return !x.disabled && x.offsetParent !== null;
    });
  if (!f.length) return;
  var first = f[0],
    last = f[f.length - 1];
  if (ev.shiftKey && document.activeElement === first) {
    ev.preventDefault();
    last.focus();
  } else if (!ev.shiftKey && document.activeElement === last) {
    ev.preventDefault();
    first.focus();
  }
});
document.addEventListener("click", function (ev) {
  if (ev.target && ev.target.id === "dlg") dlgClose();
});
var ELEMENT_GATE_TYPES = ["Wind Gate", "Water Gate", "Darkness Gate", "Light Gate", "Fire Gate"],
  ZF = "",
  ZT = "",
  ZO = "all",
  ZQ = "",
  ZLV = false,
  ZREG = false,
  TOOLS = ["Power", "Vine", "Key", "Drill", "Challenge Stele", "Power Gate", "Elemental Gate", "Sealed Pillar", "Rank Gate", "Trait Stele"],
  RES = { Vine: "Withering Potion", Key: "Gateway Key", Drill: "Magic Drill" };
function zoneFilterCtx(a) {
  return { lv: last(a.id, "lv"), openRegions: regionFor(a) };
}
function zoneMatchesFilters(z, opened, ctx) {
  var isOpen = !!opened[z.id],
    c = ctx || zoneFilterCtx(acc()),
    haystack = [z.name, z.region, z.type, z.level, z.unlock, z.reward].join(" ").toLowerCase();
  if (c.openRegions.indexOf(z.region) < 0) return false;
  if (ZLV && (c.lv == null || (z.level != null && z.level > c.lv))) return false;
  return (
    (!ZF || z.region === ZF) &&
    (!ZT || (ZT === "Element Gate" ? ELEMENT_GATE_TYPES.indexOf(z.type) >= 0 : z.type === ZT)) &&
    (ZO === "all" || (ZO === "opened" ? isOpen : !isOpen)) &&
    (!ZQ || haystack.indexOf(ZQ.toLowerCase()) >= 0)
  );
}
function zoneRewardSummary(zones, opened) {
  var totals = {},
    order = [];
  zones.forEach(function (z) {
    if (!opened[z.id]) return;
    var r = String(z.reward || "").trim();
    if (!r || r === "—" || r === "-") return;
    var m = /^\+(\d+(?:\.\d+)?)(%?)\s+(.+)$/.exec(r);
    if (m) {
      var key = "pct:" + m[2] + ":" + m[3];
      if (!totals[key]) {
        totals[key] = { label: m[3], unit: m[2], val: 0, isSum: true };
        order.push(key);
      }
      totals[key].val += +m[1];
      return;
    }
    var plainKey = "raw:" + r;
    if (!totals[plainKey]) {
      totals[plainKey] = { label: r, count: 0, isSum: false };
      order.push(plainKey);
    }
    totals[plainKey].count += 1;
  });
  return order.map(function (k) {
    var it = totals[k];
    if (it.isSum) {
      var v = Math.round(it.val * 100) / 100;
      return "+" + v + it.unit + " " + it.label;
    }
    return it.count > 1 ? it.label + " ×" + it.count : it.label;
  });
}
function latestRegion(a) {
  var td = diff(a.created, gd()) + 1,
    best = null,
    bd = -1;
  S.plan.forEach(function (p) {
    var n = null;
    if (p.type === "region" && catOf(p) === "region") n = p.name;
    else if (p.type === "season") {
      var m = /^Season \d+:\s*(.+)$/.exec(p.name);
      if (m) n = m[1];
    }
    if (n && p.day <= td && p.day >= bd) {
      best = n;
      bd = p.day;
    }
  });
  return best;
}
function opts(list, sel, ph) {
  return (
    '<option value="">' +
    ph +
    "</option>" +
    list
      .map(function (x) {
        return "<option" + (sel === x ? " selected" : "") + ">" + esc(x) + "</option>";
      })
      .join("")
  );
}
function vTodo() {
  var a = acc(),
    zones = ZONES || [],
    opened = (S.zoneOpened || {})[a.id] || {},
    ctx = zoneFilterCtx(a),
    regions = ctx.openRegions.slice(),
    types = [],
    seenTypes = {};
  zones.forEach(function (z) {
    if (regions.indexOf(z.region) < 0) return;
    var filterType = ELEMENT_GATE_TYPES.indexOf(z.type) >= 0 ? "Element Gate" : z.type;
    if (!seenTypes[filterType]) {
      seenTypes[filterType] = true;
      types.push(filterType);
    }
  });
  if (ZF && regions.indexOf(ZF) < 0) ZF = "";
  var openZones = zones.filter(function (z) {
      return regions.indexOf(z.region) >= 0;
    }),
    openedN = openZones.filter(function (z) {
      return !!opened[z.id];
    }).length,
    filtered = openZones.filter(function (z) {
      return zoneMatchesFilters(z, opened, ctx);
    }),
    rewards = zoneRewardSummary(openZones, opened);
  var h =
    "<h2>" +
    TX("Area Dibuka") +
    " · " +
    esc(a.name) +
    "</h2><p class=\"mu\">" +
    TX("Centang area yang sudah berhasil dibuka. Progres tersimpan per akun di browser ini.") +
    '</p><div class="zone-progress"><div><b>' +
    openedN +
    " / " +
    openZones.length +
    "</b> " +
    TX("area dibuka") +
    '</div><progress max="' +
    openZones.length +
    '" value="' +
    openedN +
    '" aria-label="' +
    TX("Progres area dibuka") +
    '"></progress></div><div class="form zone-filters"><input type="search" id="zoneSearch" value="' +
    esc(ZQ) +
    '" placeholder="' +
    TX("Cari nama area, syarat, atau hadiah") +
    '"><select id="zoneRegionFilter">' +
    opts(regions, ZF, TX("Semua region")) +
    '</select><select id="zoneTypeFilter">' +
    opts(types, ZT, TX("Semua jenis akses")) +
    '</select><select id="zoneOpenFilter"><option value="all"' +
    (ZO === "all" ? " selected" : "") +
    ">" +
    TX("Semua status") +
    '</option><option value="opened"' +
    (ZO === "opened" ? " selected" : "") +
    ">" +
    TX("Sudah dibuka") +
    '</option><option value="not-opened"' +
    (ZO === "not-opened" ? " selected" : "") +
    ">" +
    TX("Belum dibuka") +
    '</option></select></div><div class="zone-toggles"><label class="zone-toggle"><input type="checkbox" id="zoneLevelFilter"' +
    (ZLV ? " checked" : "") +
    "><span>" +
    TX("Level cukup") +
    (ctx.lv != null ? " (Lv " + ctx.lv + ")" : " (" + TX("Level belum diisi") + ")") +
    "</span></label></div>";
  if (filtered.length) {
    h += '<div class="form zone-actions">';
    if (ZO !== "opened")
      h += '<button class="btn o" data-a="checkZones">' + TX("Centang semua yang tampil") + "</button>";
    if (ZO !== "not-opened")
      h += '<button class="btn o" data-a="uncheckZones">' + TX("Batalkan centang yang tampil") + "</button>";
    h += "</div>";
  }
  h += '<details class="zone-regions"><summary>' + TX("Progres tiap region") + "</summary>";
  regions.forEach(function (region) {
    var regionZones = openZones.filter(function (z) {
        return z.region === region;
      }),
      regionOpened = regionZones.filter(function (z) {
        return !!opened[z.id];
      }).length;
    h +=
      '<div class="zone-region-progress"><span>' +
      esc(region) +
      "</span><span>" +
      regionOpened +
      " / " +
      regionZones.length +
      '</span><progress max="' +
      regionZones.length +
      '" value="' +
      regionOpened +
      '" aria-label="' +
      esc(region) +
      " " +
      TX("progres area") +
      '"></progress></div>';
  });
  h += "</details>";
  if (rewards.length) {
    h +=
      '<details class="zone-regions"><summary>' +
      TX("Ringkasan hadiah patung") +
      " (" +
      rewards.length +
      ')</summary><div class="zone-rewards">' +
      rewards
        .map(function (r) {
          return '<span class="tag live">' + esc(r) + "</span>";
        })
        .join("") +
      "</div></details>";
  }
  h += '<div class="zone-list">';
  h += filtered.length
    ? filtered
        .map(function (z) {
          var isOpen = !!opened[z.id];
          return (
            '<div class="zone-row' +
            (isOpen ? " opened" : "") +
            '"><label class="zone-check"><input type="checkbox" data-zone-open="' +
            esc(z.id) +
            '"' +
            (isOpen ? " checked" : "") +
            ' aria-label="' +
            TX(isOpen ? "Tandai area belum dibuka" : "Tandai area sudah dibuka") +
            '"></label><div class="zone-info"><div class="zone-title"><b>' +
            esc(z.name) +
            '</b> <span class="tag">' +
            esc(z.type) +
            '</span> <span class="tag ' +
            (isOpen ? "live" : "") +
            '">' +
            TX(isOpen ? "Dibuka" : "Belum dibuka") +
            '</span></div><div class="mu">' +
            esc(z.region) +
            (z.level == null ? "" : " · " + TX("Level") + " " + esc(z.level)) +
            '</div><div class="zone-meta"><span><b>' +
            TX("Syarat buka") +
            ":</b> " +
            esc(z.unlock) +
            '</span><span><b>' +
            TX("Hadiah patung") +
            ":</b> " +
            esc(z.reward) +
            "</span></div></div></div>"
          );
        })
        .join("")
    : '<div class="empty">' + TX("Tidak ada area yang cocok dengan filter.") + "</div>";
  return h + "</div>";
}
function guessTool(s) {
  s = String(s || "").toLowerCase();
  if (/\bchallenge\b/.test(s)) return "Challenge Stele";
  if (/\btrait\b/.test(s)) return "Trait Stele";
  if (/\bpower\s*gate\b/.test(s)) return "Power Gate";
  if (/\belemental\s*gate\b/.test(s)) return "Elemental Gate";
  if (/\bsealed\s*pillar\b/.test(s)) return "Sealed Pillar";
  if (/\brank\s*gate\b/.test(s)) return "Rank Gate";
  if (/\bkeys?\b|\bkunci\b/.test(s)) return "Key";
  if (/\bvines?\b/.test(s)) return "Vine";
  if (/\bbor\b|\bdrills?\b/.test(s)) return "Drill";
  if (/\bpower\b|\bcp\b/.test(s)) return "Power";
  return "";
}
function todoQuick(a, ed) {
  var dr = latestRegion(a) || "",
    all = (S.todo || []).filter(function (x) {
      return x.acc === a.id && !x.done;
    }),
    o = all.filter(function (x) {
      return !dr || x.region === dr || !x.region;
    });
  if (!o.length && !ed && all.length === 0) return "";
  var hid = (o.length > 3 ? o.length - 3 : 0) + (all.length - o.length);
  var h =
    '<div style="margin-top:8px;border-top:1px solid var(--bd);padding-top:6px"><div class="mu">To-do' +
    (all.length ? " (" + all.length + ")" : "") +
    "</div>" +
    o
      .slice(0, 3)
      .map(function (x) {
        return (
          '<label class="row"><input type="checkbox" data-todo="' +
          x.id +
          '" style="width:20px;height:20px"><span class="t">' +
          esc(x.text) +
          (x.region ? ' <span class="tag">' + esc(x.region) + "</span>" : "") +
          (x.tool ? ' <span class="tag warn">' + esc(x.tool) + (RES[x.tool] ? " · " + esc(RES[x.tool]) : "") + "</span>" : "") +
          "</span></label>"
        );
      })
      .join("") +
    (hid ? '<div class="mu">+' + hid + TX(" lainnya di tab To-do") + "</div>" : "");
  if (ed)
    h +=
      '<div class="form" style="margin:6px 0 0"><input type="text" id="qt_' +
      a.id +
      '" placeholder="' +
      TX("Tambah to-do") +
      '"><select id="qr_' +
      a.id +
      '">' +
      opts(regionFor(a), dr, "Region") +
      '</select><select id="qtl_' +
      a.id +
      '">' +
      opts(TOOLS, "", "Tool") +
      '</select><button class="ib" data-a="addTodoQ" data-id="' +
      a.id +
      '" title="' +
      TX("Tambah") +
      '" aria-label="' +
      TX("Tambah to-do") +
      '">+</button></div>';
  return h + "</div>";
}
function regionFor(a) {
  var td = diff(a.created, gd()) + 1,
    m = {};
  [
    ["Verdantglade", 1],
    ["Cinder Ridge", 4],
    ["Aqualis", 12],
    ["Loong Haven", 47],
    ["Aethyris", 114],
    ["Harpadia", 226],
    ["Ignis", 335],
    ["Shining Bond", 444],
  ].forEach(function (k) {
    m[k[0]] = k[1];
  });
  S.plan.forEach(function (p) {
    var n = null;
    if (p.type === "region") n = p.name;
    else if (p.type === "season") {
      var q = /^Season \d+:\s*(.+)$/.exec(p.name);
      if (q) n = q[1];
    }
    if (n && (m[n] == null || p.day < m[n])) m[n] = p.day;
  });
  return Object.keys(m)
    .filter(function (k) {
      return m[k] <= td;
    })
    .sort(function (x, y) {
      return m[x] - m[y];
    });
}
function plen(p) {
  return p.end >= p.day ? p.end - p.day + 1 : 1;
}
function isMulti(p) {
  return p.type === "season" || plen(p) > 1;
}
function startsOn(p, d) {
  if (d < p.day || (p.until && d > p.until)) return false;
  return p.every > 0 ? (d - p.day) % p.every === 0 : d === p.day;
}
function endsOn(p, d) {
  var n = plen(p);
  if (!isMulti(p) || n < 2) return false;
  if (d < p.day || (p.until && d > p.until)) return false;
  return p.every > 0 ? (d - p.day) % p.every === n - 1 : d === p.day + n - 1;
}
function bannerHtml(d) {
  return S.plan
    .filter(function (p) {
      return isMulti(p) && startsOn(p, d);
    })
    .map(function (p) {
      var n = plen(p);
      return (
        '<div class="ban ' +
        p.type +
        '"><span class="mu">' +
        (TY[p.type] || "") +
        TX(" dimulai") +
        "</span> <b>" +
        esc(p.name) +
        '</b><div class="mu">Day ' +
        d +
        (n > 1 ? "–" + (d + n - 1) + " · " + Nn(n, "hari") : "") +
        (p.note ? " · " + esc(NT(p.note)) : "") +
        "</div></div>"
      );
    })
    .join("");
}
function seedRegions() {
  if (S.seedR) return;
  S.seedR = 1;
  [
    ["Aqualis", 12, "Region baru Season 1"],
    ["Loong Haven", 47, "Region baru Season 2"],
    ["Aethyris", 114, "Region baru Season 3"],
    ["Harpadia", 226, "Region baru Season 4"],
    ["Ignis", 335, "Region baru Season 5"],
    ["Shining Bond", 444, "Region baru Season 6"],
  ].forEach(function (r) {
    if (
      !S.plan.some(function (p) {
        return p.type === "region" && p.name === r[0];
      })
    )
      S.plan.push({ id: uid(), type: "region", name: r[0], day: r[1], note: r[2] });
  });
}
function seedEvents() {
  if (S.seedE) return;
  S.seedE = 1;
  var gt = [
    "Cinder Ridge Mythic Relic",
    "Lucky Statue",
    "3rd Class Skill Shards",
    "Primal Gem",
    "Aqualis Mythic Relic",
    "Lucky Statue",
    "4th Class Skill Shards",
    "Primal Gem",
    "Loong Haven I Mythic Relic",
    "Lucky Statue",
    "4th Class Skill Shards",
    "Primal Gem",
    "Loong Haven II Mythic Relic",
    "Lucky Statue",
    "4th Class Skill Shards",
  ];
  var rows = gt.map(function (r, i) {
    return {
      day: 8 + 7 * i,
      name: "Grand Treasure Hunt #" + (i + 1),
      note: "Hadiah utama T5: " + r,
      end: 14 + 7 * i,
      every: 0,
      until: 0,
    };
  });
  [
    ["Bingo Draw", 15],
    ["Lucky Scratch", 22],
    ["Feneck's Puzzle", 29],
  ].forEach(function (m) {
    rows.push({ day: m[1], name: m[0], note: "Mini-game", end: m[1] + 6, every: 21, until: 442 });
  });
  rows.forEach(function (r) {
    var ex = S.plan.filter(function (x) {
      return x.day === r.day && x.name === r.name;
    })[0];
    if (ex) Object.assign(ex, { type: "event", note: r.note, end: r.end, every: r.every, until: r.until });
    else
      S.plan.push({
        id: uid(),
        type: "event",
        day: r.day,
        name: r.name,
        note: r.note,
        end: r.end,
        every: r.every,
        until: r.until,
      });
  });
  S.plan = S.plan.filter(function (x) {
    return x.name !== "Bingo Draw Event #1";
  });
}
function dayGain(aid, d, f) {
  var l = S.log[aid] || {},
    c = l[d] && l[d][f];
  if (c == null || c === "") return "";
  var season = (S.plan || []).filter(function (p) {
    return p.type === "season" && p.day === d;
  }).sort(function (x, y) { return y.day - x.day; })[0];
  if (season) {
    var start = seasonStart(aid, season),
      pv = start[f === "cp" ? "cp" : f === "lv" ? "lv" : null];
    if (pv != null && pv !== "") {
      var sx = c - pv,
        scol = sx > 0 ? "var(--ok)" : sx < 0 && f !== "dw" ? "var(--rd)" : "var(--mu)",
        st = sx === 0 ? "\u00b10" : (sx > 0 ? "\u25b2 " : "\u25bc ") + (f === "lv" ? Math.abs(sx) : fmt(Math.abs(sx)));
      return (
        ' <span style="font-size:12px;font-weight:600;color:' + scol +
        '" title="' + TX("dibanding awal season") + '">' + st + "</span>"
      );
    }
  }
  var pd = null,
    pv = null;
  for (var k = d - 1; k >= 1; k--) {
    var v = l[k] && l[k][f];
    if (v != null && v !== "") {
      pd = k;
      pv = v;
      break;
    }
  }
  if (pv == null) return "";
  var x = c - pv,
    col = x > 0 ? "var(--ok)" : x < 0 && f !== "dw" ? "var(--rd)" : "var(--mu)",
    t = x === 0 ? "\u00b10" : (x > 0 ? "\u25b2 " : "\u25bc ") + (f === "lv" ? Math.abs(x) : fmt(Math.abs(x)));
  return (
    ' <span style=\"font-size:12px;font-weight:600;color:' +
    col +
    '\" title=\"' +
    TX("dibanding Day ") +
    pd +
    '\">' +
    t +
    "</span>"
  );
}
function finp(pre, id, val, ph, type) {
  return (
    '<input id="' +
    pre +
    id +
    '" type="' +
    (type || "text") +
    '" value="' +
    esc(val == null ? "" : val) +
    '"' +
    (ph ? ' placeholder="' + ph + '"' : "") +
    (type === "number" ? ' min="0" inputmode="numeric"' : "") +
    ">"
  );
}
function lbl(t, h, c) {
  return '<label class="fl' + (c ? " " + c : "") + '"><span>' + t + "</span>" + h + "</label>";
}
function planFields(p, pre) {
  p = p || {};
  var o = Object.keys(TY)
    .map(function (k) {
      return '<option value="' + k + '"' + (p.type === k ? " selected" : "") + ">" + TY[k] + "</option>";
    })
    .join("");
  return (
    '<div class="pf2">' +
    lbl(TX("Nama"), finp(pre, "name", p.name, TX("mis. Grand Treasure Hunt #1")), "w2") +
    lbl(TX("Tipe"), '<select id="' + pre + 'type">' + o + "</select>") +
    lbl(TX("Day mulai"), finp(pre, "day", p.day, "1", "number")) +
    lbl(TX("Day selesai (opsional)"), finp(pre, "end", p.end || "", TX("kosong = 1 hari"), "number")) +
    lbl(TX("Ulang tiap N hari (opsional)"), finp(pre, "every", p.every || "", TX("mis. 21"), "number")) +
    lbl(TX("Berhenti di Day (opsional)"), finp(pre, "until", p.until || "", TX("mis. 442"), "number")) +
    lbl(TX("Syarat level"), finp(pre, "lv", p.lv || "", "", "number")) +
    lbl(TX("Tingkat CP (khusus dungeon)"), finp(pre, "tiers", tierStr(p), "Normal=-, Hard=36K"), "w2") +
    lbl(TX("Catatan"), finp(pre, "note", p.note, TX("mis. hadiah atau keterangan")), "w2") +
    "</div>"
  );
}
function readPlan(pre) {
  var v = function (f) {
      var e = document.getElementById(pre + f);
      return e ? e.value.trim() : "";
    },
    dy = +v("day"),
    nm = v("name");
  if (!dy || !nm) return null;
  var en = +v("end");
  return {
    day: dy,
    end: en >= dy ? en : 0,
    every: +v("every") || 0,
    until: +v("until") || 0,
    type: v("type"),
    name: nm,
    note: v("note"),
    tiers: parseTiers(v("tiers")),
    lv: +v("lv") || 0,
  };
}
function dayRange(p) {
  return "Day " + p.day + (p.end > p.day ? "\u2013" + p.end : "");
}
function planInfo(p) {
  var b = [],
    n = plen(p);
  if (n > 1) b.push(Nn(n, "hari"));
  if (p.every > 0) b.push(TX("ulang tiap ") + Nn(p.every, "hari") + (p.until ? TX(" sampai Day ") + p.until : ""));
  if (p.tiers) b.push(tierStr(p));
  if (p.lv) b.push("Lv " + p.lv);
  if (p.note) b.push(NT(p.note));
  return b.map(esc).join(" \u00b7 ");
}
function icoBtns(edit, editA, id, delAttr) {
  return edit
    ? '<button class="ib" data-a="' +
        editA[0] +
        '" data-id="' +
        id +
        '" title="' +
        TX("Simpan") +
        '" aria-label="' +
        TX("Simpan") +
        '">\u2713</button><button class="ib" data-a="' +
        editA[1] +
        '" title="' +
        TX("Batal") +
        '" aria-label="' +
        TX("Batal") +
        '">\u2715</button>'
    : '<button class="ib" data-a="' +
        editA[2] +
        '" data-id="' +
        id +
        '" title="Edit" aria-label="Edit">\u270e</button><button class="ib" ' +
        delAttr +
        '="' +
        id +
        '" title="' +
        TX("Hapus") +
        '" aria-label="' +
        TX("Hapus") +
        '">\ud83d\uddd1</button>';
}
function planRow(p) {
  if (PEDIT === p.id)
    return (
      '<div class="prow edit"><div class="dh"><b>' +
      TX("Ubah jadwal") +
      '</b><div style="display:flex;gap:6px">' +
      icoBtns(1, ["savePlan", "cancelPlan"], p.id) +
      "</div></div>" +
      planFields(p, "pe_") +
      "</div>"
    );
  var inf = planInfo(p);
  return (
    '<div class="prow"><div class="pd">' +
    dayRange(p) +
    '</div><div class="pm"><div><b>' +
    esc(p.name) +
    '</b> <span class="tag" style="color:' +
    (CC[p.type] || "var(--mu)") +
    '">' +
    (TY[p.type] || "") +
    "</span></div>" +
    (inf ? '<div class="mu">' + inf + "</div>" : "") +
    '</div><div class="pa">' +
    icoBtns(0, ["", "", "editPlan"], p.id, "data-delplan") +
    "</div></div>"
  );
}
function planGroup(key, title, sub, s, items, open) {
  var edit = s && PEDIT === s.id;
  var head = edit
    ? planRow(s)
    : '<div class="sh" data-ptog="' +
      key +
      '" data-open="' +
      (open ? 1 : 0) +
      '"><div><b>' +
      (open ? "\u25be " : "\u25b8 ") +
      title +
      '</b><div class="mu">' +
      sub +
      "</div></div>" +
      (s ? '<div class="pa">' + icoBtns(0, ["", "", "editPlan"], s.id, "data-delplan") + "</div>" : "") +
      "</div>";
  return (
    '<div class="box sg" style="padding:0 12px;margin:8px 0">' +
    head +
    (open || edit ? items.map(planRow).join("") || '<div class="empty">' + TX("Belum ada jadwal.") + "</div>" : "") +
    "</div>"
  );
}
function jobFields(j, pre) {
  j = j || {};
  return (
    '<div class="pf2">' +
    lbl(TX("Nama"), finp(pre, "name", j.name, TX("mis. 3rd Job Change")), "w2") +
    lbl(TX("Day buka"), finp(pre, "day", j.day || "", TX("mis. 12"), "number")) +
    lbl(TX("Syarat level"), finp(pre, "lv", j.lv || "", TX("kosong = belum diketahui"), "number")) +
    lbl(
      TX("Syarat class dan job sebelumnya"),
      finp(pre, "req", j.req, TX("mis. Class Lv. 48 + 2nd Job Lv. 16")),
      "w2",
    ) +
    "</div>"
  );
}
function readJob(pre) {
  var v = function (f) {
      var e = document.getElementById(pre + f);
      return e ? e.value.trim() : "";
    },
    nm = v("name");
  if (!nm) return null;
  return { name: nm, day: +v("day") || 0, lv: +v("lv") || 0, req: v("req") };
}
function jobRow(j) {
  if (JEDIT === j.id)
    return (
      '<div class="prow edit"><div class="dh"><b>' +
      TX("Ubah job change") +
      '</b><div style="display:flex;gap:6px">' +
      icoBtns(1, ["saveJob", "cancelJob"], j.id) +
      "</div></div>" +
      jobFields(j, "je_") +
      "</div>"
    );
  return (
    '<div class="prow"><div class="pd">' +
    (j.day ? "Day " + j.day : "-") +
    '</div><div class="pm"><div><b>' +
    esc(j.name) +
    '</b> <span class="tag" style="color:var(--ok)">' +
    (j.lv ? "Lv " + j.lv : TX("syarat belum diketahui")) +
    "</span></div>" +
    (j.req ? '<div class="mu">' + esc(j.req) + "</div>" : "") +
    '</div><div class="pa">' +
    icoBtns(0, ["", "", "editJob"], j.id, "data-deljob") +
    "</div></div>"
  );
}
function jobSection(open) {
  var l = S.jobs.slice().sort(function (a, b) {
    return (a.day || 1e9) - (b.day || 1e9);
  });
  var head =
    '<div class="sh" data-ptog="jobs" data-open="' +
    (open ? 1 : 0) +
    '"><div><b>' +
    (open ? "\u25be " : "\u25b8 ") +
    'Job change</b><div class="mu">' +
    Nn(l.length, "jadwal") +
    "</div></div></div>";
  return (
    '<div class="box sg" style="padding:0 12px;margin:8px 0">' +
    head +
    (open
      ? l.map(jobRow).join("") +
        '<div style="padding:8px 0;border-top:1px solid var(--bd)"><div class="mu" style="margin-bottom:6px">' +
        TX("Tambah job change") +
        "</div>" +
        jobFields(null, "jb_") +
        '<div class="form"><button class="btn" data-a="addJob2">' +
        TX("Tambah") +
        "</button></div></div>"
      : "") +
    "</div>"
  );
}
function importBox() {
  return (
    '<div class="box" style="padding:10px 12px;margin:8px 0"><b>' +
    TX("Impor jadwal dari teks") +
    '</b><p class="mu" style="margin:4px 0">' +
    TX("Satu baris per jadwal, kolom dipisah tanda |") +
    '</p><p class="mu" style="margin:4px 0"><code>' +
    TX("day | tipe | nama | catatan | tingkat=CP | level | sampai day | ulang | berhenti") +
    '</code></p><p class="mu" style="margin:4px 0">' +
    TX(
      "Tipe: region, dungeon, event, season, atau job. Baris dengan Day dan nama yang sama memperbarui jadwal lama. Contoh: ",
    ) +
    "<code>" +
    TX("8 | event | Grand Treasure Hunt #1 | Hadiah T5 | | | 14") +
    '</code></p><textarea id="pi" placeholder="' +
    TX("Tempel baris jadwal di sini") +
    '"></textarea><div class="form"><button class="btn" data-a="impPlan">' +
    TX("Impor jadwal") +
    "</button></div><b>" +
    TX("Tips harian") +
    '</b><p class="mu" style="margin:4px 0">Format <code>' +
    TX("day | teks tips") +
    "</code>" +
    TX(". Teks muncul di kartu hari itu.") +
    '</p><textarea id="im" placeholder="1 | Skill Prayer"></textarea><div class="form"><button class="btn" data-a="impIdeal">' +
    TX("Impor tips") +
    "</button></div></div>"
  );
}
function vPlan() {
  var today = gd(),
    cur = 1;
  S.accounts.forEach(function (a) {
    cur = Math.max(cur, diff(a.created, today) + 1);
  });
  var h =
    '<div class="form" style="align-items:center"><input type="search" id="pq" placeholder="' +
    TX("Cari nama atau catatan") +
    '" value="' +
    esc(PQ) +
    '" style="flex:1 1 150px"><button class="btn" data-a="paddT">' +
    (PADD ? TX("Tutup form") : TX("+ Tambah")) +
    '</button><button class="ib" data-a="pimpT" title="' +
    TX("Impor dari teks") +
    '" aria-label="' +
    TX("Impor dari teks") +
    '">' +
    (PIMP ? TX("Tutup") : TX("\u21ea Impor")) +
    "</button></div>";
  if (PADD)
    h +=
      '<div class="box" style="padding:10px 12px;margin:8px 0"><b>' +
      TX("Tambah jadwal") +
      '</b><p class="mu" style="margin:4px 0 8px">' +
      TX(
        "Berlaku untuk semua akun dan dihitung dari Day 1 tiap akun. Isi Day selesai untuk event berdurasi dan Ulang tiap N hari untuk event yang berputar.",
      ) +
      "</p>" +
      planFields(null, "pn_") +
      '<div class="form"><button class="btn" data-a="addPlan2">' +
      TX("Tambah") +
      '</button><button class="btn o" data-a="paddT">' +
      TX("Tutup") +
      "</button></div></div>";
  if (PIMP) h += importBox();
  h +=
    '<div class="tabs">' +
    PCATS.map(function (c) {
      return (
        '<button data-a="pf" data-k="' + c[0] + '" class="' + (PF === c[0] ? "on" : "") + '">' + TX(c[1]) + "</button>"
      );
    }).join("") +
    "</div>";
  if (PF === "job") return h + jobSection(true);
  var filt = !!PQ || PF !== "all";
  var items = S.plan
    .filter(function (p) {
      return (
        p.type !== "season" &&
        (PF === "all" || catOf(p) === PF) &&
        (!PQ || (p.name + " " + (p.note || "") + " " + TY[p.type]).toLowerCase().indexOf(PQ) >= 0)
      );
    })
    .sort(function (a, b) {
      return a.day - b.day;
    });
  var seasons = S.plan
    .filter(function (p) {
      return p.type === "season";
    })
    .sort(function (a, b) {
      return a.day - b.day;
    });
  var G = seasons.map(function (x) {
      return { s: x, items: [] };
    }),
    pre = [];
  items.forEach(function (p) {
    var g = null;
    G.forEach(function (x) {
      if (x.s.day <= p.day) g = x;
    });
    if (g) g.items.push(p);
    else pre.push(p);
  });
  var curG = null;
  G.forEach(function (x) {
    if (x.s.day <= cur) curG = x;
  });
  var out = "";
  if (pre.length)
    out += planGroup(
      "pre",
      TX("Sebelum season"),
      Nn(pre.length, "jadwal"),
      null,
      pre,
      PO.pre === undefined ? true : PO.pre,
    );
  G.forEach(function (g) {
    if (filt && !g.items.length) return;
    var k = g.s.id,
      isC = g === curG,
      op = PO[k] === undefined ? (filt ? true : isC) : PO[k];
    out += planGroup(
      k,
      esc(g.s.name),
      dayRange(g.s) + " \u00b7 " + Nn(g.items.length, "jadwal") + (isC ? TX(" \u00b7 saat ini") : ""),
      g.s,
      g.items,
      op,
    );
  });
  if (!out) out = '<div class="empty">' + TX("Tidak ada jadwal yang cocok.") + "</div>";
  h += out;
  if (PF === "all") h += jobSection(PO.jobs === true);
  return h;
}
function dayImportant(a, d) {
  var h = stamHtml(d);
  S.plan
    .filter(function (p) {
      return endsOn(p, d);
    })
    .forEach(function (p) {
      h +=
        '<div class="ms ' +
        p.type +
        '"><span class="mu">' +
        (TY[p.type] || "") +
        TX(" berakhir hari ini") +
        "</span> <b>" +
        esc(p.name) +
        "</b></div>";
    });
  S.jobs.forEach(function (j) {
    if (j.day === d) {
      var jt = jobTarget(a, j);
      h +=
        '<div class="ms job"><span class="mu">Job change</span> <b>' +
        esc(j.name) +
        (jt ? " \u2192 " + esc(jt) : "") +
        '</b> <span class="mu">' +
        TX("bisa dilakukan mulai hari ini") +
        (j.lv ? TX(" \u00b7 butuh Lv ") + j.lv : TX(" \u00b7 syarat belum dipublikasikan")) +
        (j.req ? " \u00b7 " + esc(j.req) : "") +
        "</span></div>";
    }
  });
  return h;
}
function dayStats(a, d, l, ed) {
  if (ed) {
    var g = function (f) {
      return eff(a.id, d, f);
    };
    return (
      '<div class="in3"><label>' +
      TX("CP akhir hari") +
      '<input id="e_cp" value="' +
      fmtIn(g("cp")) +
      '" inputmode="decimal"></label><label>Level<input id="e_lv" value="' +
      (g("lv") == null ? "" : g("lv")) +
      '" inputmode="numeric"></label><label>Dawnium<input id="e_dw" value="' +
      fmtIn(g("dw")) +
      '" inputmode="decimal"></label></div><textarea id="e_note" placeholder="' +
      TX("Catatan untuk hari berikutnya") +
      '">' +
      esc(l.note || "") +
      "</textarea>"
    );
  }
  return (
    '<div class="in3 sv"><div class="st"><b>' +
    (l.cp != null ? fmt(l.cp) : "-") +
    dayGain(a.id, d, "cp") +
    '</b><span class="mu">CP</span></div><div class="st"><b>' +
    (l.lv != null ? l.lv : "-") +
    dayGain(a.id, d, "lv") +
    '</b><span class="mu">Level</span></div><div class="st"><b>' +
    (l.dw != null ? fmt(l.dw) : "-") +
    dayGain(a.id, d, "dw") +
    '</b><span class="mu">Dawnium</span></div></div>'
  );
}
function dayDetail(a, d, l) {
  var pv = L(a.id, d - 1),
    h = "";
  if ((S.tips || {})[d])
    h += '<div class="ms"><span class="mu">' + TX("Tips hari ini") + "</span><div>" + esc(S.tips[d]) + "</div></div>";
  if (pv.note)
    h +=
      '<div class="ms"><span class="mu">' +
      TX("Catatan dari hari sebelumnya") +
      '</span><div style="white-space:pre-wrap">' +
      esc(pv.note) +
      "</div></div>";
  S.plan
    .filter(function (p) {
      return !isMulti(p) && hit(p, d);
    })
    .forEach(function (p) {
      h += msHtml(p, d);
    });
  if (l.note && EDIT !== d) h += '<div style="white-space:pre-wrap;margin-top:6px">' + esc(l.note) + "</div>";
  return h;
}
function dayTags(a, d, l, td) {
  var tg = S.plan
      .filter(function (p) {
        return !isMulti(p) && hit(p, d);
      })
      .map(function (p) {
        return p.name;
      }),
    fl = l.cp != null || l.lv != null || l.dw != null,
    h = "";
  if (d < td && !fl) h += '<span class="tag warn">' + TX("belum diisi") + "</span>";
  tg.slice(0, 3).forEach(function (n) {
    h += '<span class="tag">' + esc(n) + "</span>";
  });
  if (tg.length > 3) h += '<span class="mu">+' + (tg.length - 3) + "</span>";
  if (l.note) h += '<span class="tag">' + TX("ada catatan") + "</span>";
  return h ? '<div class="tl">' + h + "</div>" : "";
}
function dayRow(a, d, td) {
  var l = L(a.id, d),
    isT = d === td,
    ed = EDIT === d,
    open = isT || OPEN[d] || ed,
    fl = l.cp != null || l.lv != null || l.dw != null;
  var btns =
    d > td && !ed
      ? ""
      : ed
        ? '<div style="display:flex;gap:6px"><button class="ib" data-a="saveDay" data-d="' +
          d +
          '" title="' +
          TX("Simpan") +
          '" aria-label="' +
          TX("Simpan") +
          '">\u2713</button><button class="ib" data-a="cancelDay" title="' +
          TX("Batal") +
          '" aria-label="' +
          TX("Batal") +
          '">\u2715</button></div>'
        : '<button class="ib" data-a="editDay" data-d="' +
          d +
          '" title="' +
          (fl ? "Edit" : TX("Isi")) +
          '" aria-label="' +
          (fl ? "Edit" : TX("Isi")) +
          '">\u270e</button>';
  return (
    '<div class="day' +
    (isT ? " today" : "") +
    '" id="day' +
    d +
    '"><div class="dh"' +
    (isT ? "" : ' data-tog="' + d + '" role="button" tabindex="0" style="cursor:pointer;flex-wrap:nowrap"') +
    "><div><b>" +
    (isT ? "" : open ? "\u25be " : "\u25b8 ") +
    "Day " +
    d +
    '</b><div class="mu">' +
    fdate(addD(a.created, d - 1), open) +
    (isT ? TX(" \u00b7 hari ini") : "") +
    "</div></div>" +
    btns +
    "</div>" +
    dayImportant(a, d) +
    (d > td && !ed ? "" : dayStats(a, d, l, ed)) +
    (open ? dayDetail(a, d, l) : dayTags(a, d, l, td)) +
    "</div>"
  );
}
function stamPlan(d) {
  if (S.stamOff) return null;
  var ss = S.plan.filter(function (p) {
    return p.type === "season" && /^Season \d+:/.test(p.name);
  });
  for (var i = 0; i < ss.length; i++) {
    var sd = ss[i].day,
      L = 8 + 7 * Math.floor((sd - 8) / 7),
      P = L - 7;
    if (sd < 8 || P < 8) continue;
    if (d === sd)
      return {
        h: TX("Season baru"),
        x:
          TX(
            "Rank up, lalu pakai stamina tabungan (sekitar 1100\u20131200). Ini menyelesaikan quest GTH minggu ini; pastikan selesai sebelum pekan GTH berakhir (Day ",
          ) +
          (L + 6) +
          ").",
      };
    if (d === sd - 1)
      return {
        h: TX("Klaim stamina Akane"),
        x: TX(
          "Klaim semua stamina dari Akane hari ini, sebelum reset season, dan simpan di inventaris. Jangan selesaikan quest GTH 600. Cek di game apakah ada batas waktu klaim.",
        ),
      };
    if (d === P - 1)
      return {
        h: TX("Day 0: habiskan semua stamina"),
        t: 0,
        x: TX("Pakai semua stamina di luar quest GTH. Mulai menabung dari 0 supaya regen tidak terbuang."),
      };
    var k = d - P;
    if (k === 0) return { h: TX("Persiapan GTH 1/4"), t: 150, x: TX("Klaim daily 60, pakai 30.") };
    if (k === 1) return { h: TX("Persiapan GTH 2/4"), t: 300, x: TX("Klaim daily 60, pakai 30.") };
    if (k === 2)
      return { h: TX("Persiapan GTH 3/4"), t: 0, x: TX("Klaim daily 60, pakai semua 360 (30 daily + 330 quest GTH).") };
    if (k === 3)
      return { h: TX("Persiapan GTH 4/4"), t: 90, x: TX("Klaim daily 60, pakai 90 (30 daily + 60 quest GTH).") };
    if (k >= 4 && k <= 6)
      return {
        h: TX("Menabung"),
        t: [240, 330, 360][k - 4],
        est: 1,
        x: TX("Pakai hanya daily 30. Quest GTH minggu ini genap 600."),
      };
    if (d >= L && d < sd - 1)
      return {
        h: TX("Menabung (GTH terakhir)"),
        x: TX("Pakai hanya daily 30. JANGAN selesaikan quest GTH 600 sebelum season baru."),
      };
  }
  return null;
}
function stamHtml(d) {
  var x = stamPlan(d);
  return x
    ? '<div class="ms stam"><span class="mu">Stamina</span> <b>' +
        x.h +
        "</b>" +
        (x.t != null ? ' <span class="tag warn">target ' + (x.est ? "\u00b1" : "") + x.t + "</span>" : "") +
        '<div class="mu">' +
        x.x +
        "</div></div>"
    : "";
}
function curVal(aid, r) {
  var v = ((S.cval || {})[aid] || {})[r];
  return v == null ? null : v;
}
function nextStart(p, td) {
  if (p.every > 0) {
    var k = Math.max(0, Math.ceil((td + 1 - p.day) / p.every)),
      d = p.day + k * p.every;
    return p.until && d > p.until ? null : d;
  }
  return p.day > td ? p.day : null;
}
function upNext(td) {
  return ["event", "region", "dungeon"]
    .map(function (t) {
      var b = null;
      S.plan.forEach(function (p) {
        if (p.type !== t) return;
        if (t === "region" && catOf(p) !== "region") return;
        var d = nextStart(p, td);
        if (d != null && (!b || d < b.d)) b = { p: p, d: d };
      });
      return b;
    })
    .filter(Boolean);
}
function dIn(n) {
  return LANG === "en" ? "in " + Nn(n, "hari") : Nn(n, "hari") + " lagi";
}
function upCur(a, td, tdy) {
  var up = upNext(td),
    cs = regionFor(a).filter(function (r) {
      return curVal(a.id, r) != null;
    });
  if (!tdy && !up.length && !cs.length) return "";
  var ur = up.length
    ? '<details class="all-section"><summary>' + TX("Akan datang") +
      '</summary><div class="upr">' +
      up
        .map(function (x) {
          return (
            '<div class="ms ' +
            x.p.type +
            ' up"><span class="mu">' +
            TY[x.p.type] +
            "</span><b>" +
            esc(x.p.name) +
            '</b><div class="mu">Day ' +
            x.d +
            " \u00b7 " +
            dIn(x.d - td) +
            "</div></div>"
          );
        })
        .join("") +
      "</div></details>"
    : "";
  var l2 = tdy
    ? '<details class="all-section"><summary>' + TX("Hari ini") + '</summary><div class="a2l">' + tdy + "</div></details>"
    : "";
  var r2 = cs.length
    ? '<details class="all-section"><summary>Currency region</summary><div class="a2r' +
      (l2 ? "" : " full") +
      '"><div class="currency-list">' +
      cs
        .map(function (r) {
          return '<div class="cr"><span>' + esc(r) + "</span><b>" + fmt(curVal(a.id, r)) + "</b></div>";
        })
        .join("") +
      "</div></div></details>"
    : "";
  return (l2 || r2 ? '<div class="a2">' + l2 + r2 + "</div>" : "") + ur;
}
function curInputs(a) {
  var RL = regionFor(a);
  return (
    '<div class="mu" style="margin-top:8px">Currency region</div><div class="cg">' +
    RL.map(function (r) {
      var v = curVal(a.id, r);
      return (
        "<label><span>" +
        esc(r) +
        '</span><input data-cvi="' +
        esc(r) +
        '" data-ac="' +
        esc(a.id) +
        '" value="' +
        (v == null ? "" : fmtIn(v)) +
        '" inputmode="decimal" placeholder="0"></label>'
      );
    }).join("") +
    "</div>"
  );
}
function hit(p, d) {
  var n = p.end >= p.day ? p.end - p.day + 1 : 1;
  if (d < p.day || (p.until && d > p.until)) return false;
  return p.every > 0 ? (d - p.day) % p.every < n : d < p.day + n;
}
function msHtml(p, d) {
  var n = p.end >= p.day ? p.end - p.day + 1 : 1,
    off = p.every > 0 ? (d - p.day) % p.every : d - p.day,
    lab = n > 1 && d ? ' <span class="mu">' + TX("· hari ") + (off + 1) + TX(" dari ") + n + "</span>" : "";
  var c =
    p.type === "dungeon"
      ? "Normal: " +
        (p.normal ? fmt(p.normal) + " CP" : TX("tanpa syarat CP")) +
        " · Hard: " +
        (p.hard ? fmt(p.hard) + " CP" : TX("tanpa syarat CP"))
      : "";
  return (
    '<div class="ms ' +
    p.type +
    '"><span class="mu">' +
    TY[p.type] +
    "</span> <b>" +
    esc(p.name) +
    "</b>" +
    (p.type === "season" && d
      ? ' <span class="mu">· ' +
        (off === 0 ? TX("dimulai") : TX("minggu ") + (off / 7 + 1)) +
        (n > 1 ? TX(", hari ") + (off + 1) + TX(" dari ") + n : "") +
        "</span>"
      : lab) +
    (p.every > 0 && d ? ' <span class="mu">· Run ' + (Math.floor((d - p.day) / p.every) + 1) + "</span>" : "") +
    (p.tiers ? tierHtml(p, d) : c ? '<div class="mu">' + c + "</div>" : "") +
    (p.note ? '<div class="mu">' + esc(NT(p.note)) + "</div>" : "") +
    "</div>"
  );
}
function curTheme() {
  var t = document.documentElement.dataset.theme;
  if (t === "light" || t === "dark") return t;
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function themeUI() {
  var b = document.getElementById("themeBtn");
  if (!b) return;
  var dark = curTheme() === "dark",
    l = TX(dark ? "Tema terang" : "Tema gelap");
  b.textContent = dark ? "\u2600" : "\u263e";
  b.title = l;
  b.setAttribute("aria-label", l);
}
document.addEventListener("click", function (ev) {
  var xpMode = ev.target && ev.target.closest ? ev.target.closest("[data-xp-mode]") : null;
  if (xpMode) {
    var exact = xpMode.dataset.xpMode === "exact",
      xs = xpState(acc());
    var cur = Math.max(1, Math.floor(+val("xp_cur") || +xs.curLv || 1)),
      req = xpForLevel(cur, +xs.customNextXp || 0),
      pctInput = document.getElementById("xp_pct"),
      exactInput = document.getElementById("xp_exact");
    if (pctInput && exactInput) {
      if (exact) {
        var pctFromField = pctInput.value === "" ? xs.xpPct : +pctInput.value || 0;
        exactInput.value = Math.round(req * Math.max(0, Math.min(100, pctFromField)) / 100);
      } else {
        var exactFromField = exactInput.value === "" ? xs.exactXp : +exactInput.value || 0;
        pctInput.value = req > 0 ? (Math.max(0, exactFromField) / req * 100).toFixed(2).replace(/\.?0+$/, "") : "0";
      }
    }
    xs.useExact = exact;
    document.querySelectorAll("[data-xp-mode]").forEach(function (b) {
      b.classList.toggle("on", b === xpMode);
    });
    document.getElementById("xp_pct_wrap").style.display = exact ? "none" : "";
    document.getElementById("xp_exact_wrap").style.display = exact ? "" : "none";
    ev.preventDefault();
    return;
  }
  var navToggle = ev.target && ev.target.closest ? ev.target.closest("#navToggle") : null;
  if (navToggle) {
    var open = document.body.classList.toggle("nav-open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    return;
  }
  var navBackdrop = ev.target && ev.target.closest ? ev.target.closest("#navBackdrop") : null;
  if (navBackdrop) {
    document.body.classList.remove("nav-open");
    var toggle = document.getElementById("navToggle");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
    return;
  }
  var b = ev.target && ev.target.closest ? ev.target.closest("#themeBtn") : null;
  if (!b) return;
  var nt = curTheme() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = nt;
  try {
    localStorage.setItem("sxs-theme", nt);
  } catch (e) {}
  themeUI();
});
function render() {
  tabs();
  var pageTitles = {
    all: "All accounts",
    prog: "Progress",
    xp: "XP Counter",
    cal: "Calendar",
    todo: "Opened Areas",
    codes: "Gift Code",
    plan: "Schedule",
    setup: "Accounts Backup",
    set: "Settings",
  };
  document.getElementById("pageTitle").textContent = TX(pageTitles[S.tab] || "Progress");
  themeUI();
  document.getElementById("view").innerHTML = (
    {
      all: vAll,
      tbl: vTbl,
      cal: vCal,
      setup: vSetup,
      prog: vProg,
      xp: vXp,
      todo: vTodo,
      codes: vCodes,
      plan: vPlan,
      set: vSet,
    }[S.tab] || vProg
  )();
    if (RTOP) {
      RTOP = false;
      window.scrollTo(0, 0);
    }
  if (TBSC) {
    var tw = document.getElementById("tbw");
    if (tw) {
      tw.scrollTop = TBSC[0];
      tw.scrollLeft = TBSC[1];
    }
    TBSC = null;
  }
  tick();
  if (SCRT) {
    var se = document.getElementById(SCRT);
    SCRT = null;
    if (se) se.scrollIntoView({ block: "start" });
  }
}
function tick() {
  var s = Math.max(0, Math.floor((Date.parse(gd()) + 864e5 - 36e5 - Date.now()) / 1000));
  var clock = document.getElementById("clock");
  if (clock)
    clock.textContent =
      "Reset: 06:00 AM WIB (UTC+7) · " + Math.floor(s / 3600) + TX(" j ") + Math.floor((s % 3600) / 60) + TX(" m lagi");
  if (S.tab === "all" && !QEDIT && !DEDIT) {
    document.getElementById("view").innerHTML = vAll();
  }
}
function val(id) {
  var e = document.getElementById(id);
  return e ? e.value.trim() : "";
}
function confirmMessage(d) {
  if (d.delplan) return TX("Yakin ingin menghapus jadwal ini?");
  if (d.deljob) return TX("Yakin ingin menghapus job change ini?");
  if (d.deltodo) return TX("Yakin ingin menghapus to-do ini?");
  if (d.a === "delCode") return TX("Yakin ingin menghapus gift code ini?");
  if (d.a === "tbdel") return TX("Yakin ingin menghapus baris data ini?");
  if (d.a === "clearDone") return TX("Yakin ingin menghapus semua to-do selesai untuk akun ini?");
  if (d.a === "checkZones") return TX("Yakin ingin menandai semua area yang tampil sebagai sudah dibuka?");
  if (d.a === "uncheckZones") return TX("Yakin ingin membatalkan checklist area yang tampil?");
  if (d.a === "clearCurrency")
    return TX("Yakin ingin menghapus nilai currency untuk region ini?") + " " + d.cv;
  if (d.a === "impPlan") return TX("Impor dapat menambah atau memperbarui jadwal dan job change yang ada. Lanjutkan?");
  if (d.a === "impIdeal") return TX("Impor dapat mengganti tips yang sudah ada pada Day yang sama. Lanjutkan?");
  if (d.a === "imp") return TX("Muat backup ini akan mengganti data tracker. Pastikan backup Anda benar sebelum melanjutkan.");
  if (d.a === "impc") return TX("Muat backup ini akan mengganti data pada kategori yang dipilih. Lanjutkan?");
  if (d.a === "saveAcc") {
    var account = findById(S.accounts, d.id),
      date = val("s_" + d.id + "_created");
    if (account && validDate(date) && date !== account.created && Object.keys(S.log[account.id] || {}).length)
      return TX("Perubahan Day 1 akan menggeser catatan harian akun ini. Lanjutkan?");
  }
  if (d.a === "saveQuick") {
    var removesCurrency = [].some.call(
      document.querySelectorAll('input[data-cvi][data-ac="' + d.id + '"]'),
      function (input) {
        return !input.value.trim() && (S.cval || {})[d.id] && S.cval[d.id][input.dataset.cvi] != null;
      },
    );
    if (removesCurrency) return TX("Simpan akan menghapus nilai currency region yang dikosongkan. Lanjutkan?");
  }
  return "";
}
document.addEventListener("click", function (ev) {
  var futureButton = ev.target.closest(".prog-show-future");
  if (futureButton) {
    ev.preventDefault();
    ev.stopPropagation();
    runClickAction(futureButton.dataset);
    save();
    render();
    return;
  }
  var t = ev.target.closest(
    "[data-cal],[data-tog],[data-ptog],[data-tab],[data-acc],[data-a],[data-delplan],[data-deljob],[data-deltodo]",
  );
  if (!t) return;
  var d = t.dataset;
  if (d.a === "cancelConfirm") {
    var cancelledAction = CONFIRM_ACTION;
    CONFIRM_ACTION = null;
    dlgClose();
    if (cancelledAction && cancelledAction.a === "clearCurrency") render();
    return;
  }
  if (d.a === "confirmAction") {
    if (!CONFIRM_ACTION) return;
    d = CONFIRM_ACTION;
    CONFIRM_ACTION = null;
    dlgClose();
  } else {
    var message = confirmMessage(d);
    if (message) {
      CONFIRM_ACTION = Object.assign({}, d);
      DLG = { kind: "confirm", message: message };
      dlgOpen();
      return;
    }
  }
  setPend(msgFor(d));
  if (d.a !== "undo")
    UNSNAP =
      d.delplan ||
      d.deljob ||
      d.deltodo ||
      d.a === "delCode" ||
      d.a === "clearDone" ||
      d.a === "checkZones" ||
      d.a === "uncheckZones" ||
      d.a === "clearCurrency" ||
      d.a === "impPlan" ||
      d.a === "impIdeal" ||
      (d.a === "saveAcc" && confirmMessage(d)) ||
      (d.a === "saveQuick" && confirmMessage(d)) ||
      (d.a === "delAcc" && DELC === d.id)
        ? JSON.stringify(S)
        : null;
  if (runClickAction(d) === false) return;
  save();
  render();
});
function removeById(key, id) {
  S[key] = (S[key] || []).filter(function (x) {
    return x.id !== id;
  });
}
function importPlanLines(raw) {
  raw.split("\n").forEach(function (r) {
    var p = r.split("|").map(function (x) {
        return x.trim();
      }),
      dy = +p[0];
    if (!dy || !p[2]) return;
    if (!TY[p[1]] && p[1] !== "job" && /^\d+$/.test(p[2])) {
      if (p[3]) {
        S.tips = S.tips || {};
        S.tips[dy] = p[3];
      }
      return;
    }
    if (p[1] === "job") {
      var jb = S.jobs.filter(function (x) {
          return x.name === p[2];
        })[0],
        jo = { day: dy, lv: +p[5] || 0, req: p[3] || "" };
      if (jb) Object.assign(jb, jo);
      else S.jobs.push(Object.assign({ id: uid(), name: p[2] }, jo));
      return;
    }
    var ty = TY[p[1]] ? p[1] : "event",
      ex = S.plan.filter(function (x) {
        return x.day === dy && x.name === p[2];
      })[0],
      tr = p[4] ? parseTiers(p[4]) : null,
      o = {
        type: ty,
        note: p[3] || "",
        tiers: tr,
        lv: +p[5] || 0,
        end: +p[6] || 0,
        every: +p[7] || 0,
        until: +p[8] || 0,
      };
    if (ex) Object.assign(ex, o);
    else S.plan.push(Object.assign({ id: uid(), day: dy, name: p[2] }, o));
  });
}
function importTipsLines(raw) {
  raw.split("\n").forEach(function (r) {
    if (r.indexOf("|") < 0) return;
    var p = r.split("|").map(function (x) {
        return x.trim();
      }),
      dy = +p[0];
    if (!dy) return;
    var tip = p.length >= 4 ? p[3] : p[1];
    if (!tip) return;
    S.tips = S.tips || {};
    S.tips[dy] = tip;
  });
}
function saveQuickEntry(id) {
  var qa = findById(S.accounts, id);
  if (!qa) return false;
  var qd = diff(qa.created, gd()) + 1;
  if (qd < 1) return false;
  var qv = readNumFields("q_" + qa.id + "_", ["cp", "lv", "dw"]);
  if (!qv) {
    toast(TX("Isi angka yang valid, misalnya 36K atau 1.8B."), 1);
    return false;
  }
  var cvs = [].slice.call(document.querySelectorAll('input[data-cvi][data-ac="' + qa.id + '"]')),
    cbad = cvs.some(function (i) {
      var v = pn(i.value);
      return typeof v === "number" && isNaN(v);
    });
  if (cbad) {
    toast(TX("Isi angka yang valid pada currency, misalnya 1.2K."), 1);
    return false;
  }
  ["cp", "lv", "dw"].forEach(function (f) {
    setL(qa.id, qd, f, qv[f]);
  });
  cvs.forEach(function (i) {
    var v = pn(i.value);
    S.cval = S.cval || {};
    S.cval[qa.id] = S.cval[qa.id] || {};
    if (v == null) delete S.cval[qa.id][i.dataset.cvi];
    else S.cval[qa.id][i.dataset.cvi] = v;
  });
  var qx = val("qt_" + qa.id);
  if (qx) pushTodo(qa.id, qx, val("qr_" + qa.id), val("qtl_" + qa.id));
  QEDIT = null;
  return true;
}
function saveDayEntry(dd) {
  var ac = acc().id,
    vals = readNumFields("e_", ["cp", "lv", "dw"]);
  if (!vals) {
    toast(TX("Isi angka yang valid, misalnya 36K atau 1.8B."), 1);
    return false;
  }
  ["cp", "lv", "dw"].forEach(function (f) {
    setL(ac, dd, f, vals[f]);
  });
  setL(ac, dd, "note", val("e_note"));
  EDIT = null;
  SCRT = "day" + dd;
  return true;
}
function toggleShownZones(shouldOpen) {
  var zoneState = (S.zoneOpened || {})[S.sel] || {},
    changed = false;
  S.zoneOpened = S.zoneOpened || {};
  S.zoneOpened[S.sel] = zoneState;
  (ZONES || [])
    .filter(function (z) {
      return zoneMatchesFilters(z, zoneState);
    })
    .forEach(function (z) {
      if (shouldOpen && !zoneState[z.id]) {
        zoneState[z.id] = 1;
        changed = true;
      } else if (!shouldOpen && zoneState[z.id]) {
        delete zoneState[z.id];
        changed = true;
      }
    });
  if (!changed) {
    PEND = null;
    UNSNAP = null;
  }
}
var CLICK_ACTIONS = {
  addPlan2: function () {
    var o = readPlan("pn_");
    if (!o) {
      toast(TX("Isi Day mulai dan nama jadwal."), 1);
      return false;
    }
    var ex = S.plan.filter(function (x) {
      return x.day === o.day && x.name === o.name;
    })[0];
    if (ex) {
      Object.assign(ex, o);
      setPend(TX("Jadwal dengan Day dan nama sama diperbarui"));
      return true;
    }
    o.id = uid();
    S.plan.push(o);
  },
  undo: function () {
    if (!UNDOS) return;
    S = JSON.parse(UNDOS);
    UNDOS = null;
    DELC = null;
    setPend(TX("Dikembalikan"));
  },
  pall: function () {
    S.pall = true;
    SCRT = null;
  },
  gotoset: function () {
    S.tab = "set";
  },
  moreDays: function () {
    S.more = (S.more || 0) + 30;
    SCRT = null;
  },
  clearDone: function () {
    S.todo = (S.todo || []).filter(function (x) {
      return !(x.acc === S.sel && x.done);
    });
  },
  checkZones: function () {
    toggleShownZones(true);
  },
  uncheckZones: function () {
    toggleShownZones(false);
  },
  clearCurrency: function (d) {
    if (!S.cval || !S.cval[d.id]) return;
    delete S.cval[d.id][d.cv];
    if (!Object.keys(S.cval[d.id]).length) delete S.cval[d.id];
  },
  pf: function (d) {
    PF = d.k;
  },
  trendM: function (d) {
    TRENDM = d.k;
  },
  progView: function (d) {
    PROGVIEW = d.view === "cards" ? "cards" : "table";
  },
  fillToday: function () {
    DLG = { kind:"progday", day:tdOf() };
    dlgOpen();
    return false;
  },
  fillProgDay: function (d) {
    DLG = { kind:"progday", day:+d.d };
    dlgOpen();
    return false;
  },
  progFuture: function () {
    PROGFUTURE = !PROGFUTURE;
  },
  progSeasonToggle: function (d) {
    PROGSEASONCOLLAPSED[d.id] = !PROGSEASONCOLLAPSED[d.id];
  },
  progEventsToggle: function () {
    PROGSEASONCOLLAPSED.upcomingEvents = !PROGSEASONCOLLAPSED.upcomingEvents;
  },
  progShowFuture: function (d) {
    PROGFUTURESEASONS[d.id] = !PROGFUTURESEASONS[d.id];
    if (PROGFUTURESEASONS[d.id]) PROGSEASONCOLLAPSED[d.id] = false;
  },
  editPlan: function (d) {
    PEDIT = d.id;
  },
  cancelPlan: function () {
    PEDIT = null;
  },
  savePlan: function (d) {
    var o2 = readPlan("pe_");
    if (!o2) {
      toast(TX("Isi Day dan nama jadwal."), 1);
      return false;
    }
    S.plan.forEach(function (x) {
      if (x.id === d.id) Object.assign(x, o2);
    });
    PEDIT = null;
  },
  addTodoQ: function (d) {
    var tq = val("qt_" + d.id);
    if (!tq) {
      toast(TX("Isi to-do dulu."), 1);
      return false;
    }
    pushTodo(d.id, tq, val("qr_" + d.id), val("qtl_" + d.id));
  },
  addTodo: function () {
    var tx = val("tdn");
    if (!tx) {
      toast(TX("Isi to-do dulu."), 1);
      return false;
    }
    pushTodo(S.sel, tx, val("tdr"), val("tdt"));
  },
  editTodo: function (d) {
    TEDIT = d.id;
  },
  cancelTodo: function () {
    TEDIT = null;
  },
  saveTodo: function (d) {
    var tx2 = val("tde");
    if (!tx2) {
      toast(TX("To-do tidak boleh kosong."), 1);
      return false;
    }
    (S.todo || []).forEach(function (x) {
      if (x.id === d.id) {
        x.text = tx2;
        x.region = val("tder");
        x.tool = val("tdet") || guessTool(tx2);
      }
    });
    TEDIT = null;
  },
  editDaily: function (d) {
    DEDIT = DEDIT === d.id ? null : d.id;
  },
  addDaily: function (d) {
    var name = val("dt_name_" + d.id);
    if (!name) {
      toast(TX("Nama tidak boleh kosong."), 1);
      return false;
    }
    S.dailyTasks = S.dailyTasks || [];
    S.dailyTasks.push({ id: "dt_" + uid(), name: name, time: val("dt_time_" + d.id) });
  },
  delDaily: function (d) {
    removeById("dailyTasks", d.id);
  },
  editQ: function (d) {
    QEDIT = d.id;
  },
  cancelQ: function () {
    QEDIT = null;
  },
  editAcc: function (d) {
    SEDIT = d.id;
    DELC = null;
  },
  cancelAcc: function () {
    SEDIT = null;
  },
  saveAcc: function (d) {
    saveAccForm(d.id);
    SEDIT = null;
  },
  addAcc: function () {
    var nid = "a" + uid();
    S.accounts.push({ id: nid, name: AccN(S.accounts.length + 1), server: "", created: gd(), start: gd() });
    SEDIT = nid;
    DELC = null;
  },
  delAcc: function (d) {
    if (S.accounts.length < 2) return false;
    if (DELC !== d.id) {
      DELC = d.id;
      PEND = null;
      return true;
    }
    delAccount(d.id);
    DELC = null;
  },
  calprev: function () {
    CAL.m = shiftM(CAL.m, -1);
    if (S.tab === "prog") CAL.sel = CAL.m + "-01";
  },
  calnext: function () {
    CAL.m = shiftM(CAL.m, 1);
    if (S.tab === "prog") CAL.sel = CAL.m + "-01";
  },
  caltoday: function () {
    CAL.m = gd().slice(0, 7);
    CAL.sel = gd();
  },
  calview: function (d) {
    CAL.view = d.view === "agenda" ? "agenda" : "month";
  },
  calfilter: function (d) {
    if (d.kind) CAL.filters[d.kind] = !CAL.filters[d.kind];
  },
  calgo: function (d) {
    S.tab = "prog";
    revealDay(+d.d);
  },
  calsave: function (d) {
    var day = +d.day,
      a = acc();
    if (day < 1) return false;
    ["cp","lv","dw"].forEach(function (f) {
      var input = document.getElementById("cal_" + f),
        raw = input ? input.value.trim() : "",
        value = f === "lv" ? (raw === "" ? null : +raw) : (raw === "" ? null : pn(raw));
      if (raw === "" || value == null || (typeof value === "number" && isNaN(value))) {
        if ((S.log[a.id] || {})[day]) delete S.log[a.id][day][f];
      } else setL(a.id, day, f, value);
    });
    var note = document.getElementById("cal_note"),
      noteValue = note ? note.value.trim() : "";
    if (noteValue) setL(a.id, day, "note", noteValue);
    else if ((S.log[a.id] || {})[day]) delete S.log[a.id][day].note;
    dlgClose();
  },
  saveProgDay: function (d) {
    var ok = saveDayEntry(+d.d);
    if (ok) dlgClose();
    return ok;
  },
  saveQuick: function (d) {
    return saveQuickEntry(d.id);
  },
  goto: function () {
    revealDay(tdOf());
  },
  jump: function () {
    var n2 = +val("jd");
    if (!n2 || n2 < 1) return false;
    revealDay(n2);
  },
  editDay: function (d) {
    EDIT = +d.d;
    OPEN[EDIT] = true;
    SCRT = "day" + EDIT;
  },
  cancelDay: function () {
    var e0 = EDIT;
    EDIT = null;
    SCRT = "day" + e0;
  },
  saveDay: function (d) {
    return saveDayEntry(+d.d);
  },
  impPlan: function () {
    importPlanLines(val("pi"));
  },
  paddT: function () {
    PADD = !PADD;
  },
  pimpT: function () {
    PIMP = !PIMP;
  },
  addJob2: function () {
    var jo = readJob("jb_");
    if (!jo) {
      toast(TX("Isi nama job change."), 1);
      return false;
    }
    jo.id = uid();
    S.jobs.push(jo);
    PO.jobs = true;
  },
  editJob: function (d) {
    JEDIT = d.id;
    PO.jobs = true;
  },
  cancelJob: function () {
    JEDIT = null;
  },
  saveJob: function (d) {
    var jo2 = readJob("je_");
    if (!jo2) {
      toast(TX("Isi nama job change."), 1);
      return false;
    }
    S.jobs.forEach(function (x) {
      if (x.id === d.id) Object.assign(x, jo2);
    });
    JEDIT = null;
  },
  impIdeal: function () {
    importTipsLines(val("im"));
  },
  addCode: function () {
    var r1 = addCodeObj(val("cn_code"), val("cn_rw"), val("cn_exp"));
    if (r1 < 1) {
      toast(r1 < 0 ? TX("Kode itu sudah ada.") : TX("Isi kode dulu."), 1);
      return false;
    }
  },
  cbulkT: function () {
    CBULK = !CBULK;
  },
  addCodes: function () {
    var ok = 0,
      dup = 0;
    val("cn_bulk")
      .split("\n")
      .forEach(function (r) {
        var q = r.split("|").map(function (x) {
            return x.trim();
          }),
          r2 = addCodeObj(q[0], q[1], q[2]);
        if (r2 > 0) ok++;
        else if (r2 < 0) dup++;
      });
    if (!ok) {
      toast(dup ? TX("Semua kode sudah ada.") : TX("Tidak ada kode untuk ditambahkan."), 1);
      return false;
    }
    setPend(Nn(ok, "kode") + TX(" ditambahkan") + (dup ? " (" + dup + TX(" duplikat dilewati)") : ""));
    CBULK = false;
  },
  editCode: function (d) {
    CEDIT = d.id;
  },
  cancelCode: function () {
    CEDIT = null;
  },
  saveCode: function (d) {
    var cc = val("ce_code");
    if (!cc) {
      toast(TX("Kode tidak boleh kosong."), 1);
      return false;
    }
    if (
      S.codes.some(function (c) {
        return c.id !== d.id && c.code.toLowerCase() === cc.toLowerCase();
      })
    ) {
      toast(TX("Kode itu sudah ada."), 1);
      return false;
    }
    S.codes.forEach(function (c) {
      if (c.id === d.id) {
        c.code = cc;
        c.reward = val("ce_rw");
        c.exp = val("ce_exp");
        c.forced = false;
      }
    });
    CEDIT = null;
  },
  delCode: function (d) {
    removeById("codes", d.id);
  },
  togExp: function (d) {
    var c = findById(S.codes, d.id);
    if (c) c.forced = !c.forced;
  },
  copyCode: function (d) {
    var cx = findById(S.codes, d.id);
    if (cx) copyWithToast(cx.code, TX("Kode disalin"));
    return false;
  },
  copyCodes: function () {
    var actC = S.codes.filter(function (c) {
      return !codeExpired(c);
    });
    if (!actC.length) return false;
    copyWithToast(
      actC
        .map(function (c) {
          return c.code;
        })
        .join("\n"),
      TX("Kode aktif disalin"),
    );
    return false;
  },
  bkcopy: function () {
    copyWithToast(JSON.stringify(backupObj()), TX("Backup disalin"), document.getElementById("bk"));
    markBackup();
    return false;
  },
  bkacc: function (d) {
    BKACC = d.k;
  },
  tbadd: function () {
    var sp1 = tbSpec();
    if (!sp1) return false;
    var w1 = document.getElementById("tbw");
    UNSNAP = JSON.stringify(S);
    setPend(TX("Baris ditambahkan"));
    sp1.add();
    TBSC = [1e9, w1 ? w1.scrollLeft : 0];
  },
  tbdel: function (d) {
    var sp2 = tbSpec(),
      r3 = sp2 && sp2.rows[+d.i];
    if (!r3) return false;
    var w2 = document.getElementById("tbw"),
      sn2 = JSON.stringify(S),
      er2 = sp2.del(r3);
    if (er2) {
      toast(TX(er2), 1);
      return false;
    }
    UNSNAP = sn2;
    setPend(TX("Baris dihapus"));
    TBSC = [w2 ? w2.scrollTop : 0, w2 ? w2.scrollLeft : 0];
  },
  opensave: function (d) {
    DLG = { kind: "save", scope: d.k, fb: null };
    dlgOpen();
    return false;
  },
  openload: function () {
    DLG = { kind: "load" };
    LD = { txt: "", stage: 1, err: "", sum: null, ct: null };
    dlgOpen();
    return false;
  },
  setupAccountsSave: function () {
    BKCAT = "accounts";
    DLG = { kind: "save", scope: "cat", fb: null };
    dlgOpen();
    return false;
  },
  setupAccountSave: function () {
    var select = document.getElementById("setupBackupAccount");
    BKCAT = "account";
    BKACCOUNT = select ? select.value : null;
    DLG = { kind: "save", scope: "cat", fb: null };
    dlgOpen();
    return false;
  },
  dlgx: function () {
    dlgClose();
    return false;
  },
  sv_json: function () {
    dlFile(".json");
    markBackup();
    return false;
  },
  sv_txt: function () {
    dlFile(".txt");
    markBackup();
    return false;
  },
  sv_copy: function () {
    copyText(JSON.stringify(savePayload()));
    markBackup();
    return false;
  },
  sv_tsv: function () {
    copyText(tsvText());
    return false;
  },
  ldprev: function () {
    var le = document.getElementById("ld_txt");
    if (le) LD.txt = le.value;
    ldPreview();
    return false;
  },
  ldback: function () {
    LD.stage = 1;
    LD.err = "";
    dlgOpen();
    return false;
  },
  ldgo: function () {
    try {
      UNSNAP = JSON.stringify(S);
      var ct3 = importAny(
        JSON.parse(
          String(LD.txt)
            .replace(/^\uFEFF/, "")
            .trim(),
        ),
      );
      setPend(catMsg(ct3) || TX("Data dipulihkan"));
      dlgClose();
    } catch (e) {
      LD.err = "Format data tidak dikenali atau tidak lengkap.";
      LD.stage = 1;
      dlgOpen();
      return false;
    }
  },
  imp: function () {
    return restoreFromJson(val("bk"));
  },
  impc: function () {
    return restoreFromJson(val("bkc2"));
  },
  bkcat: function () {
    copyWithToast(JSON.stringify(catData(BKCAT)), TX("Backup disalin"), document.getElementById("bkc2"));
    markBackup();
    return false;
  },
  xpSetTarget: function (d) {
    var xs = xpState(acc());
    xs.targetLv = Math.max(xs.curLv, +d.lv || xs.curLv);
  },
  xpSave: function () {
    var a = acc(),
      xs = xpState(a),
      cur = Math.floor(+val("xp_cur") || 0),
      target = Math.floor(+val("xp_tgt") || 0),
      max = xpMaxLevel(xs),
      mode = xs.useExact ? "exact" : "pct",
      pct = +val("xp_pct") || 0,
      exactText = val("xp_exact"),
      exact = exactText === "" ? 0 : pn(exactText),
      bedText = val("xp_bed"),
      bed = bedText === "" ? 0 : pn(bedText),
      req = xpForLevel(cur, +xs.customNextXp || 0);
    ["xp_cur_err","xp_tgt_err","xp_pct_err","xp_exact_err","xp_bed_err"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = "";
    });
    var ok = true;
    if (!cur || cur < 1 || cur > max) {
      document.getElementById("xp_cur_err").textContent = TX("Level saat ini tidak valid.");
      ok = false;
    }
    if (!target || target <= cur || target > max) {
      document.getElementById("xp_tgt_err").textContent = TX("Target harus lebih besar dari level saat ini dan tidak melebihi maksimum.");
      ok = false;
    }
    if (mode === "pct" && (pct < 0 || pct > 100)) {
      document.getElementById("xp_pct_err").textContent = TX("XP bar harus antara 0 sampai 100.");
      ok = false;
    }
    if (mode === "exact" && (typeof exact !== "number" || isNaN(exact) || exact < 0 || exact > req)) {
      document.getElementById("xp_exact_err").textContent = TX("Exact XP tidak boleh negatif atau melebihi kebutuhan level saat ini.");
      ok = false;
    }
    if (typeof bed !== "number" || isNaN(bed) || bed < 0) {
      document.getElementById("xp_bed_err").textContent = TX("Bed XP per jam tidak boleh negatif.");
      ok = false;
    }
    if (!ok) return false;
    xs.curLv = cur;
    xs.targetLv = target;
    xs.useExact = mode === "exact";
    xs.xpPct = mode === "pct" ? pct : xs.xpPct;
    xs.exactXp = mode === "exact" ? exact : xs.exactXp;
    xs.bedXpHr = bed || 0;
    xs.updatedAt = Date.now();
    xs.charPts = Math.round(cur * 100 + (mode === "pct" ? pct : 0));
    toast(TX("XP Counter diperbarui"));
  },
  xpRefresh: function () {
    var xs = xpState(acc());
    xs.updatedAt = Date.now();
    toast(TX("Data aktual digunakan"));
  },
};
function runClickAction(d) {
  if (d.tab) {
    S.tab = d.tab;
    EDIT = null;
    SCRT = d.tab === "prog" ? null : "day" + tdOf();
    RTOP = d.tab === "prog";
    document.body.classList.remove("nav-open");
    var navToggle = document.getElementById("navToggle");
    if (navToggle) navToggle.setAttribute("aria-expanded", "false");
    return true;
  }
  if (d.acc) {
    S.sel = d.acc;
    S.pall = false;
    EDIT = null;
    SCRT = null;
    RTOP = true;
    return true;
  }
  if (d.delplan) {
    removeById("plan", d.delplan);
    return true;
  }
  if (d.deljob) {
    removeById("jobs", d.deljob);
    return true;
  }
  if (d.deltodo) {
    removeById("todo", d.deltodo);
    return true;
  }
  if (d.tog) {
    var n = +d.tog;
    OPEN[n] = !OPEN[n];
    if (EDIT === n && !OPEN[n]) EDIT = null;
    return true;
  }
  if (d.cal) {
    CAL.sel = d.cal;
    DLG = { kind:"calendar", date:d.cal };
    dlgOpen();
    return false;
  }
  if (d.ptog) {
    PO[d.ptog] = d.open !== "1";
    return true;
  }
  var fn = CLICK_ACTIONS[d.a];
  return fn ? fn(d) : true;
}
document.addEventListener("change", function (ev) {
  var t = ev.target,
    d = t.dataset,
    a = acc();
  if (t.name === "xp_mode") {
    var exact = t.value === "exact";
    document.getElementById("xp_pct_wrap").style.display = exact ? "none" : "";
    document.getElementById("xp_exact_wrap").style.display = exact ? "" : "none";
    return;
  }
  if (d.seasonStart !== undefined) {
    S.seasonStarts = S.seasonStarts || {};
    S.seasonStarts[a.id] = S.seasonStarts[a.id] || {};
    S.seasonStarts[a.id][d.seasonStart] = S.seasonStarts[a.id][d.seasonStart] || {};
    var value = d.seasonField === "cp" ? pn(t.value) : (t.value === "" ? null : +t.value);
    if (t.value === "") delete S.seasonStarts[a.id][d.seasonStart][d.seasonField];
    else if (d.seasonField === "cp" ? typeof value === "number" && isFinite(value) : isFinite(value))
      S.seasonStarts[a.id][d.seasonStart][d.seasonField] = value;
    save();
    render();
    return;
  }
  if (d && d.tc !== undefined) {
    tbEdit(t);
    return;
  }
  if (t.id === "ld_file") {
    var lf = t.files && t.files[0];
    if (!lf) return;
    var lr = new FileReader();
    lr.onload = function () {
      LD.txt = String(lr.result || "");
      ldPreview();
    };
    lr.readAsText(lf);
    return;
  }
  if (t.id === "bkc") {
    BKCAT = t.value;
    render();
    return;
  } else if (t.id === "bkAccount") {
    BKACCOUNT = t.value;
    render();
    return;
  }
  if (t.id === "allView") {
    ALLVIEW = t.value;
    render();
    return;
  }
  if (t.id === "trendSeason") {
    TRENDSEASON = t.value;
    render();
    return;
  }
  if (t.id === "progViewSelect") {
    PROGVIEW = t.value === "cards" ? "cards" : "table";
    render();
    return;
  }
  if (t.id === "progSeasonFilter") {
    TRENDSEASON = t.value;
    render();
    return;
  }
  if (t.id === "progSort") {
    PROGSORT = t.value === "asc" ? "asc" : "desc";
    render();
    return;
  }
  if (t.id === "xpCategory") {
    S.xpCategory = t.value;
    render();
    return;
  }
  if (t.id === "tableMetric") {
    TBLMETRIC = t.value;
    render();
    return;
  }
  if (t.id === "tableOrder") {
    TBLORDER = t.value;
    render();
    return;
  }
  if (t.id === "tableAllAccounts") {
    TBLACCOUNTS = t.checked ? null : [];
    render();
    return;
  }
  if (d.tableAccount !== undefined) {
    var selectedIds =
      TBLACCOUNTS === null
        ? S.accounts.map(function (x) {
            return x.id;
          })
        : TBLACCOUNTS.slice(),
      selectedIndex = selectedIds.indexOf(d.tableAccount);
    if (t.checked && selectedIndex < 0) selectedIds.push(d.tableAccount);
    else if (!t.checked && selectedIndex >= 0) selectedIds.splice(selectedIndex, 1);
    TBLACCOUNTS = selectedIds.length === S.accounts.length ? null : selectedIds;
    render();
    return;
  }
  if (t.id === "tdt" || /^qtl_/.test(t.id)) {
    t.dataset.m = t.value ? "1" : "";
    return;
  }
  if (d.cv !== undefined) {
    var cvv = pn(t.value);
    if (typeof cvv === "number" && isNaN(cvv)) {
      toast(TX("Isi angka yang valid, misalnya 1.2K."), 1);
      render();
      return;
    }
    if (cvv == null && (S.cval || {})[S.sel] && S.cval[S.sel][d.cv] != null) {
      CONFIRM_ACTION = { a: "clearCurrency", id: S.sel, cv: d.cv };
      DLG = { kind: "confirm", message: confirmMessage(CONFIRM_ACTION) };
      dlgOpen();
      return;
    }
    S.cval = S.cval || {};
    S.cval[S.sel] = S.cval[S.sel] || {};
    if (cvv == null) delete S.cval[S.sel][d.cv];
    else S.cval[S.sel][d.cv] = cvv;
    t.value = cvv == null ? "" : fmt(cvv);
    save();
    toast(TX("Currency tersimpan"));
    return;
  }
  if (/^s_.+_path$/.test(t.id)) {
    var se2 = document.getElementById(t.id.replace("_path", "_stage"));
    if (se2) se2.innerHTML = stageOpts(CLS[t.value], 1);
    return;
  }
  if (t.id === "zoneRegionFilter") {
    ZF = t.value;
    render();
    return;
  }
  if (t.id === "zoneTypeFilter") {
    ZT = t.value;
    render();
    return;
  }
  if (t.id === "zoneOpenFilter") {
    ZO = t.value;
    render();
    return;
  }
  if (t.id === "zoneLevelFilter") {
    ZLV = t.checked;
    render();
    return;
  }
  if (t.id === "zoneOpenRegionFilter") {
    ZREG = t.checked;
    render();
    return;
  }
  if (t.id === "pq") {
    PQ = t.value.trim().toLowerCase();
    render();
    return;
  }
  if (/^pm_/.test(t.id)) {
    var pa = acc(),
      ps = primoState(pa),
      pxs = xpState(pa),
      pf = t.id.slice(3),
      valNum = Math.max(0, +t.value || 0);
    if (pf === "charPts") {
      ps.charLv = Math.floor(valNum / PRIMOSTAR_CFG.weights.char);
      pxs.xpPct = Math.round((valNum % PRIMOSTAR_CFG.weights.char) * 10) / 10;
    } else {
      ps[pf] = valNum;
    }
    save();
    render();
    return;
  }
  if (d.zoneOpen !== undefined) {
    S.zoneOpened = S.zoneOpened || {};
    S.zoneOpened[S.sel] = S.zoneOpened[S.sel] || {};
    if (t.checked) S.zoneOpened[S.sel][d.zoneOpen] = 1;
    else delete S.zoneOpened[S.sel][d.zoneOpen];
  } else if (d.dailyDone !== undefined) {
    var today = gd();
    S.dailyDone = S.dailyDone || {};
    if (!S.dailyDone[d.ac] || S.dailyDone[d.ac].date !== today) {
      S.dailyDone[d.ac] = { date: today, done: {} };
    }
    if (t.checked) S.dailyDone[d.ac].done[d.dailyDone] = 1;
    else delete S.dailyDone[d.ac].done[d.dailyDone];
  } else if (d.todo) {
    (S.todo || []).forEach(function (x) {
      if (x.id === d.todo) x.done = t.checked;
    });
  } else if (d.stam) {
    S.stamOff = !t.checked;
  } else if (d.rdm) {
    S.codes.forEach(function (c) {
      if (c.id === d.rdm) {
        c.red = c.red || {};
        if (t.checked) c.red[d.ac] = 1;
        else delete c.red[d.ac];
      }
    });
  } else return;
  save();
  render();
});
document.addEventListener("input", function (ev) {
  if (S.tab === "xp" && (ev.target.id === "xp_pct" || ev.target.id === "xp_exact" || ev.target.id === "xp_cur")) {
    var xs = xpState(acc()),
      cur = Math.max(1, Math.floor(+val("xp_cur") || +xs.curLv || 1)),
      req = xpForLevel(cur, +xs.customNextXp || 0),
      pctInput = document.getElementById("xp_pct"),
      exactInput = document.getElementById("xp_exact");
    if (ev.target.id === "xp_pct" && pctInput && exactInput) {
      var pct = Math.max(0, Math.min(100, +pctInput.value || 0));
      exactInput.value = Math.round(req * pct / 100);
    } else if (ev.target.id === "xp_exact" && pctInput && exactInput) {
      var exact = Math.max(0, +exactInput.value || 0);
      pctInput.value = req > 0 ? (exact / req * 100).toFixed(2).replace(/\.?0+$/, "") : "0";
    } else if (ev.target.id === "xp_cur") {
      var activePct = pctInput ? Math.max(0, Math.min(100, +pctInput.value || 0)) : 0;
      if (exactInput) exactInput.value = Math.round(req * activePct / 100);
    }
  }
  if (ev.target.id !== "zoneSearch") return;
  ZQ = ev.target.value;
  var start = ev.target.selectionStart;
  render();
  var input = document.getElementById("zoneSearch");
  if (input) {
    input.focus();
    input.setSelectionRange(start, start);
  }
});
window.addEventListener("storage", function (ev) {
  if (ev.key !== K) return;
  try {
    var n = JSON.parse(ev.newValue || "null");
    if (!n || !n.accounts) return;
    S = n;
    render();
    toast(TX("Data diperbarui dari tab lain"));
  } catch (e) {}
});
document.addEventListener("keydown", function (ev) {
  if (ev.key !== "Enter" && ev.key !== " ") return;
  var t = ev.target;
  if (!t || !t.matches || !t.matches("[data-cal],[data-tog],[data-ptog]")) return;
  ev.preventDefault();
  t.click();
});
setInterval(tick, 30000);
setInterval(function () {
  if (S.tab === "xp") render();
}, 60000);
document.addEventListener("visibilitychange", function () {
  if (!document.hidden && S.tab === "xp") render();
});
document.addEventListener("toggle", function (ev) {
  var target = ev.target,
    id = target && target.dataset ? target.dataset.progSeason : null;
  if (id) PROGSEASONCOLLAPSED[id] = !target.open;
  if (target && target.classList && target.classList.contains("prog-upcoming")) {
    PROGSEASONCOLLAPSED.upcomingEvents = !target.open;
  }
}, true);
render();

document.addEventListener("keydown", function (ev) {
  if (ev.key !== "Enter" || ev.isComposing) return;
  var t = ev.target;
  if (!t || t.tagName !== "INPUT" || t.type === "checkbox" || t.id === "pq") return;
  var id = t.id || "",
    sel = null;
  if (/^e_/.test(id)) sel = '[data-a="saveDay"]';
  else if (/^q_/.test(id)) sel = '[data-a="saveQuick"][data-id="' + id.split("_")[1] + '"]';
  else if (/^s_/.test(id)) sel = '[data-a="saveAcc"][data-id="' + id.split("_")[1] + '"]';
  else if (/^pn_/.test(id)) sel = '[data-a="addPlan2"]';
  else if (/^pe_/.test(id)) sel = '[data-a="savePlan"]';
  else if (/^jb_/.test(id)) sel = '[data-a="addJob2"]';
  else if (/^je_/.test(id)) sel = '[data-a="saveJob"]';
  else if (id === "jd") sel = '[data-a="jump"]';
  else if (/^ce_/.test(id)) sel = '[data-a="saveCode"]';
  var b = sel ? document.querySelector(sel) : null;
  if (!b) {
    var n = t.parentElement;
    while (n && n.id !== "view") {
      if ((n.classList.contains("form") || n.classList.contains("row")) && n.querySelector("[data-a]")) {
        b = n.querySelector("[data-a]");
        break;
      }
      n = n.parentElement;
    }
  }
  if (b) {
    ev.preventDefault();
    b.click();
  }
});
document.addEventListener("input", function (ev) {
  var t = ev.target;
  if (t && t.id === "tdn") {
    var s = document.getElementById("tdt");
    if (s && !s.dataset.m) s.value = guessTool(t.value);
  }
  if (t && /^qt_/.test(t.id)) {
    var s2 = document.getElementById("qtl_" + t.id.slice(3));
    if (s2 && !s2.dataset.m) s2.value = guessTool(t.value);
  }
});
