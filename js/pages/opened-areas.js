function vTodo() {
  var a = acc(),
    zones = ZONES || [],
    opened = (S.zoneOpened || {})[a.id] || {},
    ctx = zoneFilterCtx(a),
    regions = ctx.openRegions.slice(),
    types = [],
    seenTypes = {};
  zones.forEach(function (z) {
    if (regions.indexOf(z.region) < 0) return;
    var filterType = ELEMENT_GATE_TYPES.indexOf(z.type) >= 0 ? "Element Gate" : z.type;
    if (!seenTypes[filterType]) {
      seenTypes[filterType] = true;
      types.push(filterType);
    }
  });
  if (ZF && regions.indexOf(ZF) < 0) ZF = "";
  var openZones = zones.filter(function (z) {
      return regions.indexOf(z.region) >= 0;
    }),
    openedN = openZones.filter(function (z) {
      return !!opened[z.id];
    }).length,
    filtered = openZones.filter(function (z) {
      return zoneMatchesFilters(z, opened, ctx);
    }),
    rewards = zoneRewardSummary(openZones, opened);
  var h =
    "<h2>" +
    TX("Area Dibuka") +
    " · " +
    esc(a.name) +
    "</h2><p class=\"mu\">" +
    TX("Centang area yang sudah berhasil dibuka. Progres tersimpan per akun di browser ini.") +
    '</p><div class="zone-progress"><div><b>' +
    openedN +
    " / " +
    openZones.length +
    "</b> " +
    TX("area dibuka") +
    '</div><progress max="' +
    openZones.length +
    '" value="' +
    openedN +
    '" aria-label="' +
    TX("Progres area dibuka") +
    '"></progress></div><div class="zone-sticky-bar"><div class="form zone-filters"><input type="search" id="zoneSearch" value="' +
    esc(ZQ) +
    '" placeholder="' +
    TX("Cari nama area, syarat, atau hadiah") +
    '"><select id="zoneRegionFilter">' +
    opts(regions, ZF, TX("Semua region")) +
    '</select><select id="zoneTypeFilter">' +
    opts(types, ZT, TX("Semua jenis akses")) +
    '</select><select id="zoneOpenFilter"><option value="all"' +
    (ZO === "all" ? " selected" : "") +
    ">" +
    TX("Semua status") +
    '</option><option value="opened"' +
    (ZO === "opened" ? " selected" : "") +
    ">" +
    TX("Sudah dibuka") +
    '</option><option value="not-opened"' +
    (ZO === "not-opened" ? " selected" : "") +
    ">" +
    TX("Belum dibuka") +
    '</option></select></div><div class="zone-toggles"><label class="zone-toggle"><input type="checkbox" id="zoneLevelFilter"' +
    (ZLV ? " checked" : "") +
    "><span>" +
    TX("Level cukup") +
    (ctx.lv != null ? " (Lv " + ctx.lv + ")" : " (" + TX("Level belum diisi") + ")") +
    "</span></label></div>";
  if (filtered.length) {
    h += '<div class="form zone-actions">';
    if (ZO !== "opened")
      h += '<button class="btn o" data-a="checkZones">' + TX("Centang semua yang tampil") + "</button>";
    if (ZO !== "not-opened")
      h += '<button class="btn o" data-a="uncheckZones">' + TX("Batalkan centang yang tampil") + "</button>";
    h += "</div>";
  }
  h += "</div>";
  h += '<details class="zone-regions"><summary>' + TX("Progres tiap region") + "</summary>";
  regions.forEach(function (region) {
    var regionZones = openZones.filter(function (z) {
        return z.region === region;
      }),
      regionOpened = regionZones.filter(function (z) {
        return !!opened[z.id];
      }).length;
    h +=
      '<div class="zone-region-progress"><span>' +
      esc(region) +
      "</span><span>" +
      regionOpened +
      " / " +
      regionZones.length +
      '</span><progress max="' +
      regionZones.length +
      '" value="' +
      regionOpened +
      '" aria-label="' +
      esc(region) +
      " " +
      TX("progres area") +
      '"></progress></div>';
  });
  h += "</details>";
  if (rewards.length) {
    h +=
      '<details class="zone-regions"><summary>' +
      TX("Ringkasan hadiah patung") +
      " (" +
      rewards.length +
      ')</summary><div class="zone-rewards">' +
      rewards
        .map(function (r) {
          return '<span class="tag live">' + esc(r) + "</span>";
        })
        .join("") +
      "</div></details>";
  }
  h += '<div class="zone-list">';
  h += filtered.length
    ? filtered
        .map(function (z) {
          var isOpen = !!opened[z.id];
          return (
            '<div class="zone-row' +
            (isOpen ? " opened" : "") +
            '"><label class="zone-check"><input type="checkbox" data-zone-open="' +
            esc(z.id) +
            '"' +
            (isOpen ? " checked" : "") +
            ' aria-label="' +
            TX(isOpen ? "Tandai area belum dibuka" : "Tandai area sudah dibuka") +
            '"></label><div class="zone-info"><div class="zone-title"><b>' +
            esc(z.name) +
            '</b> <span class="tag">' +
            esc(z.type) +
            '</span> <span class="tag ' +
            (isOpen ? "live" : "") +
            '">' +
            TX(isOpen ? "Dibuka" : "Belum dibuka") +
            '</span></div><div class="mu">' +
            esc(z.region) +
            (z.level == null ? "" : " · " + TX("Level") + " " + esc(z.level)) +
            '</div><div class="zone-meta"><span><b>' +
            TX("Syarat buka") +
            ":</b> " +
            esc(z.unlock) +
            '</span><span><b>' +
            TX("Hadiah patung") +
            ":</b> " +
            esc(z.reward) +
            "</span></div></div></div>"
          );
        })
        .join("")
    : '<div class="empty">' + TX("Tidak ada area yang cocok dengan filter.") + "</div>";
  return h + "</div>";
}
