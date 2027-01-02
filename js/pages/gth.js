// Grand Treasure Hunt schedule: offer, buy (1) or skip, and advice per event.
var GTH_EVENTS = [
  ["Cinder Ridge Mythic Relic Selector", 0, ""],
  ["Lucky Statue", 1, "Use on Lucky statue (0 star)"],
  ["3rd class 180 skill shard selector", 0, ""],
  ["Primal Gem", 0, ""],
  ["Aqualis Mythic Relic Selector", 1, "Use for %Acc > Skip"],
  ["Lucky Statue", 1, "Use on Lucky statue (1 star)"],
  ["4th class 180 skill shard selector", 0, ""],
  ["Primal Gem", 1, "Use on Primal Gem (0 star)"],
  ["Loong Haven 1 Mythic Relic Selector", 1, "Use for %Block > %Acc > %DMG RES > %DMG Boost > Skip"],
  ["Lucky Statue", 1, "Use on Lucky statue (1 star +1)"],
  ["4th class 180 skill shard selector", 0, ""],
  ["Primal Gem", 1, "Use on Primal Gem (1 star)"],
  ["Loong Haven 2 Mythic Relic Selector", 1, "Use for %Block > %Acc > %DMG RES > %DMG Boost > Skip"],
  ["Lucky Statue", 1, "Use on Lucky statue (2 star)"],
  ["4th class 180 skill shard selector", 0, ""],
  ["Gem set relic box 1", 1, "Use on Philosopher's Stone"],
  ["Aethyris 1 Mythic Relic Selector", 1, "Use for %Block > %Acc > Skip"],
  ["Statue set relic box 1", 1, "Use on Golden Divine Tree"],
  ["5th class 180 skill shard selector", 0, ""],
  ["Gem set relic box 1", 1, "Use on Philosopher's Stone (1 star)"],
  ["Aethyris 2 Mythic Relic Selector", 1, "Use for %Block > %DMG Boost > Skip"],
  ["Statue set relic box 1", 1, "Use on Golden Divine Tree (1 star)"],
  ["5th class 180 skill shard selector", 0, ""],
  ["Gem set relic box 1", 1, "Use on Primal Gem (1 star +1)"],
  ["Aethyris 3 Mythic Relic Selector", 1, "Use for %Acc > %DMG RES > %DMG Boost > Skip"],
  ["Statue set relic box 1", 1, "Use on Lucky statue (2 star +1)"],
  ["5th class 180 skill shard selector", 0, ""],
  ["Gem set relic box 1", 0, ""],
  ["Aethyris 3 Mythic Relic Selector", 1, "Use for %Acc > %DMG RES > %DMG Boost > Skip"],
  ["Statue set relic box 1", 1, "Use on Lucky statue (2 star +2)"],
  ["5th class 180 skill shard selector", 0, ""],
  ["Gem set relic box 2", 1, "Use on Primal Gem (2 star)"],
  ["Carnival 1 Mythic Relic Selector", 1, "Use for %Block Eff > %Acc > %DMG RES > %DMG Boost > Skip"],
  ["Statue set relic box 2", 1, "Use on Lucky statue (3 star)"],
  ["6th class 180 skill shard selector", 0, ""],
  ["Gem set relic box 2", 1, "Use on Treasure Detector"],
  ["Carnival 2 Mythic Relic Selector", 1, "Use for %Block > %Block Eff > %Acc > %DMG RES > %DMG Boost > Skip"],
  ["Statue set relic box 2", 1, "Use on Infinity Hourglass"],
  ["6th class 180 skill shard selector", 0, ""],
  ["Gem set relic box 2", 1, "Use on Treasure Detector (1 star)"],
  ["Carnival 3 Mythic Relic Selector", 1, "Use for %Block > %Acc > %DMG RES > %DMG Boost > Skip"],
  ["Statue set relic box 2", 1, "Use on Infinity Hourglass (1 star)"],
  ["6th class 180 skill shard selector", 0, ""],
  ["Gem set relic box 2", 0, ""],
  ["Carnival 3 Mythic Relic Selector", 1, "Use for %Block > %Acc > %DMG RES > %DMG Boost > Skip"],
  ["Statue set relic box 2", 0, ""],
  ["6th class 180 skill shard selector", 1, ""],
  ["Gem set relic box 3", 1, "Use on Maneki Statue"],
  ["Ignis 1 Mythic Relic Selector", 1, "Priority: %Block > %Block eff > %Acc > %DMG Reduction > %DMG Boost > Skip"],
  ["Statue set relic box 3", 1, "Use on Travel Bag"],
  ["7th class 180 skill shard selector", 0, ""],
  ["Gem set relic box 3", 1, "Use on Maneki Statue (1 star)"],
  ["Ignis 2 Mythic Relic Selector", 1, ""],
  ["Statue set relic box 3", 1, "Use on Travel Bag (1 star)"],
  ["7th class 180 skill shard selector", 1, ""],
  ["Gem set relic box 3", 0, ""],
  ["Ignis 3 Mythic Relic Selector", 1, "+ second T5 item (Covent or mythic relic summons)"],
  ["Statue set relic box 3", 0, ""],
  ["7th class 180 skill shard selector", 1, "+ second T5 item"],
  ["Gem set relic box 3", 0, ""],
  ["Ignis 3 Mythic Relic Selector", 1, "+ second T5 item"],
  ["Statue set relic box 3", 0, ""],
  ["8th class 180 skill shard selector", 1, "+ second T5 item"],
  ["Gem set relic box 3", 0, ""],
  ["Shining bond 1 Mythic Relic Selector", 1, "+ second T5 item"],
  ["Statue set relic box 3", 0, ""],
  ["8th class 180 skill shard selector", 1, "+ second T5 item"],
  ["Gem set relic box 3", 0, ""],
  ["Shining bond 2 Mythic Relic Selector", 1, "+ second T5 item"],
  ["Statue set relic box 3", 0, ""],
  ["8th class 180 skill shard selector", 1, "+ second T5 item"],
];
var GTH_T5 = GTH_EVENTS.map(function (x) {
  return x[0];
});
var GTH_GAIN = 2250,
  GTH_COST = 3240; // energy needed to reach T5
