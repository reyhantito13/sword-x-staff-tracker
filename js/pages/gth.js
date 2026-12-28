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
// Energy at the start of week n, after the takes planned for earlier weeks.
function gthEnergy(rec, n) {
  var e = rec.v + GTH_GAIN * (n - rec.k);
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
    rows += '<tr><td style="' + cell + ';white-space:nowrap">' + esc(date) + '</td><td style="' + cell + '">' + esc(GTH_T5[w - 1]) +
      '</td><td style="' + cell + '">' + (e === null ? "-" : e.toLocaleString(locale)) + '</td><td style="' + cell + '">' + status +
      '</td><td style="' + cell + '"><button class="ib" data-a="gthTake" data-week="' + w + '" aria-pressed="' + taken +
      '" aria-label="' + TX("Ambil T5") + " " + esc(date) + '">' + (taken ? "☑" : "☐") + "</button></td></tr>";
  }
  return '<section class="box" style="padding:12px"><label class="mu" for="gth_energy">' + TX("Energy saat ini") + "</label>" +
    '<div class="row" style="gap:6px"><input type="number" inputmode="numeric" min="0" id="gth_energy" value="' +
    (st.energy === null || st.energy < 0 ? "" : st.energy) + '" style="width:140px"><button class="btn" data-a="gthSave">' + TX("Simpan") + "</button></div>" +
    '<p class="mu">' + TX("T5 butuh 3.240 energy. Bertambah 2.250 per minggu.") + "</p></section>" +
    '<section class="box" style="padding:12px;overflow-x:auto"><table style="border-collapse:collapse;width:100%"><thead><tr>' +
    ["Tanggal", "Hadiah T5", "Energy", "Status", "Ambil T5"].map(function (h) {
      return '<th style="' + cell + '">' + TX(h) + "</th>";
    }).join("") + "</tr></thead><tbody>" + rows + "</tbody></table></section>";
}
