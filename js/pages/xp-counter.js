function xpMaxLevel(st) {
  var season = XP_SEASONS.filter(function (s) { return s.id === st.season; })[0] || XP_SEASONS[1];
  return season.max || 500;
}
function xpEstimatedState(st, now) {
  var legacy = !st.updatedAt,
    cur = Math.max(1, Math.floor(+st.curLv || 1)),
    req0 = xpForLevel(cur, +st.customNextXp || 0),
    baseXp = st.useExact ? Math.max(0, +st.exactXp || 0) : Math.max(0, +st.xpPct || 0) * 0.01 * req0,
    rate = Math.max(0, +st.bedXpHr || 0),
    elapsed = legacy || rate <= 0 ? 0 : Math.max(0, ((now == null ? Date.now() : now) - +st.updatedAt) / 36e5),
    gain = elapsed * rate,
    lv = cur,
    xp = baseXp + gain,
    max = xpMaxLevel(st);
  while (lv < max) {
    var req = xpForLevel(lv, lv === cur ? +st.customNextXp || 0 : 0);
    if (xp < req) break;
    xp -= req;
    lv++;
  }
  if (lv >= max) xp = Math.min(xp, xpForLevel(max, 0));
  return { lv: lv, xp: xp, legacy: legacy, gain: gain };
}
function xpPlanForEstimated(st, estimated) {
  var cur = estimated.lv,
    xp = estimated.xp,
    target = Math.max(cur + 1, Math.floor(+st.targetLv || cur + 1)),
    reqNext = xpForLevel(cur, cur === +st.curLv ? +st.customNextXp || 0 : 0),
    remNext = Math.max(0, reqNext - xp),
    toTarget = remNext;
  for (var lv = cur + 1; lv < target; lv++) toTarget += xpForLevel(lv, 0);
  return { cur: cur, xp: xp, reqNext: reqNext, remNext: remNext, toTarget: Math.max(0, toTarget), target: target };
}
function fmtXpDuration(hours) {
  if (hours == null || !isFinite(hours)) return "-";
  var total = Math.max(0, Math.round(hours * 60)),
    days = Math.floor(total / 1440),
    hrs = Math.floor((total % 1440) / 60),
    mins = total % 60,
    parts = [];
  if (days) parts.push(days + " " + (days === 1 ? TX("hari") : TX("hari")));
  if (hrs || days) parts.push(hrs + " " + TX("jam"));
  parts.push(mins + " " + TX("menit"));
  return parts.join(", ");
}
function xpArrival(hours) {
  if (hours == null || !isFinite(hours)) return "-";
  var d = new Date(Date.now() + hours * 36e5);
  return d.toLocaleString(LANG === "id" ? "id-ID" : "en-US", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " WIB";
}
function xpFormState(st) {
  var est = xpEstimatedState(st, Date.now()),
    req = xpForLevel(est.lv, est.lv === +st.curLv ? +st.customNextXp || 0 : 0);
  return { lv: est.lv, xp: est.xp, req: req, pct: req > 0 ? +Math.min(100, (est.xp / req) * 100).toFixed(2) : 0 };
}
function xpFieldsUntouched(ids) {
  return ids.every(function (id) {
    var e = document.getElementById(id);
    return !!e && e.value === e.defaultValue;
  });
}
// Periodic refresh that never overwrites what the user is typing.
function xpTick() {
  if (S.tab !== "xp") return;
  var f = document.activeElement,
    busy = f && /^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName);
  if (!busy && xpFieldsUntouched(["xp_cur", "xp_tgt", "xp_pct", "xp_exact", "xp_bed"])) return render();
  var res = document.getElementById("xp_res");
  if (res) res.innerHTML = xpStaleHtml(xpState(acc())) + xpSummaryHtml(acc(), xpState(acc()));
}
function xpTargetPlan(st) {
  var est = xpEstimatedState(st, Date.now()),
    plan = xpPlanForEstimated(st, est),
    rate = Math.max(0, +st.bedXpHr || 0),
    reached = est.lv >= +st.targetLv;
  if (reached) {
    plan.toTarget = 0;
  }
  return {
    est: est,
    plan: plan,
    reached: reached,
    nextHours: rate > 0 ? plan.remNext / rate : null,
    targetHours: rate > 0 ? plan.toTarget / rate : null,
  };
}
function xpUpcomingItems(st) {
  var est = xpEstimatedState(st, Date.now()),
    cur = est.lv,
    out = [];
  (S.plan || []).filter(function (p) { return p.type === "dungeon" && +p.lv > cur; }).forEach(function (p) {
    out.push({ category: "Dungeon", name: p.name, req: +p.lv, rank: null, source: p });
  });
  (S.jobs || []).filter(function (j) { return +j.lv > cur; }).forEach(function (j) {
    out.push({ category: "Job", name: j.name, req: +j.lv, rank: null, source: j });
  });
  (typeof ZONES !== "undefined" ? ZONES : []).forEach(function (z) {
    var level = +z.level || (z.unlock && z.unlock.level_gate) || null,
      rankText = z.unlock && z.unlock.rank,
      unlockText = z.unlock_raw || z.unlock || "";
    var rm = (z.type === "Rank Gate" || z.gate_type === "Rank Gate") && String(unlockText).match(/^(.*?)\s*\(level\s*(\d+)\)/i);
    if (rm) {
      if (+rm[2] > cur) out.push({ category: "Rank Ascension", name: rm[1], req: +rm[2], rank: rm[1], source: z });
      return;
    }
    if (!level && !rankText) {
      var lm = String(unlockText).match(/level\s*(\d+)/i);
      level = lm ? +lm[1] : null;
    }
    if (z.type === "Rank Gate" || z.gate_type === "Rank Gate") {
      if (level && level > cur) out.push({ category: "Rank Ascension", name: z.name, req: level, rank: rankText || unlockText, source: z });
      else if (!level) out.push({ category: "Rank Ascension", name: z.name, req: null, rank: rankText || unlockText, source: z });
    } else if (level && level > cur) {
      out.push({ category: "Opened Area", name: z.name, req: level, rank: null, source: z });
    }
  });
  var nearest = {};
  out.forEach(function (item) {
    var key = item.category,
      current = nearest[key],
      score = item.req == null ? 1e9 : item.req;
    if (!current || score < (current.req == null ? 1e9 : current.req)) nearest[key] = item;
  });
  return ["Dungeon", "Job", "Rank Ascension", "Opened Area"].filter(function (c) { return nearest[c]; }).map(function (c) { return nearest[c]; });
}
function xpRemainingToLevel(st, target) {
  var result = xpTargetPlan(st),
    estLv = result.est.lv,
    estXp = result.est.xp,
    remaining = 0;
  if (target <= estLv) return 0;
  remaining = Math.max(0, xpForLevel(estLv, estLv === +st.curLv ? +st.customNextXp || 0 : 0) - estXp);
  for (var lv = estLv + 1; lv < target; lv++) remaining += xpForLevel(lv, 0);
  return remaining;
}
function xpSummaryHtml(a, st) {
  var result = xpTargetPlan(st),
    plan = result.plan,
    rate = +st.bedXpHr || 0,
    nextEta = result.nextHours,
    targetEta = result.targetHours,
    updated = st.updatedAt ? new Date(+st.updatedAt).toLocaleString(LANG === "id" ? "id-ID" : "en-US", { timeZone: "Asia/Jakarta" }) + " WIB" : TX("Belum disimpan"),
    status = result.reached ? '<span class="xp-status achieved">' + TX("Tercapai") + "</span>" : "";
  var noRate = rate <= 0,
    nextBody = noRate ? "" : '<b>' + plan.remNext.toLocaleString(LOC()) + " " + TX("XP tersisa") + '</b><span>' + fmtXpDuration(nextEta) + "</span><small>" + xpArrival(nextEta) + "</small>",
    targetBody = noRate ? "" : '<b>' + plan.toTarget.toLocaleString(LOC()) + " " + TX("XP tersisa") + '</b><span>' + fmtXpDuration(targetEta) + "</span><small>" + xpArrival(targetEta) + "</small>";
  return (noRate ? '<p class="xp-no-rate">' + TX("Isi Bed XP/jam untuk melihat estimasi waktu") + "</p>" : "") +
    '<div class="xp-results">' +
    '<div class="xp-result-card"><div class="xp-card-head"><h3>' + TX("Next level") + '</h3>' + status + '</div>' + (nextBody || '<b>' + plan.remNext.toLocaleString(LOC()) + ' XP</b>') + "</div>" +
    '<div class="xp-result-card"><div class="xp-card-head"><h3>' + TX("Target level") + '</h3>' + status + '</div>' + (targetBody || '<b>' + plan.toTarget.toLocaleString(LOC()) + ' XP</b>') + "</div></div>" +
    '<div class="xp-estimate-note"><span>' + TX("Estimasi, terakhir diperbarui:") + " " + esc(updated) + "</span>" +
    '<button class="btn o xp-refresh" data-a="xpRefresh">' + TX("Refresh actual data") + "</button></div>" +
    (result.est.legacy ? '<p class="xp-validation">' + TX("Data lama belum memiliki waktu penyimpanan. Simpan ulang untuk mulai estimasi.") + "</p>" : "");
}
function vXp() {
  var a = acc(),
    st = xpState(a),
    max = xpMaxLevel(st),
    filter = S.xpCategory || "All",
    items = xpUpcomingItems(st).filter(function (item) { return filter === "All" || item.category === filter; }),
    live = xpFormState(st),
    modePct = !st.useExact;
  return '<p class="mu">' + TX("Hitung estimasi waktu naik level dari Bed XP/jam.") + '</p>' +
    '<section class="xp-form-card box"><div class="xp-form-head"><div class="xp-segment" role="group" aria-label="' + TX("XP saat ini") + '">' +
    '<button type="button" class="' + (modePct ? "on" : "") + '" data-xp-mode="pct">XP bar %</button><button type="button" class="' + (!modePct ? "on" : "") + '" data-xp-mode="exact">Exact XP</button></div></div>' +
    '<div class="xp-form-grid">' +
    '<label class="fl"><span>' + TX("Current Level") + '</span><input id="xp_cur" type="number" min="1" max="' + max + '" value="' + esc(live.lv) + '"><small id="xp_cur_err" class="xp-error"></small></label>' +
    '<label class="fl"><span>' + TX("Target Level") + '</span><input id="xp_tgt" type="number" min="2" max="' + max + '" value="' + esc(st.targetLv) + '"><small id="xp_tgt_err" class="xp-error"></small></label>' +
    '<div class="xp-current-xp">' +
    '<label class="fl" id="xp_pct_wrap" style="' + (st.useExact ? "display:none" : "") + '"><span>' + TX("XP saat ini") + ' (%)</span><input id="xp_pct" type="number" min="0" max="100" value="' + esc(live.pct) + '"><small id="xp_pct_err" class="xp-error"></small></label>' +
    '<label class="fl" id="xp_exact_wrap" style="' + (!st.useExact ? "display:none" : "") + '"><span>' + TX("XP saat ini") + '</span><input id="xp_exact" type="number" min="0" value="' + esc(Math.round(live.xp)) + '"><small id="xp_exact_err" class="xp-error"></small></label></div>' +
    '<label class="fl"><span>Bed XP / ' + TX("jam") + '</span><input id="xp_bed" value="' + esc(fmtIn(st.bedXpHr || "")) + '" inputmode="decimal"><small id="xp_bed_err" class="xp-error"></small></label>' +
    '<button class="btn xp-save" data-a="xpSave">' + TX("Save & update") + "</button></div></section>" +
    '<section id="xp_res" class="xp-output">' + xpStaleHtml(st) + xpSummaryHtml(a, st) + "</section>" +
    '<section class="xp-upcoming box"><div class="xp-upcoming-head"><h3>' + TX("Upcoming Targets") + '</h3><select id="xpCategory">' +
    ["All", "Dungeon", "Job", "Rank Ascension", "Opened Area"].map(function (c) {
      return '<option value="' + esc(c) + '"' + (filter === c ? " selected" : "") + ">" + TX(c) + "</option>";
    }).join("") + '</select></div><div class="xp-target-list">' +
    (items.length ? items.map(function (item) {
      var remaining = item.req == null ? null : xpRemainingToLevel(st, item.req),
        hours = remaining != null && +st.bedXpHr > 0 ? remaining / (+st.bedXpHr || 1) : null,
        reached = item.req != null ? xpTargetPlan(st).est.lv >= item.req : false,
        targetReached = item.req != null && +st.targetLv >= item.req;
      return '<article class="xp-target-card"><div><span class="xp-category">' + TX(item.category) + '</span><b>' + esc(item.name) + '</b><small>' +
        (item.req != null ? TX("Level") + " " + item.req : esc(item.rank || TX("Syarat rank"))) + "</small></div>" +
        '<div class="xp-target-meta"><span>' + (remaining == null ? "" : remaining.toLocaleString(LOC()) + " XP") + "</span>" +
        '<span>' + (hours == null ? "" : fmtXpDuration(hours)) + "</span>" +
        (reached ? '<span class="xp-status achieved">' + TX("Tercapai") + "</span>" : "") +
        (targetReached ? '<span class="xp-status">' + TX("Tercapai pada Target") + "</span>" : "") + "</div></article>";
    }).join("") : '<div class="empty">' + TX("Tidak ada target yang sesuai.") + "</div>") +
    "</div></section>";
}