// Some late events recommend a second T5 item on top of the first.
function gthCost(w) {
  var d = GTH_EVENTS[w - 1] ? GTH_EVENTS[w - 1][2] : "";
  return GTH_COST + (d.indexOf("+ second T5 item") === 0 ? 1200 : 0);
}
function gthName(w) {
  var x = GTH_EVENTS[w - 1];
  return esc(x[0]) + (x[1] ? ' <span class="tag live">★ ' + TX("Disarankan") + "</span>" : "") +
    (x[2] ? '<div class="mu" style="font-size:12px">' + esc(x[2]) + "</div>" : "");
}
var GTH_DAILY = 240;
// Days still to come in the saved week, counted from the day the energy was saved.
function gthDaysLeft(rec) {
  return rec.d ? Math.max(0, rec.k * 7 + 7 - rec.d) : 0;
}
// Energy at the start of week n, after the takes planned for earlier weeks.
function gthEnergy(rec, n) {
  var e = rec.v + gthDaysLeft(rec) * GTH_DAILY + (rec.m || 0) + GTH_GAIN * (n - rec.k);
  Object.keys(rec.take || {}).forEach(function (w) {
    if (+w >= rec.k && +w < n) e -= gthCost(+w);
  });
  return e;
}
function gthEnergyNow(rec, k, todayDay) {
  if (!rec) return null;
  if (rec.k === k && rec.d) {
    var elapsed = Math.max(0, todayDay - rec.d);
    return rec.v + elapsed * GTH_DAILY;
  }
  return gthEnergy(rec, k);
}
// Week k starts on server day 7k + 1 (week 1 = day 8).
function gthState(a) {
  var td = diff(a.created, gd()) + 1,
    k = Math.max(1, Math.floor((td - 1) / 7)),
    rec = (S.gth || {})[a.id];
  return { k: k, td: td, rec: rec, energyNow: gthEnergyNow(rec, k, td), energy: rec ? gthEnergy(rec, k) : null };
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
      status = e === null ? "-" : e >= gthCost(w)
        ? '<span class="tag live">' + TX("Cukup") + "</span>"
        : '<span class="tag warn">' + TX("Kurang") + " " + (gthCost(w) - e).toLocaleString(locale) + "</span>";
    rows += '<tr><td style="' + cell + ';white-space:nowrap">' + esc(date) + '</td><td style="' + cell + '">' + gthName(w) +
      '</td><td style="' + cell + '">' + (e === null ? "-" : e.toLocaleString(locale)) + '</td><td style="' + cell + '">' + status +
      '</td><td style="' + cell + '"><button class="ib" data-a="gthTake" data-week="' + w + '" aria-pressed="' + taken +
      '" aria-label="' + TX("Ambil T5") + " " + esc(date) + '">' + (taken ? "☑" : "☐") + "</button></td>" + "</tr>";
  }
  return '<p class="mu">' + TX("Atur sisa energi T5 dan rencana klaim mingguan Grand Treasure Hunt.") + '</p>' +
    '<section class="box" style="padding:12px"><label class="mu" for="gth_energy">' + TX("Energy saat ini") + "</label>" +
    '<div class="row" style="gap:6px;flex-wrap:wrap"><input type="number" inputmode="numeric" min="0" id="gth_energy" value="' +
    (st.energyNow === null ? "" : Math.max(0, st.energyNow)) + '" style="flex:1 1 120px;min-width:0"><input type="number" inputmode="numeric" min="0" id="gth_mission" placeholder="' +
    TX("Misi belum diklaim") + '" aria-label="' + TX("Misi belum diklaim") + '" value="' + (st.rec && st.rec.k === st.k && st.rec.m ? st.rec.m : "") + '" style="flex:1 1 140px;min-width:0"><button class="btn" data-a="gthSave">' + TX("Simpan") + "</button></div>" +
    '<p class="mu">' + TX("T5 butuh 3.240 energy. Bertambah 2.250 per minggu.") + "</p>" +
    (st.rec && st.rec.k === st.k
      ? '<p><b>' + TX("Estimasi minggu ini") + ": " + st.energy.toLocaleString(locale) + "</b> <span class=\"mu\">= " + st.rec.v.toLocaleString(locale) +
        " + " + gthDaysLeft(st.rec) + " " + TX("hari") + " × " + GTH_DAILY + " + " + TX("misi") + " " + (st.rec.m || 0).toLocaleString(locale) + "</span></p>"
      : "") +
    '<p class="mu">' + TX("★ mengikuti daftar Buy terbaru. Minggu dengan item T5 kedua butuh 4.440 energy.") + "</p></section>" +
    '<section class="box gth-table-box" style="padding:0 12px 12px"><table class="gth-table" style="border-collapse:collapse;width:100%"><thead><tr>' +
    ["Tanggal", "Hadiah T5", "Energy akhir minggu", "Status", "Ambil T5"].map(function (h) {
      return '<th style="' + cell + '">' + TX(h) + "</th>";
    }).join("") + "</tr></thead><tbody>" + rows + "</tbody></table></section>" +
    gthPastHtml(a, st.k, locale, cell);
}
