var CAL = { m: gd().slice(0, 7), sel: gd(), view: null, filters: { season: true, dungeon: true, region: true, job: true, event: true, guild: true } },
  CC = { region: "var(--wa)", dungeon: "var(--rd)", event: "var(--ac)", job: "var(--ok)" };
function shiftM(m, n) {
  var p = m.split("-");
  return new Date(Date.UTC(+p[0], +p[1] - 1 + n, 1)).toISOString().slice(0, 7);
}
function itemsOn(d, date) {
  var it = S.plan
    .filter(function (p) {
      return p.type !== "season" && hit(p, d);
    })
    .map(function (p) {
      return { t: p.type, n: p.name };
    });
  S.jobs.forEach(function (j) {
    if (j.day === d) it.push({ t: "job", n: j.name });
  });
  if (CAL.filters.guild && isGuildClashDate(date)) it.push({ t: "guild", n: "Guild Clash" });
  return it;
}
function calCategoryItems(a, d, date) {
  var out = [];
  (S.plan || []).filter(function (p) { return p.type === "season" && d >= p.day && d <= (p.end >= p.day ? p.end : d) && CAL.filters.season; }).forEach(function (p) { out.push({ t:"season", n:p.name, start:p.day }); });
  (S.plan || []).filter(function (p) { return p.type !== "season" && hit(p, d); }).forEach(function (p) {
    var kind = p.type === "dungeon" ? "dungeon" : p.type === "region" ? "region" : "event";
    if (CAL.filters[kind]) out.push({ t:kind, n:p.name, start:p.day });
  });
  (S.jobs || []).filter(function (j) { return j.day === d && CAL.filters.job; }).forEach(function (j) { out.push({ t:"job", n:j.name, start:j.day }); });
  if (CAL.filters.guild && isGuildClashDate(date)) out.push({ t:"guild", n:"Guild Clash", start:d });
  var rank = { season:0, dungeon:1, region:2, job:3, guild:4, event:5 };
  return out.sort(function (x, y) { return (rank[x.t] == null ? 9 : rank[x.t]) - (rank[y.t] == null ? 9 : rank[y.t]); });
}
function vCal() {
  var a = acc(),
    today = gd(),
    td = diff(a.created, today) + 1,
    isMobile = window.matchMedia && window.matchMedia("(max-width: 767px)").matches,
    view = CAL.view || (isMobile ? "agenda" : "month"),
    p = CAL.m.split("-"),
    y = +p[0],
    mo = +p[1],
    first = new Date(Date.UTC(y, mo - 1, 1)),
    wd = (first.getUTCDay() + 6) % 7,
    nd = new Date(Date.UTC(y, mo, 0)).getUTCDate(),
    active = (S.plan || []).filter(function (x) { return x.type === "season" && td >= x.day && td <= (x.end >= x.day ? x.end : td); }).sort(function (x,y) { return y.day-x.day; })[0];
  var seasonText = active ? esc(active.name) + " · " + Math.max(0, (active.end || active.day) - td + 1) + " " + TX("hari") : TX("Tidak ada season aktif"),
    moments = [];
  (S.plan || []).filter(function (p) { return p.type === "season"; }).forEach(function (p) { moments.push({ day:p.day, t:"season", n:p.name }); });
  (S.plan || []).filter(function (p) { return p.type !== "season"; }).forEach(function (p) {
    moments.push({ day:p.day, t:p.type === "dungeon" ? "dungeon" : p.type === "region" ? "region" : "event", n:p.name });
  });
  (S.jobs || []).forEach(function (j) { moments.push({ day:j.day, t:"job", n:j.name }); });
  moments = moments.filter(function (m) { return m.day >= td; }).sort(function (x,y) { return x.day-y.day; }).slice(0,5);
  var h = '<div class="cal-summary"><div class="cal-season"><span class="mu">' + TX("Season aktif") + '</span><b>' + seasonText + "</b></div><div class=\"cal-moments\">" +
    (moments.length ? moments.map(function (m) {
      var label = m.t === "job" ? "Job change" : m.t === "season" ? "Season" : (TY[m.t] || m.t);
      return '<div class="cal-moment cal-' + m.t + '"><span>' + TX(label) + '</span><b>' + esc(m.n) + '</b><small>D' + m.day + " · " + (m.day-td) + " " + TX("hari") + "</small></div>";
    }).join("") : '<span class="mu">' + TX("Tidak ada momen terdekat") + "</span>") + "</div></div>";
  h += '<div class="cal-toolbar"><div class="cal-nav"><button class="btn o" data-a="calprev" aria-label="' + TX("Bulan sebelumnya") + '">‹</button><b>' +
    first.toLocaleDateString(LOC(), { month:"long", year:"numeric", timeZone:"UTC" }) + '</b><button class="btn o" data-a="calnext" aria-label="' + TX("Bulan berikutnya") + '">›</button><button class="btn o" data-a="caltoday">' + TX("Hari ini") + "</button></div>" +
    '<div class="cal-view-segment" role="group" aria-label="' + TX("Tampilan") + '"><button class="' + (view==="month"?"on":"") + '" data-a="calview" data-view="month">' + TX("Month") + '</button><button class="' + (view==="agenda"?"on":"") + '" data-a="calview" data-view="agenda">' + TX("Agenda") + "</button></div></div>" +
    '<div class="cal-filter-chips">' + ["season","dungeon","region","job","guild","event"].map(function (k) {
      return '<button class="' + (CAL.filters[k]?"on":"") + '" data-a="calfilter" data-kind="' + k + '">' + TX(k==="job"?"Job change":k==="season"?"Season":k[0].toUpperCase()+k.slice(1)) + "</button>";
    }).join("") + "</div>";
  if (view === "agenda") {
    h += '<div class="cal-agenda">';
    for (var ad=1; ad<=nd; ad++) {
      var ads = CAL.m+"-"+(ad<10?"0"+ad:ad), serverDay=diff(a.created,ads)+1, items=serverDay>=1?calCategoryItems(a,serverDay,ads):[];
      if (!items.length && ads !== today) continue;
      h += '<button class="cal-agenda-row' + (ads===today?" today":"") + '" data-cal="' + ads + '"><b>' + ad + '</b><span class="mu">' + (serverDay>=1?"D"+serverDay:TX("Belum aktif")) + '</span><div>' +
        (items.length ? items.slice(0,3).map(function(x){ return '<i class="cal-label cal-'+x.t+'">'+esc(x.n)+"</i>"; }).join("")+(items.length>3?'<span class="cal-more">+'+(items.length-3)+"</span>":"") : '<span class="mu">'+TX("Tidak ada acara")+"</span>") + "</div></button>";
    }
    h += "</div>";
  } else {
    h += '<div class="cal-month-wrap"><div class="cal cal-month">';
    [TX("Sen"),TX("Sel"),TX("Rab"),TX("Kam"),TX("Jum"),TX("Sab"),TX("Min")].forEach(function(n){ h+='<div class="mu cw">'+n+"</div>"; });
    for (var i=0;i<wd;i++) h+="<div></div>";
    for (var k=1;k<=nd;k++) {
      var ds=CAL.m+"-"+(k<10?"0"+k:k), sd=diff(a.created,ds)+1, items=sd>=1?calCategoryItems(a,sd,ds):[];
      h += '<button class="cd cal-month-day' + (ds===today?" t":"") + (ds===CAL.sel?" s":"") + '" data-cal="' + ds + '"><div class="cn"><b>'+k+"</b>"+(sd>=1?' <span class="mu cal-day-num">D'+sd+"</span>":"")+"</div><div class='cal-items'>" +
        items.slice(0,3).map(function(x){ return '<i class="cal-label cal-'+x.t+' '+((x.t==="season"||x.t==="event")?"span":"")+'">'+esc(x.n)+"</i>"; }).join("")+(items.length>3?'<span class="cal-more">+'+(items.length-3)+"</span>":"")+"</div></button>";
    }
    h += "</div></div>";
  }
  return h;
}
