// Reminds about unfinished dailies from 18:00 WIB until the 06:00 reset.
(function () {
  var shownFor = null;

  function check() {
    var hour = (new Date().getUTCHours() + 7) % 24;
    if (hour >= 6 && hour < 18) return;
    if (shownFor === gd() || document.getElementById("daily_alert")) return;
    var day = new Date(gd() + "T00:00:00Z").getUTCDay(),
      tasks = (S.dailyTasks || []).filter(function (t) {
        return !t.days || t.days.indexOf(day) >= 0;
      }),
      rows = S.accounts
        .filter(function (a) {
          return diff(a.created, gd()) + 1 >= 1;
        })
        .map(function (a) {
          var done = dailyDoneMap(a.id),
            left = tasks.filter(function (t) {
              return (typeof taskAppliesToAcc !== "function" || taskAppliesToAcc(t, a.id)) && !done[t.id];
            });
          if (!left.length) return "";
          return (
            "<li><b>" + esc(a.name) + "</b>: " +
            left.map(function (t) { return esc(TX(t.name)); }).join(", ") +
            "</li>"
          );
        })
        .join("");
    if (!rows) return;
    shownFor = gd();
    var box = document.createElement("div");
    box.id = "daily_alert";
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-label", TX("Daily belum selesai"));
    box.style.cssText =
      "position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:460px;margin:0 auto;" +
      "max-height:50vh;overflow:auto;z-index:1000;padding:14px;border-radius:12px;background:var(--surface);color:var(--text);" +
      "border:2px solid var(--warning);box-shadow:0 8px 30px rgba(0,0,0,.35)";
    box.innerHTML =
      "<b>" + TX("Daily belum selesai") + "</b><ul style=\"margin:8px 0;padding-left:18px\">" + rows + "</ul>" +
      '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn o" id="daily_alert_close">' +
      TX("Tutup") + '</button><button class="btn" id="daily_alert_open">' + TX("Lihat daily") + "</button></div>";
    document.body.appendChild(box);
    document.getElementById("daily_alert_close").onclick = function () {
      box.remove();
    };
    document.getElementById("daily_alert_open").onclick = function () {
      box.remove();
      S.tab = "all";
      save();
      render();
      window.scrollTo(0, 0);
    };
  }

  check();
  // An installed app can stay open for hours, so check again when it returns.
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) check();
  });
})();
