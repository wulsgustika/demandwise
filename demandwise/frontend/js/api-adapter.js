/**
 * api-adapter.js
 * Lapisan pemisah Frontend & Backend (Frontend Service Adapter).
 *
 * Saat ini memakai data dummy lokal + localStorage agar aplikasi HTML bisa dijalankan
 * dan diuji secara mandiri tanpa server backend.
 * Saat integrasi dengan backend tim (`backend/api.py` / REST API), cukup ubah isi fungsi
 * di file ini menjadi panggilan `fetch(...)` tanpa mengubah kode UI di `app.js`.
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "demandwise_umkm_html_v4_3";
  const SESSION_KEY = "demandwise_sesi_v1";
  const API_BASE =
    typeof window !== "undefined" && window.location && window.location.protocol.startsWith("http")
      ? `${window.location.origin}/api`
      : "http://localhost:8000/api";
  let state = null;
  let pendingReset = null;

  function postApi(endpoint, payload) {
    if (typeof fetch !== "function") return;
    fetch(`${API_BASE}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload || {})
    }).catch(() => {
      // Abaikan jika dijalankan offline tanpa server.py
    });
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.orders)) {
          // Kompatibilitas data tersimpan versi sebelumnya yang belum punya daftar accounts
          if (!Array.isArray(parsed.accounts) || !parsed.accounts.length) {
            parsed.accounts = global.DemandWiseDummy.createInitialState().accounts;
          }
          state = parsed;
          return state;
        }
      }
    } catch (e) {
      // Abaikan error storage bila mode privat
    }
    state = global.DemandWiseDummy.createInitialState();
    saveState();
    return state;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Abaikan bila quota storage penuh
    }
  }

  function resetDemo() {
    state = global.DemandWiseDummy.createInitialState();
    saveState();
    return { ok: true, pesan: "Data contoh berhasil dikembalikan ke kondisi awal." };
  }

  function ensureState() {
    if (!state) loadState();
    return state;
  }

  function daysBetween(dateA, dateB) {
    const a = new Date(dateA + "T00:00:00");
    const b = new Date(dateB + "T00:00:00");
    return Math.round((b - a) / 86400000);
  }

  function addDays(dateStr, days) {
    const d = new Date(dateStr + "T00:00:00");
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function round500(val) {
    return Math.max(500, Math.round(val / 500) * 500);
  }

  // ------------------------------------------------------------------
  // Pembagian Kondisi Stok menjadi 3 Kategori Jelas (Revisi 6)
  // ------------------------------------------------------------------
  function getStockCategory(product) {
    const s = ensureState();
    const sisaHariExp = daysBetween(s.today, product.expTerdekat);
    if (sisaHariExp <= 30) {
      return "mendekati_kedaluwarsa";
    }
    if (product.stok <= product.stokMin) {
      return "hampir_habis";
    }
    return "aman";
  }

  function getStockItems() {
    const s = ensureState();
    return s.products.map((p) => {
      const sup = s.suppliers.find((x) => x.id === p.supId);
      const sisaHariExp = daysBetween(s.today, p.expTerdekat);
      const kategoriStok = getStockCategory(p);
      const perkiraanHabisHari = p.lakuHarian > 0 ? Math.max(0, Math.round(p.stok / p.lakuHarian)) : 99;
      return {
        ...p,
        namaSupplier: sup ? sup.namaToko : "-",
        sisaHariExp,
        kategoriStok,
        perkiraanHabisHari
      };
    });
  }

  function getStockSummary() {
    const items = getStockItems();
    return {
      semua: items.length,
      aman: items.filter((i) => i.kategoriStok === "aman").length,
      hampirHabis: items.filter((i) => i.kategoriStok === "hampir_habis").length,
      mendekatiKedaluwarsa: items.filter((i) => i.kategoriStok === "mendekati_kedaluwarsa").length
    };
  }

  function addProduct(payload) {
    const s = ensureState();
    const newId = s.products.reduce((m, p) => Math.max(m, p.id), 0) + 1;
    const hargaBeli = Number(payload.hargaBeli) || 0;
    const hargaJual = Number(payload.hargaJual) || 0;
    const hargaRek = round500(Math.max(hargaJual, hargaBeli * 1.18));
    const supId = Number(payload.supId) || (s.suppliers[0] ? s.suppliers[0].id : 1);

    const product = {
      id: newId,
      kode: `PRD-${String(newId).padStart(3, "0")}`,
      nama: String(payload.nama || "").trim(),
      kategori: String(payload.kategori || "Umum").trim(),
      satuan: String(payload.satuan || "pcs").trim(),
      supId,
      hargaBeli,
      hargaJual,
      hargaPesaing: round500(hargaJual * 1.03),
      hargaRekomendasi: hargaRek,
      stok: Math.max(0, parseInt(payload.stok, 10) || 0),
      stokMin: Math.max(1, parseInt(payload.stokMin, 10) || 8),
      expTerdekat: payload.expTerdekat || addDays(s.today, 180),
      terjual30Hari: 0,
      lakuHarian: 1.0,
      alasanHarga: "Barang baru ditambahkan. Harga saran dihitung dari modal ditambah keuntungan wajar sekitar 18%."
    };
    s.products.unshift(product);
    saveState();
    return { ok: true, pesan: `${product.nama} berhasil ditambahkan ke stok.`, data: product };
  }

  function updateProduct(productId, payload) {
    const s = ensureState();
    const id = Number(productId);
    const prod = s.products.find((p) => p.id === id);
    if (!prod) return { ok: false, pesan: "Barang tidak ditemukan." };

    const nama = String(payload.nama || "").trim();
    if (!nama) return { ok: false, pesan: "Nama barang tidak boleh kosong." };

    prod.nama = nama;
    prod.kategori = String(payload.kategori || prod.kategori || "Umum").trim();
    prod.satuan = String(payload.satuan || prod.satuan || "pcs").trim();
    prod.supId = Number(payload.supId) || prod.supId;
    prod.stok = Math.max(0, Number(payload.stok) || 0);
    prod.stokMin = Math.max(0, Number(payload.stokMin) || 0);
    prod.hargaBeli = Math.max(0, Number(payload.hargaBeli) || 0);
    prod.hargaJual = Math.max(0, Number(payload.hargaJual) || 0);
    if (payload.expTerdekat) prod.expTerdekat = String(payload.expTerdekat);

    saveState();
    return { ok: true, pesan: `Data ${prod.nama} berhasil diperbarui.`, data: prod };
  }

  function deleteProduct(productId) {
    const s = ensureState();
    const id = Number(productId);
    const idx = s.products.findIndex((p) => p.id === id);
    if (idx === -1) return { ok: false, pesan: "Barang tidak ditemukan." };

    const [removed] = s.products.splice(idx, 1);
    s.shoppingSuggestions = (s.shoppingSuggestions || []).filter((sg) => sg.productId !== id);
    s.shoppingPlan = (s.shoppingPlan || []).filter((pl) => pl.productId !== id);
    saveState();
    return { ok: true, pesan: `${removed.nama} berhasil dihapus dari daftar stok.` };
  }

  // ------------------------------------------------------------------
  // Penjualan Harian (Catat Penjualan) - Maps ke backend/api.py: simpan_penjualan
  // ------------------------------------------------------------------
  function recordSale(items, metodeBayar, uangDiterima) {
    const s = ensureState();
    if (!items || !items.length) {
      return { ok: false, pesan: "Pilih minimal satu barang untuk dijual." };
    }
    let totalJual = 0;
    let totalModal = 0;
    const ringkasan = [];

    for (const item of items) {
      const prod = s.products.find((p) => p.id === item.productId);
      if (!prod) continue;
      if (item.qty > prod.stok) {
        return { ok: false, pesan: `Stok ${prod.nama} tinggal ${prod.stok} ${prod.satuan}. Kurangi jumlahnya.` };
      }
      totalJual += prod.hargaJual * item.qty;
      totalModal += prod.hargaBeli * item.qty;
      ringkasan.push(`${prod.nama} (${item.qty})`);
    }

    if (metodeBayar === "Tunai" && uangDiterima < totalJual) {
      return { ok: false, pesan: "Uang yang diterima masih kurang dari total belanja." };
    }

    // Kurangi stok & tambah penjualan hari ini
    for (const item of items) {
      const prod = s.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stok = Math.max(0, prod.stok - item.qty);
        prod.terjual30Hari += item.qty;
        // Otomatis buat saran belanja jika stok turun ke batas minimum dan belum ada di saran/rencana
        if (prod.stok <= prod.stokMin) {
          const existsSug = s.shoppingSuggestions.some((sg) => sg.productId === prod.id && sg.status === "menunggu");
          const existsPlan = s.shoppingPlan.some((pl) => pl.productId === prod.id);
          if (!existsSug && !existsPlan) {
            const qtySaran = Math.max(prod.stokMin * 2 - prod.stok, 10);
            s.shoppingSuggestions.unshift({
              id: `sug-${Date.now()}-${prod.id}`,
              productId: prod.id,
              qtySaran,
              alasan: `Stok baru saja turun menjadi ${prod.stok} ${prod.satuan} (batas aman ${prod.stokMin}).`,
              manfaat: "Segera pesan ulang agar rak tidak kosong besok.",
              status: "menunggu",
              alasanTolak: ""
            });
          }
        }
      }
    }

    const now = new Date();
    const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    let todayRow = s.dailySales.find((d) => d.tanggal === todayISO);
    if (!todayRow) {
      todayRow = {
        tanggal: todayISO,
        penjualan: 0,
        modalBarang: 0,
        untungJualan: 0,
        jumlahTransaksi: 0
      };
      s.dailySales.push(todayRow);
      s.dailySales.sort((a, b) => (a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0));
    }
    todayRow.penjualan += totalJual;
    todayRow.modalBarang += totalModal;
    todayRow.untungJualan = todayRow.penjualan - todayRow.modalBarang;
    todayRow.jumlahTransaksi += 1;

    const trxId = `TRX-${105 + s.recentSales.length}`;
    const waktu = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    s.recentSales.unshift({
      id: trxId,
      waktu,
      metode: metodeBayar || "Tunai",
      total: totalJual,
      ringkasan: ringkasan.join(", ")
    });
    if (s.recentSales.length > 8) s.recentSales.pop();

    saveState();
    postApi("/penjualan", {
      items,
      metodeBayar: metodeBayar || "Tunai",
      uangDiterima
    });
    return {
      ok: true,
      pesan: `Penjualan Rp ${totalJual.toLocaleString("id-ID")} berhasil disimpan. Stok otomatis berkurang.`,
      data: { totalJual, kembalian: metodeBayar === "Tunai" ? Math.max(0, uangDiterima - totalJual) : 0 }
    };
  }

  // ------------------------------------------------------------------
  // Saran Belanja (Revisi 7)
  // ------------------------------------------------------------------
  function getShoppingSuggestions() {
    const s = ensureState();
    return s.shoppingSuggestions.map((sg) => {
      const prod = s.products.find((p) => p.id === sg.productId);
      const sup = prod ? s.suppliers.find((x) => x.id === prod.supId) : null;
      return {
        ...sg,
        namaProduk: prod ? prod.nama : "Barang",
        satuan: prod ? prod.satuan : "pcs",
        stokSekarang: prod ? prod.stok : 0,
        stokMin: prod ? prod.stokMin : 0,
        hargaBeli: prod ? prod.hargaBeli : 0,
        perkiraanBiaya: (prod ? prod.hargaBeli : 0) * sg.qtySaran,
        namaSupplier: sup ? sup.namaToko : "-"
      };
    });
  }

  function acceptSuggestion(sugId, customQty) {
    const s = ensureState();
    const sg = s.shoppingSuggestions.find((x) => x.id === sugId);
    if (!sg) return { ok: false, pesan: "Saran tidak ditemukan." };
    const prod = s.products.find((p) => p.id === sg.productId);
    if (!prod) return { ok: false, pesan: "Barang tidak ditemukan." };

    const qty = Math.max(1, parseInt(customQty || sg.qtySaran, 10) || sg.qtySaran);
    sg.qtySaran = qty;
    sg.status = "diterima";
    sg.alasanTolak = "";

    const existing = s.shoppingPlan.find((p) => p.productId === prod.id);
    if (existing) {
      existing.qty += qty;
    } else {
      s.shoppingPlan.push({
        productId: prod.id,
        qty,
        hargaSatuan: prod.hargaBeli,
        supId: prod.supId,
        catatan: "Dari Saran Belanja"
      });
    }
    saveState();
    return { ok: true, pesan: `${prod.nama} (${qty} ${prod.satuan}) masuk ke Rencana Belanja.` };
  }

  function rejectSuggestion(sugId, reason) {
    const s = ensureState();
    const sg = s.shoppingSuggestions.find((x) => x.id === sugId);
    if (!sg) return { ok: false, pesan: "Saran tidak ditemukan." };
    const prod = s.products.find((p) => p.id === sg.productId);
    sg.status = "ditolak";
    sg.alasanTolak = String(reason || "Belum perlu beli sekarang").trim();
    saveState();
    return { ok: true, pesan: `Saran untuk ${prod ? prod.nama : "barang"} ditolak.` };
  }

  function restoreSuggestion(sugId) {
    const s = ensureState();
    const sg = s.shoppingSuggestions.find((x) => x.id === sugId);
    if (!sg) return { ok: false, pesan: "Saran tidak ditemukan." };
    sg.status = "menunggu";
    sg.alasanTolak = "";
    saveState();
    return { ok: true, pesan: "Saran dikembalikan ke daftar tunggu." };
  }

  // ------------------------------------------------------------------
  // Rencana Belanja (Revisi 8)
  // ------------------------------------------------------------------
  function getShoppingPlan() {
    const s = ensureState();
    return s.shoppingPlan.map((item) => {
      const prod = s.products.find((p) => p.id === item.productId);
      const sup = s.suppliers.find((x) => x.id === (item.supId || (prod ? prod.supId : 1)));
      const harga = item.hargaSatuan || (prod ? prod.hargaBeli : 0);
      return {
        ...item,
        namaProduk: prod ? prod.nama : "Barang",
        satuan: prod ? prod.satuan : "pcs",
        stokSekarang: prod ? prod.stok : 0,
        hargaSatuan: harga,
        subtotal: harga * item.qty,
        namaSupplier: sup ? sup.namaToko : "-",
        namaPemilikSup: sup ? sup.namaPemilik : "-"
      };
    });
  }

  function addToShoppingPlan(productId, qty, catatan, customSupId) {
    const s = ensureState();
    const pid = Number(productId);
    const prod = s.products.find((p) => p.id === pid);
    if (!prod) return { ok: false, pesan: "Pilih barang terlebih dahulu." };
    const q = Math.max(1, parseInt(qty, 10) || 1);
    const supId = customSupId ? Number(customSupId) : prod.supId;

    const existing = s.shoppingPlan.find((x) => x.productId === pid);
    if (existing) {
      existing.qty += q;
      if (customSupId) existing.supId = supId;
      if (catatan) existing.catatan = catatan;
    } else {
      s.shoppingPlan.push({
        productId: pid,
        qty: q,
        hargaSatuan: prod.hargaBeli,
        supId,
        catatan: catatan || "Ditambahkan manual oleh pemilik"
      });
    }
    saveState();
    return { ok: true, pesan: `${prod.nama} (${q} ${prod.satuan}) ditambahkan ke Rencana Belanja.` };
  }

  function updatePlanSupplier(productId, supId) {
    const s = ensureState();
    const pid = Number(productId);
    const item = s.shoppingPlan.find((x) => x.productId === pid);
    if (item) {
      item.supId = Number(supId);
      saveState();
    }
    return { ok: true, pesan: "Toko tujuan pembelian diperbarui." };
  }

  function updatePlanQty(productId, newQty) {
    const s = ensureState();
    const pid = Number(productId);
    const q = parseInt(newQty, 10) || 0;
    if (q <= 0) {
      s.shoppingPlan = s.shoppingPlan.filter((x) => x.productId !== pid);
    } else {
      const item = s.shoppingPlan.find((x) => x.productId === pid);
      if (item) item.qty = q;
    }
    saveState();
    return { ok: true, pesan: "Jumlah belanja diperbarui." };
  }

  function removeFromShoppingPlan(productId) {
    const s = ensureState();
    const pid = Number(productId);
    s.shoppingPlan = s.shoppingPlan.filter((x) => x.productId !== pid);
    saveState();
    return { ok: true, pesan: "Barang dihapus dari Rencana Belanja." };
  }

  function submitPlanToOrders() {
    const s = ensureState();
    if (!s.shoppingPlan.length) {
      return { ok: false, pesan: "Rencana Belanja masih kosong." };
    }
    // Kelompokkan per toko supplier langganan (sesuai swimlane pembelian)
    const grouped = {};
    for (const item of s.shoppingPlan) {
      const prod = s.products.find((p) => p.id === item.productId);
      const supId = item.supId || (prod ? prod.supId : 1);
      if (!grouped[supId]) grouped[supId] = [];
      grouped[supId].push({
        productId: item.productId,
        nama: prod ? prod.nama : "Barang",
        satuan: prod ? prod.satuan : "pcs",
        qty: item.qty,
        hargaSatuan: item.hargaSatuan || (prod ? prod.hargaBeli : 0)
      });
    }

    const createdIds = [];
    for (const supIdStr of Object.keys(grouped)) {
      const supId = Number(supIdStr);
      const orderId = `PO-2026-${String(s.nextOrderNumber).padStart(3, "0")}`;
      s.nextOrderNumber += 1;
      s.orders.unshift({
        id: orderId,
        tanggalBuat: s.today,
        tanggalKirim: null,
        tanggalTerima: null,
        supId,
        status: "dipesan",
        waStatus: "Belum dikirim ke WhatsApp",
        waMessages: [],
        items: grouped[supIdStr]
      });
      createdIds.push(orderId);
    }

    s.shoppingPlan = [];
    saveState();
    return {
      ok: true,
      pesan: `${createdIds.length} pesanan baru dibuat (${createdIds.join(", ")}) dan masuk ke Pesanan Berjalan.`
    };
  }

  // ------------------------------------------------------------------
  // Pesanan Berjalan, Toko Langganan, WhatsApp & Riwayat (Revisi 9 & 10)
  // ------------------------------------------------------------------
  function enrichOrder(order) {
    const s = ensureState();
    const sup = s.suppliers.find((x) => x.id === order.supId) || {
      namaToko: "Toko Langganan",
      namaPemilik: "-",
      whatsapp: "-",
      lamaKirimHari: 2
    };
    const totalBiaya = order.items.reduce((sum, it) => sum + it.qty * it.hargaSatuan, 0);
    const totalUnit = order.items.reduce((sum, it) => sum + it.qty, 0);
    return {
      ...order,
      namaToko: sup.namaToko,
      namaPemilik: sup.namaPemilik,
      whatsapp: sup.whatsapp,
      alamatToko: sup.alamat || "-",
      totalBiaya,
      totalUnit
    };
  }

  function getRunningOrders() {
    const s = ensureState();
    return s.orders.filter((o) => o.status !== "diterima").map(enrichOrder);
  }

  function getCompletedOrders() {
    const s = ensureState();
    return s.orders.filter((o) => o.status === "diterima").map(enrichOrder);
  }

  function getOrderRecapBySupplier() {
    const completed = getCompletedOrders();
    const map = {};
    for (const ord of completed) {
      if (!map[ord.supId]) {
        map[ord.supId] = {
          supId: ord.supId,
          namaToko: ord.namaToko,
          namaPemilik: ord.namaPemilik,
          whatsapp: ord.whatsapp,
          jumlahPesanan: 0,
          totalUnit: 0,
          totalUang: 0
        };
      }
      map[ord.supId].jumlahPesanan += 1;
      map[ord.supId].totalUnit += ord.totalUnit;
      map[ord.supId].totalUang += ord.totalBiaya;
    }
    return Object.values(map).sort((a, b) => b.totalUang - a.totalUang);
  }

  function getSuppliers() {
    const s = ensureState();
    return clone(s.suppliers);
  }

  function addSupplier(payload) {
    const s = ensureState();
    const newId = s.suppliers.reduce((m, x) => Math.max(m, x.id), 0) + 1;
    const sup = {
      id: newId,
      namaToko: String(payload.namaToko || "").trim(),
      namaPemilik: String(payload.namaPemilik || "").trim(),
      whatsapp: String(payload.whatsapp || "").trim(),
      lamaKirimHari: Math.max(1, parseInt(payload.lamaKirimHari, 10) || 2),
      alamat: String(payload.alamat || "").trim(),
      catatan: String(payload.catatan || "").trim()
    };
    s.suppliers.push(sup);
    saveState();
    return { ok: true, pesan: `Toko langganan ${sup.namaToko} berhasil disimpan.`, data: sup };
  }

  function buildWhatsAppMessage(orderId) {
    const s = ensureState();
    const raw = s.orders.find((o) => o.id === orderId);
    if (!raw) return "";
    const ord = enrichOrder(raw);
    const lines = [
      `Halo ${ord.namaPemilik} (${ord.namaToko}),`,
      `Saya ${s.user.namaPemilik} dari *${s.user.namaUsaha}* ingin memesan barang (${ord.id}):`,
      ""
    ];
    ord.items.forEach((it, idx) => {
      lines.push(`${idx + 1}. ${it.nama}: *${it.qty} ${it.satuan}* (Rp ${(it.qty * it.hargaSatuan).toLocaleString("id-ID")})`);
    });
    lines.push("");
    lines.push(`Perkiraan Total: *Rp ${ord.totalBiaya.toLocaleString("id-ID")}*`);
    lines.push("Mohon konfirmasi ketersediaan & jadwal pengirimannya ya. Terima kasih.");
    return lines.join("\n");
  }

  /**
   * Struktur siap integrasi Chatbot WhatsApp (Webhook / WhatsApp Business API)
   */
  function sendWhatsAppMessage(orderId, text, autoSimulateReply) {
    const s = ensureState();
    const ord = s.orders.find((o) => o.id === orderId);
    if (!ord) return { ok: false, pesan: "Pesanan tidak ditemukan." };
    const sup = s.suppliers.find((x) => x.id === ord.supId);
    const now = new Date();
    const timeLabel = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    ord.waMessages.push({ from: "toko", text, time: `Hari ini, ${timeLabel}` });
    ord.waStatus = "Terkirim ke WhatsApp (Menunggu Balasan)";

    if (autoSimulateReply) {
      const kirimDate = addDays(s.today, sup ? sup.lamaKirimHari : 2);
      ord.waMessages.push({
        from: "supplier",
        text: `[Balasan Otomatis Bot WA ${sup ? sup.namaToko : "Toko"}]: Terima kasih ${s.user.namaPemilik}! Pesanan ${ord.id} sudah dikonfirmasi dan dijadwalkan dikirim tanggal ${kirimDate}.`,
        time: `Hari ini, ${timeLabel}`
      });
      ord.waStatus = "Dikonfirmasi via Bot WhatsApp";
      ord.status = "dikirim";
      ord.tanggalKirim = kirimDate;
    }

    saveState();
    return { ok: true, pesan: "Pesan WhatsApp berhasil dikirim." };
  }

  function markOrderShipped(orderId, tanggalKirim) {
    const s = ensureState();
    const ord = s.orders.find((o) => o.id === orderId);
    if (!ord) return { ok: false, pesan: "Pesanan tidak ditemukan." };
    ord.status = "dikirim";
    ord.tanggalKirim = tanggalKirim || addDays(s.today, 1);
    saveState();
    return { ok: true, pesan: `Status pesanan ${orderId} diperbarui: Dalam Pengiriman.` };
  }

  function receiveOrder(orderId) {
    const s = ensureState();
    const ord = s.orders.find((o) => o.id === orderId);
    if (!ord) return { ok: false, pesan: "Pesanan tidak ditemukan." };
    ord.status = "diterima";
    ord.tanggalTerima = s.today;
    ord.waStatus = "Selesai";

    // Tambah stok produk & perbarui tanggal kedaluwarsa jika sebelumnya habis
    for (const it of ord.items) {
      const prod = s.products.find((p) => p.id === it.productId);
      if (prod) {
        prod.stok += it.qty;
        // Jika barang sebelumnya mendekati kedaluwarsa tapi stok baru masuk dan stok lama habis, tetap jaga expTerdekat realistis
        if (daysBetween(s.today, prod.expTerdekat) < 0) {
          prod.expTerdekat = addDays(s.today, 180);
        }
      }
      // Tandai saran belanja terkait jika masih menunggu
      const sug = s.shoppingSuggestions.find((x) => x.productId === it.productId && x.status === "menunggu");
      if (sug) sug.status = "diterima";
    }
    saveState();
    return { ok: true, pesan: `Barang pesanan ${orderId} sudah diterima! Stok toko otomatis bertambah.` };
  }

  // ------------------------------------------------------------------
  // Harga Produk & Prediksi Harga (Revisi 13 & 14)
  // ------------------------------------------------------------------
  function getPricePredictions(productId) {
    const s = ensureState();
    const p = s.products.find((x) => x.id === Number(productId));
    if (!p) return [];

    const untung = (harga) => harga - p.hargaBeli;
    const persen = (harga) => (harga > 0 ? Math.round(((harga - p.hargaBeli) / harga) * 100) : 0);
    const estTerjual = (mult) => Math.max(5, Math.round(p.terjual30Hari * mult));
    const sisaHariExp = daysBetween(s.today, p.expTerdekat);

    const hargaHemat = Math.max(round500(p.hargaBeli * 1.12), round500(Math.min(p.hargaPesaing, p.hargaRekomendasi) - 1000));
    const hargaSaran = p.hargaRekomendasi;
    const hargaMaks = Math.max(hargaSaran + 1000, round500(p.hargaPesaing * 1.06));
    const hargaPromoExp = Math.max(round500(p.hargaBeli * 1.08), round500(p.hargaJual * 0.9));

    const options = [
      {
        id: "hemat",
        judul: "Harga Hemat (Tarik Pembeli)",
        tag: "Cepat Laku",
        tone: "biru",
        harga: hargaHemat,
        untungPerUnit: untung(hargaHemat),
        persenUntung: persen(hargaHemat),
        perkiraanLakuBulan: estTerjual(1.18),
        perkiraanUntungBulan: untung(hargaHemat) * estTerjual(1.18),
        alasan: `Lebih murah dari rata-rata toko sekitar (${formatRp(p.hargaPesaing)}). Membantu menarik pembeli dari toko sebelah.`,
        artiDanDampak: `Setiap 1 ${p.satuan} terjual memberi untung ${formatRp(untung(hargaHemat))} (${persen(hargaHemat)}%). Untung per barang lebih tipis, tetapi barang berputar lebih cepat (+18% pembeli).`
      },
      {
        id: "saran",
        judul: "Harga Pas (Saran Sistem)",
        tag: "Disarankan",
        tone: "hijau",
        harga: hargaSaran,
        untungPerUnit: untung(hargaSaran),
        persenUntung: persen(hargaSaran),
        perkiraanLakuBulan: estTerjual(1.02),
        perkiraanUntungBulan: untung(hargaSaran) * estTerjual(1.02),
        alasan: p.alasanHarga,
        artiDanDampak: `Setiap 1 ${p.satuan} memberi untung ${formatRp(untung(hargaSaran))} (${persen(hargaSaran)}%). Harga seimbang antara modal (${formatRp(p.hargaBeli)}) dan toko sekitar, sehingga pembeli nyaman & untung toko stabil.`
      },
      {
        id: "maksimal",
        judul: "Harga Untung Lebih Besar",
        tag: "Untung Tinggi",
        tone: "oranye",
        harga: hargaMaks,
        untungPerUnit: untung(hargaMaks),
        persenUntung: persen(hargaMaks),
        perkiraanLakuBulan: estTerjual(0.86),
        perkiraanUntungBulan: untung(hargaMaks) * estTerjual(0.86),
        alasan: `Mengambil selisih untung lebih tinggi saat pembeli sedang ramai atau barang sulit dicari di sekitar.`,
        artiDanDampak: `Setiap 1 ${p.satuan} memberi untung besar ${formatRp(untung(hargaMaks))} (${persen(hargaMaks)}%). Namun jumlah pembeli bisa sedikit berkurang jika toko sebelah menjual lebih murah.`
      }
    ];

    if (sisaHariExp <= 30) {
      options.push({
        id: "cepat_habis",
        judul: "Harga Promo Cepat Habis",
        tag: `Exp ${sisaHariExp} hari lagi`,
        tone: "merah",
        harga: hargaPromoExp,
        untungPerUnit: untung(hargaPromoExp),
        persenUntung: persen(hargaPromoExp),
        perkiraanLakuBulan: estTerjual(1.35),
        perkiraanUntungBulan: untung(hargaPromoExp) * estTerjual(1.35),
        alasan: `Masa kedaluwarsa barang tinggal ${sisaHariExp} hari. Sistem menyarankan potongan harga agar stok habis sebelum rusak.`,
        artiDanDampak: `Meskipun untung per ${p.satuan} hanya ${formatRp(untung(hargaPromoExp))}, cara ini menyelamatkan modal toko agar tidak rugi karena barang terbuang.`
      });
    } else {
      const hargaRamai = round500(hargaSaran + 500);
      options.push({
        id: "musim_ramai",
        judul: "Harga Akhir Pekan / Ramai",
        tag: "Musim Ramai",
        tone: "biru",
        harga: hargaRamai,
        untungPerUnit: untung(hargaRamai),
        persenUntung: persen(hargaRamai),
        perkiraanLakuBulan: estTerjual(0.98),
        perkiraanUntungBulan: untung(hargaRamai) * estTerjual(0.98),
        alasan: `Menjelang akhir pekan & akhir tahun permintaan sembako naik. Penyesuaian ringan Rp 500 tetap aman diterima pembeli.`,
        artiDanDampak: `Menambah keuntungan toko menjadi ${formatRp(untung(hargaRamai))} per ${p.satuan} dengan tingkat penjualan yang hampir sama.`
      });
    }

    return options;
  }

  function updateProductPrice(productId, newPrice, sourceLabel) {
    const s = ensureState();
    const prod = s.products.find((p) => p.id === Number(productId));
    if (!prod) return { ok: false, pesan: "Produk tidak ditemukan." };
    const harga = parseInt(newPrice, 10) || 0;
    if (harga <= 0) return { ok: false, pesan: "Harga jual harus lebih dari Rp 0." };
    if (harga < prod.hargaBeli) {
      return { ok: false, pesan: `Harga jual tidak boleh lebih rendah dari modal (${formatRp(prod.hargaBeli)}) karena toko akan rugi.` };
    }
    const lama = prod.hargaJual;
    prod.hargaJual = harga;
    saveState();
    return {
      ok: true,
      pesan: `Harga ${prod.nama} diubah dari ${formatRp(lama)} menjadi ${formatRp(harga)} (${sourceLabel || "diperbarui"}).`
    };
  }

  // ------------------------------------------------------------------
  // Untung Rugi per Bulan (Revisi 11)
  // ------------------------------------------------------------------
  const NAMA_BULAN = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  function getAvailableMonths() {
    const s = ensureState();
    const set = new Set();
    s.dailySales.forEach((d) => set.add(d.tanggal.slice(0, 7)));
    s.expenses.forEach((e) => set.add(e.tanggal.slice(0, 7)));
    return Array.from(set)
      .sort()
      .reverse()
      .map((ym) => {
        const [y, m] = ym.split("-");
        return { value: ym, label: `${NAMA_BULAN[Number(m) - 1]} ${y}` };
      });
  }

  function getMonthlyFinancialReport(ym) {
    const s = ensureState();
    const sales = s.dailySales.filter((d) => d.tanggal.startsWith(ym));
    const exps = s.expenses.filter((e) => e.tanggal.startsWith(ym));
    const wos = s.writeoffs.filter((w) => w.tanggal.startsWith(ym));

    const uangMasuk = sales.reduce((sum, d) => sum + d.penjualan, 0);
    const modalBarang = sales.reduce((sum, d) => sum + d.modalBarang, 0);
    const biayaOperasional = exps.reduce((sum, e) => sum + e.jumlah, 0);
    const kerugianBarang = wos.reduce((sum, w) => sum + w.rugi, 0);
    const totalPengeluaran = modalBarang + biayaOperasional;
    const untungBersih = uangMasuk - totalPengeluaran - kerugianBarang;
    const totalTransaksi = sales.reduce((sum, d) => sum + d.jumlahTransaksi, 0);

    return {
      ym,
      uangMasuk,
      modalBarang,
      biayaOperasional,
      totalPengeluaran,
      kerugianBarang,
      untungBersih,
      totalTransaksi,
      daftarPengeluaran: exps,
      daftarKerugian: wos,
      hariAktif: sales.length
    };
  }

  function addExpense(payload) {
    const s = ensureState();
    const jml = parseInt(payload.jumlah, 10) || 0;
    if (!payload.kategori || payload.kategori.trim().length < 2) {
      return { ok: false, pesan: "Isi untuk keperluan apa pengeluaran ini." };
    }
    if (jml <= 0) {
      return { ok: false, pesan: "Jumlah pengeluaran harus lebih dari Rp 0." };
    }
    const tgl = payload.tanggal || s.today;
    s.expenses.unshift({
      id: `exp-${Date.now()}`,
      tanggal: tgl,
      kategori: payload.kategori.trim(),
      jumlah: jml,
      catatan: (payload.catatan || "").trim()
    });
    saveState();
    return { ok: true, pesan: `Pengeluaran ${payload.kategori.trim()} sebesar ${formatRp(jml)} dicatat.` };
  }

  // ------------------------------------------------------------------
  // Autentikasi Lokal & Sesi Login (Simulasi Frontend tanpa Backend)
  // Catatan: Saat integrasi dengan backend (`backend/auth.py` & `backend/akun.py`),
  // ganti fungsi di blok ini dengan panggilan fetch() ke endpoint autentikasi backend.
  // ------------------------------------------------------------------
  function applyAccountToUser(acc) {
    const s = ensureState();
    s.user = {
      userId: acc.userId,
      username: acc.username,
      namaUsaha: acc.namaUsaha,
      jenisUsaha: acc.jenisUsaha || "Toko Sembako & Kelontong",
      namaPemilik: acc.namaPemilik,
      telepon: acc.telepon || "",
      alamat: acc.alamat || "",
      kota: acc.kota || "",
      email: acc.email,
      modeDemo: Boolean(acc.modeDemo)
    };
    saveState();
  }

  function writeSession(acc, remember) {
    const payload = JSON.stringify({
      userId: acc.userId,
      username: acc.username,
      namaUsaha: acc.namaUsaha,
      remember: Boolean(remember),
      loginAt: new Date().toISOString()
    });
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      if (remember) {
        localStorage.setItem(SESSION_KEY, payload);
      } else {
        sessionStorage.setItem(SESSION_KEY, payload);
      }
    } catch (e) {
      // Abaikan jika storage diblokir browser
    }
  }

  function getActiveSession() {
    const s = ensureState();
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.username) return null;
      const acc = (s.accounts || []).find(
        (a) => a.username.toLowerCase() === String(parsed.username).toLowerCase()
      );
      if (!acc) return null;
      applyAccountToUser(acc);
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function logoutSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    } catch (e) {
      // Abaikan error storage
    }
    return { ok: true, pesan: "Anda telah keluar dari DemandWise." };
  }

  function loginAccount(identifier, password, remember) {
    const s = ensureState();
    const idClean = String(identifier || "").trim().toLowerCase();
    const pass = String(password || "");

    if (!idClean) {
      return { ok: false, pesan: "Isi nama pengguna atau email terlebih dahulu." };
    }
    if (!pass) {
      return { ok: false, pesan: "Isi kata sandi terlebih dahulu." };
    }

    const acc = (s.accounts || []).find(
      (a) => a.username.toLowerCase() === idClean || (a.email && a.email.toLowerCase() === idClean)
    );
    if (!acc || acc.password !== pass) {
      return {
        ok: false,
        pesan: "Nama pengguna/email atau kata sandi salah. Periksa kembali atau gunakan Akun Contoh."
      };
    }

    applyAccountToUser(acc);
    writeSession(acc, remember !== false);
    return { ok: true, pesan: `Selamat datang kembali, ${acc.namaPemilik || acc.namaUsaha}!`, data: s.user };
  }

  function loginDemoAccount(remember) {
    const s = ensureState();
    const demo = (s.accounts || []).find((a) => a.username === "pemilik") || (s.accounts || [])[0];
    if (!demo) {
      return { ok: false, pesan: "Akun contoh tidak tersedia." };
    }
    applyAccountToUser(demo);
    writeSession(demo, remember !== false);
    return { ok: true, pesan: `Masuk ke ${demo.namaUsaha} (Akun Contoh Demo).`, data: s.user };
  }

  function registerAccount(payload) {
    const s = ensureState();
    const namaUsaha = String(payload.namaUsaha || "").trim();
    const namaPemilik = String(payload.namaPemilik || "").trim();
    const email = String(payload.email || "").trim().toLowerCase();
    const username = String(payload.username || "").trim();
    const password = String(payload.password || "");
    const confirmPassword = String(payload.confirmPassword || "");

    if (namaUsaha.length < 2) {
      return { ok: false, pesan: "Nama toko minimal 2 huruf." };
    }
    if (namaPemilik.length < 2) {
      return { ok: false, pesan: "Nama pemilik minimal 2 huruf." };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, pesan: "Format email belum benar. Contoh: toko@email.com" };
    }
    if (!/^[a-zA-Z0-9_.-]{4,30}$/.test(username)) {
      return { ok: false, pesan: "Nama pengguna harus 4–30 huruf/angka tanpa spasi." };
    }
    if (password.length < 6) {
      return { ok: false, pesan: "Kata sandi minimal 6 karakter agar aman." };
    }
    if (password !== confirmPassword) {
      return { ok: false, pesan: "Ulangi kata sandi tidak sama dengan kata sandi." };
    }

    const existsEmail = (s.accounts || []).some((a) => a.email && a.email.toLowerCase() === email);
    if (existsEmail) {
      return { ok: false, pesan: "Email ini sudah terdaftar. Silakan masuk atau gunakan Lupa Kata Sandi." };
    }
    const existsUser = (s.accounts || []).some((a) => a.username.toLowerCase() === username.toLowerCase());
    if (existsUser) {
      return { ok: false, pesan: "Nama pengguna sudah dipakai. Pilih nama pengguna lain." };
    }

    const newId = (s.accounts || []).reduce((m, a) => Math.max(m, a.userId || 0), 0) + 1;
    const newAcc = {
      userId: newId,
      username,
      email,
      password,
      namaUsaha,
      jenisUsaha: "Toko Sembako & Kelontong",
      namaPemilik,
      telepon: "",
      alamat: "",
      kota: "",
      modeDemo: false
    };
    s.accounts.push(newAcc);
    // Akun baru mulai dari data kosong (bukan data contoh akun demo)
    s.products = [];
    s.suggestions = [];
    s.shoppingSuggestions = [];
    s.shoppingPlan = [];
    s.orders = [];
    s.suppliers = [];
    s.salesHistory = [];
    s.dailySales = [];
    s.expenses = [];
    s.forecastCorrections = [];
    applyAccountToUser(newAcc);
    writeSession(newAcc, true);
    postApi("/register", { namaUsaha, namaPemilik, email, username, password });
    return { ok: true, pesan: `Akun ${namaUsaha} berhasil dibuat!`, data: s.user };
  }

  function requestPasswordReset(emailInput) {
    const s = ensureState();
    const email = String(emailInput || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, pesan: "Masukkan alamat email yang valid terlebih dahulu." };
    }
    const acc = (s.accounts || []).find((a) => a.email && a.email.toLowerCase() === email);
    if (!acc) {
      return {
        ok: false,
        pesan: "Email tidak ditemukan pada daftar akun terdaftar. Cek kembali email Anda (contoh demo: berkahjaya@contoh.id)."
      };
    }
    const kode = String(Math.floor(100000 + Math.random() * 900000));
    pendingReset = {
      email,
      kode,
      expiresAt: Date.now() + 15 * 60 * 1000
    };
    return {
      ok: true,
      kodeSimulasi: kode,
      pesan: `Kode verifikasi 6 angka dibuat (simulasi lokal tanpa server email): ${kode}`
    };
  }

  function resetPasswordWithCode(emailInput, codeInput, newPass, confirmPass) {
    const s = ensureState();
    const email = String(emailInput || "").trim().toLowerCase();
    const kode = String(codeInput || "").trim();
    const pass = String(newPass || "");
    const conf = String(confirmPass || "");

    if (!pendingReset || pendingReset.email !== email) {
      return { ok: false, pesan: "Kirim kode verifikasi ke email Anda terlebih dahulu." };
    }
    if (Date.now() > pendingReset.expiresAt) {
      pendingReset = null;
      return { ok: false, pesan: "Kode verifikasi sudah kedaluwarsa. Minta kode baru." };
    }
    if (kode !== pendingReset.kode) {
      return { ok: false, pesan: "Kode 6 angka tidak cocok. Periksa kembali kode verifikasi." };
    }
    if (pass.length < 6) {
      return { ok: false, pesan: "Kata sandi baru minimal 6 karakter." };
    }
    if (pass !== conf) {
      return { ok: false, pesan: "Konfirmasi kata sandi baru tidak sama." };
    }

    const acc = (s.accounts || []).find((a) => a.email && a.email.toLowerCase() === email);
    if (!acc) {
      return { ok: false, pesan: "Akun tidak ditemukan." };
    }
    acc.password = pass;
    if (s.user && s.user.userId === acc.userId) {
      applyAccountToUser(acc);
    } else {
      saveState();
    }
    pendingReset = null;
    return { ok: true, pesan: "Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda." };
  }

  // ------------------------------------------------------------------
  // Profil & Utilitas
  // ------------------------------------------------------------------
  function updateUserProfile(payload) {
    const s = ensureState();
    if (!payload.namaUsaha || !payload.namaUsaha.trim()) {
      return { ok: false, pesan: "Nama toko tidak boleh kosong." };
    }
    s.user = {
      ...s.user,
      namaUsaha: payload.namaUsaha.trim(),
      jenisUsaha: (payload.jenisUsaha || s.user.jenisUsaha).trim(),
      namaPemilik: (payload.namaPemilik || s.user.namaPemilik).trim(),
      telepon: (payload.telepon || s.user.telepon).trim(),
      alamat: (payload.alamat || s.user.alamat).trim(),
      kota: (payload.kota || s.user.kota).trim()
    };
    const acc = (s.accounts || []).find((a) => a.userId === s.user.userId);
    if (acc) {
      acc.namaUsaha = s.user.namaUsaha;
      acc.jenisUsaha = s.user.jenisUsaha;
      acc.namaPemilik = s.user.namaPemilik;
      acc.telepon = s.user.telepon;
      acc.alamat = s.user.alamat;
      acc.kota = s.user.kota;
    }
    saveState();
    return { ok: true, pesan: "Data toko berhasil diperbarui." };
  }

  function formatRp(n) {
    const num = Number(n) || 0;
    const sign = num < 0 ? "-" : "";
    return `${sign}Rp ${Math.abs(Math.round(num)).toLocaleString("id-ID")}`;
  }

  function formatRpShort(n) {
    const num = Number(n) || 0;
    const sign = num < 0 ? "-" : "";
    const abs = Math.abs(num);
    if (abs >= 1e9) return `${sign}Rp ${(abs / 1e9).toFixed(1).replace(".", ",")} M`;
    if (abs >= 1e6) return `${sign}Rp ${(abs / 1e6).toFixed(1).replace(".", ",").replace(",0", "")} jt`;
    if (abs >= 1e3) return `${sign}Rp ${Math.round(abs / 1e3)} rb`;
    return `${sign}Rp ${Math.round(abs)}`;
  }

  function formatTanggalDariDate(d) {
    if (!(d instanceof Date) || isNaN(d.getTime())) return "-";
    return `${d.getDate()} ${NAMA_BULAN[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatTanggalID(iso) {
    if (!iso) return "-";
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d.getTime())) return iso;
    return formatTanggalDariDate(d);
  }

  function formatTanggalHariIniID() {
    return formatTanggalDariDate(new Date());
  }

  // ------------------------------------------------------------------
  // Cek & Perbaiki Perkiraan Penjualan (Swimlane Fase 7)
  // ------------------------------------------------------------------
  function getForecastEvaluations() {
    const s = ensureState();
    if (!Array.isArray(s.forecastCorrections)) {
      s.forecastCorrections = [
        {
          id: "fc-1",
          productId: 2,
          nama: "Gula Pasir 1 kg",
          satuan: "kg",
          prediksi: 2.9,
          koreksi: 3.5,
          alasan: "Banyak ibu-ibu sekitar mulai buat kue akhir tahun.",
          tanggal: "2026-12-01"
        }
      ];
      saveState();
    }

    const corrMap = {};
    s.forecastCorrections.forEach((c) => {
      corrMap[c.productId] = c;
    });

    const items = s.products.slice(0, 8).map((p, idx) => {
      const base = Math.max(0.5, Number((p.lakuHarian || 2).toFixed(1)));
      const delta = [0.3, 0.5, 0.1, 0.3, -0.2, 0.4, 0.1, -0.1][idx % 8];
      const realisasi = Math.max(0.2, Number((base + delta).toFixed(1)));
      const selisih = Number((realisasi - base).toFixed(1));
      const notes = [
        "Pembeli akhir pekan lebih ramai dari biasanya.",
        "Cuaca hujan menaikkan pembelian harian.",
        "Perkiraan sudah sangat dekat dengan penjualan asli.",
        "Permintaan mulai naik menjelang akhir tahun."
      ];
      return {
        productId: p.id,
        nama: p.nama,
        satuan: p.satuan,
        prediksi: base,
        realisasi,
        selisih,
        catatan: notes[idx % notes.length],
        koreksi: corrMap[p.id] || null
      };
    });

    const absErrors = items.map((it) => Math.abs(it.realisasi - it.prediksi));
    const avgErr = absErrors.reduce((a, b) => a + b, 0) / Math.max(1, absErrors.length);
    const maxErr = Math.max(...absErrors, 0);
    const pctErr =
      (items.reduce((acc, it) => acc + Math.abs(it.realisasi - it.prediksi) / Math.max(0.5, it.realisasi), 0) /
        Math.max(1, items.length)) *
      100;

    return {
      versi: "v1.2 (Contoh)",
      diperbarui: "25 November 2026",
      rataSelisih: Number(avgErr.toFixed(2)),
      selisihTerbesar: Number(maxErr.toFixed(2)),
      persenMeleset: Number(pctErr.toFixed(1)),
      items,
      corrections: clone(s.forecastCorrections)
    };
  }

  function saveForecastCorrection(productId, correctedDaily, reason) {
    const s = ensureState();
    const p = s.products.find((x) => x.id === Number(productId));
    if (!p) return { ok: false, pesan: "Produk tidak ditemukan." };
    const val = Number(correctedDaily);
    if (!Number.isFinite(val) || val <= 0) {
      return { ok: false, pesan: "Masukkan angka perkiraan yang benar (lebih dari 0)." };
    }
    const cleanReason = String(reason || "").trim();
    if (!cleanReason) {
      return { ok: false, pesan: "Tuliskan alasan atau kondisi di toko terlebih dahulu." };
    }
    if (!Array.isArray(s.forecastCorrections)) s.forecastCorrections = [];
    const entry = {
      id: "fc-" + Date.now(),
      productId: p.id,
      nama: p.nama,
      satuan: p.satuan,
      prediksi: Number((p.lakuHarian || 2).toFixed(1)),
      koreksi: Number(val.toFixed(1)),
      alasan: cleanReason,
      tanggal: s.today || "2026-12-02"
    };
    const existingIdx = s.forecastCorrections.findIndex((c) => c.productId === p.id);
    if (existingIdx >= 0) {
      s.forecastCorrections[existingIdx] = entry;
    } else {
      s.forecastCorrections.unshift(entry);
    }
    saveState();
    return {
      ok: true,
      pesan: `Perbaikan perkiraan untuk ${p.nama} berhasil disimpan.`
    };
  }

  global.DemandWiseAPI = {
    loadState,
    resetDemo,
    getState: ensureState,
    getStockItems,
    getStockSummary,
    getStockCategory,
    addProduct,
    updateProduct,
    deleteProduct,
    recordSale,
    getShoppingSuggestions,
    acceptSuggestion,
    rejectSuggestion,
    restoreSuggestion,
    getShoppingPlan,
    addToShoppingPlan,
    updatePlanQty,
    updatePlanSupplier,
    removeFromShoppingPlan,
    submitPlanToOrders,
    getRunningOrders,
    getCompletedOrders,
    getOrderRecapBySupplier,
    getSuppliers,
    addSupplier,
    buildWhatsAppMessage,
    sendWhatsAppMessage,
    markOrderShipped,
    receiveOrder,
    getPricePredictions,
    updateProductPrice,
    getForecastEvaluations,
    saveForecastCorrection,
    getAvailableMonths,
    getMonthlyFinancialReport,
    addExpense,
    getActiveSession,
    logoutSession,
    loginAccount,
    loginDemoAccount,
    registerAccount,
    requestPasswordReset,
    resetPasswordWithCode,
    updateUserProfile,
    formatRp,
    formatRpShort,
    formatTanggalID,
    formatTanggalHariIniID
  };
})(window);
