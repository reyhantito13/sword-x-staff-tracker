// Reminds about unfinished dailies (18:00–06:00 WIB) and active Guild Clash (Mon/Wed/Fri 07:30–20:00 WIB).
(function () {
  var shownFor = null,
    shownClashFor = null;

  function toMin(hhmm, fallback) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || "").trim());
    return m ? +m[1] * 60 + +m[2] : fallback;
  }

  function checkGuildClash() {
    var today = gd();
    if (shownClashFor === today || document.getElementById("guild_clash_alert")) return;
    if (typeof isGuildClashDate !== "function" || !isGuildClashDate(today)) return;
    var cfg = (typeof S !== "undefined" && S.guildClash) || {},
      wib = new Date(Date.now() + 7 * 36e5),
      nowMin = wib.getUTCHours() * 60 + wib.getUTCMinutes(),
      startMin = toMin(cfg.start, 7 * 60 + 30),
      endMin = toMin(cfg.end, 20 * 60);
    if (nowMin < startMin || nowMin >= endMin) return;
    var clashTask = (S.dailyTasks || []).filter(function (t) { return t.id === "dt_gclash"; })[0],
      accs = S.accounts.filter(function (a) {
        if (diff(a.created, today) + 1 < 1) return false;
        if (clashTask && typeof taskAppliesToAcc === "function" && !taskAppliesToAcc(clashTask, a.id)) return false;
        var done = dailyDoneMap(a.id);
        return !done.dt_gclash;
      });
    if (!accs.length) return;
    shownClashFor = today;
    var box = document.createElement("div");
    box.id = "guild_clash_alert";
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-label", "Guild Clash");
    box.style.cssText =
      "position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:460px;margin:0 auto;" +
      "max-height:50vh;overflow:auto;z-index:1001;padding:14px;border-radius:12px;background:var(--surface);color:var(--text);" +
      "border:2px solid var(--ac);box-shadow:0 8px 30px rgba(0,0,0,.35)";
    box.innerHTML =
      "<b>⚔ Guild Clash (" + (cfg.start || "07:30") + "–" + (cfg.end || "20:00") + " WIB)</b>" +
      '<p style="margin:6px 0 8px;font-size:13px;color:var(--mu)">' +
      accs.map(function (a) { return "<b>" + esc(a.name) + "</b>"; }).join(", ") +
      "</p>" +
      '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn o" id="gc_alert_close">' +
      TX("Tutup") + '</button><button class="btn" id="gc_alert_open">' + TX("Lihat daily") + "</button></div>";
    document.body.appendChild(box);
    document.getElementById("gc_alert_close").onclick = function () {
      box.remove();
    };
    document.getElementById("gc_alert_open").onclick = function () {
      box.remove();
      S.tab = "all";
      save();
      render();
      window.scrollTo(0, 0);
    };
  }

  function check() {
    checkGuildClash();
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
