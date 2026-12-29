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
function curTheme() {
  var t = document.documentElement.dataset.theme;
  if (t === "light" || t === "dark") return t;
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function themeUI() {
  var b = document.getElementById("themeBtn");
  if (!b) return;
  var dark = curTheme() === "dark",
    l = TX(dark ? "Tema terang" : "Tema gelap");
  b.textContent = dark ? "\u2600" : "\u263e";
  b.title = l;
  b.setAttribute("aria-label", l);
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
