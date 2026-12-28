// Grand Treasure Hunt: T5 rewards per week, from the planner sheet by Arkaset.
var GTH_T5 = [
  "Cinder Ridge Mythic Relic", "Lucky Statue", "3rd Class Skill Shards", "Primal Gem",
  "Aqualis Mythic Relic", "Lucky Statue", "4th Class Skill Shards", "Primal Gem",
  "Loong Heaven I Mythic relic", "Lucky Statue", "4th Class Skill Shards", "Primal Gem",
  "Loong Heaven II Mythic relic", "Lucky Statue", "4th Class Skill Shards", "Philosopher's Stone",
  "Aethyris I Mythic relic", "Golden Divine Tree", "5th Class Skill Shards", "Philosopher's Stone",
  "Aethyris II Mythic relic", "Lucky Statue", "5th Class Skill Shards", "Primal Gem",
  "Aethyris III Mythic relic", "Lucky Statue", "5th Class Skill Shards", "Primal Gem",
  "Aethyris III Mythic relic", "Lucky Statue", "6th Class Skill Shards", "Treasure Detector",
  "Harpadia I Mythic relic", "Infinity Hourglass", "6th Class Skill Shards", "Primal Gem",
  "Harpadia II Mythic relic", "Lucky Statue", "6th Class Skill Shards", "Primal Gem",
  "Harpadia III Mythic relic", "Lucky Statue", "6th Class Skill Shards", "Primal Gem",
  "Ignis Mythic relic", "Flavor Bonanza", "7th Class Skill Shards", "Maneki Statue",
  "Ignis Mythic relic", "Lucky Statue", "7th Class Skill Shards", "Primal Gem",
  "Ignis Mythic relic", "Lucky Statue", "7th Class Skill Shards", "Primal Gem",
  "Ignis Mythic relic", "Lucky Statue", "7th Class Skill Shards", "Travel Bag",
  "Apex I Mythic relic", "Triumph Chime", "8th Class Skill Shards", "Primal Gem",
  "Apex II Mythic relic", "Lucky Statue", "8th Class Skill Shards", "Primal Gem",
  "Apex III Mythic relic", "Lucky Statue", "8th Class Skill Shards", "Primal Gem",
  "Apex III Mythic relic",
];
var GTH_GAIN = 2250,
  GTH_COST = 3240; // energy needed to reach T5
