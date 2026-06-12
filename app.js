/* PANTAU JAKARTA — app logic (no framework, no build step) */
(() => {
  "use strict";
  const { CAMERAS, WILAYAH_ORDER, streamUrl, hlsUrl } = window.PANTAU_DATA;
  const $ = (id) => document.getElementById(id);
  const isMobile = () => matchMedia("(max-width: 880px)").matches;

  /* ---------------- state ---------------- */
  const state = { wilayah: "", kecamatan: "", q: "", status: "", sort: "name", selectedId: null };
  const statusMap = new Map(); // id -> 'up' | 'down' (absent = unknown)
  const statusOf = (id) => statusMap.get(id) || "unknown";

  /* ---------------- clock (WIB, UTC+7) ---------------- */
  const clockEl = $("clock");
  const fmt = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hour12: false, timeZone: "Asia/Jakarta",
  });
  const tick = () => { clockEl.textContent = fmt.format(new Date()).replace(/\./g, ":"); };
  tick(); setInterval(tick, 1000);

  /* ---------------- KPIs ---------------- */
  const renderKpis = () => {
    $("kpiCams").textContent = CAMERAS.length;
    const vals = [...statusMap.values()];
    const up = vals.filter(v => v === "up").length;
    const down = vals.filter(v => v === "down").length;
    $("kpiUp").textContent = statusMap.size ? up : "–";
    $("kpiDown").textContent = statusMap.size ? down : "–";
  };

  /* ---------------- map ---------------- */
  const map = L.map("map", {
    zoomControl: !isMobile(),
    attributionControl: true,
    preferCanvas: true,
  }).setView([-6.2088, 106.8456], 11);

  L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
    subdomains: "abcd", maxZoom: 19,
  }).addTo(map);

  const dotIcon = (cam, sel) => L.divIcon({
    className: "",
    html: `<div class="cam-dot ${statusOf(cam.id)}${sel ? " sel" : ""}"></div>`,
    iconSize: [12, 12], iconAnchor: [6, 6],
  });

  const markers = new Map(); // id -> L.marker
  CAMERAS.forEach(cam => {
    const m = L.marker([cam.lat, cam.lng], { icon: dotIcon(cam, false), keyboard: false })
      .addTo(map)
      .on("click", () => selectCamera(cam.id, { pan: false }));
    m.bindTooltip(cam.id, { direction: "top", offset: [0, -6], opacity: 0.92 });
    markers.set(cam.id, m);
  });

  const repaintMarker = (id) => {
    const cam = CAMERAS.find(c => c.id === id);
    markers.get(id)?.setIcon(dotIcon(cam, id === state.selectedId));
  };

  /* ---------------- filtering + sorting ---------------- */
  const filtered = () => CAMERAS.filter(c =>
    (!state.wilayah || c.wilayah === state.wilayah) &&
    (!state.kecamatan || c.kecamatan === state.kecamatan) &&
    (!state.status || statusOf(c.id) === state.status) &&
    (!state.q || (c.id + " " + c.kelurahan + " " + c.kecamatan + " " + c.wilayah)
      .toLowerCase().includes(state.q))
  );

  const STATUS_RANK = { up: 0, unknown: 1, down: 2 };
  const sorted = (rows) => {
    const r = [...rows];
    if (state.sort === "status") {
      r.sort((a, b) =>
        STATUS_RANK[statusOf(a.id)] - STATUS_RANK[statusOf(b.id)] ||
        a.id.localeCompare(b.id));
    } else if (state.sort === "wilayah") {
      r.sort((a, b) =>
        WILAYAH_ORDER.indexOf(a.wilayah) - WILAYAH_ORDER.indexOf(b.wilayah) ||
        a.kecamatan.localeCompare(b.kecamatan) ||
        a.id.localeCompare(b.id));
    } else {
      r.sort((a, b) => a.id.localeCompare(b.id));
    }
    return r;
  };

  /* ---------------- wilayah chips ---------------- */
  const chipRow = $("wilayahChips");
  const renderChips = () => {
    chipRow.innerHTML = "";
    const mk = (label, value, count) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(state.wilayah === value));
      b.innerHTML = `${label}<span class="n">${count}</span>`;
      b.addEventListener("click", () => {
        state.wilayah = (state.wilayah === value) ? "" : value;
        state.kecamatan = "";
        renderChips(); renderKecOptions(); renderList(); refreshMarkers(true);
      });
      chipRow.appendChild(b);
    };
    mk("SEMUA", "", CAMERAS.length);
    WILAYAH_ORDER.forEach(w => {
      const n = CAMERAS.filter(c => c.wilayah === w).length;
      if (n) mk(w.replace("Jakarta ", "JKT "), w, n);
    });
    chipRow.firstChild.setAttribute("aria-selected", String(state.wilayah === ""));
  };

  /* ---------------- status chips ---------------- */
  const statusRow = $("statusChips");
  const renderStatusChips = () => {
    statusRow.innerHTML = "";
    const vals = [...statusMap.values()];
    const counts = {
      "": CAMERAS.length,
      up: vals.filter(v => v === "up").length,
      down: vals.filter(v => v === "down").length,
    };
    const defs = [
      { label: "SEMUA STATUS", value: "", dot: "" },
      { label: "AKTIF", value: "up", dot: "up" },
      { label: "DOWN", value: "down", dot: "down" },
    ];
    defs.forEach(d => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(state.status === d.value));
      const dot = d.dot ? `<span class="st-dot ${d.dot}"></span>` : "";
      const n = statusMap.size || d.value === "" ? counts[d.value] : "?";
      b.innerHTML = `${dot}${d.label}<span class="n">${n}</span>`;
      b.disabled = d.value !== "" && !statusMap.size;
      b.addEventListener("click", () => {
        state.status = (state.status === d.value) ? "" : d.value;
        renderStatusChips(); renderList(); refreshMarkers(false);
      });
      statusRow.appendChild(b);
    });
  };

  /* ---------------- status checking ---------------- */
  const statusBtn = $("statusBtn");
  const statusNote = $("statusNote");
  const timeShort = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta",
  });

  async function checkStatuses() {
    statusBtn.disabled = true;
    statusNote.textContent = "Memeriksa " + CAMERAS.length + " kamera…";
    try {
      const ids = CAMERAS.map(c => c.id);
      const CHUNK = 40;
      for (let i = 0; i < ids.length; i += CHUNK) {
        const batch = ids.slice(i, i + CHUNK);
        const res = await fetch("/api/status?ids=" + encodeURIComponent(batch.join(",")));
        if (!res.ok) throw new Error("HTTP " + res.status);
        const { results } = await res.json();
        Object.entries(results).forEach(([id, st]) => statusMap.set(id, st));
      }
      statusNote.textContent =
        "Terakhir diperiksa " + timeShort.format(new Date()).replace(".", ":") + " WIB";
    } catch (err) {
      statusNote.textContent =
        "API status tidak tersedia — jalankan via Vercel (/api/status)";
    } finally {
      statusBtn.disabled = false;
      renderKpis(); renderStatusChips(); renderList();
      CAMERAS.forEach(c => repaintMarker(c.id));
      refreshMarkers(false);
    }
  }
  statusBtn.addEventListener("click", checkStatuses);

  /* ---------------- kecamatan select ---------------- */
  const kecSelect = $("kecSelect");
  const renderKecOptions = () => {
    const pool = state.wilayah ? CAMERAS.filter(c => c.wilayah === state.wilayah) : CAMERAS;
    const kecs = [...new Set(pool.map(c => c.kecamatan))].sort();
    kecSelect.innerHTML = `<option value="">Semua kecamatan</option>` +
      kecs.map(k => `<option${k === state.kecamatan ? " selected" : ""}>${k}</option>`).join("");
  };
  kecSelect.addEventListener("change", () => {
    state.kecamatan = kecSelect.value;
    renderList(); refreshMarkers(true);
  });

  /* ---------------- sort ---------------- */
  $("sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderList();
  });

  /* ---------------- search ---------------- */
  const searchInput = $("searchInput");
  let qTimer;
  searchInput.addEventListener("input", () => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => {
      state.q = searchInput.value.trim().toLowerCase();
      renderList(); refreshMarkers(false);
    }, 120);
  });

  $("resetBtn").addEventListener("click", () => {
    state.wilayah = ""; state.kecamatan = ""; state.q = ""; state.status = "";
    searchInput.value = "";
    renderChips(); renderStatusChips(); renderKecOptions(); renderList(); refreshMarkers(true);
  });

  /* ---------------- camera list ---------------- */
  const listEl = $("camList");
  const camSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h11v10H3z"/><path d="M14 10l7-3v10l-7-3"/></svg>`;

  const renderList = () => {
    const rows = sorted(filtered());
    $("listCount").textContent = rows.length;
    listEl.innerHTML = "";
    if (!rows.length) {
      listEl.innerHTML = `<li class="empty-state">Tidak ada kamera yang cocok. Ubah kata kunci atau reset filter.</li>`;
      return;
    }
    const frag = document.createDocumentFragment();
    rows.forEach(cam => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cam-item" + (cam.id === state.selectedId ? " active" : "");
      btn.dataset.id = cam.id;
      btn.innerHTML = `
        <span class="cam-glyph">${camSVG}</span>
        <span class="cam-info">
          <span class="cam-name"><span class="cam-status ${statusOf(cam.id)}"></span>${cam.id}</span><br/>
          <span class="cam-loc">${cam.kelurahan} · ${cam.kecamatan}</span>
        </span>
        <span class="cam-wil">${cam.wilayah.replace("Jakarta ", "")}</span>`;
      btn.addEventListener("click", () => selectCamera(cam.id, { pan: true }));
      li.appendChild(btn);
      frag.appendChild(li);
    });
    listEl.appendChild(frag);
  };

  /* ---------------- markers refresh / fit ---------------- */
  const refreshMarkers = (fit) => {
    const visible = new Set(filtered().map(c => c.id));
    CAMERAS.forEach(cam => {
      const m = markers.get(cam.id);
      const show = visible.has(cam.id);
      const onMap = map.hasLayer(m);
      if (show && !onMap) m.addTo(map);
      if (!show && onMap) m.removeFrom(map);
    });
    if (fit && visible.size) {
      const pts = filtered().map(c => [c.lat, c.lng]);
      map.fitBounds(L.latLngBounds(pts).pad(0.18), { maxZoom: 15 });
    }
  };

  /* ---------------- viewer ---------------- */
  const viewer = $("viewer");
  const frame = $("viewerFrame");
  const screen = $("viewerScreen");
  let current = null;

  const STATUS_LABEL = { up: "AKTIF", down: "DOWN", unknown: "STATUS?" };

  function selectCamera(id, { pan }) {
    const cam = CAMERAS.find(c => c.id === id);
    if (!cam) return;
    const prevId = state.selectedId;
    state.selectedId = id;
    current = cam;
    if (prevId) repaintMarker(prevId);
    repaintMarker(id);

    $("viewerName").textContent = cam.id;
    $("viewerLoc").textContent =
      `${STATUS_LABEL[statusOf(cam.id)]} · ${cam.kelurahan} · Kec. ${cam.kecamatan} · ${cam.wilayah}`;
    $("viewerExt").href = streamUrl(cam.id);

    screen.classList.add("loading");
    frame.src = streamUrl(cam.id);
    viewer.hidden = false;

    if (pan) map.panTo([cam.lat, cam.lng], { animate: true });
    if (isMobile()) { panel.classList.add("collapsed"); panel.classList.remove("expanded"); }

    listEl.querySelectorAll(".cam-item").forEach(b =>
      b.classList.toggle("active", b.dataset.id === id));
  }

  frame.addEventListener("load", () => screen.classList.remove("loading"));

  $("viewerClose").addEventListener("click", () => {
    viewer.hidden = true;
    frame.src = "about:blank";
    const prevId = state.selectedId;
    state.selectedId = null; current = null;
    if (prevId) repaintMarker(prevId);
    listEl.querySelectorAll(".cam-item.active").forEach(b => b.classList.remove("active"));
  });

  $("centerBtn").addEventListener("click", () => {
    if (current) map.setView([current.lat, current.lng], 15, { animate: true });
  });

  /* toast */
  const toast = document.createElement("div");
  toast.className = "toast"; document.body.appendChild(toast);
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg; toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
  };

  $("copyLinkBtn").addEventListener("click", async () => {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(hlsUrl(current.id));
      showToast("Tautan HLS disalin");
    } catch {
      showToast("Gagal menyalin — salin manual dari sumber");
    }
  });

  /* ---------------- mobile bottom sheet ---------------- */
  const panel = $("panel");
  const handle = $("sheetHandle");

  const toggleSheet = () => {
    if (panel.classList.contains("expanded")) {
      panel.classList.remove("expanded");
    } else if (panel.classList.contains("collapsed")) {
      panel.classList.remove("collapsed");
    } else {
      panel.classList.add("expanded");
    }
  };
  handle.addEventListener("click", toggleSheet);
  handle.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleSheet(); }
  });

  let dragY = null;
  handle.addEventListener("touchstart", (e) => { dragY = e.touches[0].clientY; }, { passive: true });
  handle.addEventListener("touchend", (e) => {
    if (dragY == null) return;
    const dy = e.changedTouches[0].clientY - dragY;
    dragY = null;
    if (dy < -28) { panel.classList.remove("collapsed"); panel.classList.add("expanded"); }
    else if (dy > 28) {
      if (panel.classList.contains("expanded")) panel.classList.remove("expanded");
      else panel.classList.add("collapsed");
    }
  }, { passive: true });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !viewer.hidden) $("viewerClose").click();
  });

  /* ---------------- boot ---------------- */
  renderKpis();
  renderChips();
  renderStatusChips();
  renderKecOptions();
  renderList();
  refreshMarkers(true);
  checkStatuses(); // auto-check on load; fails gracefully when API is absent
})();
