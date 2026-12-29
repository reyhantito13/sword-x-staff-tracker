function uid() {
  return Math.random().toString(36).slice(2, 9);
}
var GUILD_CLASH_DEFAULT = { weekdays: [1, 3, 5], start: "07:30", end: "20:00", timezone: "WIB", attempts: 3 };
function isGuildClashDate(date) {
  if (!date) return false;
  var d = new Date(String(date).slice(0, 10) + "T12:00:00Z");
  return !isNaN(d.getTime()) && GUILD_CLASH_DEFAULT.weekdays.indexOf(d.getUTCDay()) >= 0;
}
function gd() {
  return new Date(Date.now() + 36e5).toISOString().slice(0, 10);
}
function addD(d, n) {
  var t = Date.parse(d);
  if (!d || isNaN(t)) return "";
  return new Date(t + n * 864e5).toISOString().slice(0, 10);
}
function diff(a, b) {
  var ta = Date.parse(a),
    tb = Date.parse(b);
  if (!a || !b || isNaN(ta) || isNaN(tb)) return 0;
  return Math.round((tb - ta) / 864e5);
}
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function pn(s) {
  s = String(s).trim().toLowerCase().replace(/,/g, "");
  if (!s) return null;
  var m = s.match(/^(\d+\.?\d*)\s*([kmb])?$/);
  if (!m) return NaN;
  return +m[1] * ({ k: 1e3, m: 1e6, b: 1e9 }[m[2]] || 1);
}
function fmt(n) {
  if (n == null || n === "") return "";
  var u = [
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ];
  for (var i = 0; i < 3; i++) if (n >= u[i][0]) return +(n / u[i][0]).toFixed(3) + u[i][1];
  return String(n);
}
function fmtIn(n) {
  if (n == null || n === "") return "";
  if (typeof n !== "number") return String(n);
  return Math.round(pn(fmt(n))) !== n ? String(n) : fmt(n);
}
function findById(list, id) {
  return (list || []).filter(function (x) {
    return x.id === id;
  })[0];
}
var THEMES = [
  { id: "obsidian", name: "Obsidian Gold", bg: "#0D0D0F", accent: "#E5A93C" },
  { id: "arcane", name: "Arcane Midnight", bg: "#0B0F17", accent: "#38BDF8" },
  { id: "crimson", name: "Crimson Sanctum", bg: "#110C0D", accent: "#F97316" },
  { id: "verdant", name: "Verdant Relics", bg: "#0B100E", accent: "#34D399" },
  { id: "alabaster", name: "Warm Alabaster", bg: "#F5F3EE", accent: "#B4690E" },
];
function curTheme() {
  var t = document.documentElement.dataset.theme;
  if (t === "dark") t = "obsidian";
  else if (t === "light") t = "alabaster";
  for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === t) return t;
  return "obsidian";
}
function themeMeta(id) {
  for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
  return THEMES[0];
}
function themeSwatchStyle(th) {
  return "background:linear-gradient(135deg," + th.bg + " 50%," + th.accent + " 50%)";
}
function setTheme(id) {
  var th = themeMeta(id);
  document.documentElement.dataset.theme = th.id;
  try {
    localStorage.setItem("sxs-theme", th.id);
  } catch (e) {}
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", th.bg);
  themeUI();
  if (typeof render === "function") render();
}
function themeUI() {
  var cur = curTheme(),
    th = themeMeta(cur),
    b = document.getElementById("themeBtn"),
    menu = document.getElementById("themeMenu");
  if (b) {
    var l = TX("Tema") + ": " + th.name;
    b.innerHTML =
      '<span class="theme-dot" style="background:' + th.accent + '"></span>' +
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
    b.title = l;
    b.setAttribute("aria-label", l);
  }
  if (menu) {
    menu.innerHTML = THEMES.map(function (t) {
      return (
        '<button type="button" role="menuitemradio" aria-checked="' +
        (t.id === cur ? "true" : "false") +
        '" class="theme-opt' +
        (t.id === cur ? " on" : "") +
        '" data-set-theme="' +
        t.id +
        '"><span class="theme-swatch" style="' +
        themeSwatchStyle(t) +
        '"></span><span>' +
        esc(t.name) +
        "</span></button>"
      );
    }).join("");
  }
}
var _lastGd = gd();
function tick() {
  var curGd = gd(),
    s = Math.max(0, Math.floor((Date.parse(curGd) + 864e5 - 36e5 - Date.now()) / 1000));
  var clock = document.getElementById("clock");
  if (clock)
    clock.textContent =
      "Reset: 06:00 AM WIB (UTC+7) · " + Math.floor(s / 3600) + TX(" j ") + Math.floor((s % 3600) / 60) + TX(" m lagi");
  if (curGd !== _lastGd) {
    _lastGd = curGd;
    if (S && S.tab === "all" && !QEDIT && !DEDIT) {
      var ov = document.getElementById("ov_scroll"),
        ovLeft = ov ? ov.scrollLeft : 0;
      document.getElementById("view").innerHTML = vAll();
      ov = document.getElementById("ov_scroll");
      if (ov) ov.scrollLeft = ovLeft;
    }
  }
}
