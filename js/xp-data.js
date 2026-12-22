var XP_SEASONS = [
  { id: "s1", name: "Season 1", cap: 100, max: 130 },
  { id: "s2", name: "Season 2 · Crossed Paths", cap: 130, max: 280 },
  { id: "s3", name: "Season 3", cap: 180, max: 350 },
  { id: "s4", name: "Season 4", cap: 220, max: 420 },
  { id: "s5", name: "Season 5", cap: 260, max: 500 },
];

var XP_TABLE = {};

function xpForLevel(lv, customNext) {
  if (customNext > 0) return customNext;
  if (XP_TABLE[lv] > 0) return XP_TABLE[lv];
  if (lv < 1) return 0;
  return Math.round(1200 * Math.pow(lv, 2.05));
}

function calcXpPlan(opts) {
  var season =
      XP_SEASONS.filter(function (s) {
        return s.id === opts.season;
      })[0] || XP_SEASONS[1],
    cur = Math.max(1, Math.floor(+opts.curLv || 1)),
    tgt = Math.max(cur, Math.floor(+opts.targetLv || cur)),
    cap = season.cap,
    nextTotal = xpForLevel(cur, +opts.customNextXp || 0),
    inBar = opts.useExact
      ? Math.max(0, Math.min(nextTotal, +opts.exactXp || 0))
      : Math.max(0, Math.min(100, +opts.xpPct || 0)) * 0.01 * nextTotal,
    normalXp = 0,
    seasonXp = 0;

  for (var lv = cur; lv < tgt; lv++) {
    var req = lv === cur ? Math.max(0, nextTotal - inBar) : xpForLevel(lv, 0);
    if (lv < cap) normalXp += req;
    else seasonXp += req;
  }

  var bedRate = Math.max(0, +opts.bedXpHr || 0),
    remNext = Math.max(0, nextTotal - inBar),
    totalToTarget = normalXp + seasonXp;

  return {
    season: season,
    cur: cur,
    tgt: tgt,
    levels: tgt - cur,
    nextTotal: nextTotal,
    inBar: Math.round(inBar),
    remNext: Math.round(remNext),
    normalXp: Math.round(normalXp),
    seasonXp: Math.round(seasonXp),
    totalToTarget: Math.round(totalToTarget),
    hoursToNext: bedRate > 0 ? remNext / bedRate : null,
    hoursToTarget: bedRate > 0 ? totalToTarget / bedRate : null,
  };
}