// Recommended weeks: rows with a non-zero "Total used" in the planner sheet.
var GTH_REC = [2, 4, 5, 7, 9, 11, 13, 15, 17, 18, 19, 20, 21, 23, 25, 27, 29, 31, 32, 33, 34, 35, 37, 39, 41, 43, 45, 46, 47, 48, 49, 51, 53, 55, 57, 59, 60, 61, 62, 63, 65, 67, 69, 71, 73];
function gthName(w) {
  return esc(GTH_T5[w - 1]) + (GTH_REC.indexOf(w) >= 0 ? ' <span class="tag live">★ ' + TX("Disarankan") + "</span>" : "");
}
var GTH_DAILY = 240;
// Days still to come in the saved week, counted from the day the energy was saved.
function gthDaysLeft(rec) {
  return rec.d ? Math.min(7, Math.max(0, rec.k * 7 + 7 - rec.d)) : 0;
}
// Energy at the start of week n, after the takes planned for earlier weeks.
function gthEnergy(rec, n) {
  var e = rec.v + gthDaysLeft(rec) * GTH_DAILY + (rec.m || 0) + GTH_GAIN * (n - rec.k);
  Object.keys(rec.take || {}).forEach(function (w) {
    if (+w >= rec.k && +w < n) e -= GTH_COST;
  });
  return e;
}
// Week k starts on server day 7k + 1 (week 1 = day 8).
function gthState(a) {
  var k = Math.max(1, Math.floor((diff(a.created, gd()) + 1 - 1) / 7)),
    rec = (S.gth || {})[a.id];
  return { k: k, rec: rec, energy: rec ? gthEnergy(rec, k) : null };
}
// Past weeks are a record only: ticking them never changes the energy.
function gthGot(accId, w) {
  var mark = ((S.gthGot || {})[accId] || {})[w];
  if (mark !== undefined) return !!mark;
  return !!((((S.gth || {})[accId] || {}).take || {})[w]);
}
function gthPastHtml(a, k, locale, cell) {
  var rows = "";
  for (var w = Math.min(k - 1, GTH_T5.length); w >= 1; w--) {
    var date = new Date(addD(a.created, w * 7) + "T00:00:00Z").toLocaleDateString(locale, { timeZone: "UTC", day: "2-digit", month: "short" }),
      got = gthGot(a.id, w);
    rows += '<tr><td style="' + cell + ';white-space:nowrap">' + esc(date) + '</td><td style="' + cell + '">' + gthName(w) +
      '</td><td style="' + cell + '"><button class="ib" data-a="gthGot" data-week="' + w + '" aria-pressed="' + got +
      '" aria-label="' + TX("Sudah diambil") + " " + esc(date) + '">' + (got ? "☑" : "☐") + "</button></td></tr>";
  }
  if (!rows) return "";
  return '<details class="box daily-box" style="padding:12px;overflow-x:auto"' + allOpenAttr("gthpast:" + a.id, false) + "><summary>" +
    TX("Minggu sebelumnya") + '</summary><table style="border-collapse:collapse;width:100%"><thead><tr>' +
    ["Tanggal", "Hadiah T5", "Sudah diambil"].map(function (h) {
      return '<th style="' + cell + '">' + TX(h) + "</th>";
    }).join("") + "</tr></thead><tbody>" + rows + "</tbody></table></details>";
}
function vGth() {
  var a = acc(),
    st = gthState(a),
    cell = "padding:8px 6px;border-bottom:1px solid var(--border);text-align:left",
    locale = LANG === "id" ? "id-ID" : "en-US",
    rows = "";
  for (var w = st.k; w <= GTH_T5.length; w++) {
    var e = st.rec ? gthEnergy(st.rec, w) : null,
      taken = !!(st.rec && (st.rec.take || {})[w]),
      date = new Date(addD(a.created, w * 7) + "T00:00:00Z").toLocaleDateString(locale, { timeZone: "UTC", day: "2-digit", month: "short" }),
      status = e === null ? "-" : e >= GTH_COST
        ? '<span class="tag live">' + TX("Cukup") + "</span>"
        : '<span class="tag warn">' + TX("Kurang") + " " + (GTH_COST - e).toLocaleString(locale) + "</span>";
    rows += '<tr><td style="' + cell + ';white-space:nowrap">' + esc(date) + '</td><td style="' + cell + '">' + gthName(w) +
      '</td><td style="' + cell + '">' + (e === null ? "-" : e.toLocaleString(locale)) + '</td><td style="' + cell + '">' + status +
      '</td><td style="' + cell + '"><button class="ib" data-a="gthTake" data-week="' + w + '" aria-pressed="' + taken +
      '" aria-label="' + TX("Ambil T5") + " " + esc(date) + '">' + (taken ? "☑" : "☐") + "</button></td>" + "</tr>";
  }
  return '<section class="box" style="padding:12px"><label class="mu" for="gth_energy">' + TX("Energy saat ini") + "</label>" +
    '<div class="row" style="gap:6px"><input type="number" inputmode="numeric" min="0" id="gth_energy" value="' +
    (st.energy === null ? "" : st.rec.k === st.k ? st.rec.v : Math.max(0, st.energy)) + '" style="width:140px"><input type="number" inputmode="numeric" min="0" id="gth_mission" placeholder="' +
    TX("Misi belum diklaim") + '" aria-label="' + TX("Misi belum diklaim") + '" value="' + (st.rec && st.rec.k === st.k && st.rec.m ? st.rec.m : "") + '" style="width:170px"><button class="btn" data-a="gthSave">' + TX("Simpan") + "</button></div>" +
    '<p class="mu">' + TX("T5 butuh 3.240 energy. Bertambah 2.250 per minggu.") + "</p>" +
    (st.rec && st.rec.k === st.k
      ? '<p><b>' + TX("Estimasi minggu ini") + ": " + st.energy.toLocaleString(locale) + "</b> <span class=\"mu\">= " + st.rec.v.toLocaleString(locale) +
        " + " + gthDaysLeft(st.rec) + " " + TX("hari") + " × " + GTH_DAILY + " + " + TX("misi") + " " + (st.rec.m || 0).toLocaleString(locale) + "</span></p>"
      : "") +
    '<p class="mu">★ ' + TX("Saran: utamakan skill shard kelas 4 ke atas dan mythic relic. Primal Gem dan Lucky Statue sebagian besar dilewati.") + "</p></section>" +
    '<section class="box" style="padding:12px;overflow-x:auto"><table style="border-collapse:collapse;width:100%"><thead><tr>' +
    ["Tanggal", "Hadiah T5", "Energy akhir minggu", "Status", "Ambil T5"].map(function (h) {
      return '<th style="' + cell + '">' + TX(h) + "</th>";
    }).join("") + "</tr></thead><tbody>" + rows + "</tbody></table></section>" +
    gthPastHtml(a, st.k, locale, cell);
}
