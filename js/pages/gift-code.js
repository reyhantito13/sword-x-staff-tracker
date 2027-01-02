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
        var xa = x.added || "",
          ya = y.added || "";
        if (xa !== ya) return xa < ya ? 1 : -1;
        return cs.indexOf(y) - cs.indexOf(x);
      }),
    exp = cs.filter(codeExpired).sort(function (x, y) {
      var xa = x.exp || x.added || "",
        ya = y.exp || y.added || "";
      if (xa !== ya) return xa < ya ? 1 : -1;
      return cs.indexOf(y) - cs.indexOf(x);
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
      ? '<div class="box code-grid">' + act.map(codeCard).join("") + "</div>"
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
