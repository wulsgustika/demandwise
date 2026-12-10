/**
 * app.js
 * Pengendali utama antarmuka DemandWise UMKM (HTML/CSS/JS murni, terpisah dari backend).
 */

(function (global) {
  "use strict";

  const API = global.DemandWiseAPI;
  const Charts = global.DemandWiseCharts;
  const Excel = global.DemandWiseExcel;
  const Guides = global.DemandWiseGuides;

  // State UI lokal (tidak perlu disimpan ke backend)
  const uiState = {
    isLoggedIn: false,
    menu: "Beranda",
    chartMetric: "penjualan", // 'penjualan' | 'untung' | 'terlaris'
    chartPeriod: 30,          // 7 | 30 | 90
    cart: {},                 // { productId: qty }
    posMethod: "Tunai",
    posCash: "",
    stokFilter: "semua",      // 'semua' | 'aman' | 'hampir_habis' | 'mendekati_kedaluwarsa'
    stokSearch: "",
    stokPage: 1,
    saranTab: "menunggu",     // 'menunggu' | 'diterima' | 'ditolak'
    saranPage: 1,
    pesananTab: "berjalan",   // 'berjalan' | 'riwayat' | 'supplier'
    pesananPage: 1,
    riwayatFilterSup: "semua",
    riwayatPage: 1,
    hargaSearch: "",
    hargaKategori: "Semua",
    hargaTab: "harga",        // 'harga' | 'koreksi'
    koreksiProductId: 4,      // default pilih Minyak Goreng 1 L
    selectedProductId: 4,     // default pilih Minyak Goreng 1 L
    activePredId: "saran",
    lockedPredId: "saran",
    untungMonth: "2026-11",   // default bulan lengkap terbaru (November 2026) atau bisa ganti Desember
    guideTab: "mulai",
    fontSize: "normal"        // 'normal' | 'large' | 'xlarge'
  };

  // SVG ikon menu sidebar (offline-safe)
  const MENU_ITEMS = [
    {
      id: "Beranda",
      label: "Beranda",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`
    },
    {
      id: "Jual",
      label: "Catat Penjualan",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11l2-8H6.2"/></svg>`
    },
    {
      id: "Stok",
      label: "Stok Barang",
      isStok: true,
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>`
    },
    {
      id: "SaranBelanja",
      label: "Saran Belanja",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.3 1 2.3h6c0-1 .3-1.8 1-2.3A7 7 0 0 0 12 2z"/></svg>`
    },
    {
      id: "RencanaBelanja",
      label: "Rencana Belanja",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>`
    },
    {
      id: "Pesanan",
      label: "Pesanan Berjalan",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 4h14v12H1zM15 8h4l4 4v4h-8z"/><circle cx="5.5" cy="18.5" r="2"/><circle cx="18.5" cy="18.5" r="2"/></svg>`
    },
    {
      id: "Harga",
      label: "Harga Produk",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.2"/></svg>`
    },
    {
      id: "Untung",
      label: "Untung Rugi",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 17l6-6 4 4 8-8"/><path d="M17 7h4v4"/></svg>`
    }
  ];

  // ------------------------------------------------------------------
  // Helper DOM & Notifikasi
  // ------------------------------------------------------------------
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg, isError) {
    const container = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = `toast ${isError ? "error" : ""}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3400);
  }

  function openModal(title, htmlBody, wide) {
    const overlay = document.getElementById("modalOverlay");
    const dialog = document.getElementById("modalDialog");
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").innerHTML = htmlBody;
    dialog.classList.toggle("wide", Boolean(wide));
    overlay.hidden = false;
  }

  function closeModal() {
    document.getElementById("modalOverlay").hidden = true;
  }

  function openInfoModal(menuId) {
    const text = Guides.INFO_HALAMAN[menuId] || Guides.INFO_HALAMAN.Beranda;
    openModal(
      "Tentang Halaman Ini",
      `
        <p style="margin:0;line-height:1.5;font-size:0.95rem;">${esc(text)}</p>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
          <button type="button" class="btn" id="infoCloseBtn">Tutup</button>
          <button type="button" class="btn btn-primary" id="infoGoGuideBtn">Buka Panduan Bergambar</button>
        </div>
      `
    );
    document.getElementById("infoCloseBtn").onclick = closeModal;
    document.getElementById("infoGoGuideBtn").onclick = () => {
      closeModal();
      navigateTo("Panduan");
    };
  }

  function renderPageHeader(title, subtitle, menuKey, extraHtml) {
    return `
      <div class="page-header">
        <div class="page-title-wrap">
          <h1>${esc(title)}</h1>
          <span class="page-sub">${esc(subtitle)}</span>
        </div>
        <div class="header-actions">
          ${extraHtml || ""}
          <button type="button" class="btn-info-pill" data-info-key="${esc(menuKey)}">
            <span>i</span> Info
          </button>
        </div>
      </div>
    `;
  }

  function navigateTo(menuId, extraSetup) {
    uiState.menu = menuId;
    if (extraSetup) extraSetup();
    closeMobileSidebar();
    renderApp();
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebarBackdrop").hidden = true;
  }

  // ------------------------------------------------------------------
  // Sidebar
  // ------------------------------------------------------------------
  function renderSidebar() {
    const s = API.getState();
    const stokSum = API.getStockSummary();
    const perluCekStok = stokSum.hampirHabis + stokSum.mendekatiKedaluwarsa;
    const pendingSug = API.getShoppingSuggestions().filter((x) => x.status === "menunggu").length;
    const planCount = API.getShoppingPlan().length;
    const runningCount = API.getRunningOrders().length;

    document.getElementById("shopAvatar").textContent = (s.user.namaUsaha || "T").trim().slice(0, 1).toUpperCase();
    document.getElementById("sidebarShopName").textContent = s.user.namaUsaha;
    document.getElementById("sidebarOwnerName").textContent = s.user.namaPemilik || "Pemilik Toko";

    const navEl = document.getElementById("sidebarNav");
    navEl.innerHTML = MENU_ITEMS.map((item) => {
      const isActive = uiState.menu === item.id;
      let badgeHtml = "";
      if (item.id === "Stok" && perluCekStok > 0) {
        badgeHtml = `<span class="nav-badge warn" title="Barang hampir habis atau dekat kedaluwarsa">${perluCekStok}</span>`;
      } else if (item.id === "SaranBelanja" && pendingSug > 0) {
        badgeHtml = `<span class="nav-badge">${pendingSug}</span>`;
      } else if (item.id === "RencanaBelanja" && planCount > 0) {
        badgeHtml = `<span class="nav-badge">${planCount}</span>`;
      } else if (item.id === "Pesanan" && runningCount > 0) {
        badgeHtml = `<span class="nav-badge">${runningCount}</span>`;
      }

      return `
        <button type="button" class="nav-btn ${item.isStok ? "nav-stok" : ""} ${isActive ? "active" : ""}" data-nav="${item.id}">
          <span class="nav-icon" aria-hidden="true">${item.icon}</span>
          <span class="nav-label">${esc(item.label)}</span>
          ${badgeHtml}
        </button>
      `;
    }).join("");

    document.getElementById("navPanduan").classList.toggle("active", uiState.menu === "Panduan");

    navEl.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.nav));
    });
  }

  // ------------------------------------------------------------------
  // 1. BERANDA (Sederhana, tidak mengulang menu sidebar, grafik interaktif)
  // ------------------------------------------------------------------
  function renderBeranda(root) {
    const s = API.getState();
    const todaySale = s.dailySales.find((d) => d.tanggal === s.today) || { penjualan: 0, jumlahTransaksi: 0 };
    const stokItems = API.getStockItems();
    const hampirHabis = stokItems.filter((x) => x.kategoriStok === "hampir_habis");
    const dekatExp = stokItems.filter((x) => x.kategoriStok === "mendekati_kedaluwarsa").sort((a, b) => a.sisaHariExp - b.sisaHariExp);
    const pesananDikirim = API.getRunningOrders().filter((o) => o.status === "dikirim");
    const pendingSug = API.getShoppingSuggestions().filter((x) => x.status === "menunggu");

    // Susun tugas penting hari ini (maksimal 3 kartu ringkas)
    const tasks = [];
    if (dekatExp.length > 0) {
      const first = dekatExp[0];
      tasks.push({
        tone: "merah",
        badge: `${dekatExp.length} barang`,
        badgeTone: "merah",
        title: `${first.nama} kedaluwarsa ${first.sisaHariExp} hari lagi`,
        desc: `Sisa ${first.stok} ${first.satuan}. Sebaiknya buat harga promo agar cepat terjual dan tidak rugi.`,
        btnLabel: "Atur Harga Promo",
        onClick: () => navigateTo("Harga", () => {
          uiState.selectedProductId = first.id;
          uiState.activePredId = "cepat_habis";
          uiState.lockedPredId = "cepat_habis";
        })
      });
    }
    if (hampirHabis.length > 0) {
      const contoh = hampirHabis.slice(0, 2).map((x) => x.nama).join(", ");
      tasks.push({
        tone: "oranye",
        badge: `${hampirHabis.length} barang`,
        badgeTone: "oranye",
        title: `${hampirHabis.length} barang stoknya hampir habis`,
        desc: `Termasuk: ${contoh}. ${pendingSug.length} saran belanja siap Anda setujui.`,
        btnLabel: "Cek Saran Belanja",
        onClick: () => navigateTo("SaranBelanja")
      });
    }
    if (pesananDikirim.length > 0) {
      const ord = pesananDikirim[0];
      tasks.push({
        tone: "biru",
        badge: "Dalam kirim",
        badgeTone: "biru",
        title: `Pesanan dari ${ord.namaToko} sedang dikirim`,
        desc: `Jadwal tiba ${API.formatTanggalID(ord.tanggalKirim)}. Tekan Barang Sudah Tiba saat sampai.`,
        btnLabel: "Lihat Pesanan",
        onClick: () => navigateTo("Pesanan", () => { uiState.pesananTab = "berjalan"; })
      });
    }
    if (tasks.length < 3) {
      const planCount = API.getShoppingPlan().length;
      if (planCount > 0) {
        tasks.push({
          tone: "biru",
          badge: `${planCount} item`,
          badgeTone: "biru",
          title: `Ada ${planCount} barang di Rencana Belanja`,
          desc: "Periksa jumlahnya lalu buat pesanan ke toko langganan.",
          btnLabel: "Buka Rencana Belanja",
          onClick: () => navigateTo("RencanaBelanja")
        });
      }
    }

    const totalAlert = hampirHabis.length + dekatExp.length;

    root.innerHTML = `
      <div class="hero-banner" style="padding:12px 16px;">
        <div>
          <div class="hero-date">${API.formatTanggalID(s.today)} &middot; Beranda Toko</div>
          <h2 class="hero-greeting" style="font-size:1.18rem;margin:2px 0;">Selamat berjualan, ${esc(s.user.namaPemilik)}!</h2>
          <div class="muted-text" style="font-size:0.8rem;">
            ${totalAlert > 0 ? `Ada <b>${totalAlert} barang</b> yang perlu Anda perhatikan hari ini.` : "Kondisi stok dan pesanan toko Anda aman hari ini."}
          </div>
        </div>
        <div class="hero-kpis">
          <button type="button" class="btn-info-pill" data-info-key="Beranda"><span>i</span> Info</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;flex-shrink:0;">
        <div class="stat-card" style="padding:12px 14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span class="stat-label" style="margin:0;">Total Penjualan</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          </div>
          <div class="stat-value" style="font-size:1.15rem;">${API.formatRp(todaySale.penjualan)}</div>
          <div class="stat-sub">Uang masuk hari ini</div>
        </div>

        <div class="stat-card" style="padding:12px 14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span class="stat-label" style="margin:0;">Jumlah Transaksi</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" stroke-width="2"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11l2-8H6.2"/></svg>
          </div>
          <div class="stat-value" style="font-size:1.15rem;">${todaySale.jumlahTransaksi} transaksi</div>
          <div class="stat-sub">Pembeli hari ini</div>
        </div>

        <div class="stat-card" style="padding:12px 14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span class="stat-label" style="margin:0;">Barang Hampir Habis</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${hampirHabis.length ? "var(--orange-dark)" : "var(--green-dark)"}" stroke-width="2"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>
          <div class="stat-value" style="font-size:1.15rem;color:${hampirHabis.length ? "var(--orange-dark)" : "var(--ink)"};">${hampirHabis.length} barang</div>
          <div class="stat-sub">Perlu segera dibeli</div>
        </div>

        <div class="stat-card" style="padding:12px 14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span class="stat-label" style="margin:0;">Mendekati Kedaluwarsa</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${dekatExp.length ? "var(--red-dark)" : "var(--green-dark)"}" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
          <div class="stat-value" style="font-size:1.15rem;color:${dekatExp.length ? "var(--red-dark)" : "var(--ink)"};">${dekatExp.length} barang</div>
          <div class="stat-sub">Perlu segera dijual</div>
        </div>
      </div>

      <div class="beranda-grid">
        <div class="card chart-card">
          <div class="chart-controls">
            <div class="tabs-pill" id="chartMetricTabs">
              <button type="button" class="tab-btn ${uiState.chartMetric === "penjualan" ? "active" : ""}" data-metric="penjualan">Uang Masuk</button>
              <button type="button" class="tab-btn ${uiState.chartMetric === "untung" ? "active" : ""}" data-metric="untung">Untung Jualan</button>
              <button type="button" class="tab-btn ${uiState.chartMetric === "terlaris" ? "active" : ""}" data-metric="terlaris">Barang Terlaris</button>
            </div>
            <div class="tabs-pill" id="chartPeriodTabs" ${uiState.chartMetric === "terlaris" ? "hidden" : ""}>
              <button type="button" class="tab-btn ${uiState.chartPeriod === 7 ? "active" : ""}" data-period="7">7 Hari</button>
              <button type="button" class="tab-btn ${uiState.chartPeriod === 30 ? "active" : ""}" data-period="30">30 Hari</button>
              <button type="button" class="tab-btn ${uiState.chartPeriod === 90 ? "active" : ""}" data-period="90">3 Bulan</button>
            </div>
          </div>
          <div id="berandaChartHost" class="chart-body"></div>
        </div>

        <div class="card tasks-card">
          <div class="card-header-row">
            <h2 class="section-title">Yang Perlu Dicek Hari Ini</h2>
            <span class="badge ${tasks.length ? "oranye" : "hijau"}">${tasks.length ? `${tasks.length} hal penting` : "Semua aman"}</span>
          </div>
          <div class="task-list" id="berandaTaskList">
            ${
              tasks.length
                ? tasks
                    .slice(0, 3)
                    .map(
                      (t, i) => `
                  <div class="task-item tone-${t.tone}">
                    <div class="task-top">
                      <div class="task-title">${esc(t.title)}</div>
                      <span class="badge ${t.badgeTone}">${esc(t.badge)}</span>
                    </div>
                    <div class="task-desc">${esc(t.desc)}</div>
                    <div>
                      <button type="button" class="btn btn-sm btn-primary" data-task-idx="${i}">${esc(t.btnLabel)}</button>
                    </div>
                  </div>
                `
                    )
                    .join("")
                : `<div class="dw-empty">Semua stok dan pesanan dalam kondisi aman hari ini.</div>`
            }
          </div>
        </div>
      </div>
    `;

    Charts.renderDashboardChart(document.getElementById("berandaChartHost"), {
      dailySales: s.dailySales,
      products: s.products,
      metric: uiState.chartMetric,
      periodDays: uiState.chartPeriod,
      formatRp: API.formatRp,
      formatRpShort: API.formatRpShort
    });

    root.querySelectorAll("[data-metric]").forEach((b) => {
      b.addEventListener("click", () => {
        uiState.chartMetric = b.dataset.metric;
        renderBeranda(root);
      });
    });

    root.querySelectorAll("[data-period]").forEach((b) => {
      b.addEventListener("click", () => {
        uiState.chartPeriod = Number(b.dataset.period);
        renderBeranda(root);
      });
    });

    root.querySelectorAll("[data-task-idx]").forEach((b) => {
      b.addEventListener("click", () => {
        const task = tasks[Number(b.dataset.taskIdx)];
        if (task && task.onClick) task.onClick();
      });
    });
  }

  // ------------------------------------------------------------------
  // 2. CATAT PENJUALAN
  // ------------------------------------------------------------------
  function renderJual(root) {
    const s = API.getState();
    const products = s.products;
    const topProducts = [...products].sort((a, b) => b.terjual30Hari - a.terjual30Hari).slice(0, 6);

    const cartEntries = Object.entries(uiState.cart)
      .map(([pid, qty]) => {
        const prod = products.find((p) => p.id === Number(pid));
        return prod && qty > 0 ? { prod, qty } : null;
      })
      .filter(Boolean);

    const total = cartEntries.reduce((sum, e) => sum + e.prod.hargaJual * e.qty, 0);
    const cashVal = Number(String(uiState.posCash).replace(/\D/g, "")) || 0;
    const kembalian = cashVal - total;

    root.innerHTML = `
      ${renderPageHeader("Catat Penjualan", "Pilih barang yang dibeli pelanggan, lalu tekan Simpan.", "Jual")}
      <div class="pos-grid">
        <div class="card pos-card">
          <h2 class="section-title">1. Pilih Barang</h2>
          <div class="grid-2" style="grid-template-columns:1.8fr 0.7fr auto;align-items:end;">
            <div class="field">
              <label for="posSelectProd">Nama barang</label>
              <select id="posSelectProd">
                <option value="">-- Pilih barang --</option>
                ${products.map((p) => `<option value="${p.id}">${esc(p.nama)} (${API.formatRp(p.hargaJual)} · sisa ${p.stok})</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="posQtyAdd">Jumlah</label>
              <input id="posQtyAdd" type="number" min="1" value="1" />
            </div>
            <button type="button" id="btnPosAdd" class="btn btn-primary">Tambah</button>
          </div>

          <div>
            <div class="muted-text" style="margin-bottom:6px;font-weight:600;">Paling Sering Dibeli (tekan untuk tambah 1):</div>
            <div class="quick-products">
              ${topProducts
                .map(
                  (p) => `
                <button type="button" class="quick-prod-btn" data-quick-add="${p.id}" ${p.stok <= 0 ? "disabled" : ""}>
                  <div class="qp-name">${esc(p.nama)}</div>
                  <div class="qp-price">${API.formatRp(p.hargaJual)} &middot; sisa ${p.stok}</div>
                </button>
              `
                )
                .join("")}
            </div>
          </div>

          <div style="margin-top:auto;border-top:1px solid var(--line);padding-top:8px;">
            <div class="muted-text" style="font-weight:700;margin-bottom:4px;">Transaksi Terakhir Hari Ini:</div>
            ${s.recentSales
              .slice(0, 3)
              .map(
                (trx) => `
              <div style="display:flex;justify-content:space-between;font-size:0.8rem;padding:3px 0;color:var(--muted);">
                <span><b>${trx.waktu}</b> · ${esc(trx.ringkasan)}</span>
                <b style="color:var(--ink);white-space:nowrap;margin-left:8px;">${API.formatRp(trx.total)}</b>
              </div>
            `
              )
              .join("")}
          </div>
        </div>

        <div class="card pos-card">
          <div class="card-header-row" style="margin-bottom:0;">
            <h2 class="section-title">2. Daftar yang Dijual</h2>
            ${cartEntries.length ? `<button type="button" id="btnPosClear" class="btn btn-sm btn-danger-outline">Kosongkan</button>` : ""}
          </div>

          <div class="cart-list">
            ${
              cartEntries.length
                ? cartEntries
                    .map(
                      ({ prod, qty }) => `
                  <div class="cart-row">
                    <div style="min-width:0;">
                      <div style="font-weight:700;font-size:0.9rem;">${esc(prod.nama)}</div>
                      <div class="muted-text" style="font-size:0.78rem;">${API.formatRp(prod.hargaJual)} / ${esc(prod.satuan)} &middot; Subtotal: <b>${API.formatRp(prod.hargaJual * qty)}</b></div>
                    </div>
                    <div class="qty-stepper">
                      <button type="button" class="qty-btn" data-cart-dec="${prod.id}">−</button>
                      <span class="qty-val">${qty}</span>
                      <button type="button" class="qty-btn" data-cart-inc="${prod.id}">+</button>
                    </div>
                  </div>
                `
                    )
                    .join("")
                : `<div class="dw-empty" style="margin:auto 0;">Belum ada barang dipilih.<br/>Pilih barang di sebelah kiri untuk mulai mencatat.</div>`
            }
          </div>

          <div class="pos-total-box">
            <span class="muted-text" style="font-weight:700;">Total Belanja</span>
            <strong>${API.formatRp(total)}</strong>
          </div>

          <div class="grid-2" style="align-items:end;">
            <div class="field">
              <label>Cara Bayar</label>
              <div class="tabs-pill" style="width:100%;justify-content:space-between;">
                ${["Tunai", "QRIS", "Transfer"]
                  .map(
                    (m) => `<button type="button" class="tab-btn ${uiState.posMethod === m ? "active" : ""}" style="flex:1;" data-pos-method="${m}">${m}</button>`
                  )
                  .join("")}
              </div>
            </div>
            <div class="field">
              <label for="posCashInput">${uiState.posMethod === "Tunai" ? "Uang Diterima (Rp)" : "Pembayaran Pas"}</label>
              <input id="posCashInput" type="number" min="0" placeholder="Contoh: 100000" value="${esc(uiState.posCash)}" ${uiState.posMethod !== "Tunai" ? "disabled" : ""} />
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div style="font-size:0.86rem;">
              ${
                uiState.posMethod === "Tunai" && total > 0 && cashVal > 0
                  ? kembalian >= 0
                    ? `<span style="color:var(--green-dark);font-weight:700;">Uang Kembalian: ${API.formatRp(kembalian)}</span>`
                    : `<span style="color:var(--red-dark);font-weight:700;">Uang masih kurang ${API.formatRp(Math.abs(kembalian))}</span>`
                  : `<span class="muted-text">Stok otomatis berkurang setelah disimpan.</span>`
              }
            </div>
            <button type="button" id="btnPosSave" class="btn btn-primary" ${!cartEntries.length ? "disabled" : ""}>Simpan Penjualan</button>
          </div>
        </div>
      </div>
    `;

    const addQtyToCart = (pid, delta) => {
      const prod = products.find((p) => p.id === Number(pid));
      if (!prod) return;
      const next = (uiState.cart[pid] || 0) + delta;
      if (next > prod.stok) {
        showToast(`Stok ${prod.nama} hanya tersisa ${prod.stok} ${prod.satuan}.`, true);
        return;
      }
      if (next <= 0) delete uiState.cart[pid];
      else uiState.cart[pid] = next;
      renderJual(root);
    };

    document.getElementById("btnPosAdd").addEventListener("click", () => {
      const pid = Number(document.getElementById("posSelectProd").value);
      const qty = Math.max(1, parseInt(document.getElementById("posQtyAdd").value, 10) || 1);
      if (!pid) return showToast("Pilih barang terlebih dahulu.", true);
      addQtyToCart(pid, qty);
    });

    root.querySelectorAll("[data-quick-add]").forEach((btn) => {
      btn.addEventListener("click", () => addQtyToCart(Number(btn.dataset.quickAdd), 1));
    });
    root.querySelectorAll("[data-cart-inc]").forEach((btn) => {
      btn.addEventListener("click", () => addQtyToCart(Number(btn.dataset.cartInc), 1));
    });
    root.querySelectorAll("[data-cart-dec]").forEach((btn) => {
      btn.addEventListener("click", () => addQtyToCart(Number(btn.dataset.cartDec), -1));
    });

    const clearBtn = document.getElementById("btnPosClear");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        uiState.cart = {};
        uiState.posCash = "";
        renderJual(root);
      });
    }

    root.querySelectorAll("[data-pos-method]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.posMethod = btn.dataset.posMethod;
        renderJual(root);
      });
    });

    const cashEl = document.getElementById("posCashInput");
    if (cashEl) {
      cashEl.addEventListener("input", () => {
        uiState.posCash = cashEl.value;
      });
      cashEl.addEventListener("change", () => renderJual(root));
    }

    document.getElementById("btnPosSave").addEventListener("click", () => {
      const items = cartEntries.map((e) => ({ productId: e.prod.id, qty: e.qty }));
      const uang = uiState.posMethod === "Tunai" ? (Number(uiState.posCash) || total) : total;
      const res = API.recordSale(items, uiState.posMethod, uang);
      showToast(res.pesan, !res.ok);
      if (res.ok) {
        uiState.cart = {};
        uiState.posCash = "";
        renderApp();
      }
    });
  }

  // ------------------------------------------------------------------
  // 3. STOK BARANG (3 Kategori Jelas, TANPA Menu Barang Datang!)
  // ------------------------------------------------------------------
  function renderStok(root) {
    const items = API.getStockItems();
    const sum = API.getStockSummary();

    let filtered = items;
    if (uiState.stokFilter !== "semua") {
      filtered = filtered.filter((x) => x.kategoriStok === uiState.stokFilter);
    }
    if (uiState.stokSearch.trim()) {
      const q = uiState.stokSearch.toLowerCase();
      filtered = filtered.filter((x) => x.nama.toLowerCase().includes(q) || x.kategori.toLowerCase().includes(q));
    }

    // Urutkan agar yang mendesak tampil di atas
    const rank = { mendekati_kedaluwarsa: 0, hampir_habis: 1, aman: 2 };
    filtered.sort((a, b) => rank[a.kategoriStok] - rank[b.kategoriStok] || a.sisaHariExp - b.sisaHariExp);

    const perPage = 6;
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (uiState.stokPage > totalPages) uiState.stokPage = totalPages;
    const pageItems = filtered.slice((uiState.stokPage - 1) * perPage, uiState.stokPage * perPage);

    const badgeInfo = {
      aman: { label: "Stok Aman", tone: "hijau" },
      hampir_habis: { label: "Hampir Habis", tone: "oranye" },
      mendekati_kedaluwarsa: { label: "Mendekati Kedaluwarsa", tone: "merah" }
    };

    root.innerHTML = `
      ${renderPageHeader(
        "Stok Barang",
        "Pantau barang yang aman, hampir habis, dan mendekati kedaluwarsa.",
        "Stok",
        `<button type="button" id="btnTambahBarang" class="btn btn-primary">+ Tambah Barang</button>`
      )}

      <div class="grid-4">
        <div class="stat-card clickable ${uiState.stokFilter === "semua" ? "active-filter" : ""}" data-stok-cat="semua">
          <div class="stat-label">Semua Barang</div>
          <div class="stat-value">${sum.semua}</div>
          <div class="stat-sub">Seluruh jenis barang toko</div>
        </div>
        <div class="stat-card hijau clickable ${uiState.stokFilter === "aman" ? "active-filter" : ""}" data-stok-cat="aman">
          <div class="stat-label">Stok Aman</div>
          <div class="stat-value">${sum.aman}</div>
          <div class="stat-sub">Persediaan masih mencukupi</div>
        </div>
        <div class="stat-card oranye clickable ${uiState.stokFilter === "hampir_habis" ? "active-filter" : ""}" data-stok-cat="hampir_habis">
          <div class="stat-label">Hampir Habis</div>
          <div class="stat-value">${sum.hampirHabis}</div>
          <div class="stat-sub">Mendekati batas minimum</div>
        </div>
        <div class="stat-card merah clickable ${uiState.stokFilter === "mendekati_kedaluwarsa" ? "active-filter" : ""}" data-stok-cat="mendekati_kedaluwarsa">
          <div class="stat-label">Mendekati Kedaluwarsa</div>
          <div class="stat-value">${sum.mendekatiKedaluwarsa}</div>
          <div class="stat-sub">Masa simpan &le; 30 hari</div>
        </div>
      </div>

      <div class="toolbar-row">
        <div class="search-input-wrap">
          <input id="stokSearchInput" type="text" placeholder="Cari nama atau jenis barang..." value="${esc(uiState.stokSearch)}" />
        </div>
        <div class="muted-text">Klik salah satu kotak di atas untuk melihat kategori stok tertentu.</div>
      </div>

      <div class="card table-card">
        <div class="table-wrap">
          <table class="dw-table">
            <thead>
              <tr>
                <th>Nama Barang</th>
                <th>Sisa Stok</th>
                <th>Batas Minimum</th>
                <th>Tanggal Kedaluwarsa</th>
                <th>Kondisi Stok</th>
                <th>Tindakan Cepat</th>
              </tr>
            </thead>
            <tbody>
              ${
                pageItems.length
                  ? pageItems
                      .map((item) => {
                        const info = badgeInfo[item.kategoriStok];
                        const expText =
                          item.sisaHariExp < 0
                            ? `${API.formatTanggalID(item.expTerdekat)} (lewat)`
                            : `${API.formatTanggalID(item.expTerdekat)} (${item.sisaHariExp} hari lagi)`;
                        let actionHtml = `<span class="muted-text" style="font-size:0.78rem;">Cukup untuk ~${item.perkiraanHabisHari} hari</span>`;
                        if (item.kategoriStok === "hampir_habis") {
                          actionHtml = `<button type="button" class="btn btn-sm btn-primary" data-stok-plan="${item.id}">+ Rencana Belanja</button>`;
                        } else if (item.kategoriStok === "mendekati_kedaluwarsa") {
                          actionHtml = `<button type="button" class="btn btn-sm" data-stok-promo="${item.id}">Atur Harga Promo</button>`;
                        }
                        const stokKet =
                          item.kategoriStok === "aman"
                            ? `Aman (cukup ~${item.perkiraanHabisHari} hari)`
                            : item.kategoriStok === "hampir_habis"
                            ? `Segera pesan lagi (habis ~${item.perkiraanHabisHari} hari)`
                            : `Cepat jual/promo (${item.sisaHariExp} hari lagi)`;
                        return `
                          <tr>
                            <td>
                              <div style="font-weight:700;">${esc(item.nama)}</div>
                              <div class="muted-text" style="font-size:0.76rem;">${esc(item.kategori)} &middot; ${esc(item.namaSupplier)}</div>
                            </td>
                            <td><b>${item.stok}</b> ${esc(item.satuan)}</td>
                            <td>${item.stokMin} ${esc(item.satuan)}</td>
                            <td>${expText}</td>
                            <td>
                              <span class="badge ${info.tone}">${info.label}</span>
                              <div class="muted-text" style="font-size:0.74rem;margin-top:2px;">${stokKet}</div>
                            </td>
                            <td>${actionHtml}</td>
                          </tr>
                        `;
                      })
                      .join("")
                  : `<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--muted);">Tidak ada barang pada kategori ini.</td></tr>`
              }
            </tbody>
          </table>
        </div>
        <div class="table-footer">
          <span>Menampilkan ${pageItems.length} dari ${filtered.length} barang</span>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="btn btn-sm" id="stokPrev" ${uiState.stokPage <= 1 ? "disabled" : ""}>Sebelumnya</button>
            <span>Hal ${uiState.stokPage} / ${totalPages}</span>
            <button type="button" class="btn btn-sm" id="stokNext" ${uiState.stokPage >= totalPages ? "disabled" : ""}>Berikutnya</button>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-stok-cat]").forEach((card) => {
      card.addEventListener("click", () => {
        uiState.stokFilter = card.dataset.stokCat;
        uiState.stokPage = 1;
        renderStok(root);
      });
    });

    const searchEl = document.getElementById("stokSearchInput");
    searchEl.addEventListener("input", () => {
      uiState.stokSearch = searchEl.value;
      uiState.stokPage = 1;
      renderStok(root);
      const refocus = document.getElementById("stokSearchInput");
      refocus.focus();
      refocus.setSelectionRange(refocus.value.length, refocus.value.length);
    });

    document.getElementById("stokPrev").addEventListener("click", () => {
      if (uiState.stokPage > 1) {
        uiState.stokPage--;
        renderStok(root);
      }
    });
    document.getElementById("stokNext").addEventListener("click", () => {
      if (uiState.stokPage < totalPages) {
        uiState.stokPage++;
        renderStok(root);
      }
    });

    root.querySelectorAll("[data-stok-plan]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = Number(btn.dataset.stokPlan);
        const prod = items.find((p) => p.id === pid);
        const qty = Math.max(10, (prod.stokMin * 2) - prod.stok);
        const res = API.addToShoppingPlan(pid, qty, "Ditambahkan dari daftar Stok Hampir Habis");
        showToast(res.pesan, !res.ok);
        renderApp();
      });
    });

    root.querySelectorAll("[data-stok-promo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = Number(btn.dataset.stokPromo);
        navigateTo("Harga", () => {
          uiState.selectedProductId = pid;
          uiState.activePredId = "cepat_habis";
          uiState.lockedPredId = "cepat_habis";
        });
      });
    });

    document.getElementById("btnTambahBarang").addEventListener("click", openAddProductModal);
  }

  function openAddProductModal() {
    const suppliers = API.getSuppliers();
    openModal(
      "Tambah Barang Baru",
      `
        <form id="formAddProduct" class="stack-form">
          <div class="grid-2">
            <div class="field">
              <label for="npNama">Nama Barang</label>
              <input id="npNama" type="text" placeholder="Contoh: Susu Kental Manis" required />
            </div>
            <div class="field">
              <label for="npSatuan">Satuan</label>
              <input id="npSatuan" type="text" placeholder="kaleng, bungkus, kg..." required />
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="npKat">Kelompok Barang</label>
              <select id="npKat">
                <option>Beras &amp; Pokok</option>
                <option>Minyak &amp; Bumbu</option>
                <option>Mi &amp; Makanan</option>
                <option>Bahan Segar</option>
                <option>Minuman</option>
                <option>Kebutuhan Rumah</option>
              </select>
            </div>
            <div class="field">
              <label for="npSup">Toko Langganan (Supplier)</label>
              <select id="npSup">
                ${suppliers.map((s) => `<option value="${s.id}">${esc(s.namaToko)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="npBeli">Harga Beli / Modal (Rp)</label>
              <input id="npBeli" type="number" min="100" placeholder="10000" required />
            </div>
            <div class="field">
              <label for="npJual">Harga Jual (Rp)</label>
              <input id="npJual" type="number" min="100" placeholder="12500" required />
            </div>
          </div>
          <div class="grid-3">
            <div class="field">
              <label for="npStok">Stok Awal Sekarang</label>
              <input id="npStok" type="number" min="0" value="15" required />
            </div>
            <div class="field">
              <label for="npMin">Batas Minimum</label>
              <input id="npMin" type="number" min="1" value="8" required />
            </div>
            <div class="field">
              <label for="npExp">Tanggal Kedaluwarsa</label>
              <input id="npExp" type="date" value="2027-06-01" required />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
            <button type="button" class="btn" id="npCancel">Batal</button>
            <button type="submit" class="btn btn-primary">Simpan Barang</button>
          </div>
        </form>
      `,
      true
    );
    document.getElementById("npCancel").onclick = closeModal;
    document.getElementById("formAddProduct").onsubmit = (e) => {
      e.preventDefault();
      const beli = Number(document.getElementById("npBeli").value);
      const jual = Number(document.getElementById("npJual").value);
      if (jual < beli) {
        showToast("Harga jual tidak boleh lebih rendah dari harga beli.", true);
        return;
      }
      const res = API.addProduct({
        nama: document.getElementById("npNama").value,
        satuan: document.getElementById("npSatuan").value,
        kategori: document.getElementById("npKat").value,
        supId: document.getElementById("npSup").value,
        hargaBeli: beli,
        hargaJual: jual,
        stok: document.getElementById("npStok").value,
        stokMin: document.getElementById("npMin").value,
        expTerdekat: document.getElementById("npExp").value
      });
      showToast(res.pesan, !res.ok);
      if (res.ok) {
        closeModal();
        renderApp();
      }
    };
  }

  // ------------------------------------------------------------------
  // 4. SARAN BELANJA (Terima -> Rencana Belanja, Tolak + Alasan, Tambah Barang)
  // ------------------------------------------------------------------
  function renderSaranBelanja(root) {
    const all = API.getShoppingSuggestions();
    const counts = {
      menunggu: all.filter((x) => x.status === "menunggu").length,
      diterima: all.filter((x) => x.status === "diterima").length,
      ditolak: all.filter((x) => x.status === "ditolak").length
    };
    const filtered = all.filter((x) => x.status === uiState.saranTab);
    const perPage = 4;
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (uiState.saranPage > totalPages) uiState.saranPage = totalPages;
    const pageItems = filtered.slice((uiState.saranPage - 1) * perPage, uiState.saranPage * perPage);

    root.innerHTML = `
      ${renderPageHeader(
        "Saran Belanja",
        "Pilih Terima untuk memasukkan ke Rencana Belanja, atau Tolak jika belum perlu.",
        "SaranBelanja",
        `<button type="button" id="btnAddCustomToPlan" class="btn btn-primary">+ Tambah Barang Lain</button>`
      )}

      <div class="toolbar-row">
        <div class="tabs-pill">
          <button type="button" class="tab-btn ${uiState.saranTab === "menunggu" ? "active" : ""}" data-saran-tab="menunggu">Perlu Keputusan (${counts.menunggu})</button>
          <button type="button" class="tab-btn ${uiState.saranTab === "diterima" ? "active" : ""}" data-saran-tab="diterima">Sudah Diterima (${counts.diterima})</button>
          <button type="button" class="tab-btn ${uiState.saranTab === "ditolak" ? "active" : ""}" data-saran-tab="ditolak">Ditolak (${counts.ditolak})</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="muted-text">Barang yang diterima otomatis masuk ke menu <b>Rencana Belanja</b>.</span>
          <button type="button" class="btn btn-sm" id="btnGoPlanFromSaran">Lihat Rencana Belanja &rarr;</button>
        </div>
      </div>

      <div class="cards-grid-2">
        ${
          pageItems.length
            ? pageItems
                .map((sg) => {
                  const biaya = sg.hargaBeli * sg.qtySaran;
                  if (sg.status === "menunggu") {
                    return `
                      <div class="suggestion-card">
                        <div>
                          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                            <div>
                              <div style="font-weight:800;font-size:1rem;">${esc(sg.namaProduk)}</div>
                              <div class="muted-text" style="font-size:0.8rem;">Toko: <b>${esc(sg.namaSupplier)}</b> &middot; Sisa stok: <b>${sg.stokSekarang} ${esc(sg.satuan)}</b></div>
                            </div>
                            <span class="badge oranye">Saran Beli</span>
                          </div>
                          <div class="reason-box" style="margin-top:8px;">
                            <div><b>Kenapa perlu dibeli:</b> ${esc(sg.alasan)}</div>
                            <div style="margin-top:3px;color:var(--green-dark);"><b>Manfaat:</b> ${esc(sg.manfaat)}</div>
                          </div>
                        </div>
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:4px;border-top:1px solid var(--line);">
                          <div style="display:flex;align-items:center;gap:6px;font-size:0.83rem;">
                            <span>Jumlah:</span>
                            <input type="number" min="1" value="${sg.qtySaran}" data-sug-qty="${sg.id}" style="width:74px;min-height:30px;padding:3px 7px;" />
                            <span>${esc(sg.satuan)} (~<b>${API.formatRpShort(biaya)}</b>)</span>
                          </div>
                          <div style="display:flex;gap:6px;">
                            <button type="button" class="btn btn-sm btn-danger-outline" data-sug-reject="${sg.id}">Tolak</button>
                            <button type="button" class="btn btn-sm btn-success" data-sug-accept="${sg.id}">&#10003; Terima</button>
                          </div>
                        </div>
                      </div>
                    `;
                  }
                  if (sg.status === "diterima") {
                    return `
                      <div class="suggestion-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                          <div>
                            <div style="font-weight:800;">${esc(sg.namaProduk)}</div>
                            <div class="muted-text">Disetujui: <b>${sg.qtySaran} ${esc(sg.satuan)}</b> (${API.formatRp(biaya)})</div>
                          </div>
                          <span class="badge hijau">Sudah Diterima</span>
                        </div>
                        <div class="reason-box">${esc(sg.alasan)}</div>
                      </div>
                    `;
                  }
                  return `
                    <div class="suggestion-card rejected">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <div>
                          <div style="font-weight:800;">${esc(sg.namaProduk)}</div>
                          <div class="muted-text">Saran awal: ${sg.qtySaran} ${esc(sg.satuan)}</div>
                        </div>
                        <span class="badge abu">Ditolak</span>
                      </div>
                      <div class="reason-box"><b>Alasan ditolak:</b> ${esc(sg.alasanTolak)}</div>
                      <div style="display:flex;justify-content:flex-end;">
                        <button type="button" class="btn btn-sm" data-sug-restore="${sg.id}">Pertimbangkan Lagi</button>
                      </div>
                    </div>
                  `;
                })
                .join("")
            : `<div class="dw-empty" style="grid-column:1 / -1;">Tidak ada saran pada daftar ini. Gunakan tombol <b>+ Tambah Barang Lain</b> jika ingin membeli barang di luar saran sistem.</div>`
        }
      </div>

      ${
        totalPages > 1
          ? `<div class="table-footer card" style="padding:8px 14px;">
              <span>Halaman ${uiState.saranPage} dari ${totalPages}</span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-sm" id="saranPrev" ${uiState.saranPage <= 1 ? "disabled" : ""}>Sebelumnya</button>
                <button type="button" class="btn btn-sm" id="saranNext" ${uiState.saranPage >= totalPages ? "disabled" : ""}>Berikutnya</button>
              </div>
            </div>`
          : ""
      }
    `;

    root.querySelectorAll("[data-saran-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.saranTab = btn.dataset.saranTab;
        uiState.saranPage = 1;
        renderSaranBelanja(root);
      });
    });

    root.querySelectorAll("[data-sug-accept]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sugId = btn.dataset.sugAccept;
        const qtyInput = root.querySelector(`[data-sug-qty="${sugId}"]`);
        const res = API.acceptSuggestion(sugId, qtyInput ? qtyInput.value : null);
        showToast(res.pesan, !res.ok);
        renderApp();
      });
    });

    root.querySelectorAll("[data-sug-reject]").forEach((btn) => {
      btn.addEventListener("click", () => openRejectSuggestionModal(btn.dataset.sugReject));
    });

    root.querySelectorAll("[data-sug-restore]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = API.restoreSuggestion(btn.dataset.sugRestore);
        showToast(res.pesan, !res.ok);
        renderApp();
      });
    });

    document.getElementById("btnAddCustomToPlan").addEventListener("click", openAddToPlanModal);
    document.getElementById("btnGoPlanFromSaran").addEventListener("click", () => navigateTo("RencanaBelanja"));

    const sp = document.getElementById("saranPrev");
    const sn = document.getElementById("saranNext");
    if (sp) sp.onclick = () => { uiState.saranPage--; renderSaranBelanja(root); };
    if (sn) sn.onclick = () => { uiState.saranPage++; renderSaranBelanja(root); };
  }

  function openRejectSuggestionModal(sugId) {
    const sg = API.getShoppingSuggestions().find((x) => x.id === sugId);
    const reasons = [
      "Stok di gudang belakang masih cukup",
      "Pembeli barang ini sedang sepi",
      "Mau ganti merek atau ukuran lain dulu",
      "Uang belanja difokuskan ke barang lain dulu"
    ];
    openModal(
      `Tolak Saran: ${sg ? sg.namaProduk : ""}`,
      `
        <form id="formRejectSug" class="stack-form">
          <p class="muted-text">Pilih alasan sederhana kenapa barang ini belum perlu dibeli sekarang:</p>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${reasons
              .map(
                (r, idx) => `
              <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;cursor:pointer;font-size:0.87rem;">
                <input type="radio" name="rejReason" value="${esc(r)}" ${idx === 0 ? "checked" : ""} style="width:auto;min-height:auto;" />
                <span>${esc(r)}</span>
              </label>
            `
              )
              .join("")}
          </div>
          <div class="field">
            <label for="rejCustom">Atau tulis alasan lain (opsional)</label>
            <input id="rejCustom" type="text" placeholder="Contoh: Supplier masih libur minggu ini" />
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn" id="rejCancel">Batal</button>
            <button type="submit" class="btn btn-danger-outline">Simpan Penolakan</button>
          </div>
        </form>
      `
    );
    document.getElementById("rejCancel").onclick = closeModal;
    document.getElementById("formRejectSug").onsubmit = (e) => {
      e.preventDefault();
      const custom = document.getElementById("rejCustom").value.trim();
      const radio = document.querySelector('input[name="rejReason"]:checked');
      const res = API.rejectSuggestion(sugId, custom || (radio ? radio.value : "Belum perlu dibeli"));
      showToast(res.pesan, !res.ok);
      closeModal();
      renderApp();
    };
  }

  function openAddToPlanModal() {
    const s = API.getState();
    openModal(
      "Tambah Barang ke Rencana Belanja",
      `
        <form id="formAddToPlan" class="stack-form">
          <div class="field">
            <label for="apProd">Pilih Barang</label>
            <select id="apProd">
              ${s.products
                .map(
                  (p) =>
                    `<option value="${p.id}">${esc(p.nama)} (sisa ${p.stok} ${esc(p.satuan)} · beli ${API.formatRp(p.hargaBeli)})</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="apQty">Jumlah Pembelian</label>
              <input id="apQty" type="number" min="1" value="10" required />
            </div>
            <div class="field">
              <label for="apNote">Catatan (opsional)</label>
              <input id="apNote" type="text" placeholder="Contoh: Tambahan stok akhir pekan" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn" id="apCancel">Batal</button>
            <button type="submit" class="btn btn-primary">Masukkan ke Rencana Belanja</button>
          </div>
        </form>
      `
    );
    document.getElementById("apCancel").onclick = closeModal;
    document.getElementById("formAddToPlan").onsubmit = (e) => {
      e.preventDefault();
      const res = API.addToShoppingPlan(
        document.getElementById("apProd").value,
        document.getElementById("apQty").value,
        document.getElementById("apNote").value
      );
      showToast(res.pesan, !res.ok);
      closeModal();
      renderApp();
    };
  }

  // ------------------------------------------------------------------
  // 5. RENCANA BELANJA (Tepat di bawah Saran Belanja di Sidebar)
  // ------------------------------------------------------------------
  function renderRencanaBelanja(root) {
    const plan = API.getShoppingPlan();
    const suppliers = API.getSuppliers();
    const totalBiaya = plan.reduce((s, it) => s + it.subtotal, 0);
    const totalUnit = plan.reduce((s, it) => s + it.qty, 0);

    // Kelompokkan ringkasan per supplier
    const perSup = {};
    plan.forEach((it) => {
      if (!perSup[it.namaSupplier]) perSup[it.namaSupplier] = { count: 0, total: 0 };
      perSup[it.namaSupplier].count += 1;
      perSup[it.namaSupplier].total += it.subtotal;
    });

    root.innerHTML = `
      ${renderPageHeader(
        "Rencana Belanja",
        "Daftar barang yang sudah disetujui untuk dibeli. Periksa jumlah sebelum membuat pesanan.",
        "RencanaBelanja",
        `<button type="button" id="btnPlanAdd" class="btn">+ Tambah Barang</button>`
      )}

      <div class="plan-workspace">
        <div class="card table-card">
          <div class="card-header-row" style="padding:12px 15px 8px;margin-bottom:0;border-bottom:1px solid var(--line);">
            <h2 class="section-title">Daftar Barang akan Dibeli (${plan.length} jenis)</h2>
            <span class="muted-text">Ubah jumlah atau hapus jika ada perubahan</span>
          </div>
          <div class="table-wrap" style="overflow-y:auto;">
            ${
              plan.length
                ? `<table class="dw-table">
                    <thead>
                      <tr>
                        <th>Nama Barang &amp; Toko</th>
                        <th>Harga Beli</th>
                        <th>Jumlah Pembelian</th>
                        <th>Perkiraan Biaya</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      ${plan
                        .map(
                          (it) => `
                        <tr>
                          <td>
                            <div style="font-weight:700;">${esc(it.namaProduk)}</div>
                            <div style="display:flex;align-items:center;gap:6px;margin-top:3px;">
                              <span class="muted-text" style="font-size:0.75rem;">Beli di:</span>
                              <select data-plan-sup="${it.productId}" style="width:auto;min-height:24px;padding:1px 6px;font-size:0.76rem;">
                                ${suppliers.map((sup) => `<option value="${sup.id}" ${sup.id === it.supId ? "selected" : ""}>${esc(sup.namaToko)}</option>`).join("")}
                              </select>
                            </div>
                          </td>
                          <td>${API.formatRp(it.hargaSatuan)} / ${esc(it.satuan)}</td>
                          <td>
                            <div class="qty-stepper">
                              <button type="button" class="qty-btn" data-plan-dec="${it.productId}" data-cur="${it.qty}">−</button>
                              <input type="number" min="1" value="${it.qty}" data-plan-input="${it.productId}" style="width:62px;min-height:28px;padding:2px 6px;text-align:center;" />
                              <button type="button" class="qty-btn" data-plan-inc="${it.productId}" data-cur="${it.qty}">+</button>
                            </div>
                          </td>
                          <td><b>${API.formatRp(it.subtotal)}</b></td>
                          <td><button type="button" class="btn btn-sm btn-danger-outline" data-plan-del="${it.productId}">Hapus</button></td>
                        </tr>
                      `
                        )
                        .join("")}
                    </tbody>
                  </table>`
                : `<div class="dw-empty" style="margin:24px;">Rencana Belanja masih kosong.<br/>Terima saran di menu <b>Saran Belanja</b> atau tekan <b>+ Tambah Barang</b>.</div>`
            }
          </div>
        </div>

        <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <h2 class="section-title">Ringkasan Biaya Belanja</h2>
            <div class="stat-card">
              <div class="stat-label">Perkiraan Total Biaya</div>
              <div class="stat-value">${API.formatRp(totalBiaya)}</div>
              <div class="stat-sub">${plan.length} jenis barang &middot; ${totalUnit} unit</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <div class="muted-text" style="font-weight:700;">Pesanan akan dikirim ke:</div>
              ${
                Object.keys(perSup).length
                  ? Object.entries(perSup)
                      .map(
                        ([nama, info]) => `
                    <div class="supplier-strip">
                      <span><b>${esc(nama)}</b> (${info.count} jenis)</span>
                      <b>${API.formatRp(info.total)}</b>
                    </div>
                  `
                      )
                      .join("")
                  : `<div class="muted-text">Belum ada supplier terpilih.</div>`
              }
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--line);padding-top:10px;">
            <div class="muted-text" style="font-size:0.8rem;">Setelah ditekan, daftar ini otomatis menjadi pesanan resmi di menu <b>Pesanan Berjalan</b>.</div>
            <button type="button" id="btnSubmitPlan" class="btn btn-primary btn-block" ${!plan.length ? "disabled" : ""}>
              Buat Pesanan Sekarang
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById("btnPlanAdd").addEventListener("click", openAddToPlanModal);

    root.querySelectorAll("[data-plan-dec]").forEach((b) => {
      b.addEventListener("click", () => {
        API.updatePlanQty(b.dataset.planDec, Number(b.dataset.cur) - 1);
        renderApp();
      });
    });
    root.querySelectorAll("[data-plan-inc]").forEach((b) => {
      b.addEventListener("click", () => {
        API.updatePlanQty(b.dataset.planInc, Number(b.dataset.cur) + 1);
        renderApp();
      });
    });
    root.querySelectorAll("[data-plan-input]").forEach((inp) => {
      inp.addEventListener("change", () => {
        API.updatePlanQty(inp.dataset.planInput, inp.value);
        renderApp();
      });
    });
    root.querySelectorAll("[data-plan-sup]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const res = API.updatePlanSupplier(sel.dataset.planSup, sel.value);
        showToast(res.pesan);
        renderApp();
      });
    });
    root.querySelectorAll("[data-plan-del]").forEach((b) => {
      b.addEventListener("click", () => {
        const res = API.removeFromShoppingPlan(b.dataset.planDel);
        showToast(res.pesan);
        renderApp();
      });
    });

    document.getElementById("btnSubmitPlan").addEventListener("click", () => {
      const res = API.submitPlanToOrders();
      showToast(res.pesan, !res.ok);
      if (res.ok) {
        navigateTo("Pesanan", () => { uiState.pesananTab = "berjalan"; });
      }
    });
  }

  // ------------------------------------------------------------------
  // 6. PESANAN BERJALAN, TOKO LANGGANAN, WHATSAPP & RIWAYAT EXCEL
  // ------------------------------------------------------------------
  function renderPesanan(root) {
    const running = API.getRunningOrders();
    const completed = API.getCompletedOrders();
    const suppliers = API.getSuppliers();

    root.innerHTML = `
      ${renderPageHeader(
        "Pesanan & Toko Langganan",
        "Kelola pesanan ke toko langganan, hubungi lewat WhatsApp, dan unduh laporan Excel.",
        "Pesanan",
        uiState.pesananTab === "riwayat"
          ? `<button type="button" id="btnDownloadExcel" class="btn btn-success">&#11015; Download Laporan Excel</button>`
          : uiState.pesananTab === "supplier"
          ? `<button type="button" id="btnAddSupplier" class="btn btn-primary">+ Tambah Toko Langganan</button>`
          : ""
      )}

      <div class="toolbar-row">
        <div class="tabs-pill">
          <button type="button" class="tab-btn ${uiState.pesananTab === "berjalan" ? "active" : ""}" data-p-tab="berjalan">Pesanan Berjalan (${running.length})</button>
          <button type="button" class="tab-btn ${uiState.pesananTab === "riwayat" ? "active" : ""}" data-p-tab="riwayat">Pesanan yang Telah Dibuat (${completed.length})</button>
          <button type="button" class="tab-btn ${uiState.pesananTab === "supplier" ? "active" : ""}" data-p-tab="supplier">Toko Langganan (${suppliers.length})</button>
        </div>
        ${
          uiState.pesananTab === "riwayat"
            ? `<div style="display:flex;align-items:center;gap:8px;">
                <span class="muted-text">Filter toko:</span>
                <select id="riwayatFilterSup" style="width:auto;min-height:32px;">
                  <option value="semua">Semua Toko Langganan</option>
                  ${suppliers.map((s) => `<option value="${s.id}" ${uiState.riwayatFilterSup == s.id ? "selected" : ""}>${esc(s.namaToko)}</option>`).join("")}
                </select>
              </div>`
            : `<span class="muted-text">Terhubung dengan WhatsApp toko langganan &amp; siap integrasi chatbot otomatis.</span>`
        }
      </div>

      <div id="pesananTabBody" style="flex:1;min-height:0;display:flex;flex-direction:column;gap:12px;overflow:hidden;"></div>
    `;

    root.querySelectorAll("[data-p-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.pesananTab = btn.dataset.pTab;
        renderPesanan(root);
      });
    });

    const body = document.getElementById("pesananTabBody");
    if (uiState.pesananTab === "berjalan") {
      renderPesananBerjalanTab(body, running);
    } else if (uiState.pesananTab === "riwayat") {
      renderRiwayatPesananTab(body, completed);
      const sel = document.getElementById("riwayatFilterSup");
      if (sel) {
        sel.onchange = () => {
          uiState.riwayatFilterSup = sel.value;
          uiState.riwayatPage = 1;
          renderPesanan(root);
        };
      }
      const btnExcel = document.getElementById("btnDownloadExcel");
      if (btnExcel) {
        btnExcel.onclick = () => {
          const s = API.getState();
          const list = uiState.riwayatFilterSup === "semua" ? completed : completed.filter((o) => o.supId == uiState.riwayatFilterSup);
          const recap = API.getOrderRecapBySupplier();
          Excel.downloadOrdersExcel(list, recap, s.user.namaUsaha);
          showToast("Laporan Excel (.xlsx) berhasil diunduh.");
        };
      }
    } else {
      renderTokoLanggananTab(body, suppliers);
      const btnAddSup = document.getElementById("btnAddSupplier");
      if (btnAddSup) btnAddSup.onclick = openAddSupplierModal;
    }
  }

  function renderPesananBerjalanTab(container, running) {
    if (!running.length) {
      container.innerHTML = `<div class="dw-empty">Belum ada pesanan yang sedang berjalan. Buat pesanan dari menu <b>Rencana Belanja</b>.</div>`;
      return;
    }

    const perPage = 4;
    const totalPages = Math.max(1, Math.ceil(running.length / perPage));
    if (uiState.pesananPage > totalPages) uiState.pesananPage = totalPages;
    const pageItems = running.slice((uiState.pesananPage - 1) * perPage, uiState.pesananPage * perPage);

    container.innerHTML = `
      <div class="orders-grid">
        ${pageItems
          .map((ord) => {
            const isSent = ord.status === "dikirim";
            return `
              <div class="order-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                  <div>
                    <div style="font-weight:800;font-size:1rem;">${esc(ord.namaToko)} <span class="muted-text" style="font-weight:500;">(${esc(ord.id)})</span></div>
                    <div class="muted-text" style="font-size:0.82rem;">Pemilik: <b>${esc(ord.namaPemilik)}</b> &middot; WA: <b>${esc(ord.whatsapp)}</b></div>
                  </div>
                  <span class="badge ${isSent ? "biru" : "oranye"}">${isSent ? "Dalam Pengiriman" : "Menunggu Kirim"}</span>
                </div>

                <div class="reason-box">
                  <div style="font-weight:700;margin-bottom:4px;">Barang yang dibeli:</div>
                  ${ord.items.map((it) => `<div>&bull; ${esc(it.nama)}: <b>${it.qty} ${esc(it.satuan)}</b> (${API.formatRp(it.qty * it.hargaSatuan)})</div>`).join("")}
                  <div style="margin-top:5px;border-top:1px solid var(--line);padding-top:4px;display:flex;justify-content:space-between;">
                    <span>Status WA: <b>${esc(ord.waStatus)}</b></span>
                    <span>Total: <b>${API.formatRp(ord.totalBiaya)}</b></span>
                  </div>
                </div>

                <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-sm btn-wa" data-wa-order="${ord.id}">Hubungi WhatsApp &amp; Bot</button>
                  <div style="display:flex;gap:6px;">
                    ${!isSent ? `<button type="button" class="btn btn-sm" data-ship-order="${ord.id}">Sudah Dikirim</button>` : ""}
                    <button type="button" class="btn btn-sm btn-primary" data-recv-order="${ord.id}">&#10003; Barang Sudah Tiba</button>
                  </div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
      ${
        totalPages > 1
          ? `<div class="table-footer card" style="padding:8px 14px;">
              <span>Menampilkan ${pageItems.length} dari ${running.length} pesanan berjalan</span>
              <div style="display:flex;gap:6px;align-items:center;">
                <button type="button" class="btn btn-sm" id="pesananPrev" ${uiState.pesananPage <= 1 ? "disabled" : ""}>Sebelumnya</button>
                <span>Hal ${uiState.pesananPage} / ${totalPages}</span>
                <button type="button" class="btn btn-sm" id="pesananNext" ${uiState.pesananPage >= totalPages ? "disabled" : ""}>Berikutnya</button>
              </div>
            </div>`
          : ""
      }
    `;

    const pp = document.getElementById("pesananPrev");
    const pn = document.getElementById("pesananNext");
    if (pp) pp.onclick = () => { uiState.pesananPage--; renderPesananBerjalanTab(container, running); };
    if (pn) pn.onclick = () => { uiState.pesananPage++; renderPesananBerjalanTab(container, running); };

    container.querySelectorAll("[data-wa-order]").forEach((btn) => {
      btn.addEventListener("click", () => openWhatsAppChatbotModal(btn.dataset.waOrder));
    });
    container.querySelectorAll("[data-ship-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = API.markOrderShipped(btn.dataset.shipOrder);
        showToast(res.pesan, !res.ok);
        renderApp();
      });
    });
    container.querySelectorAll("[data-recv-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = API.receiveOrder(btn.dataset.recvOrder);
        showToast(res.pesan, !res.ok);
        renderApp();
      });
    });
  }

  function openWhatsAppChatbotModal(orderId) {
    const ord = API.getRunningOrders().find((o) => o.id === orderId);
    if (!ord) return;
    const defaultMsg = API.buildWhatsAppMessage(orderId);
    const cleanPhone = String(ord.whatsapp).replace(/\D/g, "").replace(/^0/, "62");
    const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(defaultMsg)}`;

    openModal(
      `Komunikasi WhatsApp — ${ord.namaToko}`,
      `
        <div class="supplier-strip">
          <div>
            <b>${esc(ord.namaToko)}</b> &middot; Pemilik: <b>${esc(ord.namaPemilik)}</b>
            <div class="muted-text" style="font-size:0.78rem;">Nomor WA: ${esc(ord.whatsapp)} &middot; Pesanan ${esc(ord.id)}</div>
          </div>
          <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-wa" style="text-decoration:none;">Buka WA Langsung</a>
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="font-weight:700;font-size:0.86rem;">Pratinjau Chatbot WhatsApp (Siap Integrasi Webhook WA)</span>
            <span class="badge hijau">Struktur Bot Siap</span>
          </div>
          <div class="wa-chat-box" id="waChatHistory">
            ${
              ord.waMessages.length
                ? ord.waMessages
                    .map(
                      (m) => `
                  <div class="wa-bubble ${m.from}">
                    <div>${esc(m.text)}</div>
                    <div class="wa-time">${esc(m.time)}</div>
                  </div>
                `
                    )
                    .join("")
                : `<div style="text-align:center;color:#6B7280;font-size:0.82rem;padding:18px 8px;">Belum ada pesan terkirim. Kirim pesan pesanan di bawah untuk memulai konfirmasi otomatis.</div>`
            }
          </div>
        </div>

        <div class="field">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
            <label for="waMsgBox" style="margin:0;">Isi Pesan Pesanan</label>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm" data-wa-tpl="order">Template Pesan</button>
              <button type="button" class="btn btn-sm" data-wa-tpl="stok">Tanya Stok &amp; Harga</button>
              <button type="button" class="btn btn-sm" data-wa-tpl="kirim">Tanya Jadwal Kirim</button>
            </div>
          </div>
          <textarea id="waMsgBox" rows="4">${esc(defaultMsg)}</textarea>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="waCopyBtn">Salin Teks</button>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-wa" id="waSendBotBtn">Kirim &amp; Simulasi Balasan Bot WA</button>
          </div>
        </div>
      `,
      true
    );

    const templates = {
      order: defaultMsg,
      stok: `Halo ${ord.namaPemilik} (${ord.namaToko}), apakah stok barang untuk pesanan ${ord.id} tersedia semua hari ini dan apakah ada perubahan harga? Terima kasih.`,
      kirim: `Halo ${ord.namaPemilik} (${ord.namaToko}), mohon info kira-kira kapan barang pesanan ${ord.id} bisa dikirim ke Toko Berkah Jaya ya? Terima kasih.`
    };
    document.querySelectorAll("[data-wa-tpl]").forEach((btn) => {
      btn.onclick = () => {
        document.getElementById("waMsgBox").value = templates[btn.dataset.waTpl] || defaultMsg;
      };
    });

    document.getElementById("waCopyBtn").onclick = () => {
      const txt = document.getElementById("waMsgBox").value;
      if (navigator.clipboard) navigator.clipboard.writeText(txt);
      showToast("Teks pesanan disalin.");
    };

    document.getElementById("waSendBotBtn").onclick = () => {
      const txt = document.getElementById("waMsgBox").value.trim();
      if (!txt) return;
      const res = API.sendWhatsAppMessage(orderId, txt, true);
      showToast(res.pesan);
      openWhatsAppChatbotModal(orderId);
      renderSidebar();
    };
  }

  function renderRiwayatPesananTab(container, completed) {
    const recap = API.getOrderRecapBySupplier();
    const list = uiState.riwayatFilterSup === "semua" ? completed : completed.filter((o) => o.supId == uiState.riwayatFilterSup);
    const perPage = 4;
    const totalPages = Math.max(1, Math.ceil(list.length / perPage));
    if (uiState.riwayatPage > totalPages) uiState.riwayatPage = totalPages;
    const pageItems = list.slice((uiState.riwayatPage - 1) * perPage, uiState.riwayatPage * perPage);

    container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;flex-shrink:0;">
        ${recap
          .map(
            (r) => `
          <div class="stat-card">
            <div class="stat-label">${esc(r.namaToko)} (${esc(r.namaPemilik)})</div>
            <div class="stat-value" style="font-size:1.25rem;">${API.formatRp(r.totalUang)}</div>
            <div class="stat-sub">${r.jumlahPesanan} pesanan selesai &middot; ${r.totalUnit} barang dibeli</div>
          </div>
        `
          )
          .join("")}
      </div>

      <div class="card table-card">
        <div class="table-wrap">
          <table class="dw-table">
            <thead>
              <tr>
                <th>No. Pesanan &amp; Tgl</th>
                <th>Toko &amp; Pemilik</th>
                <th>Daftar Barang Dibeli</th>
                <th>Total Belanja</th>
              </tr>
            </thead>
            <tbody>
              ${
                pageItems.length
                  ? pageItems
                      .map(
                        (ord) => `
                    <tr>
                      <td>
                        <div style="font-weight:700;">${esc(ord.id)}</div>
                        <div class="muted-text" style="font-size:0.76rem;">Tiba: ${API.formatTanggalID(ord.tanggalTerima)}</div>
                      </td>
                      <td>
                        <div style="font-weight:700;">${esc(ord.namaToko)}</div>
                        <div class="muted-text" style="font-size:0.76rem;">${esc(ord.namaPemilik)} &middot; ${esc(ord.whatsapp)}</div>
                      </td>
                      <td style="font-size:0.82rem;">
                        ${ord.items.map((it) => `${esc(it.nama)} (<b>${it.qty} ${esc(it.satuan)}</b> @ ${API.formatRp(it.hargaSatuan)})`).join(", ")}
                      </td>
                      <td><b>${API.formatRp(ord.totalBiaya)}</b></td>
                    </tr>
                  `
                      )
                      .join("")
                  : `<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--muted);">Belum ada pesanan selesai pada toko ini.</td></tr>`
              }
            </tbody>
          </table>
        </div>
        <div class="table-footer">
          <span>Menampilkan ${pageItems.length} dari ${list.length} pesanan selesai</span>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="btn btn-sm" id="riwayatPrev" ${uiState.riwayatPage <= 1 ? "disabled" : ""}>Sebelumnya</button>
            <span>Hal ${uiState.riwayatPage} / ${totalPages}</span>
            <button type="button" class="btn btn-sm" id="riwayatNext" ${uiState.riwayatPage >= totalPages ? "disabled" : ""}>Berikutnya</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById("riwayatPrev").onclick = () => {
      if (uiState.riwayatPage > 1) {
        uiState.riwayatPage--;
        renderRiwayatPesananTab(container, completed);
      }
    };
    document.getElementById("riwayatNext").onclick = () => {
      if (uiState.riwayatPage < totalPages) {
        uiState.riwayatPage++;
        renderRiwayatPesananTab(container, completed);
      }
    };
  }

  function renderTokoLanggananTab(container, suppliers) {
    container.innerHTML = `
      <div class="cards-grid-2">
        ${suppliers
          .map((sup) => {
            const cleanPhone = String(sup.whatsapp).replace(/\D/g, "").replace(/^0/, "62");
            return `
              <div class="order-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                  <div>
                    <div style="font-weight:800;font-size:1.02rem;">${esc(sup.namaToko)}</div>
                    <div class="muted-text">Pemilik: <b>${esc(sup.namaPemilik)}</b></div>
                  </div>
                  <span class="badge biru">Kirim ~${sup.lamaKirimHari} hari</span>
                </div>
                <div class="reason-box">
                  <div><b>WhatsApp:</b> ${esc(sup.whatsapp)}</div>
                  <div><b>Alamat:</b> ${esc(sup.alamat || "-")}</div>
                  <div style="margin-top:2px;"><b>Catatan:</b> ${esc(sup.catatan || "-")}</div>
                </div>
                <div style="display:flex;justify-content:flex-end;">
                  <a href="https://wa.me/${cleanPhone}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-wa" style="text-decoration:none;">Hubungi via WhatsApp</a>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function openAddSupplierModal() {
    openModal(
      "Tambah Toko Langganan",
      `
        <form id="formAddSup" class="stack-form">
          <div class="grid-2">
            <div class="field">
              <label for="supToko">Nama Toko</label>
              <input id="supToko" type="text" placeholder="Contoh: Toko Grosir Makmur" required />
            </div>
            <div class="field">
              <label for="supPemilik">Nama Pemilik Toko</label>
              <input id="supPemilik" type="text" placeholder="Contoh: Pak Joko" required />
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="supWa">Nomor WhatsApp</label>
              <input id="supWa" type="text" placeholder="0812-xxxx-xxxx" required />
            </div>
            <div class="field">
              <label for="supHari">Perkiraan Lama Kirim (hari)</label>
              <input id="supHari" type="number" min="1" value="2" required />
            </div>
          </div>
          <div class="field">
            <label for="supAlamat">Alamat Toko</label>
            <input id="supAlamat" type="text" placeholder="Pasar / Jalan..." />
          </div>
          <div class="field">
            <label for="supCatatan">Catatan</label>
            <input id="supCatatan" type="text" placeholder="Barang yang biasa dibeli dari toko ini" />
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn" id="supCancel">Batal</button>
            <button type="submit" class="btn btn-primary">Simpan Toko</button>
          </div>
        </form>
      `
    );
    document.getElementById("supCancel").onclick = closeModal;
    document.getElementById("formAddSup").onsubmit = (e) => {
      e.preventDefault();
      const res = API.addSupplier({
        namaToko: document.getElementById("supToko").value,
        namaPemilik: document.getElementById("supPemilik").value,
        whatsapp: document.getElementById("supWa").value,
        lamaKirimHari: document.getElementById("supHari").value,
        alamat: document.getElementById("supAlamat").value,
        catatan: document.getElementById("supCatatan").value
      });
      showToast(res.pesan);
      closeModal();
      renderApp();
    };
  }

  // ------------------------------------------------------------------
  // 7. HARGA PRODUK + INTERNAL SCROLL + PREDIKSI HARGA (Revisi 13 & 14)
  // ------------------------------------------------------------------
  function renderHargaProduk(root) {
    const tabsHtml = `
      <div class="tabs-pill" style="margin:0;">
        <button type="button" class="tab-btn ${uiState.hargaTab === "harga" ? "active" : ""}" data-harga-tab="harga">Daftar &amp; Perkiraan Harga</button>
        <button type="button" class="tab-btn ${uiState.hargaTab === "koreksi" ? "active" : ""}" data-harga-tab="koreksi">Cek &amp; Perbaiki Perkiraan</button>
      </div>
    `;

    if (uiState.hargaTab === "koreksi") {
      renderHargaKoreksiTab(root, tabsHtml);
      return;
    }

    const s = API.getState();
    const products = s.products;
    const categories = ["Semua", ...Array.from(new Set(products.map((p) => p.kategori)))];

    let filtered = products;
    if (uiState.hargaKategori === "Perlu Penyesuaian") {
      filtered = filtered.filter((p) => p.hargaJual !== p.hargaRekomendasi);
    } else if (uiState.hargaKategori !== "Semua") {
      filtered = filtered.filter((p) => p.kategori === uiState.hargaKategori);
    }
    if (uiState.hargaSearch.trim()) {
      const q = uiState.hargaSearch.toLowerCase();
      filtered = filtered.filter((p) => p.nama.toLowerCase().includes(q));
    }

    let selected = products.find((p) => p.id === uiState.selectedProductId) || filtered[0] || products[0];
    if (selected) uiState.selectedProductId = selected.id;
    const predictions = selected ? API.getPricePredictions(selected.id) : [];
    const previewPred =
      predictions.find((pr) => pr.id === uiState.activePredId) ||
      predictions.find((pr) => pr.id === uiState.lockedPredId) ||
      predictions[1] ||
      predictions[0];

    root.innerHTML = `
      ${renderPageHeader(
        "Harga Produk & Perkiraan Harga",
        "Gulir daftar produk di kiri. Arahkan kursor atau klik perkiraan harga di kanan untuk melihat dampaknya.",
        "Harga",
        tabsHtml
      )}

      <div class="toolbar-row">
        <div class="search-input-wrap">
          <input id="hargaSearchInput" type="text" placeholder="Cari nama produk dengan cepat..." value="${esc(uiState.hargaSearch)}" />
        </div>
        <div class="tabs-pill" style="flex-wrap:wrap;">
          ${categories
            .concat(["Perlu Penyesuaian"])
            .map(
              (cat) =>
                `<button type="button" class="tab-btn ${uiState.hargaKategori === cat ? "active" : ""}" data-h-cat="${esc(cat)}">${esc(cat)}</button>`
            )
            .join("")}
        </div>
      </div>

      <div class="harga-workspace">
        <!-- Area daftar produk dengan INTERNAL SCROLLING (sidebar & header tetap diam) -->
        <div class="card harga-list-card">
          <div class="card-header-row" style="margin-bottom:8px;flex-shrink:0;">
            <h2 class="section-title">Daftar Harga Produk (${filtered.length} barang)</h2>
            <span class="muted-text" style="font-size:0.78rem;">Gulir daftar ini &darr;</span>
          </div>
          <div class="harga-list-scroll" id="hargaListScroll">
            ${
              filtered.length
                ? filtered
                    .map((p) => {
                      const diff = p.hargaRekomendasi - p.hargaJual;
                      let diffBadge = `<span class="badge hijau">Harga Pas</span>`;
                      if (diff > 0) diffBadge = `<span class="badge biru">Saran +${API.formatRpShort(diff)}</span>`;
                      else if (diff < 0) diffBadge = `<span class="badge oranye">Saran -${API.formatRpShort(Math.abs(diff))}</span>`;
                      return `
                        <div class="harga-prod-row ${selected && selected.id === p.id ? "selected" : ""}" data-select-prod="${p.id}">
                          <div style="min-width:0;">
                            <div style="font-weight:700;font-size:0.92rem;">${esc(p.nama)}</div>
                            <div class="muted-text" style="font-size:0.78rem;">${esc(p.kategori)} &middot; Modal ${API.formatRp(p.hargaBeli)}</div>
                          </div>
                          <div style="text-align:right;flex-shrink:0;">
                            <div style="font-size:0.84rem;">Saat ini: <b>${API.formatRp(p.hargaJual)}</b></div>
                            <div style="margin-top:2px;display:flex;align-items:center;justify-content:flex-end;gap:6px;">
                              <span class="muted-text" style="font-size:0.76rem;">Analisis: <b>${API.formatRp(p.hargaRekomendasi)}</b></span>
                              ${diffBadge}
                            </div>
                          </div>
                        </div>
                      `;
                    })
                    .join("")
                : `<div class="dw-empty">Produk tidak ditemukan.</div>`
            }
          </div>
        </div>

        <!-- Panel kanan: Prediksi Harga Terintegrasi -->
        <div class="card harga-detail-card" id="hargaDetailCard">
          ${
            selected && previewPred
              ? `
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-shrink:0;">
              <div>
                <div class="muted-text" style="font-size:0.78rem;font-weight:600;">PREDIKSI HARGA PRODUK TERPILIH</div>
                <h2 class="section-title" style="font-size:1.15rem;margin-top:2px;">${esc(selected.nama)}</h2>
              </div>
              <span class="badge biru">Saat ini: ${API.formatRp(selected.hargaJual)}</span>
            </div>

            <div class="grid-3" style="flex-shrink:0;">
              <div style="background:var(--bg);border:1px solid var(--line);border-radius:9px;padding:7px 10px;">
                <div class="muted-text" style="font-size:0.74rem;">Harga Modal</div>
                <div style="font-weight:800;font-size:0.95rem;">${API.formatRp(selected.hargaBeli)}</div>
              </div>
              <div style="background:var(--bg);border:1px solid var(--line);border-radius:9px;padding:7px 10px;">
                <div class="muted-text" style="font-size:0.74rem;">Harga Toko Sekitar</div>
                <div style="font-weight:800;font-size:0.95rem;">${API.formatRp(selected.hargaPesaing)}</div>
              </div>
              <div style="background:var(--sky);border:1px solid var(--sky-border);border-radius:9px;padding:7px 10px;">
                <div class="muted-text" style="font-size:0.74rem;color:var(--primary-700);">Saran Sistem</div>
                <div style="font-weight:800;font-size:0.95rem;color:var(--primary-700);">${API.formatRp(selected.hargaRekomendasi)}</div>
              </div>
            </div>

            <div style="font-size:0.82rem;font-weight:700;color:var(--ink);flex-shrink:0;">
              Pilih atau arahkan kursor ke opsi prediksi harga di bawah:
            </div>

            <div class="pred-options-grid" style="flex-shrink:0;">
              ${predictions
                .map(
                  (pr) => `
                <button type="button" class="pred-option-card ${previewPred.id === pr.id ? "active" : ""}" data-pred-id="${pr.id}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                    <span style="font-size:0.78rem;font-weight:700;color:var(--ink);">${esc(pr.judul)}</span>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:4px;">
                    <span class="pred-option-price">${API.formatRp(pr.harga)}</span>
                    <span class="badge ${pr.tone}" style="font-size:0.7rem;">${esc(pr.tag)}</span>
                  </div>
                </button>
              `
                )
                .join("")}
            </div>

            <div class="pred-explain-panel" id="predExplainPanel">
              ${buildPredictionExplanationHtml(selected, previewPred)}
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;flex-shrink:0;border-top:1px solid var(--line);padding-top:8px;">
              <div style="display:flex;align-items:center;gap:6px;">
                <input id="manualPriceInput" type="number" min="500" step="500" value="${selected.hargaJual}" style="width:108px;min-height:34px;" />
                <button type="button" id="btnApplyManualPrice" class="btn btn-sm">Pasang Manual</button>
              </div>
              <button type="button" id="btnApplySelectedPred" class="btn btn-primary">
                Pakai Harga ${API.formatRp(previewPred.harga)}
              </button>
            </div>
          `
              : `<div class="dw-empty">Pilih salah satu produk di sebelah kiri.</div>`
          }
        </div>
      </div>
    `;

    // Bind pencarian & kategori
    const searchEl = document.getElementById("hargaSearchInput");
    searchEl.addEventListener("input", () => {
      uiState.hargaSearch = searchEl.value;
      renderHargaProduk(root);
      const refocus = document.getElementById("hargaSearchInput");
      refocus.focus();
      refocus.setSelectionRange(refocus.value.length, refocus.value.length);
    });

    root.querySelectorAll("[data-h-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.hargaKategori = btn.dataset.hCat;
        renderHargaProduk(root);
      });
    });

    // Pilih produk dari daftar internal-scroll (jaga posisi scroll agar mulus!)
    const scrollBox = document.getElementById("hargaListScroll");
    root.querySelectorAll("[data-select-prod]").forEach((row) => {
      row.addEventListener("click", () => {
        const scrollTop = scrollBox ? scrollBox.scrollTop : 0;
        uiState.selectedProductId = Number(row.dataset.selectProd);
        uiState.activePredId = "saran";
        uiState.lockedPredId = "saran";
        renderHargaProduk(root);
        const newScrollBox = document.getElementById("hargaListScroll");
        if (newScrollBox) newScrollBox.scrollTop = scrollTop;
      });
    });

    // Hover & Klik Prediksi Harga: langsung ubah keterangan arti & dampaknya tanpa kedip seluruh halaman
    const explainPanel = document.getElementById("predExplainPanel");
    const applyPredBtn = document.getElementById("btnApplySelectedPred");
    const updatePredPreview = (predId, lockIt) => {
      uiState.activePredId = predId;
      if (lockIt) uiState.lockedPredId = predId;
      const predObj = predictions.find((x) => x.id === predId);
      if (!predObj) return;
      root.querySelectorAll(".pred-option-card").forEach((c) => {
        c.classList.toggle("active", c.dataset.predId === predId);
      });
      if (explainPanel) explainPanel.innerHTML = buildPredictionExplanationHtml(selected, predObj);
      if (applyPredBtn) applyPredBtn.textContent = `Pakai Harga ${API.formatRp(predObj.harga)}`;
    };

    root.querySelectorAll("[data-pred-id]").forEach((card) => {
      card.addEventListener("mouseenter", () => updatePredPreview(card.dataset.predId, false));
      card.addEventListener("click", () => updatePredPreview(card.dataset.predId, true));
    });

    const predGrid = root.querySelector(".pred-options-grid");
    if (predGrid) {
      predGrid.addEventListener("mouseleave", () => {
        if (uiState.lockedPredId && uiState.activePredId !== uiState.lockedPredId) {
          updatePredPreview(uiState.lockedPredId, false);
        }
      });
    }

    if (applyPredBtn) {
      applyPredBtn.addEventListener("click", () => {
        const predObj = predictions.find((x) => x.id === uiState.activePredId) || previewPred;
        const res = API.updateProductPrice(selected.id, predObj.harga, predObj.judul);
        showToast(res.pesan, !res.ok);
        if (res.ok) {
          const scrollTop = scrollBox ? scrollBox.scrollTop : 0;
          renderHargaProduk(root);
          const newScrollBox = document.getElementById("hargaListScroll");
          if (newScrollBox) newScrollBox.scrollTop = scrollTop;
        }
      });
    }

    const manualBtn = document.getElementById("btnApplyManualPrice");
    if (manualBtn) {
      manualBtn.addEventListener("click", () => {
        const val = document.getElementById("manualPriceInput").value;
        const res = API.updateProductPrice(selected.id, val, "Harga manual");
        showToast(res.pesan, !res.ok);
        if (res.ok) renderHargaProduk(root);
      });
    }

    root.querySelectorAll("[data-harga-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.hargaTab = btn.dataset.hargaTab;
        renderHargaProduk(root);
      });
    });
  }

  function renderHargaKoreksiTab(root, tabsHtml) {
    const evalData = API.getForecastEvaluations();
    const items = evalData.items;
    const activeItem = items.find((it) => it.productId === uiState.koreksiProductId) || items[0];
    if (activeItem) uiState.koreksiProductId = activeItem.productId;

    root.innerHTML = `
      ${renderPageHeader(
        "Cek & Perbaiki Perkiraan Penjualan",
        "Bandingkan perkiraan aplikasi dengan penjualan asli di toko, lalu perbaiki jika belum pas.",
        "Harga",
        tabsHtml
      )}

      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;flex-shrink:0;">
        <div class="stat-card">
          <div class="stat-label">Versi Perkiraan</div>
          <div class="stat-value" style="font-size:18px;">${esc(evalData.versi)}</div>
          <div class="stat-sub">Diperbarui: ${esc(evalData.diperbarui)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Rata-rata Selisih</div>
          <div class="stat-value" style="color:var(--ok);">${evalData.rataSelisih} <span style="font-size:13px;font-weight:500;">barang/hr</span></div>
          <div class="stat-sub">Selisih perkiraan vs penjualan asli</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Selisih Terbesar</div>
          <div class="stat-value">${evalData.selisihTerbesar} <span style="font-size:13px;font-weight:500;">barang/hr</span></div>
          <div class="stat-sub">Ukuran selisih yang agak jauh</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Tingkat Meleset</div>
          <div class="stat-value" style="color:var(--ok);">${evalData.persenMeleset}%</div>
          <div class="stat-sub">${evalData.corrections.length} perbaikan tersimpan</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:14px;flex:1;min-height:0;overflow:hidden;">
        <div class="panel" style="display:flex;flex-direction:column;min-height:0;overflow:hidden;">
          <div class="panel-head">
            <h3>Perkiraan Aplikasi vs Penjualan Asli</h3>
            <span class="muted-text" style="font-size:12px;">Klik Perbaiki untuk menyesuaikan</span>
          </div>
          <div class="scroll-list" style="flex:1;overflow-y:auto;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Produk</th>
                  <th>Perkiraan/Hr</th>
                  <th>Asli/Hr</th>
                  <th>Selisih</th>
                  <th>Perbaikan Pemilik</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${items
                  .map(
                    (it) => `
                  <tr>
                    <td>
                      <div style="font-weight:600;">${esc(it.nama)}</div>
                      <div class="muted-text" style="font-size:11.5px;">${esc(it.catatan)}</div>
                    </td>
                    <td><b>${it.prediksi}</b> ${esc(it.satuan)}</td>
                    <td><b>${it.realisasi}</b> ${esc(it.satuan)}</td>
                    <td>
                      <span class="pill ${it.selisih >= 0 ? "pill-ok" : "pill-warn"}">
                        ${it.selisih >= 0 ? "+" : ""}${it.selisih}
                      </span>
                    </td>
                    <td>
                      ${
                        it.koreksi
                          ? `<span class="pill pill-info">${it.koreksi.koreksi} ${esc(it.satuan)}/hr</span>`
                          : `<span class="muted-text" style="font-size:12px;">Belum diperbaiki</span>`
                      }
                    </td>
                    <td>
                      <button type="button" class="btn btn-sm ${it.productId === uiState.koreksiProductId ? "btn-primary" : ""}" data-pick-koreksi="${it.productId}">Perbaiki</button>
                    </td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel" style="display:flex;flex-direction:column;min-height:0;gap:12px;">
          <div class="panel-head" style="margin-bottom:0;">
            <h3>Perbaiki Perkiraan Penjualan</h3>
          </div>
          <form id="formKoreksiPrediksi" class="stack-form">
            <div class="grid-2">
              <div class="field">
                <label for="korProduk">Pilih Produk</label>
                <select id="korProduk">
                  ${items
                    .map(
                      (it) =>
                        `<option value="${it.productId}" ${it.productId === uiState.koreksiProductId ? "selected" : ""}>${esc(it.nama)}</option>`
                    )
                    .join("")}
                </select>
              </div>
              <div class="field">
                <label for="korSaatIni">Perkiraan Aplikasi Saat Ini</label>
                <input id="korSaatIni" type="text" readonly value="${activeItem ? `${activeItem.prediksi} ${activeItem.satuan}/hari` : "-"}" />
              </div>
            </div>
            <div class="grid-2">
              <div class="field">
                <label for="korAsli">Penjualan Asli / Hari</label>
                <input id="korAsli" type="text" readonly value="${activeItem ? `${activeItem.realisasi}` : ""}" />
              </div>
              <div class="field">
                <label for="korTarget">Perkiraan Menurut Anda / Hari</label>
                <input id="korTarget" type="number" step="0.1" min="0.1" value="${activeItem ? (activeItem.koreksi ? activeItem.koreksi.koreksi : activeItem.realisasi) : ""}" />
              </div>
            </div>
            <div class="field">
              <label for="korAlasan">Alasan / Kondisi di Toko</label>
              <input id="korAlasan" type="text" placeholder="Contoh: Minggu ini ada acara warga, pembeli lebih ramai" value="${activeItem && activeItem.koreksi ? esc(activeItem.koreksi.alasan) : ""}" />
            </div>
            <button type="submit" class="btn btn-primary btn-block">Simpan Perbaikan</button>
          </form>

          <div style="border-top:1px solid var(--line);padding-top:10px;display:flex;flex-direction:column;min-height:0;flex:1;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <strong style="font-size:13px;">Daftar Perbaikan (${evalData.corrections.length})</strong>
              <span class="muted-text" style="font-size:12px;">Tersimpan di aplikasi</span>
            </div>
            <div class="scroll-list" style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
              ${evalData.corrections
                .map(
                  (c) => `
                <div style="border:1px solid var(--line);border-radius:10px;padding:9px 11px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;background:#F8FAFC;">
                  <div>
                    <div style="font-weight:600;font-size:13px;">${esc(c.nama)} (${c.prediksi} &rarr; ${c.koreksi} ${esc(c.satuan)}/hr)</div>
                    <div class="muted-text" style="font-size:12px;">${esc(c.tanggal)} &middot; ${esc(c.alasan)}</div>
                  </div>
                  <span class="pill pill-warn" style="flex-shrink:0;">Tersimpan</span>
                </div>`
                )
                .join("")}
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-harga-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.hargaTab = btn.dataset.hargaTab;
        renderHargaProduk(root);
      });
    });

    root.querySelectorAll("[data-pick-koreksi]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.koreksiProductId = Number(btn.dataset.pickKoreksi);
        renderHargaKoreksiTab(root, tabsHtml);
      });
    });

    document.getElementById("korProduk").addEventListener("change", (e) => {
      uiState.koreksiProductId = Number(e.target.value);
      renderHargaKoreksiTab(root, tabsHtml);
    });

    document.getElementById("formKoreksiPrediksi").addEventListener("submit", (e) => {
      e.preventDefault();
      const pid = Number(document.getElementById("korProduk").value);
      const target = document.getElementById("korTarget").value;
      const alasan = document.getElementById("korAlasan").value;
      const res = API.saveForecastCorrection(pid, target, alasan);
      showToast(res.pesan, !res.ok);
      if (res.ok) renderHargaKoreksiTab(root, tabsHtml);
    });
  }

  function buildPredictionExplanationHtml(product, pred) {
    const selisihSaatIni = pred.harga - product.hargaJual;
    const teksSelisih =
      selisihSaatIni === 0
        ? "Sama dengan harga saat ini"
        : selisihSaatIni > 0
        ? `Naik ${API.formatRp(selisihSaatIni)} dari harga sekarang`
        : `Turun ${API.formatRp(Math.abs(selisihSaatIni))} dari harga sekarang`;

    return `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <b style="font-size:0.94rem;color:var(--ink);">${esc(pred.judul)} — ${API.formatRp(pred.harga)}</b>
          <span class="badge ${pred.tone}">${esc(teksSelisih)}</span>
        </div>
        <div style="font-size:0.82rem;color:#334155;margin-top:6px;line-height:1.4;">
          <b>Kenapa sistem menyarankan ini:</b> ${esc(pred.alasan)}
        </div>
        <div style="font-size:0.82rem;color:var(--ink);margin-top:5px;line-height:1.4;">
          <b>Arti &amp; dampaknya untuk toko Anda:</b> ${esc(pred.artiDanDampak)}
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:0.79rem;color:var(--muted);border-top:1px solid var(--line);padding-top:6px;">
        <span>Untung per ${esc(product.satuan)}: <b style="color:var(--green-dark);">${API.formatRp(pred.untungPerUnit)} (${pred.persenUntung}%)</b></span>
        <span>Perkiraan untung sebulan: <b style="color:var(--ink);">${API.formatRpShort(pred.perkiraanUntungBulan)}</b> (~${pred.perkiraanLakuBulan} ${esc(product.satuan)})</span>
      </div>
    `;
  }

  // ------------------------------------------------------------------
  // 8. UNTUNG RUGI (Pilih Bulan, Uang Masuk, Pengeluaran, Untung, Kerugian)
  // ------------------------------------------------------------------
  function renderUntung(root) {
    const months = API.getAvailableMonths();
    if (!months.some((m) => m.value === uiState.untungMonth) && months.length) {
      uiState.untungMonth = months[0].value;
    }
    const rep = API.getMonthlyFinancialReport(uiState.untungMonth);
    const ratio = rep.uangMasuk > 0 ? Math.round((rep.untungBersih / rep.uangMasuk) * 100) : 0;
    const isUntung = rep.untungBersih >= 0;

    const maxBar = Math.max(1, rep.uangMasuk, rep.totalPengeluaran + rep.kerugianBarang);
    const pctMasuk = Math.round((rep.uangMasuk / maxBar) * 100);
    const pctModal = Math.round((rep.modalBarang / maxBar) * 100);
    const pctOp = Math.round((rep.biayaOperasional / maxBar) * 100);
    const pctRugi = Math.round((rep.kerugianBarang / maxBar) * 100);

    root.innerHTML = `
      ${renderPageHeader(
        "Untung Rugi Toko",
        "Pilih bulan untuk melihat uang masuk, pengeluaran, keuntungan, dan kerugian.",
        "Untung",
        `<button type="button" id="btnAddExpense" class="btn btn-primary">+ Catat Pengeluaran</button>`
      )}

      <div class="toolbar-row">
        <div style="display:flex;align-items:center;gap:10px;">
          <label for="untungMonthSelect" style="font-weight:700;font-size:0.9rem;">Pilih Bulan Laporan:</label>
          <select id="untungMonthSelect" style="width:auto;min-width:190px;">
            ${months.map((m) => `<option value="${m.value}" ${m.value === uiState.untungMonth ? "selected" : ""}>${esc(m.label)}</option>`).join("")}
          </select>
        </div>
        <span class="muted-text">
          Data dari ${rep.hariAktif} hari penjualan (${rep.totalTransaksi} transaksi).
          ${rep.hariAktif < 10 ? "<b>Catatan:</b> Bulan ini masih berjalan (sewa awal bulan sudah tercatat)." : ""}
        </span>
      </div>

      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Uang Masuk (Penjualan)</div>
          <div class="stat-value">${API.formatRp(rep.uangMasuk)}</div>
          <div class="stat-sub">Total pembayaran dari pembeli</div>
        </div>
        <div class="stat-card oranye">
          <div class="stat-label">Total Pengeluaran</div>
          <div class="stat-value">${API.formatRp(rep.totalPengeluaran)}</div>
          <div class="stat-sub">Modal barang + biaya toko</div>
        </div>
        <div class="stat-card ${isUntung ? "hijau" : "merah"}">
          <div class="stat-label">${isUntung ? "Keuntungan Bersih" : "Kerugian Bersih"}</div>
          <div class="stat-value">${API.formatRp(rep.untungBersih)}</div>
          <div class="stat-sub">${rep.uangMasuk ? `Dari Rp 100 jualan, untung sekitar Rp ${ratio}` : "Belum ada penjualan"}</div>
        </div>
        <div class="stat-card merah">
          <div class="stat-label">Kerugian Barang Rusak/Exp</div>
          <div class="stat-value">${API.formatRp(rep.kerugianBarang)}</div>
          <div class="stat-sub">${rep.daftarKerugian.length} kejadian barang terbuang</div>
        </div>
      </div>

      <div class="untung-grid">
        <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
          <div>
            <h2 class="section-title" style="margin-bottom:10px;">Ringkasan Sederhana Bulan Ini</h2>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:3px;">
                  <span>1. Uang Masuk dari Jualan</span><b>${API.formatRp(rep.uangMasuk)}</b>
                </div>
                <div class="dw-hbar-track"><div class="dw-hbar-fill" style="width:${pctMasuk}%;background:var(--primary);"></div></div>
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:3px;">
                  <span>2. Modal Barang yang Terjual</span><b>− ${API.formatRp(rep.modalBarang)}</b>
                </div>
                <div class="dw-hbar-track"><div class="dw-hbar-fill" style="width:${pctModal}%;background:var(--orange);"></div></div>
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:3px;">
                  <span>3. Pengeluaran Toko (Listrik, Sewa, Gaji, dll)</span><b>− ${API.formatRp(rep.biayaOperasional)}</b>
                </div>
                <div class="dw-hbar-track"><div class="dw-hbar-fill" style="width:${pctOp}%;background:#8B5CF6;"></div></div>
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:3px;">
                  <span>4. Kerugian Barang Kedaluwarsa / Rusak</span><b>− ${API.formatRp(rep.kerugianBarang)}</b>
                </div>
                <div class="dw-hbar-track"><div class="dw-hbar-fill" style="width:${Math.max(2, pctRugi)}%;background:var(--red);"></div></div>
              </div>
            </div>
          </div>
          <div class="pos-total-box">
            <span style="font-weight:700;">Sisa Keuntungan Bersih Toko</span>
            <strong style="color:${isUntung ? "var(--green-dark)" : "var(--red-dark)"};">${API.formatRp(rep.untungBersih)}</strong>
          </div>
        </div>

        <div class="card" style="display:flex;flex-direction:column;min-height:0;overflow:hidden;">
          <h2 class="section-title" style="margin-bottom:8px;">Catatan Pengeluaran &amp; Kerugian</h2>
          <div style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:7px;">
            ${
              rep.daftarPengeluaran.length || rep.daftarKerugian.length
                ? rep.daftarPengeluaran
                    .map(
                      (ex) => `
                  <div class="supplier-strip">
                    <div>
                      <b>${esc(ex.kategori)}</b>
                      <div class="muted-text" style="font-size:0.75rem;">${API.formatTanggalID(ex.tanggal)} ${ex.catatan ? "· " + esc(ex.catatan) : ""}</div>
                    </div>
                    <span class="badge oranye">− ${API.formatRp(ex.jumlah)}</span>
                  </div>
                `
                    )
                    .join("") +
                  rep.daftarKerugian
                    .map(
                      (wo) => `
                  <div class="supplier-strip">
                    <div>
                      <b>Rugi: ${esc(wo.namaBarang)} (${wo.qty})</b>
                      <div class="muted-text" style="font-size:0.75rem;">${API.formatTanggalID(wo.tanggal)} · ${esc(wo.alasan)}</div>
                    </div>
                    <span class="badge merah">− ${API.formatRp(wo.rugi)}</span>
                  </div>
                `
                    )
                    .join("")
                : `<div class="dw-empty">Belum ada pengeluaran toko dicatat pada bulan ini.</div>`
            }
          </div>
        </div>
      </div>
    `;

    document.getElementById("untungMonthSelect").addEventListener("change", (e) => {
      uiState.untungMonth = e.target.value;
      renderUntung(root);
    });

    document.getElementById("btnAddExpense").addEventListener("click", openAddExpenseModal);
  }

  function openAddExpenseModal() {
    const s = API.getState();
    openModal(
      "Catat Pengeluaran Toko",
      `
        <form id="formAddExp" class="stack-form">
          <div class="grid-2">
            <div class="field">
              <label for="expTgl">Tanggal</label>
              <input id="expTgl" type="date" value="${s.today}" max="${s.today}" required />
            </div>
            <div class="field">
              <label for="expKat">Untuk Keperluan Apa?</label>
              <input id="expKat" type="text" placeholder="Listrik, Sewa, Gaji, Plastik..." required />
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="expJml">Jumlah (Rp)</label>
              <input id="expJml" type="number" min="500" placeholder="250000" required />
            </div>
            <div class="field">
              <label for="expKet">Catatan (boleh kosong)</label>
              <input id="expKet" type="text" placeholder="Keterangan singkat" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn" id="expCancel">Batal</button>
            <button type="submit" class="btn btn-primary">Simpan Pengeluaran</button>
          </div>
        </form>
      `
    );
    document.getElementById("expCancel").onclick = closeModal;
    document.getElementById("formAddExp").onsubmit = (e) => {
      e.preventDefault();
      const tgl = document.getElementById("expTgl").value;
      const res = API.addExpense({
        tanggal: tgl,
        kategori: document.getElementById("expKat").value,
        jumlah: document.getElementById("expJml").value,
        catatan: document.getElementById("expKet").value
      });
      showToast(res.pesan, !res.ok);
      if (res.ok) {
        uiState.untungMonth = tgl.slice(0, 7);
        closeModal();
        renderApp();
      }
    };
  }

  // ------------------------------------------------------------------
  // 9. CARA PAKAI (Step-by-step + Ilustrasi Tampilan Aplikasi)
  // ------------------------------------------------------------------
  function renderPanduan(root) {
    const sections = Guides.GUIDE_SECTIONS;
    const activeSec = sections.find((s) => s.id === uiState.guideTab) || sections[0];

    root.innerHTML = `
      ${renderPageHeader(
        "Cara Pakai DemandWise",
        "Ikuti tahapan bergambar di bawah ini agar langsung paham cara menggunakannya.",
        "Panduan",
        `
          <div class="tabs-pill" title="Ukuran Huruf">
            <button type="button" class="tab-btn ${uiState.fontSize === "normal" ? "active" : ""}" data-font="normal">Huruf Biasa</button>
            <button type="button" class="tab-btn ${uiState.fontSize === "large" ? "active" : ""}" data-font="large">Besar</button>
            <button type="button" class="tab-btn ${uiState.fontSize === "xlarge" ? "active" : ""}" data-font="xlarge">Sangat Besar</button>
          </div>
        `
      )}

      <div class="toolbar-row">
        <div class="tabs-pill" style="flex-wrap:wrap;">
          ${sections
            .map(
              (sec) =>
                `<button type="button" class="tab-btn ${sec.id === activeSec.id ? "active" : ""}" data-guide-tab="${sec.id}">${esc(sec.label)}</button>`
            )
            .join("")}
        </div>
      </div>

      <div class="card" style="padding:10px 14px;flex-shrink:0;background:var(--sky);border-color:var(--sky-border);">
        <b style="color:var(--primary-700);">${esc(activeSec.label)}:</b> ${esc(activeSec.ringkas)}
      </div>

      <div class="guide-steps-grid">
        ${activeSec.steps
          .map(
            (st, idx) => `
          <div class="guide-step-card">
            <span class="step-pill">Langkah ${idx + 1}</span>
            <div style="font-weight:800;font-size:0.96rem;color:var(--ink);">${esc(st.judul)}</div>
            <div>${st.svg}</div>
            <p class="muted-text" style="color:#334155;line-height:1.4;">${esc(st.teks)}</p>
          </div>
        `
          )
          .join("")}
      </div>
    `;

    root.querySelectorAll("[data-guide-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.guideTab = btn.dataset.guideTab;
        renderPanduan(root);
      });
    });

    root.querySelectorAll("[data-font]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.fontSize = btn.dataset.font;
        document.documentElement.classList.remove("font-large", "font-xlarge");
        if (uiState.fontSize === "large") document.documentElement.classList.add("font-large");
        if (uiState.fontSize === "xlarge") document.documentElement.classList.add("font-xlarge");
        renderPanduan(root);
      });
    });
  }

  // ------------------------------------------------------------------
  // AKUN SAYA MODAL
  // ------------------------------------------------------------------
  function openAccountModal() {
    const s = API.getState();
    const u = s.user;
    openModal(
      "Akun & Profil Toko",
      `
        <form id="formProfile" class="stack-form">
          <div class="grid-2">
            <div class="field">
              <label for="pfNamaUsaha">Nama Toko</label>
              <input id="pfNamaUsaha" type="text" value="${esc(u.namaUsaha)}" required />
            </div>
            <div class="field">
              <label for="pfPemilik">Nama Pemilik</label>
              <input id="pfPemilik" type="text" value="${esc(u.namaPemilik)}" required />
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="pfJenis">Jenis Usaha</label>
              <input id="pfJenis" type="text" value="${esc(u.jenisUsaha)}" />
            </div>
            <div class="field">
              <label for="pfTelp">Nomor WhatsApp Toko</label>
              <input id="pfTelp" type="text" value="${esc(u.telepon)}" />
            </div>
          </div>
          <div class="field">
            <label for="pfAlamat">Alamat</label>
            <input id="pfAlamat" type="text" value="${esc(u.alamat)}" />
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;border-top:1px solid var(--line);padding-top:10px;">
            <div style="display:flex;gap:8px;">
              <button type="button" id="btnResetDemo" class="btn btn-sm">Kembalikan Data Contoh</button>
              <button type="button" id="btnLogout" class="btn btn-sm btn-danger-outline">Keluar</button>
            </div>
            <button type="submit" class="btn btn-primary">Simpan Data Toko</button>
          </div>
        </form>
      `,
      true
    );

    document.getElementById("formProfile").onsubmit = (e) => {
      e.preventDefault();
      const res = API.updateUserProfile({
        namaUsaha: document.getElementById("pfNamaUsaha").value,
        namaPemilik: document.getElementById("pfPemilik").value,
        jenisUsaha: document.getElementById("pfJenis").value,
        telepon: document.getElementById("pfTelp").value,
        alamat: document.getElementById("pfAlamat").value
      });
      showToast(res.pesan, !res.ok);
      if (res.ok) {
        closeModal();
        renderApp();
      }
    };

    document.getElementById("btnResetDemo").onclick = () => {
      const res = API.resetDemo();
      uiState.cart = {};
      showToast(res.pesan);
      closeModal();
      renderApp();
    };

    document.getElementById("btnLogout").onclick = () => {
      closeModal();
      const res = API.logoutSession();
      uiState.isLoggedIn = false;
      uiState.menu = "Beranda";
      setLoginPanelMode("masuk");
      clearAuthAlert();
      document.getElementById("loginPassword").value = "";
      renderApp();
      showToast(res.pesan);
    };
  }

  function showAuthAlert(message, isSuccess) {
    const el = document.getElementById("authAlert");
    if (!el) return;
    el.textContent = message;
    el.className = `auth-alert ${isSuccess ? "success" : "error"}`;
    el.hidden = false;
  }

  function clearAuthAlert() {
    const el = document.getElementById("authAlert");
    if (el) {
      el.hidden = true;
      el.textContent = "";
    }
  }

  function setLoginPanelMode(mode) {
    const tabsWrap = document.getElementById("loginTabs");
    const formLogin = document.getElementById("formLogin");
    const formReg = document.getElementById("formRegister");
    const forgotPanel = document.getElementById("forgotPanel");
    const titleEl = document.getElementById("loginPanelTitle");
    const subEl = document.getElementById("loginPanelSub");

    document.querySelectorAll("[data-login-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.loginTab === mode);
    });

    if (mode === "lupa") {
      tabsWrap.hidden = true;
      formLogin.hidden = true;
      formReg.hidden = true;
      forgotPanel.hidden = false;
      titleEl.textContent = "Lupa Kata Sandi";
      subEl.textContent = "Masukkan email akun Anda untuk membuat kata sandi baru (simulasi lokal).";
    } else if (mode === "daftar") {
      tabsWrap.hidden = false;
      formLogin.hidden = true;
      formReg.hidden = false;
      forgotPanel.hidden = true;
      titleEl.textContent = "Buat Akun Toko";
      subEl.textContent = "Daftarkan toko Anda untuk mulai mencatat stok dan penjualan.";
    } else {
      tabsWrap.hidden = false;
      formLogin.hidden = false;
      formReg.hidden = true;
      forgotPanel.hidden = true;
      titleEl.textContent = "Selamat datang";
      subEl.textContent = "Masuk untuk mengelola toko sembako Anda.";
    }
  }

  // ------------------------------------------------------------------
  // Render Utama & Event Global
  // ------------------------------------------------------------------
  function renderApp() {
    const loginView = document.getElementById("loginView");
    const appShell = document.getElementById("appShell");

    if (!uiState.isLoggedIn) {
      loginView.hidden = false;
      appShell.style.display = "none";
      return;
    }

    loginView.hidden = true;
    appShell.style.display = "flex";

    renderSidebar();

    const root = document.getElementById("viewRoot");
    const routes = {
      Beranda: renderBeranda,
      Jual: renderJual,
      Stok: renderStok,
      SaranBelanja: renderSaranBelanja,
      RencanaBelanja: renderRencanaBelanja,
      Pesanan: renderPesanan,
      Harga: renderHargaProduk,
      Untung: renderUntung,
      Panduan: renderPanduan
    };
    const renderFn = routes[uiState.menu] || renderBeranda;
    renderFn(root);

    root.querySelectorAll("[data-info-key]").forEach((btn) => {
      btn.addEventListener("click", () => openInfoModal(btn.dataset.infoKey));
    });
  }

  function init() {
    API.loadState();
    const activeSession = API.getActiveSession();
    uiState.isLoggedIn = Boolean(activeSession);

    document.getElementById("navPanduan").addEventListener("click", () => navigateTo("Panduan"));
    document.getElementById("btnOpenAccount").addEventListener("click", openAccountModal);
    document.getElementById("btnCloseModal").addEventListener("click", closeModal);
    document.getElementById("modalOverlay").addEventListener("click", (e) => {
      if (e.target.id === "modalOverlay") closeModal();
    });

    // Mobile drawer
    document.getElementById("btnMobileMenu").addEventListener("click", () => {
      document.getElementById("sidebar").classList.add("open");
      document.getElementById("sidebarBackdrop").hidden = false;
    });
    document.getElementById("sidebarBackdrop").addEventListener("click", closeMobileSidebar);
    document.getElementById("btnMobileInfo").addEventListener("click", () => openInfoModal(uiState.menu));

    // Toggle lihat/sembunyikan kata sandi
    document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = document.getElementById(btn.dataset.togglePw);
        if (!input) return;
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.textContent = show ? "Tutup" : "Lihat";
      });
    });

    // Login screen tab handlers
    document.querySelectorAll("[data-login-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        clearAuthAlert();
        setLoginPanelMode(btn.dataset.loginTab);
      });
    });

    document.getElementById("btnOpenForgot").addEventListener("click", () => {
      clearAuthAlert();
      setLoginPanelMode("lupa");
    });

    document.getElementById("btnBackToLogin").addEventListener("click", () => {
      clearAuthAlert();
      setLoginPanelMode("masuk");
    });

    document.getElementById("formLogin").addEventListener("submit", (e) => {
      e.preventDefault();
      clearAuthAlert();
      const identifier = document.getElementById("loginUsername").value;
      const password = document.getElementById("loginPassword").value;
      const remember = document.getElementById("loginRemember").checked;
      const res = API.loginAccount(identifier, password, remember);
      if (!res.ok) {
        showAuthAlert(res.pesan, false);
        return;
      }
      uiState.isLoggedIn = true;
      uiState.menu = "Beranda";
      renderApp();
      showToast(res.pesan);
    });

    document.getElementById("btnQuickLogin").addEventListener("click", () => {
      clearAuthAlert();
      const remember = document.getElementById("loginRemember").checked;
      const res = API.loginDemoAccount(remember);
      if (!res.ok) {
        showAuthAlert(res.pesan, false);
        return;
      }
      uiState.isLoggedIn = true;
      uiState.menu = "Beranda";
      renderApp();
      showToast(res.pesan);
    });

    document.getElementById("formRegister").addEventListener("submit", (e) => {
      e.preventDefault();
      clearAuthAlert();
      const res = API.registerAccount({
        namaUsaha: document.getElementById("regNamaUsaha").value,
        namaPemilik: document.getElementById("regNamaPemilik").value,
        email: document.getElementById("regEmail").value,
        username: document.getElementById("regUsername").value,
        password: document.getElementById("regPass").value,
        confirmPassword: document.getElementById("regPassConfirm").value
      });
      if (!res.ok) {
        showAuthAlert(res.pesan, false);
        return;
      }
      uiState.isLoggedIn = true;
      uiState.menu = "Beranda";
      renderApp();
      showToast(res.pesan);
    });

    document.getElementById("formForgotRequest").addEventListener("submit", (e) => {
      e.preventDefault();
      clearAuthAlert();
      const email = document.getElementById("resetEmail").value;
      const res = API.requestPasswordReset(email);
      showAuthAlert(res.pesan, res.ok);
    });

    document.getElementById("formForgotReset").addEventListener("submit", (e) => {
      e.preventDefault();
      clearAuthAlert();
      const email = document.getElementById("resetEmail").value;
      const kode = document.getElementById("resetCode").value;
      const newPass = document.getElementById("resetNewPass").value;
      const confPass = document.getElementById("resetConfirmPass").value;
      const res = API.resetPasswordWithCode(email, kode, newPass, confPass);
      if (!res.ok) {
        showAuthAlert(res.pesan, false);
        return;
      }
      document.getElementById("resetCode").value = "";
      document.getElementById("resetNewPass").value = "";
      document.getElementById("resetConfirmPass").value = "";
      setLoginPanelMode("masuk");
      document.getElementById("loginUsername").value = email.trim();
      document.getElementById("loginPassword").value = "";
      showAuthAlert(res.pesan, true);
    });

    setLoginPanelMode("masuk");
    renderApp();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
