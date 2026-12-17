/**
 * charts.js
 * Grafik modern & interaktif bebas dependensi CDN (SVG + Tooltip interaktif).
 * Mendukung filter satu tanggal tertentu (Uang Masuk, Untung Jualan, dan Barang Terlaris).
 */

(function (global) {
  "use strict";

  const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const BULAN_PANJANG = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

  function parseLocalDate(iso) {
    if (!iso || typeof iso !== "string") return null;
    const parts = iso.split("-").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function tglPendek(iso) {
    const d = parseLocalDate(iso);
    if (!d) return iso || "-";
    return `${d.getDate()} ${BULAN_PENDEK[d.getMonth()]}`;
  }

  function tglIndo(iso) {
    const d = parseLocalDate(iso);
    if (!d) return iso || "-";
    return `${d.getDate()} ${BULAN_PANJANG[d.getMonth()]} ${d.getFullYear()}`;
  }

  function tglLengkap(iso) {
    const d = parseLocalDate(iso);
    if (!d) return iso || "-";
    return `${NAMA_HARI[d.getDay()]}, ${d.getDate()} ${BULAN_PANJANG[d.getMonth()]} ${d.getFullYear()}`;
  }

  function hasTransactionData(record) {
    if (!record) return false;
    return (
      Number(record.penjualan || 0) > 0 ||
      Number(record.untungJualan || 0) > 0 ||
      Number(record.jumlahTransaksi || 0) > 0
    );
  }

  function renderEmptyRange(containerEl, labelMetric, startDate, endDate, message) {
    const rangeLabel = startDate === endDate ? tglIndo(startDate) : `${tglPendek(startDate)} – ${tglIndo(endDate)}`;
    containerEl.innerHTML = `
      <div class="dw-trend-head">
        <div class="dw-trend-title">${labelMetric} <span class="trend-flat">${rangeLabel}</span></div>
        <div class="dw-trend-sub">${tglLengkap(startDate)}${startDate !== endDate ? ` s.d. ${tglLengkap(endDate)}` : ""}</div>
      </div>
      <div class="dw-day-empty" role="status">
        <div class="dw-day-empty-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8">
            <rect x="3" y="4" width="18" height="18" rx="3"/>
            <path d="M16 2v4M8 2v4M3 10h18"/>
            <path d="M9.5 15.5l5 0" stroke-linecap="round"/>
          </svg>
        </div>
        <div class="dw-day-empty-title">${message || "Tidak ada transaksi pada rentang tanggal ini."}</div>
        <div class="dw-day-empty-sub">Pilih rentang tanggal lain pada kalender lalu tekan <b>Terapkan</b>.</div>
      </div>
    `;
  }

  function renderDashboardChart(containerEl, options) {
    const { dailySales, metric, startDate, endDate, formatRp, formatRpShort } = options;
    if (!containerEl) return;

    const list = Array.isArray(dailySales) ? dailySales : [];
    const rangeSlice = list
      .filter((d) => d.tanggal >= startDate && d.tanggal <= endDate && hasTransactionData(d))
      .sort((a, b) => (a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0));

    if (metric === "terlaris") {
      renderTopProductsForRange(containerEl, rangeSlice, startDate, endDate, formatRp);
      return;
    }

    const labelMetric = metric === "untung" ? "Untung jualan" : "Uang masuk";
    if (!rangeSlice.length) {
      renderEmptyRange(containerEl, labelMetric, startDate, endDate, "Tidak ada transaksi pada rentang tanggal ini.");
      return;
    }

    const field = metric === "untung" ? "untungJualan" : "penjualan";
    const totalVal = rangeSlice.reduce((s, r) => s + Number(r[field] || 0), 0);
    const totalSales = rangeSlice.reduce((s, r) => s + Number(r.penjualan || 0), 0);
    const totalProfit = rangeSlice.reduce((s, r) => s + Number(r.untungJualan || 0), 0);
    const totalTx = rangeSlice.reduce((s, r) => s + Number(r.jumlahTransaksi || 0), 0);
    const avgWindow = Math.round(totalVal / rangeSlice.length);

    const firstVal = Number(rangeSlice[0][field] || 0);
    const lastVal = Number(rangeSlice[rangeSlice.length - 1][field] || 0);
    let arah = "sama";
    let pct = 0;
    if (rangeSlice.length >= 2 && firstVal > 0) {
      pct = Math.round(((lastVal - firstVal) / firstVal) * 100);
      arah = pct > 0 ? "naik" : pct < 0 ? "turun" : "sama";
    } else {
      arah = "baru";
    }

    const colorMap = {
      naik: "#2F9E6E",
      turun: "#D9534F",
      sama: "#3B71B9",
      baru: metric === "untung" ? "#2F9E6E" : "#3B71B9"
    };
    const lineColor = colorMap[arah];

    let badgeHtml = `<span class="trend-flat" style="color:${lineColor};">${formatRpShort(totalVal)}</span>`;
    if (arah === "naik") {
      badgeHtml = `<span class="trend-up">${formatRpShort(totalVal)} &#9650; ${Math.abs(pct)}%</span>`;
    } else if (arah === "turun") {
      badgeHtml = `<span class="trend-down">${formatRpShort(totalVal)} &#9660; ${Math.abs(pct)}%</span>`;
    } else if (arah === "sama" && rangeSlice.length >= 2) {
      badgeHtml = `<span class="trend-flat">${formatRpShort(totalVal)} &#9644; STABIL</span>`;
    }

    const rangeText = startDate === endDate ? tglIndo(startDate) : `${tglPendek(startDate)} – ${tglIndo(endDate)}`;
    const subText =
      metric === "untung"
        ? `Total untung <b>${formatRp(totalProfit)}</b> dari uang masuk <b>${formatRp(totalSales)}</b> (${totalTx} transaksi) pada ${rangeText}.`
        : `Total <b>${formatRp(totalSales)}</b> dari <b>${totalTx} transaksi</b> (${rangeSlice.length} hari). Rata-rata: <b>${formatRpShort(avgWindow)}/hari</b>.`;

    const gradId = `dwGradRange_${metric}`;

    containerEl.innerHTML = `
      <div class="dw-trend-head">
        <div class="dw-trend-title">${labelMetric} ${badgeHtml}</div>
        <div class="dw-trend-sub">${subText}</div>
      </div>
      <div class="dw-chart-stage" id="dwChartStage"></div>
      <div class="dw-chart-foot">
        <span id="dwChartHoverSummary">Arahkan kursor ke grafik untuk melihat rincian per hari.</span>
        <span class="dw-chart-period-note">${rangeText}</span>
      </div>
    `;

    const stage = containerEl.querySelector("#dwChartStage");
    const rectStage = stage.getBoundingClientRect();
    const W = Math.max(360, Math.round(rectStage.width || 620));
    const H = Math.max(185, Math.round(rectStage.height || 235));
    const padL = 66;
    const padR = 24;
    const padT = 22;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const vals = rangeSlice.map((d) => Number(d[field] || 0));
    const minVal = Math.min(0, ...vals);
    const maxVal = Math.max(1000, ...vals) * 1.18;
    const range = maxVal - minVal || 1;
    const baseY = padT + plotH;

    function buildSmoothPath(pts) {
      if (!pts.length) return "";
      if (pts.length === 1) return `M ${padL.toFixed(1)} ${pts[0].y.toFixed(1)} L ${(W - padR).toFixed(1)} ${pts[0].y.toFixed(1)}`;
      let path = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const midX = (p0.x + p1.x) / 2;
        path += ` C ${midX.toFixed(1)} ${p0.y.toFixed(1)}, ${midX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
      }
      return path;
    }

    const coords = rangeSlice.map((d, i) => {
      const x = padL + (rangeSlice.length === 1 ? plotW / 2 : (i / (rangeSlice.length - 1)) * plotW);
      const y = baseY - ((Number(d[field] || 0) - minVal) / range) * plotH;
      return { x, y, d };
    });

    const linePath = buildSmoothPath(coords);
    const areaPath =
      coords.length === 1
        ? `${linePath} L ${(W - padR).toFixed(1)} ${baseY.toFixed(1)} L ${padL.toFixed(1)} ${baseY.toFixed(1)} Z`
        : `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`;

    const yTicks = [0, 0.5, 1].map((r) => ({
      val: minVal + range * r,
      y: baseY - r * plotH
    }));

    const xTickCount = Math.min(6, coords.length);
    const xTicks = [];
    for (let i = 0; i < xTickCount; i++) {
      const idx = Math.round((i / Math.max(1, xTickCount - 1)) * (coords.length - 1));
      xTicks.push(coords[idx]);
    }

    const lastPt = coords[coords.length - 1];
    const avgY = baseY - ((avgWindow - minVal) / range) * plotH;

    stage.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="dw-svg-chart" preserveAspectRatio="xMidYMid meet" aria-label="Grafik ${labelMetric} ${rangeText}">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${lineColor}" stop-opacity="0.25"/>
            <stop offset="100%" stop-color="${lineColor}" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        ${yTicks
          .map(
            (t) => `
          <line x1="${padL}" y1="${t.y.toFixed(1)}" x2="${W - padR}" y2="${t.y.toFixed(1)}" stroke="#E6EEF6" stroke-width="1" stroke-dasharray="${t.val === 0 ? "0" : "4 4"}"/>
          <text x="${padL - 8}" y="${(t.y + 4).toFixed(1)}" text-anchor="end" fill="#64748B" font-size="11.5" font-weight="500">${formatRpShort(t.val)}</text>
        `
          )
          .join("")}
        ${
          rangeSlice.length >= 2
            ? `<line x1="${padL}" y1="${avgY.toFixed(1)}" x2="${W - padR}" y2="${avgY.toFixed(1)}" stroke="#4F83CC" stroke-width="1.1" stroke-dasharray="5 4" opacity="0.65"/>
               <text x="${padL + 4}" y="${(avgY - 5).toFixed(1)}" text-anchor="start" fill="#335F9E" font-size="10.5" font-weight="700">Rata-rata ${formatRpShort(avgWindow)}</text>`
            : ""
        }
        ${xTicks
          .map(
            (pt) => `<text x="${pt.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#64748B" font-size="11.5" font-weight="500">${tglPendek(pt.d.tanggal)}</text>`
          )
          .join("")}
        <path d="${areaPath}" fill="url(#${gradId})"/>
        <path d="${linePath}" fill="none" stroke="${lineColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <line id="dwCrosshair" x1="${lastPt.x.toFixed(1)}" y1="${padT}" x2="${lastPt.x.toFixed(1)}" y2="${baseY.toFixed(1)}" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="3 3" style="opacity:0"/>
        <circle id="dwFocusDot" cx="${lastPt.x.toFixed(1)}" cy="${lastPt.y.toFixed(1)}" r="5.5" fill="${lineColor}" stroke="#FFFFFF" stroke-width="2.5"/>
        <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="transparent" id="dwChartHitArea" style="cursor:crosshair"/>
      </svg>
      <div class="dw-chart-tooltip" id="dwChartTooltip" hidden></div>
    `;

    const hitArea = containerEl.querySelector("#dwChartHitArea");
    const crosshair = containerEl.querySelector("#dwCrosshair");
    const focusDot = containerEl.querySelector("#dwFocusDot");
    const tooltip = containerEl.querySelector("#dwChartTooltip");
    const hoverSummary = containerEl.querySelector("#dwChartHoverSummary");

    function updateFocus(clientX) {
      const rect = stage.getBoundingClientRect();
      const svgX = ((clientX - rect.left) / rect.width) * W;
      let nearest = coords[0];
      let minDist = Infinity;
      for (const c of coords) {
        const dist = Math.abs(c.x - svgX);
        if (dist < minDist) {
          minDist = dist;
          nearest = c;
        }
      }
      crosshair.setAttribute("x1", nearest.x.toFixed(1));
      crosshair.setAttribute("x2", nearest.x.toFixed(1));
      crosshair.style.opacity = "1";
      focusDot.setAttribute("cx", nearest.x.toFixed(1));
      focusDot.setAttribute("cy", nearest.y.toFixed(1));

      const d = nearest.d;
      tooltip.hidden = false;
      tooltip.innerHTML = `
        <div class="tt-date">${tglLengkap(d.tanggal)}</div>
        <div class="tt-row"><span>Uang masuk</span><b>${formatRp(d.penjualan)}</b></div>
        <div class="tt-row"><span>Untung jualan</span><b>${formatRp(d.untungJualan)}</b></div>
        <div class="tt-row"><span>Pembeli</span><b>${d.jumlahTransaksi} transaksi</b></div>
      `;

      const leftPct = (nearest.x / W) * 100;
      const topPct = (nearest.y / H) * 100;
      tooltip.style.left = leftPct > 65 ? `${leftPct - 2}%` : `${leftPct + 2}%`;
      tooltip.style.transform = leftPct > 65 ? "translate(-100%, -50%)" : "translate(0, -50%)";
      tooltip.style.top = `${Math.min(72, Math.max(26, topPct))}%`;

      hoverSummary.innerHTML = `<b>${tglLengkap(d.tanggal)}</b> · ${labelMetric}: <b>${formatRp(d[field])}</b> (${d.jumlahTransaksi} transaksi)`;
    }

    hitArea.addEventListener("mousemove", (e) => updateFocus(e.clientX));
    hitArea.addEventListener("touchstart", (e) => {
      if (e.touches[0]) updateFocus(e.touches[0].clientX);
    }, { passive: true });
    hitArea.addEventListener("touchmove", (e) => {
      if (e.touches[0]) updateFocus(e.touches[0].clientX);
    }, { passive: true });
    stage.addEventListener("mouseleave", () => {
      crosshair.style.opacity = "0";
      focusDot.setAttribute("cx", lastPt.x.toFixed(1));
      focusDot.setAttribute("cy", lastPt.y.toFixed(1));
      tooltip.hidden = true;
      hoverSummary.textContent = "Arahkan kursor ke grafik untuk melihat rincian per hari.";
    });
  }

  function renderTopProductsForRange(containerEl, rangeSlice, startDate, endDate, formatRp) {
    if (!rangeSlice.length) {
      renderEmptyRange(containerEl, "Barang Terlaris", startDate, endDate, "Tidak ada transaksi pada rentang tanggal ini.");
      return;
    }

    const totalSales = rangeSlice.reduce((s, r) => s + Number(r.penjualan || 0), 0);
    const totalProfit = rangeSlice.reduce((s, r) => s + Number(r.untungJualan || 0), 0);
    const totalTx = rangeSlice.reduce((s, r) => s + Number(r.jumlahTransaksi || 0), 0);
    const rangeText = startDate === endDate ? tglIndo(startDate) : `${tglPendek(startDate)} – ${tglIndo(endDate)}`;

    containerEl.innerHTML = `
      <div class="dw-trend-head">
        <div class="dw-trend-title">Barang Terlaris <span class="trend-flat">${rangeText}</span></div>
        <div class="dw-trend-sub">Ringkasan transaksi aktual pada <b>${rangeText}</b>.</div>
      </div>
      <div class="dw-day-empty dw-day-info" role="status">
        <div class="dw-day-empty-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M4 20h16M7 16v-5M12 16V7M17 16v-3" stroke-linecap="round"/>
          </svg>
        </div>
        <div class="dw-day-empty-title">Rincian barang terlaris per rentang tanggal belum tersedia.</div>
        <div class="dw-day-empty-sub">Pada rentang ini tercatat <b>${totalTx} transaksi</b> dengan uang masuk <b>${formatRp(totalSales)}</b> dan untung jualan <b>${formatRp(totalProfit)}</b>.</div>
      </div>
    `;
  }

  global.DemandWiseCharts = {
    renderDashboardChart
  };
})(window);
