// Food Tracker — Epic food permanent buff efficiency curve (Purrwikimania Cookbook)
// Meals 1–10: 100%, 11–30: 50%, 31–50: 20%, 51+: 5%
var DEFAULT_FOODS = [
  {
    id: "toasted_sweet_nut",
    name: "Toasted Sweet Nut",
    stat: "DEF",
    perMeal: 1,
    target: 10,
    active: "Terrain Quest: Block Rate +20% (1 battle)",
    ingredients: "Butter ×5, Chestnut ×5",
  },
  {
    id: "fish_tempura",
    name: "Fish Tempura",
    stat: "HP",
    perMeal: 1,
    target: 10,
    active: "Terrain Quest: DMG Boost +20% (1 battle)",
    ingredients: "Thorn Pear ×5, Dancing Leaf ×2, Petal Fish ×3",
  },
  {
    id: "oceans_bounty_platter",
    name: "Ocean's Bounty Platter",
    stat: "HP",
    perMeal: 1,
    target: 10,
    active: "Daily Dungeon: Block Rate +20% (1 run)",
    ingredients: "Miso ×2, Dancing Leaf ×5, Petal Fish ×3",
  },
  {
    id: "rounberry_wine",
    name: "Rounberry Wine",
    stat: "SPD",
    perMeal: 1,
    target: 10,
    active: "Daily Dungeon: SPD +20% (1 run)",
    ingredients: "Water ×2, Rounberry ×10",
  },
];

function foodList() {
  if (!Array.isArray(S.foods) || !S.foods.length) {
    S.foods = JSON.parse(JSON.stringify(DEFAULT_FOODS));
  }
  return S.foods;
}

function foodCount(accId, foodId) {
  return Math.max(0, Math.floor(+(((S.foodLog || {})[accId] || {})[foodId]) || 0));
}

function setFoodCount(accId, foodId, count) {
  S.foodLog = S.foodLog || {};
  S.foodLog[accId] = S.foodLog[accId] || {};
  S.foodLog[accId][foodId] = Math.max(0, Math.floor(+count || 0));
}

function foodEffPct(count) {
  if (count <= 10) return 100;
  if (count <= 30) return 50;
  if (count <= 50) return 20;
  return 5;
}

function foodPermBonus(count, perMeal) {
  var c = Math.max(0, Math.floor(+count || 0)),
    pm = +perMeal || 1,
    total = 0;
  var t1 = Math.min(c, 10);
  var t2 = Math.min(Math.max(0, c - 10), 20);
  var t3 = Math.min(Math.max(0, c - 30), 20);
  var t4 = Math.max(0, c - 50);
  total = t1 * 1.0 + t2 * 0.5 + t3 * 0.2 + t4 * 0.05;
  return +(total * pm).toFixed(2);
}

function vFood() {
  var a = acc(),
    foods = foodList(),
    totals = {};
  foods.forEach(function (f) {
    var cnt = foodCount(a.id, f.id);
    totals[f.stat] = +((totals[f.stat] || 0) + foodPermBonus(cnt, f.perMeal)).toFixed(2);
  });
  var sumHtml = Object.keys(totals)
    .map(function (st) {
      return '<div class="st"><b>+' + totals[st] + '%</b><span class="mu">' + esc(st) + "</span></div>";
    })
    .join("");
  var cards = foods
    .map(function (f) {
      var cnt = foodCount(a.id, f.id),
        tgt = Math.max(1, Math.floor(+f.target || 10)),
        over = cnt > tgt,
        done = cnt === tgt,
        pct = Math.min(100, (cnt / tgt) * 100).toFixed(1),
        bonus = foodPermBonus(cnt, f.perMeal),
        nextEff = foodEffPct(cnt + 1),
        statusTag = over
          ? '<span class="tag short">⚠ +' + (cnt - tgt) + " " + TX("melebihi batas") + "</span>"
          : done
            ? '<span class="tag live">✓ ' + TX("Sweet spot") + "</span>"
            : '<span class="tag">' + (tgt - cnt) + " " + TX("lagi") + "</span>";
      return (
        '<div class="box" style="padding:14px 16px;display:flex;flex-direction:column;gap:8px">' +
        '<div class="dh" style="flex-wrap:nowrap;align-items:flex-start"><div><b>' +
        esc(f.name) +
        '</b> <span class="mu">+' + esc(f.perMeal) + "% " + esc(f.stat) + "</span>" +
        '<div class="mu" style="font-size:12px">' + esc(f.active) + "</div>" +
        (f.ingredients ? '<div class="mu" style="font-size:12px">' + esc(f.ingredients) + "</div>" : "") +
        "</div>" +
        statusTag +
        "</div>" +
        '<div class="prog-season-progress' + (over ? "" : " gold") + '"><i style="width:' + pct + "%" + (over ? ";background:var(--danger)" : "") + '"></i></div>' +
        '<div class="row" style="padding:0;gap:8px;flex-wrap:wrap;justify-content:space-between">' +
        '<div style="display:flex;align-items:center;gap:6px">' +
        '<button type="button" class="ib" data-a="foodDec" data-id="' + esc(f.id) + '" aria-label="-1">−</button>' +
        '<input type="number" min="0" inputmode="numeric" data-food-cnt="' + esc(f.id) + '" value="' + cnt + '" style="width:72px;text-align:center;height:30px;min-height:30px">' +
        '<button type="button" class="ib" data-a="foodInc" data-id="' + esc(f.id) + '" aria-label="+1">+</button>' +
        '<span class="mu" style="font-size:12px">/</span>' +
        '<input type="number" min="1" inputmode="numeric" data-food-tgt="' + esc(f.id) + '" value="' + tgt + '" title="' + TX("Target") + '" style="width:60px;text-align:center;height:30px;min-height:30px">' +
        "</div>" +
        '<div class="mu" style="font-size:12px;font-variant-numeric:tabular-nums"><b>+' + bonus + "% " + esc(f.stat) + "</b> · " + TX("berikutnya") + ": " + nextEff + "%</div>" +
        "</div></div>"
      );
    })
    .join("");
  return (
    '<p class="mu">' +
    TX("Lacak jumlah makanan buff permanen per akun. Efisiensi Epic: 1–10 (100%), 11–30 (50%), 31–50 (20%), 51+ (5%). Target rekomendasi: 10 agar hemat Dawnium.") +
    '</p><div class="in3 sv">' + sumHtml + "</div>" +
    '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px;margin-top:12px">' + cards + "</div>"
  );
}
