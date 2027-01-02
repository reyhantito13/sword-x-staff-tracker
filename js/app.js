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
function autoFillMissingDays() {
  if (!S || !Array.isArray(S.accounts) || !S.log) return;
  var today = gd(),
    changed = false;
  S.accounts.forEach(function (a) {
    if (!a || !a.created) return;
    var td = diff(a.created, today) + 1;
    if (td <= 1) return;
    var logs = S.log[a.id];
    if (!logs || typeof logs !== "object") return;
    var days = Object.keys(logs)
      .map(Number)
      .filter(function (n) { return n >= 1 && n < td; })
      .sort(function (x, y) { return x - y; });
    if (!days.length) return;
    var lastData = null;
    for (var d = days[0]; d < td; d++) {
      var cur = logs[d] || {};
      var hasAny = cur.cp != null || cur.lv != null || cur.dw != null;
      if (hasAny) {
        lastData = {
          cp: cur.cp != null ? cur.cp : lastData ? lastData.cp : null,
          lv: cur.lv != null ? cur.lv : lastData ? lastData.lv : null,
          dw: cur.dw != null ? cur.dw : lastData ? lastData.dw : null,
        };
      } else if (lastData) {
        logs[d] = logs[d] || {};
        if (lastData.cp != null) logs[d].cp = lastData.cp;
        if (lastData.lv != null) logs[d].lv = lastData.lv;
        if (lastData.dw != null) logs[d].dw = lastData.dw;
        logs[d].auto = 1;
        changed = true;
      }
    }
  });
  if (changed) {
    try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {}
  }
}
autoFillMissingDays();
var DEDIT = null;
function seedDailyTasks() {
  S.dailyTasks = S.dailyTasks || [];
  S.dailyDone = S.dailyDone || {};
  S.weeklyTasks = S.weeklyTasks || [];
  S.weeklyDone = S.weeklyDone || {};
  if (!S.seedW) {
    S.seedW = 1;
    [
      { id: "wt_visit", name: "Weekly visit quota" },
      { id: "wt_arena", name: "Weekly arena shop buy" },
      { id: "wt_guild", name: "Weekly guild shop buy" },
    ].forEach(function (t) {
      S.weeklyTasks.push(t);
    });
  }
  function seedClash() {
    if (S.seedGC) return;
    S.seedGC = 1;
    // days: 1 = Monday ... 5 = Friday
    S.dailyTasks.push({ id: "dt_gclash", name: "Guild Clash", time: "", days: [1, 3, 5] });
  }
  if (S.seedD) return seedClash();
  S.seedD = 1;
  [
    { id: "dt_conquest", name: "Conquest", time: "19:00" },
    { id: "dt_akane", name: "Klaim stamina Akane", time: "" },
    { id: "dt_dungeon", name: "Daily Dungeon", time: "" },
    { id: "dt_boss", name: "Guild Boss", time: "" },
  ].forEach(function (t) {
    S.dailyTasks.push(t);
  });
  seedClash();
}
seedDailyTasks();
// Monday (server day, 06:00 WIB) of the current week.
function weekKey() {
  var d = gd();
  return addD(d, -((new Date(d + "T00:00:00Z").getUTCDay() + 6) % 7));
}
function dailyDoneMap(accId, weekly) {
  var rec = ((weekly ? S.weeklyDone : S.dailyDone) || {})[accId];
  return rec && rec.date === (weekly ? weekKey() : gd()) && rec.done ? rec.done : {};
}
function weeklyCountMap(accId) {
  var rec = (S.weeklyDone || {})[accId];
  return rec && rec.date === weekKey() && rec.counts ? rec.counts : {};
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
// Open/closed state of All Accounts menus, kept across re-renders.
var ALLOPEN = {},
  TDY_EXPANDED = {};
function allOpenAttr(key, byDefault) {
  var k = ALLVIEW + ":" + key,
    open = k in ALLOPEN ? ALLOPEN[k] : byDefault;
  return ' data-all-open="' + esc(k) + '"' + (open ? " open" : "");
}
// Guild production tool: each purchase adds 24 h, up to 7 x 24 h remaining.
var GT_DAY = 864e5,
  GT_MAX = 7 * GT_DAY;
function guildToolLeft(accId) {
  return Math.max(0, (+(S.guildTool || {})[accId] || 0) - Date.now());
}
function setGuildTool(accId, ms) {
  S.guildTool = S.guildTool || {};
  if (ms > 0) S.guildTool[accId] = Date.now() + ms;
  else delete S.guildTool[accId];
}
function guildToolHtml(a) {
  var left = guildToolLeft(a.id),
    hasSet = !!(S.guildTool || {})[a.id],
    mins = Math.ceil(left / 6e4),
    d = Math.floor(mins / 1440),
    h = Math.floor((mins % 1440) / 60),
    m = mins % 60,
    id = esc(a.id),
    editing = DEDIT === "gt:" + a.id,
    isExpired = hasSet && left <= 0,
    isLow = left > 0 && left <= GT_DAY,
    text = left
      ? d + " " + TX("hari") + " " + h + TX(" j ") + m + TX(" m lagi")
      : TX(hasSet ? "Habis" : "Belum diatur"),
    tagCls = isExpired ? "tag short" : isLow ? "tag warn" : left > GT_DAY ? "tag live" : "tag warn",
    warnIcon = isExpired || isLow ? "⚠ " : "";
  var html =
    '<div class="row" style="padding:4px 0;gap:6px;font-size:13px"><span class="t">' + TX("Tools guild") + ' <span class="' + tagCls + '">' + warnIcon + text +
    '</span></span><button class="ib" data-a="gtAdd" data-id="' + id + '"' + (left + GT_DAY > GT_MAX ? " disabled" : "") + ">+24" + TX(" j ") +
    '</button><button class="ib" data-a="gtEdit" data-id="' + id + '" aria-label="' + TX("Atur sisa waktu") + '" title="' + TX("Atur sisa waktu") + '">' +
    (editing ? "✕" : "✎") + "</button></div>";
  if (!editing) return html;
  function input(key, label, value, max) {
    return '<label class="mu">' + label + ' <input type="number" inputmode="numeric" min="0" max="' + max + '" id="gt_' + key + "_" + id +
      '" value="' + value + '" style="width:70px"></label> ';
  }
  return html + '<div class="row" style="flex-wrap:wrap">' + input("d", TX("hari"), d, 7) + input("h", TX("jam"), h, 23) + input("m", TX("menit"), m, 59) +
    '<button class="ib" data-a="gtSave" data-id="' + id + '">✓</button></div>';
}
// Today's daily and weekly tasks for every account in compact tables.
var OVDONE_OPEN = false,
  WKDONE_OPEN = false;
function taskAppliesToAcc(t, accId) {
  return !Array.isArray(t.accs) || t.accs.indexOf(accId) >= 0;
}
function overviewBoxHtml(weekly) {
  var day = new Date(gd() + "T00:00:00Z").getUTCDay(),
    accounts = S.accounts.filter(function (a) {
      return diff(a.created, gd()) + 1 >= 1;
    }),
    tasks = ((weekly ? S.weeklyTasks : S.dailyTasks) || []).filter(function (t) {
      if (!weekly && t.days && t.days.indexOf(day) < 0) return false;
      return accounts.some(function (a) { return taskAppliesToAcc(t, a.id); });
    });
  if (!tasks.length || !accounts.length) return "";
  var maps = accounts.map(function (a) {
      return dailyDoneMap(a.id, weekly);
    }),
    wCounts = weekly ? accounts.map(function (a) {
      return weeklyCountMap(a.id);
    }) : [],
    totals = accounts.map(function (a) {
      return tasks.filter(function (t) { return taskAppliesToAcc(t, a.id); }).length;
    }),
    counts = maps.map(function (m, i) {
      return tasks.filter(function (t) {
        if (!taskAppliesToAcc(t, accounts[i].id)) return false;
        if (weekly && t.id === "wt_visit") {
          return (wCounts[i][t.id] != null ? +wCounts[i][t.id] : (m[t.id] ? 0 : 10)) <= 0;
        }
        return !!m[t.id];
      }).length;
    }),
    allDone = counts.every(function (c, i) {
      return c === totals[i];
    }),
    hidden = allDone
      ? !(weekly ? WKDONE_OPEN : OVDONE_OPEN)
      : !!(weekly ? S.wkOvHidden : S.ovHidden),
    tip = TX(hidden ? "Tampilkan detail" : "Sembunyikan detail"),
    title = weekly
      ? TX(allDone ? "Weekly semua akun selesai ✓" : "Weekly minggu ini")
      : TX(allDone ? "Daily semua akun selesai ✓" : "Daily hari ini"),
    html =
      '<div class="box ov-box"><div class="dh" style="gap:12px"><b>' +
      title +
      '</b><div style="display:flex;gap:4px"><button class="ib" data-a="openTaskMgr" data-wk="' + (weekly ? 1 : 0) + '" title="' + TX(weekly ? "Atur Weekly" : "Atur Daily") + '" aria-label="' + TX(weekly ? "Atur Weekly" : "Atur Daily") + '">⚙</button><button class="ib" data-a="toggleOverview" data-wk="' + (weekly ? 1 : 0) + '" data-done="' + (allDone ? 1 : 0) + '" title="' + tip + '" aria-label="' + tip +
      '" aria-expanded="' + !hidden + '">' + (hidden ? "▸" : "▾") + "</button></div></div>";
  if (hidden) return html + "</div>";
  var first = "position:sticky;left:0;background:var(--surface);text-align:left;padding-left:0;max-width:130px;white-space:normal;line-height:1.25",
    cell = "text-align:center;white-space:nowrap";
  html += '<div id="' + (weekly ? "wk_ov_scroll" : "ov_scroll") + '" style="overflow-x:auto"><table class="ov-table"><thead><tr><th style="' + first + '"></th>' +
    accounts.map(function (a) {
      return '<th class="ov-acc" style="' + cell + '" title="' + esc(a.name) + '">' + esc(a.name) + "</th>";
    }).join("") + "</tr></thead><tbody>";
  html += tasks.map(function (t) {
    var fullLabel = TX(t.name),
      shortLabel = weekly ? fullLabel.replace(/^Weekly\s+/i, "") : fullLabel;
    return '<tr><th scope="row" style="' + first + ';font-weight:400" title="' + esc(fullLabel) + '">' + esc(shortLabel) + "</th>" +
      accounts.map(function (a, i) {
        if (!taskAppliesToAcc(t, a.id)) return '<td class="mu" style="' + cell + '">—</td>';
        if (weekly && t.id === "wt_visit") {
          var v = wCounts[i][t.id] != null ? +wCounts[i][t.id] : (maps[i][t.id] ? 0 : 10);
          return '<td style="' + cell + '"><input type="number" class="ov-num' + (v <= 0 ? " is-done" : "") + '" min="0" max="10" inputmode="numeric" data-wk-count="' + esc(t.id) + '" data-ac="' + esc(a.id) + '" value="' + v + '" aria-label="' + esc(a.name + " - " + fullLabel) + ' (max 10)" title="' + v + ' ' + TX("sisa") + '"></td>';
        }
        return '<td style="' + cell + '"><label><input type="checkbox" data-daily-done="' + esc(t.id) +
          (weekly ? '" data-wk="1' : "") +
          '" data-ac="' + esc(a.id) + '" aria-label="' + esc(a.name + " - " + fullLabel) + '"' + (maps[i][t.id] ? " checked" : "") + "></label></td>";
      }).join("") + "</tr>";
  }).join("");
  html += '<tr><th scope="row" class="mu" style="' + first + '">' + TX("Selesai") + "</th>" +
    counts.map(function (c, i) {
      return '<td class="mu" style="' + cell + '">' + c + "/" + totals[i] + "</td>";
    }).join("") + "</tr>";
  return html + "</tbody></table></div></div>";
}
function dailyOverviewHtml() {
  var d = overviewBoxHtml(false),
    w = overviewBoxHtml(true);
  if (!d && !w) return "";
  return '<div class="ov-wrap">' + d + w + "</div>";
}
function dailyChecklistHtml(a, weekly) {
  var day = new Date(gd() + "T00:00:00Z").getUTCDay(),
    tasks = ((weekly ? S.weeklyTasks : S.dailyTasks) || []).filter(function (t) {
      return taskAppliesToAcc(t, a.id) && (weekly || !t.days || t.days.indexOf(day) >= 0);
    }),
    doneMap = dailyDoneMap(a.id, weekly),
    key = (weekly ? "w:" : "") + a.id,
    title = weekly ? "Weekly checklist" : "Daily checklist",
    editing = DEDIT === key,
    doneN = tasks.filter(function (t) {
      return !!doneMap[t.id];
    }).length;
  if (!tasks.length && !editing) return "";
  var h =
    '<details class="all-section daily-box"' + allOpenAttr((weekly ? "weekly:" : "daily:") + a.id, false) + "><summary>" +
    TX(title) +
    " (" +
    doneN +
    "/" +
    tasks.length +
    ')</summary><div class="daily-head"><button class="ib" data-a="editDaily" data-id="' +
    key +
    '" title="' +
    TX(editing ? "Tutup" : "Atur " + title.toLowerCase()) +
    '" aria-label="' +
    TX(editing ? "Tutup" : "Atur " + title.toLowerCase()) +
    '">' +
    (editing ? "✕" : "✎") +
    "</button></div>";
  // Edit mode lists every task, including ones not scheduled today.
  h += ((editing ? (weekly ? S.weeklyTasks : S.dailyTasks) : tasks) || [])
    .map(function (t) {
      if (editing) {
        var tid = esc(key + "_" + t.id);
        return (
          '<div class="row" style="gap:6px;flex-wrap:wrap"><input type="text" id="te_name_' + tid + '" value="' + esc(TX(t.name)) +
          '" aria-label="' + TX("Nama") + '" style="flex:1;min-width:140px">' +
          (weekly ? "" : '<input type="time" id="te_time_' + tid + '" value="' + esc(t.time || "") + '" style="width:120px">') +
          '<button class="ib" data-a="saveDaily" data-id="' + esc(t.id) + '" data-key="' + esc(key) + '" title="' + TX("Simpan") +
          '" aria-label="' + TX("Simpan") + '">✓</button><button class="ib" data-a="delDaily" data-id="' + esc(t.id) + '" title="' +
          TX("Hapus") + '" aria-label="' + TX("Hapus") + '">✕</button></div>'
        );
      }
      var checked = !!doneMap[t.id];
      return (
        '<div class="row"><label style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;cursor:pointer"><input type="checkbox" data-daily-done="' +
        esc(t.id) +
        (weekly ? '" data-wk="1' : "") +
        '" data-ac="' +
        esc(a.id) +
        '"' +
        (checked ? " checked" : "") +
        ' style="width:20px;height:20px"><span class="t"' +
        (checked ? ' style="text-decoration:line-through;color:var(--mu)"' : "") +
        ">" +
        esc(TX(t.name)) +
        dailyTimeTag(t.time, checked) +
        (t.id === "dt_gclash" ? ' <span class="mu">' + esc(S.guildClash.start + "-" + S.guildClash.end) + " WIB</span>" : "") +
        "</span></label></div>"
      );
    })
    .join("");
  if (editing) {
    h +=
      '<div class="form" style="margin:6px 0 0"><input type="text" id="dt_name_' +
      key +
      '" placeholder="' +
      TX(weekly ? "Tambah weekly task" : "Tambah daily task") +
      '"><input type="' + (weekly ? "hidden" : "time") + '" id="dt_time_' +
      key +
      '" style="width:120px"><button class="ib" data-a="addDaily" data-id="' +
      key +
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
function revealDay(day, block) {
  var t = Math.max(tdOf(), 0);
  if (day > t + Math.max(S.ahead, 14)) S.ahead = day - t;
  if (day < t - 30 - (S.more || 0)) S.more = t - day;
  OPEN[day] = true;
  (S.plan || []).forEach(function (p) {
    if (p.type !== "season") return;
    var end = p.end >= p.day ? p.end : t;
    if (day >= p.day && day <= end) {
      PROGSEASONCOLLAPSED[/Pre[- ]?Season/i.test(p.name || "") ? "pre" : p.id] = false;
    }
  });
  var firstSeason = (S.plan || []).filter(function (p) { return p.type === "season" && !/Pre[- ]?Season/i.test(p.name || ""); }).sort(function (x, y) { return x.day - y.day; })[0];
  if (!firstSeason || day < firstSeason.day) PROGSEASONCOLLAPSED.pre = false;
  SCRT = "day" + day;
  SCRT_BLOCK = block || "start";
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
  return findById(S.accounts, S.sel) || (S.accounts && S.accounts[0]) || { id: "", name: "", created: gd() };
}
function L(a, d) {
  return ((S.log || {})[a] || {})[d] || {};
}
// A newly recorded level for today restarts the XP estimate from that level.
function syncXpLevel(accId, day, lv) {
  var a = findById(S.accounts, accId);
  lv = Math.floor(+lv);
  if (!a || !(lv >= 1) || day !== diff(a.created, gd()) + 1) return;
  if (lv === +eff(accId, day, "lv")) return;
  var st = xpState(a),
    now = Date.now();
  if (lv > xpMaxLevel(st) || lv === xpEstimatedState(st, now).lv) return;
  st.curLv = lv;
  st.xpPct = 0;
  st.exactXp = 0;
  st.customNextXp = 0;
  if (!st.rateAt && st.updatedAt) st.rateAt = st.updatedAt;
  st.updatedAt = now;
}
function setL(a, d, f, v) {
  if (f === "lv") syncXpLevel(a, d, v);
  S.log[a] = S.log[a] || {};
  S.log[a][d] = S.log[a][d] || {};
  S.log[a][d][f] = v;
}
function last(a, f) {
  var l = (S.log || {})[a] || {},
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
function isDemoOnly() {
  return (S.accounts || []).length > 0 && S.accounts.every(function (a) {
    return a.id === "demo" || a.id === "demo2";
  });
}
function demoBannerHtml() {
  if (!isDemoOnly()) return "";
  return (
    '<div class="ban"><div class="mu">' +
    TX("Anda sedang melihat data contoh.") +
    ' <button class="btn o" data-a="startOwnAcc" style="padding:3px 10px;min-height:32px">' +
    TX("+ Buat akun saya") +
    "</button></div></div>"
  );
}
function navIconSvg(id) {
  var p = {
    all: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    prog: '<polyline points="3 17 9 11 13 15 21 7"/><polyline points="16 7 21 7 21 12"/>',
    xp: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    gth: '<polygon points="12 2 15 8.5 22 9.3 17 14 18.2 21 12 17.5 5.8 21 7 14 2 9.3 9 8.5 12 2"/>',
    food: '<path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><line x1="16" y1="3" x2="16" y2="7"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="3" y1="10" x2="21" y2="10"/>',
    todo: '<polyline points="9 11 12 14 21 5"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    codes: '<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/>',
    plan: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    setup: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    set: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  };
  return '<svg class="nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (p[id] || "") + "</svg>";
}
function tabs() {
  var groups = [
    {
      label: TX("Harian"),
      items: [
        ["all", TX("Semua akun")],
        ["prog", TX("Progres")],
        ["xp", "XP Counter"],
      ],
    },
    {
      label: TX("Perencanaan"),
      items: [
        ["gth", "GTH Planner"],
        ["food", "Food Tracker"],
        ["cal", TX("Kalender")],
        ["plan", TX("Jadwal")],
        ["todo", TX("Area Dibuka")],
        ["codes", "Gift Code"],
      ],
    },
    {
      label: TX("Sistem"),
      items: [
        ["setup", TX("Accounts Backup")],
        ["set", TX("Pengaturan")],
      ],
    },
  ];
  document.getElementById("tabs").innerHTML =
    '<div class="side-brand"><div class="side-brand-top"><div><b>Sword x Staff</b> <strong>Progression</strong></div>' +
    '<button type="button" class="ib side-close" data-a="closeNav" aria-label="' + TX("Tutup menu") + '" title="' + TX("Tutup menu") + '">✕</button></div>' +
    '<span class="side-reset" id="clock"></span>' +
    '<span class="side-storage" id="lsnote">' + TX("Data tersimpan di browser ini.") + "</span></div>" +
    groups
      .map(function (g) {
        return (
          '<div class="nav-group">' + esc(g.label) + "</div>" +
          g.items
            .map(function (t) {
              return (
                '<button role="tab" aria-selected="' +
                (S.tab === t[0] ? "true" : "false") +
                '" data-tab="' +
                t[0] +
                '" class="' +
                (S.tab === t[0] ? "on" : "") +
                '">' +
                navIconSvg(t[0]) +
                "<span>" +
                t[1] +
                "</span></button>"
              );
            })
            .join("")
        );
      })
      .join("");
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
  EDIT_FOCUS = null,
  SCRT = "day" + tdOf(),
  SCRT_BLOCK = "center";
function tdOf() {
  var a = acc();
  return a && a.created ? diff(a.created, gd()) + 1 : 1;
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
  ALLVIEW = "full",
  PROGVIEW = "cards",
  PROGSORT = "asc",
  PROGFUTURE = false,
  PROGSEASONCOLLAPSED = {},
  PROGFUTURESEASONS = {},
  RTOP = false;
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
// rateAt = last time the user saved XP Counter (level sync must not reset it).
function xpStaleDays(st, now) {
  var at = +(st.rateAt || st.updatedAt) || 0;
  if (!at || !(+st.bedXpHr > 0)) return 0;
  var days = Math.floor((now - at) / 86400000);
  return days >= 7 ? days : 0;
}
function xpStaleHtml(st) {
  var days = xpStaleDays(st, Date.now());
  return days
    ? '<p class="tag warn" style="flex-basis:100%">' + TX("Data XP Counter sudah lama. Cek Bed XP/jam lalu simpan.") + " (" + days + " " + TX("hari") + ")</p>"
    : "";
}
// Next dungeon / job / rank breakpoints, estimated from level only.
function etaShort(hours) {
  return "~" + (hours >= 24 ? Nn(Math.ceil(hours / 24), "hari") : fmtHours(hours));
}
// Items less than 3 days away, shown right under CP and level.
function urgentHtml(a, td) {
  function row(type, label, name, when) {
    return '<div class="ms up ' + type + '"><span class="mu">' + label + "</span> <b>" + esc(name) +
      '</b> <span class="tag warn">' + when + "</span></div>";
  }
  var html = upNext(td)
      .filter(function (x) {
        return x.d - td < 3;
      })
      .map(function (x) {
        return row(x.p.type, TY[x.p.type], x.p.name, dIn(x.d - td));
      })
      .join(""),
    st = xpState(a),
    rate = Math.max(0, +st.bedXpHr || 0);
  if (rate > 0)
    xpUpcomingItems(st).forEach(function (x) {
      if (x.category === "Opened Area" || x.req == null || x.req > xpMaxLevel(st)) return;
      var hours = xpRemainingToLevel(st, x.req) / rate;
      if (hours < 72)
        html += row(x.category.split(" ")[0].toLowerCase(), TX(x.category), x.name + " (Lv " + x.req + ")", esc(etaShort(hours)) + "*");
    });
  return html;
}
function xpBreakpointsHtml(a) {
  var st = xpState(a),
    rate = Math.max(0, +st.bedXpHr || 0),
    max = xpMaxLevel(st),
    timed = false;
  var rows = xpUpcomingItems(st)
    .filter(function (x) {
      return x.category !== "Opened Area" && x.req != null;
    })
    .map(function (x) {
      var eta = "";
      if (rate > 0 && x.req <= max) {
        timed = true;
        eta = ' <span class="tag warn">' + esc(etaShort(xpRemainingToLevel(st, x.req) / rate)) + "*</span>";
      }
      return '<div class="ms up ' + x.category.split(" ")[0].toLowerCase() + '"><span class="mu">' + TX(x.category) + "</span><b>" + esc(x.name) +
        '</b> <span class="mu">' + TX("Level") + " " + x.req + "</span>" + eta + "</div>";
    })
    .join("");
  if (!timed) return rows;
  var savedAt = st.rateAt || st.updatedAt;
  var updated = savedAt
    ? new Date(+savedAt).toLocaleDateString(LANG === "id" ? "id-ID" : "en-US", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short" })
    : "-";
  return rows + '<p class="mu" style="flex-basis:100%;margin:2px 0 0;font-size:13px">*' + TX("Estimasi. Perbarui XP Counter saat Bed XP/jam berubah.") + " " +
    TX("Terakhir diperbarui") + ": " + esc(updated) + "</p>" + xpStaleHtml(st);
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
var CEDIT = null,
  CBULK = false;
function addCodeObj(code, rw, exp, forced) {
  code = (code || "").trim();
  rw = (rw || "").trim();
  var tagMatch = code.match(/^(\S+)\s*\(([^)]+)\)\s*$/);
  if (tagMatch) {
    code = tagMatch[1];
    var tag = tagMatch[2].trim();
    if (/^expired$/i.test(tag)) forced = true;
    else if (!rw) rw = tag;
  }
  if (!code) return 0;
  var existing = S.codes.filter(function (c) {
    return c.code.toLowerCase() === code.toLowerCase();
  })[0];
  if (existing) {
    if (forced && !existing.forced) {
      existing.forced = true;
      return 2;
    }
    return -1;
  }
  var obj = {
    id: uid(),
    code: code,
    reward: rw,
    exp: /^\d{4}-\d{2}-\d{2}$/.test(exp || "") ? exp : "",
    added: gd(),
    red: {},
  };
  if (forced) obj.forced = true;
  S.codes.push(obj);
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
// Jobs opening on day d, plus (for today) earlier ones whose level is not reached yet.
function jobsForDay(a, d) {
  var today = diff(a.created, gd()) + 1,
    lv = Math.max(+eff(a.id, d, "lv") || 0, +(((S.xp || {})[a.id] || {}).curLv) || 0);
  return S.jobs.filter(function (j) {
    return j.day === d || (d === today && j.day > 0 && j.day < d && +j.lv > lv);
  });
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
            '</b> <span class="tag warn short">' +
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
  return { _cat: "schedule", plan: S.plan, jobs: S.jobs, tips: S.tips || {}, guildClash: S.guildClash || GUILD_CLASH_DEFAULT };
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
      S.guildClash = o.guildClash || JSON.parse(JSON.stringify(GUILD_CLASH_DEFAULT));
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
  ["log", "cval", "cnote", "zoneOpened", "xp", "gth", "gthGot", "seasonStarts", "dailyDone", "weeklyDone", "guildTool", "allHidden", "foodLog"].forEach(function (k) {
    if (o[k] && typeof o[k] === "object") {
      var nk = {};
      Object.keys(o[k]).forEach(function (a) {
        nk[remap(a)] = o[k][a];
      });
      o[k] = nk;
    }
  });
  (o.todo || []).forEach(function (t) {
    if (t && t.acc) t.acc = remap(t.acc);
  });
  ["dailyTasks", "weeklyTasks"].forEach(function (k) {
    (o[k] || []).forEach(function (t) {
      if (t && Array.isArray(t.accs)) t.accs = t.accs.map(remap);
    });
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
  if (S.log) delete S.log[id];
  if (S.cval) delete S.cval[id];
  if (S.zoneOpened) delete S.zoneOpened[id];
  if (S.xp) delete S.xp[id];
  if (S.gth) delete S.gth[id];
  if (S.gthGot) delete S.gthGot[id];
  if (S.seasonStarts) delete S.seasonStarts[id];
  if (S.dailyDone) delete S.dailyDone[id];
  if (S.weeklyDone) delete S.weeklyDone[id];
  if (S.guildTool) delete S.guildTool[id];
  if (S.allHidden) delete S.allHidden[id];
  if (S.foodLog) delete S.foodLog[id];
  (S.codes || []).forEach(function (c) {
    if (c.red) delete c.red[id];
  });
  S.todo = (S.todo || []).filter(function (x) {
    return x.acc !== id;
  });
  ["dailyTasks", "weeklyTasks"].forEach(function (k) {
    (S[k] || []).forEach(function (t) {
      if (t && Array.isArray(t.accs)) {
        t.accs = t.accs.filter(function (aid) { return aid !== id; });
      }
    });
  });
  if (S.sel === id && S.accounts.length) S.sel = S.accounts[0].id;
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
        else {
          syncXpLevel(r.acc, r.day, l);
          e.lv = l;
        }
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
  if (DLG.kind === "taskmgr") {
    var weekly = !!DLG.weekly;
    return (
      '<div class="dlgc"><div class="dh" style="margin-bottom:6px"><h2>' +
      TX(weekly ? "Atur Weekly" : "Atur Daily") +
      '</h2><button class="ib" data-a="dlgx" aria-label="' + TX("Tutup") + '">✕</button></div>' +
      '<p class="mu" style="margin:0 0 8px">' +
      TX("Pilih apakah setiap task berlaku untuk semua akun atau hanya akun tertentu.") +
      "</p>" +
      taskManagerSectionHtml(weekly) +
      '<div class="form" style="margin-top:12px"><button class="btn o" data-a="dlgx">' + TX("Tutup") + "</button></div></div>"
    );
  }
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
  jobsForDay(a, d).forEach(function (j) {
      var jt = jobTarget(a, j);
      h +=
        '<div class="ms job"><span class="mu">Job change</span> <b>' +
        esc(j.name) +
        (jt ? " \u2192 " + esc(jt) : "") +
        '</b> <span class="mu">' +
        (j.day === d ? TX("bisa dilakukan mulai hari ini") : TX("sejak") + " Day " + j.day) +
        (j.lv ? TX(" \u00b7 butuh Lv ") + j.lv : TX(" \u00b7 syarat belum dipublikasikan")) +
        (j.req ? " \u00b7 " + esc(j.req) : "") +
        "</span></div>";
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
    fl = l.cp != null || l.lv != null || l.dw != null,
    imp = dayImportant(a, d),
    hasEvents =
      !!imp ||
      !!(S.tips || {})[d] ||
      !!L(a.id, d - 1).note ||
      !!l.note ||
      S.plan.some(function (p) {
        return !isMulti(p) && hit(p, d);
      });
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
  if (d < td && !open && !fl && !hasEvents) {
    return (
      '<div class="day day-compact" id="day' +
      d +
      '"><div class="day-compact-main" data-tog="' +
      d +
      '" role="button" tabindex="0"><b>\u25b8 Day ' +
      d +
      '</b><span class="mu"> · ' +
      fdate(addD(a.created, d - 1), false) +
      '</span></div><div class="day-compact-right"><span class="tag warn">' +
      TX("belum diisi") +
      "</span>" +
      btns +
      "</div></div>"
    );
  }
  return (
    '<div class="day' +
    (isT ? " today" : "") +
    (ed ? " editing" : "") +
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
    imp +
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
  var bp = xpBreakpointsHtml(a);
    var ur = up.length || bp
    ? '<details class="all-section daily-box"' + allOpenAttr("up:" + a.id, false) + "><summary>" + TX("Akan datang") +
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
      bp +
      "</div></details>"
    : "";
  var l2 = tdy
    ? '<div class="all-section"><div class="mu" style="font-weight:600;font-size:12px;margin:6px 0 2px">' + TX("Hari ini") + "</div>" + tdy + "</div>"
    : "";
  var r2 = cs.length
    ? '<details class="all-section daily-box"' + allOpenAttr("cur:" + a.id, false) + "><summary>Currency region (" + cs.length +
      ')</summary><div class="a2r full"><div class="currency-list">' +
      cs
        .map(function (r) {
          return '<div class="cr"><span>' + esc(r) + "</span><b>" + fmt(curVal(a.id, r)) + "</b></div>";
        })
        .join("") +
      "</div></div></details>"
    : "";
  return l2 + urgentHtml(a, td) + ur + r2;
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
  var navBackdrop = ev.target && ev.target.closest ? ev.target.closest("#navBackdrop, [data-a=\"closeNav\"]") : null;
  if (navBackdrop) {
    document.body.classList.remove("nav-open");
    var toggle = document.getElementById("navToggle");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
    return;
  }
  var stBtn = ev.target && ev.target.closest ? ev.target.closest("[data-set-theme]") : null;
  if (stBtn) {
    var m0 = document.getElementById("themeMenu"),
      tb0 = document.getElementById("themeBtn");
    if (m0) m0.hidden = true;
    if (tb0) tb0.setAttribute("aria-expanded", "false");
    setTheme(stBtn.dataset.setTheme);
    return;
  }
  var b = ev.target && ev.target.closest ? ev.target.closest("#themeBtn") : null;
  if (b) {
    var menu = document.getElementById("themeMenu");
    if (menu) {
      var willOpen = menu.hidden;
      menu.hidden = !willOpen;
      b.setAttribute("aria-expanded", willOpen ? "true" : "false");
    }
    return;
  }
  var openMenu = document.getElementById("themeMenu");
  if (openMenu && !openMenu.hidden && (!ev.target || !ev.target.closest || !ev.target.closest(".theme-wrap"))) {
    openMenu.hidden = true;
    var tb = document.getElementById("themeBtn");
    if (tb) tb.setAttribute("aria-expanded", "false");
  }
});
function render() {
  tabs();
  var pageTitles = {
    all: "All accounts",
    prog: "Progress",
    xp: "XP Counter",
    gth: "GTH Planner",
    food: "Food Tracker",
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
      gth: vGth,
      food: vFood,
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
    var se = document.getElementById(SCRT),
      blk = SCRT_BLOCK || "start";
    SCRT = null;
    SCRT_BLOCK = "start";
    if (se) se.scrollIntoView({ block: blk });
  }
  if (EDIT_FOCUS) {
    var ef = EDIT_FOCUS;
    EDIT_FOCUS = null;
    requestAnimationFrame(function () {
      var card = ef.card ? document.getElementById(ef.card) : null;
      if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      var inp = ef.input ? document.getElementById(ef.input) : null;
      if (inp) {
        try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); }
        if (inp.select) inp.select();
      }
    });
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
    S.tab = "setup";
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
  gtAdd: function (d) {
    var left = guildToolLeft(d.id);
    if (left + GT_DAY > GT_MAX) return false;
    setGuildTool(d.id, left + GT_DAY);
  },
  gtEdit: function (d) {
    DEDIT = DEDIT === "gt:" + d.id ? null : "gt:" + d.id;
  },
  gtSave: function (d) {
    var n = function (k) {
        return Math.max(0, Math.floor(+val("gt_" + k + "_" + d.id) || 0));
      },
      ms = n("d") * GT_DAY + n("h") * 36e5 + n("m") * 6e4;
    if (ms > GT_MAX) {
      toast(TX("Maksimal 7 hari."), 1);
      return false;
    }
    setGuildTool(d.id, ms);
    DEDIT = null;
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
    if (d.id.indexOf("w:") === 0) {
      S.weeklyTasks.push({ id: "wt_" + uid(), name: name });
      return;
    }
    S.dailyTasks = S.dailyTasks || [];
    S.dailyTasks.push({ id: "dt_" + uid(), name: name, time: val("dt_time_" + d.id) });
  },
  foodInc: function (d) {
    var a = acc();
    setFoodCount(a.id, d.id, foodCount(a.id, d.id) + 1);
  },
  foodDec: function (d) {
    var a = acc();
    setFoodCount(a.id, d.id, foodCount(a.id, d.id) - 1);
  },
  gthSave: function () {
    var raw = val("gth_energy"),
      a = acc();
    if (raw === "" || !(+raw >= 0)) return false;
    var k = gthState(a).k,
      take = ((S.gth || {})[a.id] || {}).take || {};
    // The new number already reflects anything taken this week.
    delete take[k];
    S.gth = S.gth || {};
    S.gth[a.id] = {
      v: Math.floor(+raw),
      k: k,
      d: diff(a.created, gd()) + 1,
      m: Math.max(0, Math.floor(+val("gth_mission") || 0)),
      take: take,
    };
    toast(TX("Tersimpan"));
  },
  gthTake: function (d) {
    var rec = (S.gth || {})[acc().id];
    if (!rec) {
      toast(TX("Isi energy dulu."), 1);
      return false;
    }
    rec.take = rec.take || {};
    if (rec.take[d.week]) delete rec.take[d.week];
    else rec.take[d.week] = 1;
  },
  gthGot: function (d) {
    var id = acc().id,
      was = gthGot(id, d.week);
    S.gthGot = S.gthGot || {};
    S.gthGot[id] = S.gthGot[id] || {};
    S.gthGot[id][d.week] = was ? 0 : 1;
  },
  syncUp: function () {
    if (SxsSync.readForm()) SxsSync.pushPrivate(false, true);
    return false;
  },
  syncDown: function () {
    if (SxsSync.readForm()) SxsSync.pullPrivate(true);
    return false;
  },
  syncForce: function () {
    if (SxsSync.readForm()) SxsSync.pushPrivate(true, true);
    return false;
  },
  syncOff: function () {
    SxsSync.saveCfg({});
    toast(TX("Sinkronisasi diputus"));
    return true;
  },
  openTaskMgr: function (d) {
    DLG = { kind: "taskmgr", weekly: d.wk === "1" };
    dlgOpen();
    return false;
  },
  saveTaskMgr: function (d) {
    var weekly = d.wk === "1",
      kind = weekly ? "weekly" : "daily",
      t = findById((weekly ? S.weeklyTasks : S.dailyTasks) || [], d.id),
      p = "tm_" + kind + "_" + d.id,
      name = val(p + "_name");
    if (!t) return false;
    if (!name) {
      toast(TX("Nama tidak boleh kosong."), 1);
      return false;
    }
    if (name !== TX(t.name)) t.name = name;
    if (!weekly) t.time = val(p + "_time");
    var scopeEl = document.querySelector('input[name="' + p + '_scope"]:checked');
    if (scopeEl && scopeEl.value === "sel") {
      t.accs = [].map.call(document.querySelectorAll('input[data-tm-acc="' + p + '"]:checked'), function (c) {
        return c.value;
      });
    } else {
      delete t.accs;
    }
    toast(TX("Tersimpan"));
    if (DLG && DLG.kind === "taskmgr") setTimeout(dlgOpen, 0);
  },
  delTaskMgr: function (d) {
    removeById(d.wk === "1" ? "weeklyTasks" : "dailyTasks", d.id);
    if (DLG && DLG.kind === "taskmgr") setTimeout(dlgOpen, 0);
  },
  addTaskMgr: function (d) {
    var weekly = d.wk === "1",
      kind = weekly ? "weekly" : "daily",
      name = val("tm_new_" + kind + "_name");
    if (!name) {
      toast(TX("Nama tidak boleh kosong."), 1);
      return false;
    }
    if (weekly) {
      S.weeklyTasks = S.weeklyTasks || [];
      S.weeklyTasks.push({ id: "wt_" + uid(), name: name });
    } else {
      S.dailyTasks = S.dailyTasks || [];
      S.dailyTasks.push({ id: "dt_" + uid(), name: name, time: val("tm_new_daily_time") });
    }
    toast(TX("Daily task ditambahkan"));
    if (DLG && DLG.kind === "taskmgr") setTimeout(dlgOpen, 0);
  },
  toggleOverview: function (d) {
    if (d.wk === "1") {
      if (d.done === "1") WKDONE_OPEN = !WKDONE_OPEN;
      else S.wkOvHidden = !S.wkOvHidden;
    } else {
      if (d.done === "1") OVDONE_OPEN = !OVDONE_OPEN;
      else S.ovHidden = !S.ovHidden;
    }
  },
  togTdy: function (d) {
    TDY_EXPANDED[d.id] = !TDY_EXPANDED[d.id];
  },
  toggleAcc: function (d) {
    S.allHidden = S.allHidden || {};
    if (S.allHidden[d.id]) delete S.allHidden[d.id];
    else S.allHidden[d.id] = 1;
  },
  saveDaily: function (d) {
    var weekly = d.id.indexOf("wt_") === 0 || d.key.indexOf("w:") === 0,
      t = findById((weekly ? S.weeklyTasks : S.dailyTasks) || [], d.id),
      name = val("te_name_" + d.key + "_" + d.id);
    if (!t) return false;
    if (!name) {
      toast(TX("Nama tidak boleh kosong."), 1);
      return false;
    }
    // Keep the original key when unchanged, so built-in names stay translatable.
    if (name !== TX(t.name)) t.name = name;
    if (!weekly) t.time = val("te_time_" + d.key + "_" + d.id);
    toast(TX("Tersimpan"));
  },
  delDaily: function (d) {
    removeById(d.id.indexOf("wt_") === 0 ? "weeklyTasks" : "dailyTasks", d.id);
  },
  editQ: function (d) {
    QEDIT = d.id;
    EDIT_FOCUS = { card: "qcard_" + d.id, input: "q_" + d.id + "_cp" };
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
  startOwnAcc: function () {
    var nid = "a" + uid();
    S.accounts.push({ id: nid, name: AccN(S.accounts.length + 1), server: "", created: gd(), start: gd() });
    S.sel = nid;
    S.tab = "setup";
    SEDIT = nid;
    DELC = null;
    RTOP = true;
  },
  closeNav: function () {
    document.body.classList.remove("nav-open");
    var toggle = document.getElementById("navToggle");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
    return false;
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
    revealDay(tdOf(), "center");
  },
  jumpDay1: function () {
    revealDay(1, "start");
  },
  jump: function () {
    var n2 = +val("jd");
    if (!n2 || n2 < 1) return false;
    revealDay(n2);
  },
  editDay: function (d) {
    EDIT = +d.d;
    OPEN[EDIT] = true;
    SCRT = null;
    EDIT_FOCUS = { card: "day" + EDIT, input: "e_cp" };
  },
  cancelDay: function () {
    EDIT = null;
    SCRT = null;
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
      req = 0;
    // Untouched level/XP fields: save the live estimate so gained Bed XP is kept.
    var live = xpFormState(xs);
    if (xpFieldsUntouched(["xp_cur", "xp_pct", "xp_exact"])) {
      cur = live.lv;
      pct = live.req > 0 ? Math.min(100, (live.xp / live.req) * 100) : 0;
      exact = Math.min(live.xp, live.req);
    }
    req = xpForLevel(cur, cur === +xs.curLv ? +xs.customNextXp || 0 : 0);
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
    if (cur !== +xs.curLv) xs.customNextXp = 0;
    xs.curLv = cur;
    xs.targetLv = target;
    xs.useExact = mode === "exact";
    xs.xpPct = mode === "pct" ? pct : xs.xpPct;
    xs.exactXp = mode === "exact" ? exact : xs.exactXp;
    xs.bedXpHr = bed || 0;
    xs.updatedAt = Date.now();
    xs.rateAt = xs.updatedAt;
    xs.charPts = Math.round(cur * 100 + (mode === "pct" ? pct : 0));
    toast(TX("XP Counter diperbarui"));
  },
  xpRefresh: function () {
    toast(TX("Estimasi diperbarui"));
  },
};
function runClickAction(d) {
  if (d.tab) {
    S.tab = d.tab;
    EDIT = null;
    SCRT = d.tab === "prog" ? "day" + tdOf() : null;
    SCRT_BLOCK = "center";
    RTOP = d.tab !== "prog";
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
  if (t.dataset && t.dataset.tmScope) {
    var p = t.dataset.tmScope,
      parts = p.split("_"),
      weekly = parts[1] === "weekly",
      id = parts.slice(2).join("_"),
      tsk = findById((weekly ? S.weeklyTasks : S.dailyTasks) || [], id);
    if (tsk) {
      if (t.value === "sel") {
        if (!Array.isArray(tsk.accs)) tsk.accs = S.accounts.map(function (a) { return a.id; });
      } else {
        delete tsk.accs;
      }
      save();
      render();
      if (DLG && DLG.kind === "taskmgr") dlgOpen();
    }
    return;
  }
  if (t.dataset && t.dataset.tmAcc) {
    var p2 = t.dataset.tmAcc,
      parts2 = p2.split("_"),
      weekly2 = parts2[1] === "weekly",
      id2 = parts2.slice(2).join("_"),
      tsk2 = findById((weekly2 ? S.weeklyTasks : S.dailyTasks) || [], id2);
    if (tsk2) {
      tsk2.accs = [].map.call(document.querySelectorAll('input[data-tm-acc="' + p2 + '"]:checked'), function (c) {
        return c.value;
      });
      save();
    }
    return;
  }
  if (t.dataset && t.dataset.foodCnt) {
    setFoodCount(acc().id, t.dataset.foodCnt, t.value);
    save();
    render();
    return;
  }
  if (t.dataset && t.dataset.foodTgt) {
    var fItem = findById(foodList(), t.dataset.foodTgt);
    if (fItem) {
      fItem.target = Math.max(1, Math.floor(+t.value || 10));
      save();
      render();
    }
    return;
  }
  if (t.id === "progUpCat") {
    PROGUPCAT = t.value;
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
    var today = d.wk ? weekKey() : gd(),
      store = d.wk ? "weeklyDone" : "dailyDone";
    S[store] = S[store] || {};
    if (!S[store][d.ac] || S[store][d.ac].date !== today) {
      S[store][d.ac] = { date: today, done: {} };
    }
    if (t.checked) S[store][d.ac].done[d.dailyDone] = 1;
    else delete S[store][d.ac].done[d.dailyDone];
  } else if (d.wkCount !== undefined) {
    var wk = weekKey(),
      val = Math.max(0, Math.min(10, Math.floor(Number(t.value) || 0)));
    S.weeklyDone = S.weeklyDone || {};
    if (!S.weeklyDone[d.ac] || S.weeklyDone[d.ac].date !== wk) {
      S.weeklyDone[d.ac] = { date: wk, done: {}, counts: {} };
    }
    S.weeklyDone[d.ac].counts = S.weeklyDone[d.ac].counts || {};
    S.weeklyDone[d.ac].counts[d.wkCount] = val;
    if (val <= 0) S.weeklyDone[d.ac].done[d.wkCount] = 1;
    else delete S.weeklyDone[d.ac].done[d.wkCount];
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
  // Keep scroll positions (and focus for weekly counter) across the re-render.
  var ov = document.getElementById("ov_scroll"),
    ovLeft = ov ? ov.scrollLeft : 0,
    wkov = document.getElementById("wk_ov_scroll"),
    wkovLeft = wkov ? wkov.scrollLeft : 0,
    rightPane = document.querySelector(".all-main-right"),
    rightTop = rightPane ? rightPane.scrollTop : 0,
    winY = window.scrollY,
    refocusWk = d.wkCount !== undefined ? { id: d.wkCount, ac: d.ac } : null;
  render();
  ov = document.getElementById("ov_scroll");
  if (ov) ov.scrollLeft = ovLeft;
  wkov = document.getElementById("wk_ov_scroll");
  if (wkov) wkov.scrollLeft = wkovLeft;
  rightPane = document.querySelector(".all-main-right");
  if (rightPane) rightPane.scrollTop = rightTop;
  if (winY) window.scrollTo(0, winY);
  if (refocusWk) {
    var inp = document.querySelector(
      'input[data-wk-count="' + refocusWk.id + '"][data-ac="' + refocusWk.ac + '"]'
    );
    if (inp) inp.focus({ preventScroll: true });
  }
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
  if (ev.target.id === "progUpSearch") {
    PROGUPQ = ev.target.value;
    var pStart = ev.target.selectionStart;
    render();
    var pInput = document.getElementById("progUpSearch");
    if (pInput) {
      pInput.focus();
      pInput.setSelectionRange(pStart, pStart);
    }
    return;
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
  if (ev.key === "Escape" && document.body.classList.contains("nav-open")) {
    document.body.classList.remove("nav-open");
    var toggle = document.getElementById("navToggle");
    if (toggle) {
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    }
    return;
  }
  if (ev.key !== "Enter" && ev.key !== " ") return;
  var t = ev.target;
  if (!t || !t.matches || !t.matches("[data-cal],[data-tog],[data-ptog]")) return;
  ev.preventDefault();
  t.click();
});
setInterval(tick, 30000);
setInterval(xpTick, 60000);
document.addEventListener("visibilitychange", function () {
  if (!document.hidden) xpTick();
});
document.addEventListener("toggle", function (ev) {
  var target = ev.target,
    id = target && target.dataset ? target.dataset.progSeason : null;
  if (id) PROGSEASONCOLLAPSED[id] = !target.open;
  var allKey = target && target.dataset ? target.dataset.allOpen : null;
  if (allKey) ALLOPEN[allKey] = target.open;
  if (target && target.classList && target.classList.contains("prog-upcoming")) {
    PROGSEASONCOLLAPSED.upcomingEvents = !target.open;
  }
}, true);
render();
(function () {
  var btn = document.getElementById("backTopBtn");
  if (!btn) return;
  function syncTopBtn() {
    btn.classList.toggle("on", window.scrollY > 240);
  }
  window.addEventListener("scroll", syncTopBtn, { passive: true });
  btn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  syncTopBtn();
})();
if (typeof _sxsCorruptRecovered !== "undefined" && _sxsCorruptRecovered) {
  toast(TX("Data browser rusak dan dicadangkan; aplikasi dimulai ulang."), 1);
}

document.addEventListener("keydown", function (ev) {
  if (ev.key === "Escape" && !document.getElementById("dlg")) {
    var et = ev.target;
    if (et && et.id && /^q_/.test(et.id) && QEDIT) {
      var cq = document.querySelector('[data-a="cancelQ"]');
      if (cq) {
        ev.preventDefault();
        cq.click();
        return;
      }
    }
    if (et && et.id && /^e_/.test(et.id) && EDIT != null) {
      var cd = document.querySelector('[data-a="cancelDay"]');
      if (cd) {
        ev.preventDefault();
        cd.click();
        return;
      }
    }
  }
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
