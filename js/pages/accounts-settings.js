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
    "</button></div></details>" +
    (typeof SxsSync !== "undefined" ? SxsSync.panel() : "")
  );
}
/* --- dialogs --- */
