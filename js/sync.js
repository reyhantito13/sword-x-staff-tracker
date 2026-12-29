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

  function baseUrl(cfg) {
    var c = cfg || loadCfg();
    return String(c.url || SYNC_API_URL || "")
      .trim()
      .replace(/\/+$/, "");
  }

  // Fingerprint of the account data, so tab changes alone never count as edits.
  function dataHash() {
    var s = JSON.stringify(backupObj()),
      h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h + ":" + s.length;
  }

  function mergePublicData(pub) {
    if (!pub || typeof pub !== "object") return false;
    if (Array.isArray(pub.plan) && pub.plan.length) {
      S.plan = pub.plan;
      S.seedR = 1;
      S.seedE = 1;
    }
    if (Array.isArray(pub.jobs) && pub.jobs.length) S.jobs = pub.jobs;
    if (pub.tips && typeof pub.tips === "object" && Object.keys(pub.tips).length) S.tips = pub.tips;
    if (Array.isArray(pub.codes) && pub.codes.length) {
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
    var sentHash = dataHash();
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
          cfg.conflict = true;
          saveCfg(cfg);
          if (manual) toast(TX("Konflik: data di cloud lebih baru. Unduh dari cloud dulu."), 1);
          return false;
        }
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json().then(function (data) {
          cfg.serverUpdatedAt = data.updatedAt;
          cfg.lastPrivateSync = Date.now();
          cfg.hash = sentHash;
          cfg.dirty = dataHash() !== sentHash;
          cfg.conflict = false;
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
          if (!manual) {
            // Automatic pull: only newer cloud data, never over unsent edits.
            var now = loadCfg();
            if (now.dirty || !(data.updatedAt > now.serverUpdatedAt)) return false;
          }
          UNSNAP = JSON.stringify(S);
          importAny(data.payload);
          cfg.serverUpdatedAt = data.updatedAt;
          cfg.lastPrivateSync = Date.now();
          cfg.dirty = false;
          cfg.conflict = false;
          setPend(TX("Data akun dipulihkan dari cloud"));
          save(true);
          cfg.hash = dataHash();
          saveCfg(cfg);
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
    // No automatic upload until this device has uploaded or downloaded once.
    if (!cfg.serverUpdatedAt || cfg.hash === dataHash()) return;
    cfg.dirty = true;
    saveCfg(cfg);
    clearTimeout(pushTimer);
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    pushTimer = setTimeout(function () {
      pushPrivate(false, false);
    }, 2000);
  }

  // Send unsent edits, otherwise fetch newer cloud data.
  function refresh() {
    var cfg = loadCfg();
    if (!baseUrl() || !cfg.syncId || !cfg.pin || !cfg.serverUpdatedAt) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    if (cfg.dirty) pushPrivate(false, false);
    else pullPrivate(false);
  }

  function init() {
    if (!baseUrl()) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    syncPublic(false);
    refresh();
  }

  if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("online", function () {
      refresh();
      syncPublic(false);
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !DEDIT && !QEDIT) refresh();
    });
  }

  function panel() {
    var cfg = loadCfg();
    function field(id, label, type, value) {
      return '<label class="mu" for="' + id + '">' + label + '</label><input type="' + type + '" id="' + id + '" value="' + esc(value || "") + '" autocomplete="off">';
    }
    function button(action, label) {
      return '<button class="btn o" data-a="' + action + '">' + label + "</button>";
    }
    var status = cfg.conflict
      ? TX("Konflik: data di cloud lebih baru. Unduh dari cloud dulu.")
      : cfg.lastPrivateSync
        ? TX("Terakhir diperbarui") + ": " + new Date(cfg.lastPrivateSync).toLocaleString(LANG === "id" ? "id-ID" : "en-US")
        : TX("Belum tersambung");
    var guide = '<details><summary class="mu">' + TX("Cara memakai") + '</summary><ol class="mu">' +
      [
        "Isi Worker API URL (tanpa /api/health), Sync ID, dan PIN. Gunakan isian yang sama di semua perangkat.",
        "Di perangkat dengan data terlengkap, tekan Unggah ke cloud.",
        "Di perangkat lain, tekan Unduh dari cloud. Data di perangkat itu akan diganti.",
        "Setelah itu perubahan terkirim otomatis, dan data terbaru diambil saat aplikasi dibuka.",
        "Jika muncul konflik, pilih Unduh dari cloud atau Timpa data cloud.",
        "Pakai Sync ID dan PIN yang sulit ditebak, dan jangan bagikan ke orang lain.",
        "PIN disimpan di localStorage browser ini; jangan gunakan PIN akun penting lain.",
      ]
        .map(function (t) {
          return "<li>" + TX(t) + "</li>";
        })
        .join("") +
      "</ol></details>";
    return '<section class="box" style="padding:12px"><b>' + TX("Sinkronisasi cloud") + "</b>" + guide + '<div class="form">' +
      field("sy_url", "Worker API URL", "url", cfg.url || SYNC_API_URL) + field("sy_id", "Sync ID", "text", cfg.syncId) +
      field("sy_pin", "PIN", "password", cfg.pin) + '</div><div class="row" style="flex-wrap:wrap;gap:6px">' +
      button("syncUp", TX("Unggah ke cloud")) + button("syncDown", TX("Unduh dari cloud")) +
      (cfg.conflict ? button("syncForce", TX("Timpa data cloud")) : "") + button("syncOff", TX("Putuskan")) +
      '</div><p class="mu">' + esc(status) + "</p></section>";
  }

  // Reads the form; a different account starts with a clean sync state.
  function readForm() {
    var old = loadCfg(),
      next = { url: val("sy_url"), syncId: val("sy_id"), pin: val("sy_pin") };
    if (!/^https?:\/\//.test(next.url) || !/^[a-zA-Z0-9_-]{4,64}$/.test(next.syncId) || next.pin.length < 6) {
      toast(TX("Isi URL, Sync ID (min. 4 karakter), dan PIN (min. 6 karakter)."), 1);
      return false;
    }
    if (old.url !== next.url || old.syncId !== next.syncId) saveCfg(next);
    else saveCfg(Object.assign(old, next));
    return true;
  }

  return {
    loadCfg: loadCfg,
    saveCfg: saveCfg,
    mergePublicData: mergePublicData,
    syncPublic: syncPublic,
    pushPrivate: pushPrivate,
    pullPrivate: pullPrivate,
    markDirty: markDirty,
    panel: panel,
    readForm: readForm,
    init: init,
  };
})();
SxsSync.init();
// Settings was drawn before this script loaded; draw it again with the sync form.
if (S.tab === "set") render();
