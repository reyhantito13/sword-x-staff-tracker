function vAll() {
  var today = gd(),
    h =
      '<div class="all-top-bar"><div><h2>' +
      TX("Ringkasan hari ini") +
      '</h2><p class="mu" style="margin:2px 0 0">' +
      TX("Ketuk ✎ untuk memperbarui CP, level, Dawnium, dan currency region. Nilai awal diambil dari data terakhir.") +
      '</p></div><label class="fl all-view-pick"><span>' +
      TX("Tampilan semua akun") +
      '</span><select id="allView"><option value="full"' +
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
      ' <button class="btn o" data-a="gotoset" style="padding:3px 10px;min-height:32px">' +
      TX("Buat backup") +
      "</button></div></div>";
  h += demoBannerHtml();
  var ov = dailyOverviewHtml(),
    cards = "",
    ongoingMap = {},
    ongoingOrder = [];
  function pushOngoing(key, label, name, tagHtml, accName) {
    if (!ongoingMap[key]) {
      ongoingMap[key] = { label: label, name: name, tag: tagHtml, accs: [] };
      ongoingOrder.push(key);
    }
    if (ongoingMap[key].accs.indexOf(accName) < 0) ongoingMap[key].accs.push(accName);
  }
  S.accounts.forEach(function (a) {
    var td = diff(a.created, today) + 1,
      l = L(a.id, td),
      fl = l.cp != null || l.lv != null || l.dw != null,
      ed = QEDIT === a.id && td >= 1,
      g = function (f) {
        return eff(a.id, td, f);
      },
      mc = fl ? "" : "color:var(--mu)",
      hidden = !!(S.allHidden || {})[a.id],
      // A collapsed account renders like the minimal view.
      view = ALLVIEW === "full" && hidden ? "minimal" : ALLVIEW;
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
          : '<button class="ib" data-a="editQ" data-id="' + a.id + '" title="' + TX("Perbarui") + '" aria-label="' + TX("Perbarui") + '" style="display:inline-flex;align-items:center;gap:4px;font-size:12px"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>' + TX("Perbarui") + "</button>";
    if (ALLVIEW === "full" && td >= 1) {
      var tip = TX(hidden ? "Tampilkan detail" : "Sembunyikan detail");
      btns =
        '<button class="ib" data-a="toggleAcc" data-id="' + a.id + '" title="' + tip + '" aria-label="' + tip +
        '" aria-expanded="' + !hidden + '">' + (hidden ? "▸" : "▾") + "</button>" + btns;
    }
    cards +=
      '<div class="box acc-card' + (ed ? " editing" : "") + '" id="qcard_' + esc(a.id) + '"><div class="dh"><div><b>' +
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
        cards +=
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
        cards +=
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
      var rd = ready(a, td);
      if (view !== "minimal") cards += rd;
      S.plan
        .filter(function (p) {
          return (
            hit(p, td) &&
            !(p.type === "dungeon" && rd) &&
            (td - p.day) % (p.every > 0 ? p.every : 1e9) === 0 &&
            !(p.type === "event" && p.end > p.day)
          );
        })
        .forEach(function (p) {
          var tg = '<span class="tag live">' + TX("hari ini") + "</span>";
          pushOngoing((TY[p.type] || "") + "|" + p.name + "|today", TY[p.type] || "", p.name, tg, a.name);
        });
      jobsForDay(a, td).forEach(function (j) {
        var jt = jobTarget(a, j),
          since = j.day < td ? " (Lv " + j.lv + ", " + TX("sejak") + " Day " + j.day + ")" : "",
          nm = j.name + (jt ? " → " + jt : "") + since,
          tg = '<span class="tag live">' + TX("hari ini") + "</span>";
        pushOngoing("job|" + nm, "Job change", nm, tg, a.name);
      });
      S.plan
        .filter(function (p) {
          return (
            plen(p) > 1 &&
            isMulti(p) &&
            (p.type === "season"
              ? endsOn(p, td)
              : p.type === "event"
                ? hit(p, td)
                : startsOn(p, td) || endsOn(p, td))
          );
        })
        .forEach(function (p) {
          var s = p.type !== "season" && startsOn(p, td),
            e = endsOn(p, td),
            cur = !s && !e && p.type === "event" ? ((td - p.day) % (p.every > 0 ? p.every : 1e9)) + 1 : 0,
            len = plen(p),
            tg =
              (s ? '<span class="tag live">' + TX("mulai hari ini · ") + Nn(len, "hari") + "</span>" : "") +
              (e ? '<span class="tag warn">' + TX("berakhir hari ini") + "</span>" : "") +
              (cur ? '<span class="tag live">' + TX("Berlangsung") + " · " + cur + "/" + len + " " + TX("hari") + "</span>" : "");
          pushOngoing((TY[p.type] || "") + "|" + p.name + "|" + s + "|" + e + "|" + cur, TY[p.type] || "", p.name, tg, a.name);
        });
      if (ed || view !== "full") cards += guildToolHtml(a);
      if (view === "full" && !ed) {
        cards += guildToolHtml(a);
        cards += upCur(a, td, "");
        cards += stamHtml(td);
      }
    }
    cards += "</div>";
  });
  var ongoingBox = "";
  if (ongoingOrder.length) {
    ongoingBox =
      '<div class="box ongoing-box"><div class="dh"><b>' +
      TX("Event berlangsung") +
      '</b></div><div class="ongoing-list">' +
      ongoingOrder
        .map(function (k) {
          var it = ongoingMap[k];
          return (
            '<div class="ongoing-row"><div class="ongoing-head"><span><span class="mu">' +
            esc(it.label) +
            "</span> <b>" +
            esc(it.name) +
            "</b></span>" +
            it.tag +
            '</div><div class="ongoing-accs">' +
            it.accs
              .map(function (n) {
                return '<span class="ongoing-acc">' + esc(n) + "</span>";
              })
              .join("") +
            "</div></div>"
          );
        })
        .join("") +
      "</div></div>";
  }
  if (!ov && !ongoingBox) return h + cards;
  return h + '<div class="all-main-grid"><div class="all-main-left">' + cards + '</div><aside class="all-main-right">' + ov + ongoingBox + "</aside></div>";
}
