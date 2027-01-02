function progTrendHtml(a) {
  var selectedSeason = TRENDSEASON === "all"
      ? null
      : (S.plan || []).filter(function (p) {
          return p.type === "season" && p.id === TRENDSEASON;
        })[0],
    seasonEnd = selectedSeason
      ? (selectedSeason.end >= selectedSeason.day ? selectedSeason.end : tdOf())
      : null,
    seasonStartDay = selectedSeason ? selectedSeason.day : null;
  var logs = S.log[a.id] || {},
    pts = Object.keys(logs)
      .map(Number)
      .sort(function (x, y) {
        return x - y;
      })
      .filter(function (d) {
        if (selectedSeason && (d < seasonStartDay || d > seasonEnd)) return false;
        if (TRENDM === "cp") {
          var cp = logs[d][TRENDM],
            seasonStartCp = selectedSeason ? (seasonStart(a.id, selectedSeason).cp) : null;
          return (cp != null && cp !== "") || (seasonStartCp != null && d === selectedSeason.day);
        }
        var v = logs[d][TRENDM];
        return v != null && v !== "";
      })
      .map(function (d) {
        return { d: d, v: TRENDM === "cp" ? +progressionCp(a.id, d) : +logs[d][TRENDM] };
      });
  if (selectedSeason) {
    var start = seasonStart(a.id, selectedSeason);
    if (TRENDM === "cp" && start.cp != null && !pts.some(function (p) { return p.d === selectedSeason.day; })) {
      pts.unshift({ d: selectedSeason.day, v: +start.cp });
      pts.sort(function (x, y) { return x.d - y.d; });
    }
  }
  var tabsHtml = [
    ["cp", "CP"],
    ["lv", "Level"],
    ["dw", "Dawnium"],
  ]
    .map(function (m) {
      return (
        '<button class="btn' +
        (TRENDM === m[0] ? "" : " o") +
        '" data-a="trendM" data-k="' +
        m[0] +
        '">' +
        m[1] +
        "</button>"
      );
    })
    .join("");
  var seasonOptions = '<option value="all"' + (TRENDSEASON === "all" ? " selected" : "") + ">" +
    TX("Semua season") + "</option>" +
    (S.plan || []).filter(function (p) { return p.type === "season"; }).sort(function (x, y) { return x.day - y.day; })
    .map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (TRENDSEASON === p.id ? " selected" : "") + ">" +
        esc(p.name) + "</option>";
    }).join("");
  if (pts.length < 2) {
    return (
      '<details class="trend-box prog-trend" open><summary>' + TX("Progress trend") +
      '</summary><div class="trend-head"><div class="trend-tabs">' +
    tabsHtml + '</div></div><div class="form"><label class="fl"><span>' + TX("Season") +
    '</span><select id="trendSeason">' + seasonOptions + '</select></label></div><div class="mu">' +
    TX("Minimal butuh 2 catatan harian untuk menampilkan grafik.") + "</div></details>"
    );
  }
  var minD = pts[0].d,
    maxD = pts[pts.length - 1].d,
    spanD = Math.max(1, maxD - minD),
    minV = pts[0].v,
    maxV = pts[0].v;
  pts.forEach(function (p) {
    if (p.v < minV) minV = p.v;
    if (p.v > maxV) maxV = p.v;
  });
  var spanV = maxV - minV || 1,
    W = 600,
    H = 150,
    px0 = 56,
    px1 = W - 12,
    py0 = 12,
    py1 = H - 16,
    xOf = function (d) {
      return px0 + ((d - minD) / spanD) * (px1 - px0);
    },
    yOf = function (v) {
      return py1 - ((v - minV) / spanV) * (py1 - py0);
    },
    fmtV = function (v) {
      return TRENDM === "lv" ? String(Math.round(v)) : fmt(Math.round(v));
    };
  var polyPts = pts
    .map(function (p) {
      return xOf(p.d).toFixed(1) + "," + yOf(p.v).toFixed(1);
    })
    .join(" ");
  var areaPts =
    xOf(pts[0].d).toFixed(1) +
    "," +
    py1 +
    " " +
    polyPts +
    " " +
    xOf(pts[pts.length - 1].d).toFixed(1) +
    "," +
    py1;
  var milestones = {};
  S.plan.forEach(function (p) {
    if (p.type === "dungeon" && p.day >= minD && p.day <= maxD) {
      milestones[p.day] = milestones[p.day] || { color: "var(--rd)", labels: [] };
      milestones[p.day].labels.push("Dungeon: " + p.name);
    }
  });
  S.jobs.forEach(function (j) {
    if (j.day >= minD && j.day <= maxD) {
      milestones[j.day] = milestones[j.day] || { color: "var(--ok)", labels: [] };
      milestones[j.day].color = "var(--ok)";
      milestones[j.day].labels.push("Job: " + j.name);
    }
  });
  var grid = [0, 0.5, 1]
    .map(function (r) {
      var v = minV + r * spanV,
        y = yOf(v).toFixed(1);
      return (
        '<line x1="' +
        px0 +
        '" y1="' +
        y +
        '" x2="' +
        px1 +
        '" y2="' +
        y +
        '" stroke="var(--bd)" stroke-width="1"/>' +
        '<text x="' +
        (px0 - 6) +
        '" y="' +
        (+y + 3) +
        '" text-anchor="end" font-size="10" fill="var(--mu)">' +
        esc(fmtV(v)) +
        "</text>"
      );
    })
    .join("");
  var mLines = Object.keys(milestones)
    .map(function (d) {
      var x = xOf(+d).toFixed(1),
        ms = milestones[d];
      return (
        '<line x1="' +
        x +
        '" y1="' +
        py0 +
        '" x2="' +
        x +
        '" y2="' +
        py1 +
        '" stroke="' +
        ms.color +
        '" stroke-dasharray="3,3" stroke-width="1.2"><title>Day ' +
        d +
        " · " +
        esc(ms.labels.join(", ")) +
        "</title></line>"
      );
    })
    .join("");
    var accentColor = (window.getComputedStyle && getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()) || "#e5a93c";
    var dots = pts
    .map(function (p) {
      var ms = milestones[p.d],
        r = ms ? 4 : 2.5,
        col = ms ? ms.color : accentColor,
        tip = "Day " + p.d + ": " + fmtV(p.v) + (ms ? " · " + ms.labels.join(", ") : "");
      return (
        '<circle cx="' +
        xOf(p.d).toFixed(1) +
        '" cy="' +
        yOf(p.v).toFixed(1) +
        '" r="' +
        r +
        '" fill="' +
        col +
        '"><title>' +
        esc(tip) +
        "</title></circle>"
      );
    })
    .join("");
  return (
    '<details class="trend-box prog-trend" open><summary>' + TX("Progress trend") +
    '</summary><div class="trend-head"><div class="trend-tabs">' +
    tabsHtml +
    '</div></div><div class="form"><label class="fl"><span>' + TX("Season") +
    '</span><select id="trendSeason">' + seasonOptions + '</select></label></div><svg class="trend-svg" viewBox="0 0 ' +
    W +
    " " +
    H +
    '" role="img" aria-label="' +
    TX("Grafik tren") +
    '">' +
    grid +
    mLines +
    '<polygon points="' +
    areaPts +
    '" fill="' + esc(accentColor) + '" opacity="0.12"/>' +
    '<polyline points="' +
    polyPts +
    '" fill="none" stroke="' + esc(accentColor) + '" stroke-width="2.2" stroke-linejoin="round"/>' +
    dots +
    '</svg><div class="trend-leg mu"><span><span style="color:var(--rd)">●</span> ' +
    TX("Dungeon baru") +
    ' <span style="color:var(--ok);margin-left:6px">●</span> Job change</span><span>Day ' +
    minD +
    " → Day " +
    maxD +
    "</span></div></details>"
  );
}

