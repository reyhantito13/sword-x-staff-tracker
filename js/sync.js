var SxsSync = (function () {
  var SYNC_API_URL = "";
  var KEY = "sxs-sync",
    pushTimer = null;

  function loadCfg() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "null") || {};
    } catch (e) {
      return {};
    }
  }

  function saveCfg(cfg) {
    try {
      localStorage.setItem(KEY, JSON.stringify(cfg));
    } catch (e) {}
  }

  function baseUrl() {
    return String(SYNC_API_URL || "")
      .trim()
      .replace(/\/+$/, "");
  }

  function mergePublicData(pub) {
    if (!pub || typeof pub !== "object") return false;
    if (Array.isArray(pub.plan) && pub.plan.length) {
      S.plan = pub.plan;
      S.seedR = 1;
      S.seedE = 1;
    }
    if (Array.isArray(pub.jobs) && pub.jobs.length) S.jobs = pub.jobs;
    if (pub.tips && typeof pub.tips === "object") S.tips = pub.tips;
    if (Array.isArray(pub.codes)) {
      var prevRed = {};
      (S.codes || []).forEach(function (c) {
        if (c.red) prevRed[c.code.toLowerCase()] = c.red;
      });
      S.codes = pub.codes.map(function (c) {
        var copy = Object.assign({}, c);
        var red = prevRed[String(c.code || "").toLowerCase()];
        if (red) copy.red = red;
        return copy;
      });
      S.seedC = 1;
    }
    return true;
  }

  function syncPublic(manual) {
    var cfg = loadCfg(),
      url = baseUrl(cfg);
    if (!url) {
      if (manual) toast(TX("Isi URL Worker API dulu."), 1);
      return Promise.resolve(false);
    }
    var headers = {};
    if (cfg.publicEtag && !manual) headers["If-None-Match"] = cfg.publicEtag;
    return fetch(url + "/api/public", { headers: headers })
      .then(function (res) {
        if (res.status === 304) {
          cfg.lastPublicSync = Date.now();
          saveCfg(cfg);
          if (manual) toast(TX("Data publik sudah terbaru"));
          return true;
        }
        if (!res.ok) throw new Error("HTTP " + res.status);
        var etag = res.headers.get("ETag") || "";
        return res.json().then(function (pub) {
          mergePublicData(pub);
          cfg.publicEtag = etag;
          cfg.lastPublicSync = Date.now();
          saveCfg(cfg);
          save(true);
          render();
          if (manual) toast(TX("Data publik disinkronkan"));
          return true;
        });
      })
      .catch(function () {
        if (manual) toast(TX("Gagal sinkronisasi data publik"), 1);
        return false;
      });
  }

  function pushPrivate(force, manual) {
    var cfg = loadCfg(),
      url = baseUrl(cfg);
    if (!url || !cfg.syncId || !cfg.pin) {
      if (manual) toast(TX("Lengkapi URL API, Sync ID, dan PIN dulu."), 1);
      return Promise.resolve(false);
    }
    return fetch(url + "/api/sync/" + encodeURIComponent(cfg.syncId), {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Sync-Pin": cfg.pin,
      },
      body: JSON.stringify({
        payload: backupObj(),
        expectedUpdatedAt: cfg.serverUpdatedAt || null,
        force: !!force,
      }),
    })
      .then(function (res) {
        if (res.status === 409) {
          if (manual) toast(TX("Konflik: data di cloud lebih baru. Unduh dari cloud dulu."), 1);
          return false;
        }
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json().then(function (data) {
          cfg.serverUpdatedAt = data.updatedAt;
          cfg.lastPrivateSync = Date.now();
          cfg.dirty = false;
          saveCfg(cfg);
          if (manual) {
            toast(TX("Data akun diunggah ke cloud"));
            render();
          }
          return true;
        });
      })
      .catch(function () {
        if (manual) toast(TX("Gagal mengunggah ke cloud"), 1);
        return false;
      });
  }

  function pullPrivate(manual) {
    var cfg = loadCfg(),
      url = baseUrl(cfg);
    if (!url || !cfg.syncId || !cfg.pin) {
      if (manual) toast(TX("Lengkapi URL API, Sync ID, dan PIN dulu."), 1);
      return Promise.resolve(false);
    }
    return fetch(url + "/api/sync/" + encodeURIComponent(cfg.syncId), {
      headers: { "X-Sync-Pin": cfg.pin },
    })
      .then(function (res) {
        if (res.status === 404) {
          if (manual) toast(TX("Belum ada data di cloud untuk Sync ID ini."), 1);
          return false;
        }
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json().then(function (data) {
          UNSNAP = JSON.stringify(S);
          importAny(data.payload);
          cfg.serverUpdatedAt = data.updatedAt;
          cfg.lastPrivateSync = Date.now();
          cfg.dirty = false;
          saveCfg(cfg);
          setPend(TX("Data akun dipulihkan dari cloud"));
          save(true);
          render();
          return true;
        });
      })
      .catch(function () {
        if (manual) toast(TX("Gagal mengunduh dari cloud"), 1);
        return false;
      });
  }

  function markDirty() {
    var cfg = loadCfg();
    if (!baseUrl(cfg) || !cfg.syncId || !cfg.pin) return;
    cfg.dirty = true;
    saveCfg(cfg);
    clearTimeout(pushTimer);
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    pushTimer = setTimeout(function () {
      pushPrivate(false, false);
    }, 2000);
  }

  function init() {
    var cfg = loadCfg();
    if (!baseUrl(cfg)) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    syncPublic(false);
    if (cfg.syncId && cfg.pin && cfg.dirty) pushPrivate(false, false);
  }

  if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("online", function () {
      var cfg = loadCfg();
      if (cfg.dirty) pushPrivate(false, false);
      syncPublic(false);
    });
  }

  return {
    loadCfg: loadCfg,
    saveCfg: saveCfg,
    mergePublicData: mergePublicData,
    syncPublic: syncPublic,
    pushPrivate: pushPrivate,
    pullPrivate: pullPrivate,
    markDirty: markDirty,
    init: init,
  };
})();
SxsSync.init();
