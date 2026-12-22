var PRIMOSTAR_CFG = {
  weights: {
    char: 100,
    gear: 20,
    skills: 6,
    relics: 35,
    fantomon: 12,
  },
  divisor: 2.6,
  base: 200,
};

function pointsToPrimostars(pts) {
  if (pts <= 0) return PRIMOSTAR_CFG.base;
  return Math.floor(pts / PRIMOSTAR_CFG.divisor + PRIMOSTAR_CFG.base);
}

function primostarsToPoints(primo) {
  return Math.max(0, Math.ceil((primo - PRIMOSTAR_CFG.base) * PRIMOSTAR_CFG.divisor));
}

function calcPrimostarPlan(st, xpSt) {
  var w = PRIMOSTAR_CFG.weights,
    daysLeft = Math.max(0, Math.floor(+st.daysLeft || 0)),
    xpPct = xpSt ? Math.max(0, Math.min(99.9, +xpSt.xpPct || 0)) : 0,
    charLv = Math.max(0, +st.charLv || 0),
    gearLv = Math.max(0, +st.gearLv || 0),
    skillsLv = Math.max(0, +st.skillsLv || 0),
    relicsLv = Math.max(0, +st.relicsLv || 0),
    fantomonLv = Math.max(0, +st.fantomonLv || 0);

  var currentPoints = Math.round(
    charLv * w.char +
      xpPct +
      gearLv * w.gear +
      skillsLv * w.skills +
      relicsLv * w.relics +
      fantomonLv * w.fantomon,
  );

  var bedXpHr = Math.max(0, (xpSt && +xpSt.bedXpHr) || +st.bedXpHr || 0),
    curTotalLv = (xpSt && +xpSt.curLv) || 130,
    estBedLevels = 0;

  if (bedXpHr > 0 && daysLeft > 0 && typeof xpForLevel === "function") {
    var remXp = bedXpHr * 24 * daysLeft,
      lv = curTotalLv;
    while (remXp > 0 && lv < curTotalLv + 150) {
      var req = xpForLevel(lv, 0);
      if (remXp >= req) {
        remXp -= req;
        estBedLevels += 1;
        lv += 1;
      } else {
        estBedLevels += remXp / req;
        remXp = 0;
      }
    }
  }

  var bedCharPoints = Math.round(estBedLevels * w.char),
    cartPoints = Math.round(Math.max(0, +st.cartPtsDay || 0) * daysLeft),
    bagPoints = Math.round(Math.max(0, +st.bagPts || 0)),
    dailyBuyPoints = Math.round(Math.max(0, +st.dailyBuyPts || 0) * daysLeft),
    projectedPoints = currentPoints + bedCharPoints + cartPoints + bagPoints + dailyBuyPoints;

  var currentPrimostars = pointsToPrimostars(currentPoints),
    projectedPrimostars = pointsToPrimostars(projectedPoints),
    targetPrimostars = Math.max(PRIMOSTAR_CFG.base, Math.floor(+st.targetPrimo || PRIMOSTAR_CFG.base)),
    targetPoints = primostarsToPoints(targetPrimostars),
    pointGap = Math.max(0, targetPoints - projectedPoints),
    dailyGap = daysLeft > 0 ? Math.ceil(pointGap / daysLeft) : pointGap;

  return {
    daysLeft: daysLeft,
    currentPoints: currentPoints,
    bedCharPoints: bedCharPoints,
    cartPoints: cartPoints,
    bagPoints: bagPoints,
    dailyBuyPoints: dailyBuyPoints,
    projectedPoints: projectedPoints,
    currentPrimostars: currentPrimostars,
    projectedPrimostars: projectedPrimostars,
    targetPrimostars: targetPrimostars,
    targetPoints: targetPoints,
    pointGap: pointGap,
    dailyGap: dailyGap,
  };
}
