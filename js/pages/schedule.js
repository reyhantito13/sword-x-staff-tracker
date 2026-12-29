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
  var l = (S.jobs || []).slice().sort(function (a, b) {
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
  h +=
    '<div class="box" style="padding:10px 12px;margin:8px 0"><b>' +
    TX("Guild Clash") +
    '</b><div class="mu" style="margin-top:4px">' +
    TX("Senin, Rabu, Jumat") +
    " · 07:30–20:00 " +
    TX("WIB") +
    " · " +
    TX("3 attempt") +
    '</div><div style="margin-top:6px">' +
    TX("Prioritaskan menargetkan musuh yang bisa Anda kalahkan, jika memungkinkan saat HP penuh.") +
    "</div><div class=\"mu\" style=\"margin-top:4px\">" +
    TX("Perhitungan Contribution Point didasarkan pada tipe stronghold musuh dan damage yang diberikan.") +
    "</div></div>";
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