function progCalendarHtml(a) {
  var p = CAL.m.split("-"),
    y = +p[0],
    mo = +p[1],
    first = new Date(Date.UTC(y, mo - 1, 1)),
    wd = (first.getUTCDay() + 6) % 7,
    nd = new Date(Date.UTC(y, mo, 0)).getUTCDate(),
    today = gd(),
    h =
      '<div class="form prog-calendar-head" style="align-items:center"><button class="btn o" data-a="calprev">‹</button><b style="flex:1;text-align:center">' +
      first.toLocaleDateString(LOC(), { month: "long", year: "numeric", timeZone: "UTC" }) +
      '</b><button class="btn o" data-a="calnext">›</button><button class="btn o" data-a="caltoday">' +
      TX("Hari ini") + "</button></div><div class='cal prog-calendar'>";
  [TX("Sen"), TX("Sel"), TX("Rab"), TX("Kam"), TX("Jum"), TX("Sab"), TX("Min")].forEach(function (n) {
    h += '<div class="mu cw">' + n + "</div>";
  });
  for (var i = 0; i < wd; i++) h += "<div></div>";
  for (var k = 1; k <= nd; k++) {
    var ds = CAL.m + "-" + (k < 10 ? "0" + k : k),
      d = diff(a.created, ds) + 1,
      cp = d >= 1 ? progressionCp(a.id, d) : null,
      lv = d >= 1 ? eff(a.id, d, "lv") : null,
      hasData = cp != null || lv != null;
    h +=
      '<div class="cd prog-calendar-day' +
      (ds === today ? " t" : "") +
      (ds === CAL.sel ? " s" : "") +
      (d < 1 ? " muted" : "") +
      '" data-cal="' + ds + '" role="button" tabindex="0">' +
      '<div class="cn"><b>' + k + "</b>" + (hasData ? '<span class="prog-data-dot" title="' + TX("Ada data") + '">✓</span>' : "") + "</div>" +
      (d >= 1 ? '<div class="mu prog-day-no">D' + d + "</div>" : "") +
      (d >= 1
        ? '<div class="prog-calendar-metrics"><span><small>CP</small><b>' + (cp == null ? "-" : esc(fmt(cp))) +
          '</b></span><span><small>Lv</small><b>' + (lv == null ? "-" : esc(lv)) + "</b></span></div>"
        : "") +
      "</div>";
  }
  h += "</div>";
  var sd = diff(a.created, CAL.sel) + 1;
  if (sd >= 1) {
    OPEN[sd] = true;
    h += "<h2>" + fdate(CAL.sel, 1) + " · Day " + sd + "</h2>";
  } else {
    h += '<div class="box"><div class="empty">' + TX("Server belum dibuka pada tanggal ini.") + "</div></div>";
  }
  return h;
}
function progLastAtOrBefore(a, f, day) {
  var logs = (S.log || {})[a] || {};
  for (var d = day; d >= 1; d--) {
    var v = logs[d] && logs[d][f];
    if (v != null && v !== "") return v;
  }
  return null;
}
function progChange(a, f, day) {
  if (day === 1) {
    var first = progLastAtOrBefore(a, f, day);
    if (first == null) return null;
    return f === "lv" ? +first : pn(first);
  }
  var seasons = (S.plan || []).filter(function(p) {
      return p.type === "season" && p.day <= day;
    }).sort(function(x,y) { return y.day-x.day; }),
    season = seasons[0];
  var seasonNumber = season ? parseInt((/Season\s*(\d+)/i.exec(season.name || "") || [0,0])[1],10) : 0;
  if (season && day === season.day && seasonNumber >= 2) {
    var base = seasonStart(a, season),
      cur = L(a, day)[f];
    if (base[f] == null || cur == null) return null;
    return f === "lv" ? +cur - +base[f] : pn(cur) - pn(base[f]);
  }
  var cur = progLastAtOrBefore(a, f, day),
    prev = progLastAtOrBefore(a, f, day - 1),
    curDay = progLastDayAtOrBefore(a, f, day),
    prevDay = progLastDayAtOrBefore(a, f, day - 1);
  if (cur == null || prev == null) return null;
  if (curDay == prevDay) return null;
  return f === "lv" ? +cur - +prev : pn(cur) - pn(prev);
}
function progLastDayAtOrBefore(a, f, day) {
  var logs = (S.log || {})[a] || {};
  for (var d = day; d >= 1; d--) {
    var v = logs[d] && logs[d][f];
    if (v != null && v !== "") return d;
  }
  return null;
}
function progEvents(day) {
  var out = [];
  (S.plan || []).filter(function (p) { return p.type !== "season" && hit(p, day); }).forEach(function (p) { out.push(p.name); });
  (S.jobs || []).filter(function (j) { return j.day === day; }).forEach(function (j) { out.push(j.name); });
  return out;
}
function progTableHtml(a, td) {
  var selected = TRENDSEASON === "all" ? null : (S.plan||[]).filter(function(p){return p.type==="season" && p.id===TRENDSEASON;})[0],
    from = selected ? selected.day : 1,
    top = selected ? (selected.end >= selected.day ? Math.min(td,selected.end) : td) : td,
    rows = [],
    days = [];
  for (var d = top; d >= from; d--) days.push(d);
  if (PROGSORT === "asc") days.sort(function(x,y){ return x-y; });
  else days.sort(function(x,y){ return y-x; });
  days.forEach(function (d) {
    var l = L(a.id,d),
      has = l.lv != null || l.cp != null || l.dw != null || l.note,
      events = progEvents(d);
    if (!has && !events.length) {
      var start = d;
      while (start >= from) {
        var prev = start - 1,
          pl = prev >= 1 ? L(a.id,prev) : {},
          pe = prev >= 1 ? progEvents(prev) : [];
        if ((pl.lv != null || pl.cp != null || pl.dw != null || pl.note) || pe.length) break;
        start--;
      }
      if (d - start >= 2) {
        rows.push('<tr class="prog-empty-row"><td colspan="8">' + TX("Hari kosong") + " " + (start+1) + "–" + d + "</td></tr>");
        return;
      }
    }
    var cp = progressionCp(a.id,d),
      lv = l.lv != null ? l.lv : eff(a.id,d,"lv"),
      dw = l.dw != null ? l.dw : null,
      diffLv = progChange(a.id,"lv",d),
      diffCp = progChange(a.id,"cp",d),
      diffDw = progChange(a.id,"dw",d);
    rows.push('<tr' + (d===td?' class="prog-today"':'') + '><td><button class="prog-day-link" data-a="fillProgDay" data-d="' + d + '">' + (d===td?'<b>'+TX("Hari ini")+'</b><br>':'') + "D" + d + '</button></td><td>' + esc(fdate(addD(a.created,d-1),false)) +
      '</td><td>' + (lv == null ? "" : esc(lv)) + '</td><td>' + (cp == null ? "" : esc(fmt(cp))) + '</td><td>' + (dw == null ? "" : esc(fmt(dw))) +
      '</td><td>' + (diffLv == null && diffCp == null && diffDw == null ? "" : "Lv " + (diffLv == null ? "—" : (diffLv>0?"+":"")+diffLv) + " · CP " + (diffCp == null ? "—" : (diffCp>=0?"+":"")+fmt(Math.abs(diffCp)))) +
      '</td><td>' + esc(events.slice(0,2).join(", ")) + (events.length>2?" +"+(events.length-2):"") +
      '</td><td><button class="ib" data-a="editDay" data-d="' + d + '" aria-label="' + TX("Edit") + '">✎</button></td></tr>');
  });
  return '<div class="prog-table-wrap"><table class="prog-table"><thead><tr><th>Day</th><th>' + TX("Tanggal") + '</th><th>Level</th><th>CP</th><th>Dawnium</th><th>' + TX("Selisih") + '</th><th>' + TX("Event") + '</th><th></th></tr></thead><tbody>' + rows.join("") + '</tbody></table></div>';
}
function progSeasonSummaryHtml(a, td) {
  var allSeasons = (S.plan || []).filter(function (p) { return p.type === "season"; }).sort(function (x, y) { return x.day - y.day; }),
    active = allSeasons.filter(function (p) {
      return td >= p.day && td <= (p.end >= p.day ? p.end : td);
    }).sort(function (x, y) { return y.day - x.day; })[0];
  if (!active) {
    var firstS = allSeasons[0];
    if (!firstS || td < firstS.day) {
      active = { id: "pre", name: "Pre-Season", day: 1, end: firstS ? firstS.day - 1 : td };
    } else {
      active = allSeasons[allSeasons.length - 1];
    }
  }
  var from = active.day,
    rawEnd = active.end >= active.day ? active.end : td,
    duration = Math.max(1, rawEnd - from + 1),
    curSeasonDay = Math.min(duration, Math.max(1, td - from + 1)),
    daysLeft = Math.max(0, rawEnd - td),
    pct = Math.min(100, Math.max(0, (curSeasonDay / duration) * 100)).toFixed(1),
    to = Math.min(td, rawEnd),
    logs = (S.log || {})[a.id] || {},
    elapsedDays = to >= from ? to - from + 1 : 0,
    filledDays = 0,
    cpPts = [],
    lvPts = [];
  var base = seasonStart(a.id, active);
  if (base.cp != null && base.cp !== "") cpPts.push({ d: from, v: +base.cp });
  if (base.lv != null && base.lv !== "") lvPts.push({ d: from, v: +base.lv });
  for (var d = from; d <= to; d++) {
    var l = logs[d] || {};
    if (l.cp != null || l.lv != null || l.dw != null) filledDays++;
    if (l.cp != null && l.cp !== "") {
      var c = +progressionCp(a.id, d);
      if (!isNaN(c)) cpPts.push({ d: d, v: c });
    }
    if (l.lv != null && l.lv !== "") lvPts.push({ d: d, v: +l.lv });
  }
  var cpGain = cpPts.length >= 2 ? cpPts[cpPts.length - 1].v - cpPts[0].v : null,
    lvGain = lvPts.length >= 2 ? lvPts[lvPts.length - 1].v - lvPts[0].v : null,
    cpSpan = cpPts.length >= 2 ? Math.max(1, cpPts[cpPts.length - 1].d - cpPts[0].d) : 0,
    avgDay = cpGain != null && cpSpan > 0 ? Math.round(cpGain / cpSpan) : null;
  var gainText = (cpGain == null && lvGain == null)
    ? "-"
    : (cpGain != null ? (cpGain >= 0 ? "+" : "") + fmt(cpGain) + " CP" : "") +
      (cpGain != null && lvGain != null ? " · " : "") +
      (lvGain != null ? (lvGain >= 0 ? "+" : "") + lvGain + " Lv" : "");
  return (
    '<section class="box prog-side-summary"><div class="dh" style="margin-bottom:4px"><b>' +
    TX("Musim ini") +
    '</b><span class="mu">' +
    esc(active.name) +
    '</span></div><div class="prog-this-season-bar"><div class="mu">' +
    "Day " + curSeasonDay + " / " + duration + " · " + daysLeft + " " + TX("hari lagi") +
    '</div><div class="prog-season-progress gold"><i style="width:' + pct + '%"></i></div></div>' +
    '<div class="prog-sum-rows">' +
    '<div class="prog-sum-row"><span class="mu">' + TX("Season Gain") + '</span><b>' + esc(gainText) + "</b></div>" +
    '<div class="prog-sum-row"><span class="mu">' + TX("Avg / Day") + '</span><b>' + (avgDay == null ? "-" : (avgDay >= 0 ? "+" : "") + fmt(avgDay) + " CP") + "</b></div>" +
    '<div class="prog-sum-row"><span class="mu">' + TX("Logged") + '</span><b>' + filledDays + " / " + elapsedDays + " " + TX("hari terisi") + "</b></div>" +
    "</div></section>"
  );
}
var PROGUPQ = "",
  PROGUPCAT = "all";
