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
    cards = "";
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
      var rd = ready(a, td),
        tdy = "";
      if (view !== "minimal") cards += rd;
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
      jobsForDay(a, td).forEach(function (j) {
        var jt = jobTarget(a, j),
          since = j.day < td ? " (Lv " + j.lv + ", " + TX("sejak") + " Day " + j.day + ")" : "";
        op.push({ t: "job", l: "Job change", n: j.name + (jt ? " → " + jt : "") + since });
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
        .map(function (p) {
          var s = p.type !== "season" && startsOn(p, td),
            e = endsOn(p, td),
            cur = !s && !e && p.type === "event" ? ((td - p.day) % (p.every > 0 ? p.every : 1e9)) + 1 : 0;
          return {
            t: p.type,
            l: TY[p.type] || "",
            n: p.name,
            s: s,
            e: e,
            cur: cur,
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
          (r.cur ? '<span class="tag live">' + TX("Berlangsung") + " · " + r.cur + "/" + r.len + " " + TX("hari") + "</span>" : "") +
          "</div>";
      });
      if (ed || view !== "full") cards += guildToolHtml(a);
      if (view === "full") {
        cards += ed ? tdy : upCur(a, td, tdy);
        cards += stamHtml(td);
        cards +=
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));column-gap:16px;align-items:start">' +
          dailyChecklistHtml(a) + dailyChecklistHtml(a, true) + "</div>";
      }
    }
    cards += "</div>";
  });
  if (!ov) return h + cards;
  return h + '<div class="all-main-grid"><div class="all-main-left">' + cards + '</div><aside class="all-main-right">' + ov + "</aside></div>";
}
