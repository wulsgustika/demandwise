/**
 * charts.js
 * Grafik modern & interaktif bebas dependensi CDN (SVG + Tooltip interaktif).
 * Mendukung hover kursor, ganti periode (7 Hari / 30 Hari / 3 Bulan),
 * serta pindah antar-data (Uang Masuk, Untung Jualan, dan Barang Terlaris).
 */

(function (global) {
  "use strict";

  const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

  function tglPendek(iso) {
    const d = new Date(iso + "T00:00:00");
    return `${d.getDate()} ${BULAN_PENDEK[d.getMonth()]}`;
  }

  function tglLengkap(iso) {
    const d = new Date(iso + "T00:00:00");
    return `${NAMA_HARI[d.getDay()]}, ${d.getDate()} ${BULAN_PENDEK[d.getMonth()]}`;
  }

  function renderDashboardChart(containerEl, options) {
    const { dailySales, products, metric, periodDays, formatRp, formatRpShort } = options;
    if (!containerEl) return;

    if (metric === "terlaris") {
      renderTopProductsChart(containerEl, products, formatRp, formatRpShort);
      return;
    }

    const field = metric === "untung" ? "untungJualan" : "penjualan";
    const labelMetric = metric === "untung" ? "Untung jualan" : "Uang masuk";

    // Ambil data berakhir kemarin agar hari ini yang belum selesai tidak membuat grafik terlihat turun
    const pastDays = dailySales.slice(0, -1);
    const currentSlice = pastDays.slice(-periodDays);
    const prevSlice = pastDays.slice(-periodDays * 2, -periodDays);

    if (currentSlice.length < 2) {
      containerEl.innerHTML = `<div class="dw-empty">Belum cukup data penjualan untuk menampilkan grafik.</div>`;
      return;
    }

    const totalNow = currentSlice.reduce((s, r) => s + r[field], 0);
    const totalPrev = prevSlice.reduce((s, r) => s + r[field], 0);
    const avgNow = Math.round(totalNow / currentSlice.length);

    let pct = 0;
    let arah = "sama";
    if (totalPrev > 0) {
      pct = Math.round(((totalNow - totalPrev) / totalPrev) * 100);
      arah = pct > 0 ? "naik" : pct < 0 ? "turun" : "sama";
    } else {
      arah = "baru";
    }

    const colorMap = {
      naik: { stroke: "#2F9E6E", fillTop: "rgba(47, 158, 110, 0.24)", fillBot: "rgba(47, 158, 110, 0.01)", badge: "hijau" },
      turun: { stroke: "#D9534F", fillTop: "rgba(217, 83, 79, 0.22)", fillBot: "rgba(217, 83, 79, 0.01)", badge: "merah" },
      sama: { stroke: "#4F83CC", fillTop: "rgba(79, 131, 204, 0.22)", fillBot: "rgba(79, 131, 204, 0.01)", badge: "biru" },
      baru: { stroke: "#4F83CC", fillTop: "rgba(79, 131, 204, 0.22)", fillBot: "rgba(79, 131, 204, 0.01)", badge: "biru" }
    };
    const theme = colorMap[arah];

    let headlineHtml = "";
    if (arah === "naik") {
      headlineHtml = `${labelMetric} <span class="trend-up">&#9650; NAIK ${Math.abs(pct)}%</span>`;
    } else if (arah === "turun") {
      headlineHtml = `${labelMetric} <span class="trend-down">&#9660; TURUN ${Math.abs(pct)}%</span>`;
    } else if (arah === "sama") {
      headlineHtml = `${labelMetric} <span class="trend-flat">&#9644; STABIL</span>`;
    } else {
      headlineHtml = `${labelMetric} <span class="trend-flat">${formatRpShort(totalNow)}</span>`;
    }

    const subText =
      prevSlice.length >= Math.min(3, periodDays)
        ? `Total <b>${formatRpShort(totalNow)}</b> dalam ${currentSlice.length} hari terakhir (sebelumnya ${formatRpShort(totalPrev)}). Rata-rata <b>${formatRpShort(avgNow)}/hari</b>.`
        : `Total <b>${formatRpShort(totalNow)}</b> dalam ${currentSlice.length} hari terakhir. Rata-rata <b>${formatRpShort(avgNow)}/hari</b>.`;

    // Untuk periode 90 hari, kelompokkan per 3 hari agar titik lebih bersih dan tidak terlalu ramai
    let pointsData = currentSlice;
    if (periodDays >= 60) {
      const grouped = [];
      for (let i = 0; i < currentSlice.length; i += 3) {
        const chunk = currentSlice.slice(i, i + 3);
        const last = chunk[chunk.length - 1];
        grouped.push({
          tanggal: last.tanggal,
          labelRange: `${tglPendek(chunk[0].tanggal)} – ${tglPendek(last.tanggal)}`,
          penjualan: Math.round(chunk.reduce((s, x) => s + x.penjualan, 0) / chunk.length),
          untungJualan: Math.round(chunk.reduce((s, x) => s + x.untungJualan, 0) / chunk.length),
          jumlahTransaksi: Math.round(chunk.reduce((s, x) => s + x.jumlahTransaksi, 0) / chunk.length),
          isAvg: true
        });
      }
      pointsData = grouped;
    }

    const gradId = `dwGrad_${metric}_${periodDays}`;

    // Render shell terlebih dahulu untuk mengukur dimensi aktual wadah agar SVG tidak tertarik/gepeng
    containerEl.innerHTML = `
      <div class="dw-trend-head">
        <div class="dw-trend-title">${headlineHtml}</div>
        <div class="dw-trend-sub">${subText}</div>
      </div>
      <div class="dw-chart-stage" id="dwChartStage"></div>
      <div class="dw-chart-foot">
        <span id="dwChartHoverSummary">Arahkan kursor ke grafik untuk melihat rincian per hari.</span>
        <span class="dw-chart-period-note">${tglPendek(currentSlice[0].tanggal)} – ${tglPendek(currentSlice[currentSlice.length - 1].tanggal)}</span>
      </div>
    `;

    const stage = containerEl.querySelector("#dwChartStage");
    const rectStage = stage.getBoundingClientRect();
    const W = Math.max(380, Math.round(rectStage.width || 660));
    const H = Math.max(185, Math.round(rectStage.height || 235));
    const padL = 62;
    const padR = 18;
    const padT = 16;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const vals = pointsData.map((d) => d[field]);
    const minVal = Math.min(0, ...vals);
    const maxVal = Math.max(1000, ...vals) * 1.12;
    const range = maxVal - minVal || 1;

    function buildSmoothPath(pts) {
      if (!pts.length) return "";
      if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
      let path = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const midX = (p0.x + p1.x) / 2;
        path += ` C ${midX.toFixed(1)} ${p0.y.toFixed(1)}, ${midX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
      }
      return path;
    }

    const coords = pointsData.map((d, i) => {
      const x = padL + (pointsData.length === 1 ? plotW / 2 : (i / (pointsData.length - 1)) * plotW);
      const y = padT + plotH - ((d[field] - minVal) / range) * plotH;
      return { x, y, d };
    });

    const linePath = buildSmoothPath(coords);
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

    const yTicks = [0, 0.5, 1].map((r) => {
      const val = minVal + range * r;
      const y = padT + plotH - r * plotH;
      return { val, y };
    });

    const xTickCount = Math.min(5, coords.length);
    const xTicks = [];
    for (let i = 0; i < xTickCount; i++) {
      const idx = Math.round((i / Math.max(1, xTickCount - 1)) * (coords.length - 1));
      xTicks.push(coords[idx]);
    }

    const lastPt = coords[coords.length - 1];
    const avgY = padT + plotH - ((avgNow - minVal) / range) * plotH;

    stage.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="dw-svg-chart" preserveAspectRatio="xMidYMid meet" aria-label="Grafik ${labelMetric}">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${theme.stroke}" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="${theme.stroke}" stop-opacity="0.01"/>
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
        <line x1="${padL}" y1="${avgY.toFixed(1)}" x2="${W - padR}" y2="${avgY.toFixed(1)}" stroke="#4F83CC" stroke-width="1.1" stroke-dasharray="5 4" opacity="0.65"/>
        <text x="${W - padR - 2}" y="${(avgY - 5).toFixed(1)}" text-anchor="end" fill="#335F9E" font-size="10.5" font-weight="700">Rata-rata ${formatRpShort(avgNow)}</text>
        ${xTicks
          .map(
            (pt) => `
          <text x="${pt.x.toFixed(1)}" y="${H - 7}" text-anchor="middle" fill="#64748B" font-size="11.5" font-weight="500">${tglPendek(pt.d.tanggal)}</text>
        `
          )
          .join("")}
        <path d="${areaPath}" fill="url(#${gradId})"/>
        <path d="${linePath}" fill="none" stroke="${theme.stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <line id="dwCrosshair" x1="${lastPt.x}" y1="${padT}" x2="${lastPt.x}" y2="${padT + plotH}" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="3 3" style="opacity:0"/>
        <circle id="dwFocusDot" cx="${lastPt.x}" cy="${lastPt.y}" r="5.5" fill="${theme.stroke}" stroke="#FFFFFF" stroke-width="2.5"/>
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
      const dateTitle = d.isAvg ? `Rata-rata ${d.labelRange}` : tglLengkap(d.tanggal);
      tooltip.hidden = false;
      tooltip.innerHTML = `
        <div class="tt-date">${dateTitle}</div>
        <div class="tt-row"><span>Uang masuk</span><b>${formatRp(d.penjualan)}</b></div>
        <div class="tt-row"><span>Untung jualan</span><b>${formatRp(d.untungJualan)}</b></div>
        <div class="tt-row"><span>Pembeli</span><b>${d.jumlahTransaksi} transaksi</b></div>
      `;

      const leftPct = (nearest.x / W) * 100;
      const topPct = (nearest.y / H) * 100;
      tooltip.style.left = leftPct > 65 ? `${leftPct - 2}%` : `${leftPct + 2}%`;
      tooltip.style.transform = leftPct > 65 ? "translate(-100%, -50%)" : "translate(0, -50%)";
      tooltip.style.top = `${Math.min(72, Math.max(28, topPct))}%`;

      hoverSummary.innerHTML = `<b>${dateTitle}</b> · ${labelMetric}: <b>${formatRp(d[field])}</b> (${d.jumlahTransaksi} transaksi)`;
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

  function renderTopProductsChart(containerEl, products, formatRp, formatRpShort) {
    const top = [...products]
      .sort((a, b) => b.terjual30Hari - a.terjual30Hari)
      .slice(0, 6);
    const maxQty = Math.max(1, ...top.map((p) => p.terjual30Hari));
    const totalUnit = top.reduce((s, p) => s + p.terjual30Hari, 0);

    containerEl.innerHTML = `
      <div class="dw-trend-head">
        <div class="dw-trend-title">Barang Paling Laris <span class="trend-flat">30 Hari Terakhir</span></div>
        <div class="dw-trend-sub">6 barang teratas menyumbang <b>${totalUnit.toLocaleString("id-ID")} unit</b> terjual. Arahkan kursor pada batang untuk detail.</div>
      </div>
      <div class="dw-hbar-list">
        ${top
          .map((p, idx) => {
            const pct = Math.max(10, Math.round((p.terjual30Hari / maxQty) * 100));
            const omzet = p.terjual30Hari * p.hargaJual;
            const untung = p.terjual30Hari * (p.hargaJual - p.hargaBeli);
            return `
              <div class="dw-hbar-item" data-idx="${idx}">
                <div class="dw-hbar-meta">
                  <span class="dw-hbar-name">${idx + 1}. ${p.nama}</span>
                  <span class="dw-hbar-val">${p.terjual30Hari} ${p.satuan} · <b>${formatRpShort(omzet)}</b></span>
                </div>
                <div class="dw-hbar-track">
                  <div class="dw-hbar-fill" style="width:${pct}%"></div>
                </div>
                <div class="dw-hbar-detail">Uang masuk: <b>${formatRp(omzet)}</b> · Untung kotor: <b>${formatRp(untung)}</b> · Sisa stok: <b>${p.stok} ${p.satuan}</b></div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  global.DemandWiseCharts = {
    renderDashboardChart
  };
})(window);