function progUpcomingItems(td) {
  var out = [];
  (S.plan || []).filter(function (p) {
    return (p.type === "region" || p.type === "dungeon" || p.type === "event") && p.day >= td;
  }).forEach(function (p) {
    out.push({ type: p.type, name: p.name, day: p.day, note: p.note || "" });
  });
  (S.jobs || []).filter(function (j) { return j.day >= td; }).forEach(function (j) {
    out.push({ type: "job", name: j.name, day: j.day, note: j.req || "" });
  });
  out.sort(function (x, y) { return x.day - y.day; });
  var q = String(PROGUPQ || "").trim().toLowerCase(),
    cat = PROGUPCAT || "all";
  return out.filter(function (p) {
    if (cat !== "all" && p.type !== cat) return false;
    if (q && (p.name + " " + p.note + " " + (TY[p.type] || p.type)).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
function vProg() {
  if (S.pall) return vTbl();
  var a = acc(),
    today = gd(),
    td = diff(a.created,today)+1,
    lv = progLastAtOrBefore(a.id,"lv",td),
    cp = progressionCp(a.id,td),
    dw = progLastAtOrBefore(a.id,"dw",td),
    lv7 = progChange(a.id,"lv",td), cp7=progChange(a.id,"cp",td), dw7=progChange(a.id,"dw",td),
    nx = (S.plan||[]).filter(function(p){ return p.type==="region" && p.day>td; }).sort(function(x,y){return x.day-y.day;})[0],
    nj = (S.jobs||[]).filter(function(j){return j.day>td;}).sort(function(x,y){return x.day-y.day;})[0],
    cs = (S.plan||[]).filter(function(p){return p.type==="season" && p.day<=td && (p.end>=p.day?td<=p.end:td===p.day);})[0],
    change = function(v){ return v==null?"":' <small class="prog-change'+(v>0?" gain":"")+'">'+(v>0?"+":"")+ (typeof v==="number" ? fmt(v) : v)+"</small>"; };
  var h = demoBannerHtml() + '<div class="prog-summary"><div class="st"><b>'+ (td<1?"-":td)+'</b><span class="mu">'+TX("Hari server")+'</span></div>'+
    '<div class="st"><b>'+ (lv==null?"":esc(lv))+change(lv7)+'</b><span class="mu">'+TX("Level")+'</span></div>'+
    '<div class="st"><b>'+ (cp==null?"":esc(fmt(cp)))+change(cp7)+'</b><span class="mu">CP</span></div>'+
    '<div class="st"><b>'+ (dw==null?"":esc(fmt(dw)))+change(dw7)+'</b><span class="mu">Dawnium</span></div></div>';
  h+='<div class="prog-info"><span>'+TX("Region berikutnya")+': <b>'+ (nx?esc(nx.name)+" (Day "+nx.day+")":TX("Tidak ada"))+'</b></span><span>'+TX("Job change")+': <b>'+ (nj?esc(nj.name)+" (Day "+nj.day+")":TX("Tidak ada"))+'</b></span><span>'+TX("Season aktif")+': <b>'+ (cs?esc(cs.name):TX("Tidak ada"))+"</b></span></div>";
  h+='<div class="prog-toolbar"><div class="prog-view-switch"><button class="btn '+(PROGVIEW==="cards"? "":"o")+'" data-a="progView" data-view="cards">'+TX("Kartu")+'</button><button class="btn '+(PROGVIEW==="table"? "":"o")+'" data-a="progView" data-view="table">'+TX("Tabel")+'</button></div>'+
    '<select id="progSeasonFilter"><option value="all"'+(TRENDSEASON==="all"?' selected': "")+'>'+TX("Semua season")+'</option>'+(S.plan||[]).filter(function(p){return p.type==="season";}).map(function(p){return '<option value="'+esc(p.id)+'"'+(TRENDSEASON===p.id?' selected': '')+'>'+esc(p.name)+"</option>";}).join("")+'</select>' +
    '<select id="progSort" aria-label="' + TX("Urutan Day") + '"><option value="desc"' +(PROGSORT==="desc"?" selected":"")+">"+TX("Day terbesar")+'</option><option value="asc"' +(PROGSORT==="asc"?" selected":"")+">"+TX("Day terkecil")+"</option></select>" +
    '<button class="ib" data-a="goto">'+TX("Hari ini")+'</button><input class="s" id="jd" type="number" min="1" placeholder="Day"><button class="ib" data-a="jump">→</button>'+
    '<button class="btn" data-a="fillToday">'+TX("Isi data hari ini")+'</button></div>';
  h+='<div class="prog-main-grid"><div class="prog-main-left">';
  var sd=a.start?Math.max(1,diff(a.created,a.start)+1):1, from=Math.max(sd,td-60);
  if(PROGVIEW==="cards"){
    h+='<div class="prog-cards">';
    var allSeasons=(S.plan||[]).filter(function(p){return p.type==="season";}).sort(function(x,y){return x.day-y.day;}),
      prePlan=allSeasons.filter(function(p){return /Pre[- ]?Season/i.test(p.name||"");})[0],
      seasons=allSeasons.filter(function(p){return !/Pre[- ]?Season/i.test(p.name||"");}),
      selected=TRENDSEASON==="all"?null:(allSeasons.filter(function(p){return p.id===TRENDSEASON;})[0]),
      cardFrom=selected?selected.day:from,
      cardTo=selected?(selected.end>=selected.day?selected.end:td):td,
      preEnd=prePlan?(prePlan.end>=prePlan.day?prePlan.end:prePlan.day):(seasons.length?seasons[0].day-1:td),
      groups=[];
    if(cardFrom<=preEnd && (!selected || selected.day<=preEnd)) groups.push({id:"pre",name:(prePlan&&prePlan.name)||"Pre-Season",start:prePlan?prePlan.day:1,end:preEnd});
    seasons.forEach(function(s){
      if (selected && s.id !== selected.id) return;
      if (!selected && PROGSORT === "desc" && s.day > td) return;
      groups.push({id:s.id,name:s.name,start:s.day,end:s.end>=s.day?s.end:s.day});
    });
    if(PROGSORT==="asc") groups.sort(function(x,y){return x.start-y.start;}); else groups.sort(function(x,y){return y.start-x.start;});
    groups.forEach(function(g){
      var duration=Math.max(1,g.end-g.start+1),
        active=td>=g.start && td<=g.end,
        completed=td>g.end,
        upcoming=td<g.start,
        status=active?TX("Aktif"):completed?TX("Selesai"):TX("Akan datang"),
        currentDay=active?td-g.start+1:null,
        remaining=active?Math.max(0,duration-currentDay):null,
        startDate=fdateCustom(addD(a.created,g.start-1)),
        endDate=fdateCustom(addD(a.created,g.end-1)),
        statusClass=active?"active":completed?"done":"upcoming";
      if(upcoming && PROGSEASONCOLLAPSED[g.id] == null) PROGSEASONCOLLAPSED[g.id] = true;
      h += '<details class="prog-season-card ' + statusClass + '" data-prog-season="' + esc(g.id) + '"' + (PROGSEASONCOLLAPSED[g.id] ? "" : " open") + '>';
      h += '<summary class="prog-season-ban"><div class="prog-season-ban-content"><div class="prog-season-title"><b>' + esc(g.name) + '</b><span class="prog-season-status ' + statusClass + '">' + status + '</span></div>' +
        '<div class="prog-season-ban-meta">Day ' + g.start + "–" + g.end + " · " + esc(startDate) + " – " + esc(endDate) + "</div>" +
        (active?'<div class="prog-season-active"><span>'+TX("Hari ke")+" "+currentDay+" "+TX("dari")+" "+duration+" · "+TX("sisa")+" "+remaining+" "+TX("hari")+'</span><div class="prog-season-progress"><i style="width:' + Math.min(100,Math.max(0,currentDay/duration*100)).toFixed(1)+'%"></i></div></div>':"") +
        "</div>" + ((active||upcoming)?'<button type="button" class="btn o prog-show-future" data-a="progShowFuture" data-id="'+esc(g.id)+'">'+TX(PROGFUTURESEASONS[g.id]?"Sembunyikan hari mendatang":"Tampilkan hari mendatang")+"</button>":"") + "</summary>";
      var ds=[];
      if(upcoming) {
        if(PROGFUTURESEASONS[g.id]) for(var d=g.start;d<=g.end;d++) ds.push(d);
      } else if(td>=g.start) {
        for(var d=g.start;d<=Math.min(g.end,td);d++) ds.push(d);
        if(active&&PROGFUTURESEASONS[g.id]) for(var d=td+1;d<=g.end;d++) ds.push(d);
      }
      if(PROGSORT==="asc") ds.sort(function(x,y){return x-y;}); else ds.sort(function(x,y){return y-x;});
      ds.forEach(function(d){
        var arrow = "";
        if (td > 1 && d === td) {
          var downSvg = PROGSORT === "desc"
            ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>'
            : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>';
          arrow = '<button type="button" class="prog-float-arrow" data-a="jumpDay1" title="' + TX("Ke Day 1") + '" aria-label="' + TX("Ke Day 1") + '">' + downSvg + "</button>";
        } else if (td > 1 && d === 1) {
          var upSvg = PROGSORT === "desc"
            ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>'
            : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>';
          arrow = '<button type="button" class="prog-float-arrow" data-a="goto" title="' + TX("Ke hari ini") + '" aria-label="' + TX("Ke hari ini") + '">' + upSvg + "</button>";
        }
        h+='<div class="prog-season-day">'+dayRow(a,d,td)+arrow+"</div>";
      });
      h+="</details>";
    });
    h+="</div>";
  } else h+=progTableHtml(a,td);
  var upcomingItems = progUpcomingItems(td),
    upcomingShown = (PROGUPQ || PROGUPCAT !== "all") ? upcomingItems : upcomingItems.slice(0, 6),
    upcomingHtml =
      '<details class="prog-upcoming box"' + (PROGSEASONCOLLAPSED.upcomingEvents ? "" : " open") + '><summary class="xp-upcoming-head"><h3>' + TX("Upcoming Events") + " (" + upcomingItems.length + ")</h3></summary>" +
      '<div class="form" style="margin:6px 0 8px"><input type="search" id="progUpSearch" value="' + esc(PROGUPQ) + '" placeholder="' + TX("Cari event...") + '" style="flex:1 1 140px;height:32px;min-height:32px">' +
      '<select id="progUpCat" aria-label="' + TX("Filter kategori") + '" style="height:32px;min-height:32px">' +
      [["all", "All"], ["event", "Event"], ["region", "Region"], ["dungeon", "Dungeon"], ["job", "Job change"]].map(function (c) {
        return '<option value="' + c[0] + '"' + (PROGUPCAT === c[0] ? " selected" : "") + ">" + TX(c[1]) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="prog-upcoming-list">' +
      (upcomingShown.length
        ? upcomingShown.map(function (p) {
            return '<div class="prog-upcoming-row ' + esc(p.type) + '"><div class="prog-upcoming-title"><b>' + esc(p.name) + '</b><span class="mu">' + TX(p.type === "job" ? "Job change" : TY[p.type] || p.type) + '</span></div>' +
              '<div class="prog-upcoming-meta mu">Day ' + p.day + " · " + (p.day - td) + " " + TX("hari") + (p.note ? " · " + esc(p.note) : "") + "</div></div>";
          }).join("")
        : '<div class="mu">' + TX("Tidak ada") + "</div>") +
      "</div></details>";
  h+='</div><aside class="prog-main-right"><div class="prog-trend-wrapper">'+progTrendHtml(a)+"</div>"+progSeasonSummaryHtml(a,td)+upcomingHtml+seasonStartsHtml(a)+seasonCompareHtml(a,td)+"</aside></div>";
  return h;
}
