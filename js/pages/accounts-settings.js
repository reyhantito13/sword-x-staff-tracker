function vSetup() {
  var today = gd();
  return (
    '<div class="dh" style="margin-bottom:6px"><h2 style="margin:0">' +
    TX("Akun") +
    '</h2><button class="btn o" data-a="addAcc" style="height:30px;min-height:30px;padding:0 12px;font-size:13px">' +
    TX("+ Tambah akun") +
    "</button></div>" +
    '<p class="mu">' +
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
    '</b><p class="mu">' + TX("Pilih cakupan backup akun.") + "</p>" + bkRemindHtml() +
    '<div class="form"><button class="btn" data-a="opensave" data-k="full">' + TX("Backup lengkap") + '</button><button class="btn o" data-a="setupAccountsSave">' +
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
    "</button></div></div>"
  );
}
var QEDIT = null;

function taskManagerSectionHtml(weekly) {
  var list = (weekly ? S.weeklyTasks : S.dailyTasks) || [],
    kind = weekly ? "weekly" : "daily",
    title = weekly ? "Weekly checklist" : "Daily checklist";
  function scopeHtml(prefix, accs) {
    var all = !Array.isArray(accs);
    return (
      '<div class="tm-scope" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px">' +
      '<label class="compare-chip"><input type="radio" name="' + prefix + '_scope" value="all"' + (all ? " checked" : "") + ' data-tm-scope="' + prefix + '"> ' + TX("Semua akun") + "</label>" +
      '<label class="compare-chip"><input type="radio" name="' + prefix + '_scope" value="sel"' + (!all ? " checked" : "") + ' data-tm-scope="' + prefix + '"> ' + TX("Akun dipilih") + "</label>" +
      (!all
        ? '<div class="compare-account-options" style="width:100%;margin-top:4px">' +
          S.accounts
            .map(function (a) {
              var on = accs.indexOf(a.id) >= 0;
              return (
                '<label class="compare-chip"><input type="checkbox" data-tm-acc="' + prefix + '" value="' + esc(a.id) + '"' + (on ? " checked" : "") + "> " + esc(a.name) + "</label>"
              );
            })
            .join("") +
          "</div>"
        : "") +
      "</div>"
    );
  }
  return (
    '<div style="margin-top:12px"><div class="mu" style="font-weight:600;margin-bottom:6px">' + TX(title) + "</div>" +
    (list.length
      ? list
          .map(function (t) {
            var p = "tm_" + kind + "_" + esc(t.id);
            return (
              '<div class="row" style="flex-direction:column;align-items:stretch;gap:4px">' +
              '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">' +
              '<input type="text" id="' + p + '_name" value="' + esc(TX(t.name)) + '" aria-label="' + TX("Nama") + '" style="flex:1 1 160px">' +
              (weekly ? "" : '<input type="time" id="' + p + '_time" value="' + esc(t.time || "") + '" style="width:120px">') +
              '<button class="ib" data-a="saveTaskMgr" data-id="' + esc(t.id) + '" data-wk="' + (weekly ? 1 : 0) + '" title="' + TX("Simpan") + '" aria-label="' + TX("Simpan") + '">✓</button>' +
              '<button class="ib" data-a="delTaskMgr" data-id="' + esc(t.id) + '" data-wk="' + (weekly ? 1 : 0) + '" title="' + TX("Hapus") + '" aria-label="' + TX("Hapus") + '">🗑</button>' +
              "</div>" +
              scopeHtml(p, t.accs) +
              "</div>"
            );
          })
          .join("")
      : '<div class="empty">' + TX("Belum ada data.") + "</div>") +
    '<div class="form" style="margin-top:8px;align-items:center"><input type="text" id="tm_new_' + kind + '_name" placeholder="' + TX(weekly ? "Tambah weekly task" : "Tambah daily task") + '">' +
    (weekly ? "" : '<input type="time" id="tm_new_' + kind + '_time" style="width:120px">') +
    '<button class="btn" data-a="addTaskMgr" data-wk="' + (weekly ? 1 : 0) + '">' + TX("Tambah") + "</button></div>" +
    '<div class="mu" style="font-size:12px">' + TX("Task baru otomatis berlaku untuk semua akun; pilih akun tertentu di atas bila hanya untuk sebagian akun.") + "</div></div>"
  );
}
function taskManagerHtml() {
  return (
    '<div class="task-mgr-grid"><section class="box" id="taskManagerDailyBox" style="padding:12px"><b>' +
    TX("Atur Daily") +
    '</b><p class="mu" style="margin:4px 0 8px">' +
    TX("Pilih apakah setiap task berlaku untuk semua akun atau hanya akun tertentu.") +
    "</p>" +
    taskManagerSectionHtml(false) +
    '</section><section class="box" id="taskManagerWeeklyBox" style="padding:12px"><b>' +
    TX("Atur Weekly") +
    '</b><p class="mu" style="margin:4px 0 8px">' +
    TX("Pilih apakah setiap task berlaku untuk semua akun atau hanya akun tertentu.") +
    "</p>" +
    taskManagerSectionHtml(true) +
    "</section></div>"
  );
}
function themeCardsHtml() {
  var cur = curTheme();
  return (
    '<div class="mu" style="margin:10px 0 4px;font-weight:600">' + TX("Tema") + '</div><div class="theme-grid">' +
    THEMES.map(function (t) {
      return (
        '<button type="button" class="theme-card' + (t.id === cur ? " on" : "") + '" data-set-theme="' + t.id + '">' +
        '<span class="theme-swatch" style="' + themeSwatchStyle(t) + '"></span><span>' + esc(t.name) + "</span></button>"
      );
    }).join("") +
    "</div>"
  );
}
function vSet() {
  return (
    "<h2>" +
    TX("Tampilan") +
    '</h2><label class="row"><input type="checkbox" data-stam="1"' +
    (S.stamOff ? "" : " checked") +
    ' style="width:20px;height:20px"><span class="t">' +
    TX("Tampilkan strategi stamina GTH di kartu hari") +
    "</span></label>" +
    themeCardsHtml() +
    taskManagerHtml() +
    (typeof SxsSync !== "undefined" ? SxsSync.panel() : "")
  );
}
/* --- dialogs --- */
