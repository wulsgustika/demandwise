/**
 * data-dummy.js
 * Data contoh ringan & saling terhubung untuk simulasi mandiri Frontend DemandWise (tanpa backend).
 * Semua angka, nama barang, pemasok langganan, transaksi, dan prediksi disusun agar realistis
 * untuk pemilik toko sembako / kelontong UMKM.
 */

(function (global) {
  "use strict";

  const HARI_INI_STR = "2026-12-02";

  function addDays(dateStr, days) {
    const d = new Date(dateStr + "T00:00:00");
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function createInitialState() {
    // 1. Profil Toko / Akun Pemilik & Daftar Akun Lokal (Simulasi tanpa backend)
    const user = {
      userId: 1,
      username: "pemilik",
      namaUsaha: "Toko Berkah Jaya",
      jenisUsaha: "Toko Sembako & Kelontong",
      namaPemilik: "Ibu Siti Aminah",
      telepon: "0813-2244-5566",
      alamat: "Jl. Pasar Baru No. 18, Kec. Sukamaju",
      kota: "Bandung",
      email: "berkahjaya@contoh.id",
      modeDemo: true
    };

    const accounts = [
      {
        userId: 1,
        username: "pemilik",
        email: "berkahjaya@contoh.id",
        password: "demo123",
        namaUsaha: "Toko Berkah Jaya",
        jenisUsaha: "Toko Sembako & Kelontong",
        namaPemilik: "Ibu Siti Aminah",
        telepon: "0813-2244-5566",
        alamat: "Jl. Pasar Baru No. 18, Kec. Sukamaju",
        kota: "Bandung",
        modeDemo: true
      }
    ];

    // 2. Daftar Toko / Supplier Langganan (Revisi 9)
    const suppliers = [
      {
        id: 1,
        namaToko: "UD Sumber Pangan",
        namaPemilik: "Pak Haji Ahmad",
        whatsapp: "0812-3456-7890",
        lamaKirimHari: 2,
        alamat: "Pasar Induk Caringin Blok B-12",
        catatan: "Langganan beras, gula, dan tepung. Pengiriman rutin pagi."
      },
      {
        id: 2,
        namaToko: "CV Berkah Niaga",
        namaPemilik: "Ibu Ratna Sari",
        whatsapp: "0815-8899-2233",
        lamaKirimHari: 2,
        alamat: "Jl. Raya Kopo No. 104",
        catatan: "Supplier minyak goreng, telur, kecap, dan roti segar."
      },
      {
        id: 3,
        namaToko: "PT Mitra Distribusi",
        namaPemilik: "Pak Hendra Wijaya",
        whatsapp: "0821-7766-5544",
        lamaKirimHari: 3,
        alamat: "Kawasan Industri Leuwigajah Kav. 8",
        catatan: "Distributor mi instan, minuman kemasan, sabun, dan deterjen."
      }
    ];

    // 3. Daftar Produk + Batch Kedaluwarsa + Harga Analisis (Revisi 6, 13, 14)
    const products = [
      {
        id: 1,
        kode: "BR001",
        nama: "Beras Premium 5 kg",
        kategori: "Beras & Pokok",
        satuan: "karung",
        supId: 1,
        hargaBeli: 62000,
        hargaJual: 69000,
        hargaPesaing: 70000,
        hargaRekomendasi: 70000,
        stok: 28,
        stokMin: 10,
        expTerdekat: addDays(HARI_INI_STR, 210),
        terjual30Hari: 78,
        lakuHarian: 2.6,
        alasanHarga: "Harga toko sekitar rata-rata Rp 70.000. Anda bisa naikkan Rp 1.000 agar untung lebih baik dan tetap bersaing."
      },
      {
        id: 2,
        kode: "BR002",
        nama: "Beras Medium 25 kg",
        kategori: "Beras & Pokok",
        satuan: "karung",
        supId: 1,
        hargaBeli: 285000,
        hargaJual: 315000,
        hargaPesaing: 318000,
        hargaRekomendasi: 315000,
        stok: 12,
        stokMin: 5,
        expTerdekat: addDays(HARI_INI_STR, 195),
        terjual30Hari: 22,
        lakuHarian: 0.7,
        alasanHarga: "Harga saat ini sudah pas. Untung sehat dan lebih murah Rp 3.000 dari toko sekitar."
      },
      {
        id: 3,
        kode: "MG001",
        nama: "Minyak Goreng 2 L",
        kategori: "Minyak & Bumbu",
        satuan: "botol",
        supId: 2,
        hargaBeli: 31000,
        hargaJual: 35500,
        hargaPesaing: 37000,
        hargaRekomendasi: 36500,
        stok: 25,
        stokMin: 10,
        expTerdekat: addDays(HARI_INI_STR, 180),
        terjual30Hari: 64,
        lakuHarian: 2.1,
        alasanHarga: "Banyak toko sekitar menjual Rp 37.000. Naik ke Rp 36.500 tetap paling murah namun untung bertambah."
      },
      {
        id: 4,
        kode: "MG002",
        nama: "Minyak Goreng 1 L",
        kategori: "Minyak & Bumbu",
        satuan: "botol",
        supId: 2,
        hargaBeli: 16000,
        hargaJual: 18000,
        hargaPesaing: 19000,
        hargaRekomendasi: 19000,
        stok: 5,
        stokMin: 14,
        expTerdekat: addDays(HARI_INI_STR, 150),
        terjual30Hari: 112,
        lakuHarian: 3.7,
        alasanHarga: "Barang paling laris dan harga modal naik sedikit. Harga Rp 19.000 menjaga untung tetap aman."
      },
      {
        id: 5,
        kode: "GL001",
        nama: "Gula Pasir 1 kg",
        kategori: "Beras & Pokok",
        satuan: "kg",
        supId: 1,
        hargaBeli: 14500,
        hargaJual: 17000,
        hargaPesaing: 17500,
        hargaRekomendasi: 17500,
        stok: 42,
        stokMin: 15,
        expTerdekat: addDays(HARI_INI_STR, 290),
        terjual30Hari: 95,
        lakuHarian: 3.2,
        alasanHarga: "Menjelang akhir tahun permintaan gula meningkat. Naik Rp 500 mengikuti harga pasar."
      },
      {
        id: 6,
        kode: "TP001",
        nama: "Tepung Terigu 1 kg",
        kategori: "Beras & Pokok",
        satuan: "kg",
        supId: 1,
        hargaBeli: 10500,
        hargaJual: 12500,
        hargaPesaing: 13000,
        hargaRekomendasi: 13000,
        stok: 24,
        stokMin: 10,
        expTerdekat: addDays(HARI_INI_STR, 165),
        terjual30Hari: 41,
        lakuHarian: 1.4,
        alasanHarga: "Permintaan bahan kue sedang naik. Rp 13.000 masih sejalan dengan toko sekitar."
      },
      {
        id: 7,
        kode: "MI001",
        nama: "Mi Instan Goreng",
        kategori: "Mi & Makanan",
        satuan: "bungkus",
        supId: 3,
        hargaBeli: 2800,
        hargaJual: 3500,
        hargaPesaing: 3500,
        hargaRekomendasi: 3500,
        stok: 14,
        stokMin: 35,
        expTerdekat: addDays(HARI_INI_STR, 140),
        terjual30Hari: 310,
        lakuHarian: 10.3,
        alasanHarga: "Harga Rp 3.500 sudah sangat pas dan disukai pembeli harian."
      },
      {
        id: 8,
        kode: "MI002",
        nama: "Mi Instan Kuah",
        kategori: "Mi & Makanan",
        satuan: "bungkus",
        supId: 3,
        hargaBeli: 2700,
        hargaJual: 3300,
        hargaPesaing: 3500,
        hargaRekomendasi: 3500,
        stok: 10,
        stokMin: 25,
        expTerdekat: addDays(HARI_INI_STR, 130),
        terjual30Hari: 240,
        lakuHarian: 8.0,
        alasanHarga: "Samakan dengan harga pasar Rp 3.500 supaya uang kembalian lebih mudah dan untung naik."
      },
      {
        id: 9,
        kode: "TH001",
        nama: "Telur Ayam Negeri",
        kategori: "Bahan Segar",
        satuan: "kg",
        supId: 2,
        hargaBeli: 25500,
        hargaJual: 30000,
        hargaPesaing: 29500,
        hargaRekomendasi: 28500,
        stok: 14,
        stokMin: 10,
        expTerdekat: addDays(HARI_INI_STR, 6),
        terjual30Hari: 88,
        lakuHarian: 2.9,
        alasanHarga: "Masa simpan telur tinggal 6 hari lagi. Turunkan sedikit ke Rp 28.500 agar cepat habis sebelum rusak."
      },
      {
        id: 10,
        kode: "SU001",
        nama: "Susu UHT 1 L",
        kategori: "Minuman",
        satuan: "kotak",
        supId: 3,
        hargaBeli: 16500,
        hargaJual: 20000,
        hargaPesaing: 19500,
        hargaRekomendasi: 19000,
        stok: 11,
        stokMin: 8,
        expTerdekat: addDays(HARI_INI_STR, 12),
        terjual30Hari: 45,
        lakuHarian: 1.5,
        alasanHarga: "Stok ini akan kedaluwarsa dalam 12 hari. Harga promo Rp 19.000 membantu barang cepat terjual."
      },
      {
        id: 11,
        kode: "SR001",
        nama: "Roti Tawar",
        kategori: "Bahan Segar",
        satuan: "bungkus",
        supId: 2,
        hargaBeli: 11500,
        hargaJual: 15000,
        hargaPesaing: 14500,
        hargaRekomendasi: 13500,
        stok: 9,
        stokMin: 5,
        expTerdekat: addDays(HARI_INI_STR, 3),
        terjual30Hari: 62,
        lakuHarian: 2.1,
        alasanHarga: "Roti kedaluwarsa 3 hari lagi! Turunkan ke Rp 13.500 agar modal kembali dan roti tidak terbuang."
      },
      {
        id: 12,
        kode: "KP001",
        nama: "Kopi Bubuk 200 g",
        kategori: "Minuman",
        satuan: "bungkus",
        supId: 3,
        hargaBeli: 13500,
        hargaJual: 16500,
        hargaPesaing: 17000,
        hargaRekomendasi: 17000,
        stok: 22,
        stokMin: 8,
        expTerdekat: addDays(HARI_INI_STR, 200),
        terjual30Hari: 38,
        lakuHarian: 1.3,
        alasanHarga: "Toko sekitar rata-rata menjual Rp 17.000. Naik Rp 500 menambah untung tanpa membuat pembeli pindah."
      },
      {
        id: 13,
        kode: "TE001",
        nama: "Teh Celup 25 pcs",
        kategori: "Minuman",
        satuan: "kotak",
        supId: 3,
        hargaBeli: 5200,
        hargaJual: 6500,
        hargaPesaing: 6500,
        hargaRekomendasi: 6500,
        stok: 30,
        stokMin: 10,
        expTerdekat: addDays(HARI_INI_STR, 270),
        terjual30Hari: 56,
        lakuHarian: 1.9,
        alasanHarga: "Harga Rp 6.500 sudah seimbang dengan pasar dan memberi untung 20%."
      },
      {
        id: 14,
        kode: "SB001",
        nama: "Sabun Mandi",
        kategori: "Kebutuhan Rumah",
        satuan: "buah",
        supId: 3,
        hargaBeli: 2800,
        hargaJual: 3500,
        hargaPesaing: 4000,
        hargaRekomendasi: 4000,
        stok: 36,
        stokMin: 12,
        expTerdekat: addDays(HARI_INI_STR, 480),
        terjual30Hari: 48,
        lakuHarian: 1.6,
        alasanHarga: "Toko sekitar rata-rata Rp 4.000. Menaikkan ke Rp 4.000 menambah untung Rp 500 per buah."
      },
      {
        id: 15,
        kode: "DT001",
        nama: "Deterjen 800 g",
        kategori: "Kebutuhan Rumah",
        satuan: "bungkus",
        supId: 3,
        hargaBeli: 15500,
        hargaJual: 18500,
        hargaPesaing: 19500,
        hargaRekomendasi: 19000,
        stok: 20,
        stokMin: 8,
        expTerdekat: addDays(HARI_INI_STR, 390),
        terjual30Hari: 33,
        lakuHarian: 1.1,
        alasanHarga: "Harga Rp 19.000 masih lebih hemat Rp 500 dari toko sekitar dan untung lebih aman."
      },
      {
        id: 16,
        kode: "LPG01",
        nama: "Gas LPG 3 kg",
        kategori: "Kebutuhan Rumah",
        satuan: "tabung",
        supId: 1,
        hargaBeli: 18000,
        hargaJual: 21000,
        hargaPesaing: 22000,
        hargaRekomendasi: 21500,
        stok: 3,
        stokMin: 8,
        expTerdekat: addDays(HARI_INI_STR, 900),
        terjual30Hari: 74,
        lakuHarian: 2.5,
        alasanHarga: "Stok cepat habis dan permintaan tinggi. Harga Rp 21.500 masih di bawah harga sekitar Rp 22.000."
      }
    ];

    // 4. Saran Belanja Awal (Revisi 7)
    const shoppingSuggestions = [
      {
        id: "sug-1",
        productId: 4, // Minyak Goreng 1 L
        qtySaran: 24,
        alasan: "Stok tinggal 5 botol (batas aman 14 botol). Biasanya habis dalam 1–2 hari.",
        manfaat: "Mencegah pembeli kecewa karena minyak 1 L kosong.",
        status: "menunggu",
        alasanTolak: ""
      },
      {
        id: "sug-2",
        productId: 7, // Mi Instan Goreng
        qtySaran: 60,
        alasan: "Stok tinggal 14 bungkus (batas aman 35 bungkus). Terjual rata-rata 10 bungkus/hari.",
        manfaat: "Stok cukup untuk 6 hari ke depan dan tidak kehabisan di akhir pekan.",
        status: "menunggu",
        alasanTolak: ""
      },
      {
        id: "sug-3",
        productId: 8, // Mi Instan Kuah
        qtySaran: 48,
        alasan: "Stok tinggal 10 bungkus (batas aman 25 bungkus). Pengiriman supplier butuh 3 hari.",
        manfaat: "Menjaga stok mi tetap aman selama menunggu kiriman datang.",
        status: "menunggu",
        alasanTolak: ""
      },
      {
        id: "sug-4",
        productId: 16, // Gas LPG 3 kg
        qtySaran: 12,
        alasan: "Stok tinggal 3 tabung (batas aman 8 tabung). Sering dicari pelanggan pagi hari.",
        manfaat: "Menjaga pelanggan tetap belanja kebutuhan harian di toko Anda.",
        status: "menunggu",
        alasanTolak: ""
      },
      {
        id: "sug-5",
        productId: 1, // Beras Premium 5 kg
        qtySaran: 10,
        alasan: "Menjelang akhir pekan, penjualan beras biasanya naik sekitar 30%.",
        manfaat: "Persiapan stok aman agar tidak mendadak kehabisan.",
        status: "menunggu",
        alasanTolak: ""
      }
    ];

    // 5. Rencana Belanja Awal (Revisi 8 - barang yang sudah disetujui untuk dibeli)
    const shoppingPlan = [
      {
        productId: 5, // Gula Pasir 1 kg
        qty: 15,
        hargaSatuan: 14500,
        supId: 1,
        catatan: "Persiapan stok akhir pekan"
      },
      {
        productId: 12, // Kopi Bubuk 200 g
        qty: 12,
        hargaSatuan: 13500,
        supId: 3,
        catatan: "Sekalian pesan dengan kiriman PT Mitra Distribusi"
      }
    ];

    // 6. Pesanan Berjalan & Riwayat Pesanan yang Telah Dibuat (Revisi 9 & 10)
    const orders = [
      {
        id: "PO-2026-015",
        tanggalBuat: "2026-12-01",
        tanggalKirim: "2026-12-03",
        tanggalTerima: null,
        supId: 3,
        status: "dikirim", // 'dipesan' | 'dikirim' | 'diterima'
        waStatus: "Dikonfirmasi via WhatsApp",
        waMessages: [
          { from: "toko", text: "Halo Pak Hendra (PT Mitra Distribusi), Toko Berkah Jaya mau pesan: Susu UHT 1 L (12 kotak) & Deterjen 800 g (10 bungkus). Mohon info pengiriman ya.", time: "01 Des, 09:15" },
          { from: "supplier", text: "Siap Bu Siti, pesanan kami catat. Total Rp 353.000. Barang sedang dijadwalkan kirim besok tanggal 3 Des pagi.", time: "01 Des, 09:42" }
        ],
        items: [
          { productId: 10, nama: "Susu UHT 1 L", satuan: "kotak", qty: 12, hargaSatuan: 16500 },
          { productId: 15, nama: "Deterjen 800 g", satuan: "bungkus", qty: 10, hargaSatuan: 15500 }
        ]
      },
      {
        id: "PO-2026-014",
        tanggalBuat: "2026-12-02",
        tanggalKirim: null,
        tanggalTerima: null,
        supId: 1,
        status: "dipesan",
        waStatus: "Belum dikirim ke WhatsApp",
        waMessages: [],
        items: [
          { productId: 2, nama: "Beras Medium 25 kg", satuan: "karung", qty: 4, hargaSatuan: 285000 },
          { productId: 6, nama: "Tepung Terigu 1 kg", satuan: "kg", qty: 15, hargaSatuan: 10500 }
        ]
      },
      {
        id: "PO-2026-013",
        tanggalBuat: "2026-11-26",
        tanggalKirim: "2026-11-27",
        tanggalTerima: "2026-11-27",
        supId: 2,
        status: "diterima",
        waStatus: "Selesai",
        waMessages: [],
        items: [
          { productId: 11, nama: "Roti Tawar", satuan: "bungkus", qty: 15, hargaSatuan: 11500 },
          { productId: 4, nama: "Minyak Goreng 1 L", satuan: "botol", qty: 24, hargaSatuan: 16000 }
        ]
      },
      {
        id: "PO-2026-012",
        tanggalBuat: "2026-11-21",
        tanggalKirim: "2026-11-23",
        tanggalTerima: "2026-11-23",
        supId: 3,
        status: "diterima",
        waStatus: "Selesai",
        waMessages: [],
        items: [
          { productId: 7, nama: "Mi Instan Goreng", satuan: "bungkus", qty: 80, hargaSatuan: 2800 },
          { productId: 8, nama: "Mi Instan Kuah", satuan: "bungkus", qty: 60, hargaSatuan: 2700 },
          { productId: 14, nama: "Sabun Mandi", satuan: "buah", qty: 24, hargaSatuan: 2800 }
        ]
      },
      {
        id: "PO-2026-011",
        tanggalBuat: "2026-11-16",
        tanggalKirim: "2026-11-18",
        tanggalTerima: "2026-11-18",
        supId: 2,
        status: "diterima",
        waStatus: "Selesai",
        waMessages: [],
        items: [
          { productId: 3, nama: "Minyak Goreng 2 L", satuan: "botol", qty: 24, hargaSatuan: 31000 },
          { productId: 9, nama: "Telur Ayam Negeri", satuan: "kg", qty: 20, hargaSatuan: 25500 }
        ]
      },
      {
        id: "PO-2026-010",
        tanggalBuat: "2026-11-10",
        tanggalKirim: "2026-11-12",
        tanggalTerima: "2026-11-12",
        supId: 1,
        status: "diterima",
        waStatus: "Selesai",
        waMessages: [],
        items: [
          { productId: 1, nama: "Beras Premium 5 kg", satuan: "karung", qty: 20, hargaSatuan: 62000 },
          { productId: 5, nama: "Gula Pasir 1 kg", satuan: "kg", qty: 30, hargaSatuan: 14500 },
          { productId: 16, nama: "Gas LPG 3 kg", satuan: "tabung", qty: 15, hargaSatuan: 18000 }
        ]
      },
      {
        id: "PO-2026-009",
        tanggalBuat: "2026-10-25",
        tanggalKirim: "2026-10-27",
        tanggalTerima: "2026-10-27",
        supId: 1,
        status: "diterima",
        waStatus: "Selesai",
        waMessages: [],
        items: [
          { productId: 1, nama: "Beras Premium 5 kg", satuan: "karung", qty: 18, hargaSatuan: 61500 },
          { productId: 2, nama: "Beras Medium 25 kg", satuan: "karung", qty: 6, hargaSatuan: 282000 }
        ]
      }
    ];

    // 7. Riwayat Penjualan Harian 90 hari (untuk grafik interaktif Beranda & laporan Untung Rugi per bulan)
    // Dibuat deterministik agar konsisten dan realistis
    const dailySales = [];
    const startDate = new Date("2026-09-03T00:00:00");
    const endDate = new Date(HARI_INI_STR + "T00:00:00");
    let dayIdx = 0;
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const iso = d.toISOString().slice(0, 10);
      const dow = d.getDay(); // 0=Sun, 6=Sat
      const isWeekend = dow === 0 || dow === 6;
      // Tren pertumbuhan lembut dari Sep -> Nov/Des + lonjakan akhir pekan
      const growth = 1 + (dayIdx / 90) * 0.18;
      const wave = Math.sin(dayIdx * 0.45) * 140000 + Math.cos(dayIdx * 0.21) * 90000;
      const baseSales = (isWeekend ? 1680000 : 1240000) * growth + wave;
      const penjualan = iso === HARI_INI_STR ? 645000 : Math.round(Math.max(780000, baseSales) / 500) * 500;
      const modalBarang = Math.round(penjualan * (0.815 + Math.sin(dayIdx * 0.3) * 0.012) / 500) * 500;
      const jumlahTransaksi = iso === HARI_INI_STR ? 14 : Math.max(18, Math.round(penjualan / 48000));
      dailySales.push({
        tanggal: iso,
        penjualan,
        modalBarang,
        untungJualan: penjualan - modalBarang,
        jumlahTransaksi
      });
      dayIdx++;
    }

    // 8. Pengeluaran Operasional & Kerugian Barang Rusak/Kedaluwarsa per Bulan (Revisi 11)
    const expenses = [
      { id: "exp-1", tanggal: "2026-12-01", kategori: "Sewa Kios", jumlah: 1500000, catatan: "Sewa bulan Desember" },
      { id: "exp-2", tanggal: "2026-12-02", kategori: "Plastik & Kemasan", jumlah: 120000, catatan: "Kantong kresek berbagai ukuran" },
      { id: "exp-3", tanggal: "2026-11-05", kategori: "Listrik & Air", jumlah: 485000, catatan: "Tagihan listrik toko November" },
      { id: "exp-4", tanggal: "2026-11-01", kategori: "Sewa Kios", jumlah: 1500000, catatan: "Sewa bulan November" },
      { id: "exp-5", tanggal: "2026-11-25", kategori: "Gaji Karyawan", jumlah: 2200000, catatan: "Gaji penjaga toko" },
      { id: "exp-6", tanggal: "2026-11-18", kategori: "Plastik & Kemasan", jumlah: 145000, catatan: "Plastik kiloan & lakban" },
      { id: "exp-7", tanggal: "2026-10-05", kategori: "Listrik & Air", jumlah: 460000, catatan: "Tagihan listrik Oktober" },
      { id: "exp-8", tanggal: "2026-10-01", kategori: "Sewa Kios", jumlah: 1500000, catatan: "Sewa bulan Oktober" },
      { id: "exp-9", tanggal: "2026-10-25", kategori: "Gaji Karyawan", jumlah: 2200000, catatan: "Gaji penjaga toko" },
      { id: "exp-10", tanggal: "2026-09-05", kategori: "Listrik & Air", jumlah: 450000, catatan: "Tagihan listrik September" },
      { id: "exp-11", tanggal: "2026-09-01", kategori: "Sewa Kios", jumlah: 1500000, catatan: "Sewa bulan September" },
      { id: "exp-12", tanggal: "2026-09-25", kategori: "Gaji Karyawan", jumlah: 2200000, catatan: "Gaji penjaga toko" }
    ];

    const writeoffs = [
      { id: "wo-1", tanggal: "2026-12-01", namaBarang: "Roti Tawar", qty: 2, rugi: 23000, alasan: "Melewati tanggal kedaluwarsa" },
      { id: "wo-2", tanggal: "2026-11-20", namaBarang: "Telur Ayam Negeri", qty: 3, rugi: 76500, alasan: "Pecah saat penyimpanan" },
      { id: "wo-3", tanggal: "2026-11-11", namaBarang: "Roti Tawar", qty: 4, rugi: 46000, alasan: "Kedaluwarsa tidak terjual" },
      { id: "wo-4", tanggal: "2026-10-14", namaBarang: "Susu UHT 1 L", qty: 2, rugi: 33000, alasan: "Kemasan penyok / rusak" },
      { id: "wo-5", tanggal: "2026-09-19", namaBarang: "Roti Tawar", qty: 3, rugi: 34500, alasan: "Kedaluwarsa" }
    ];

    // 9. Penjualan terakhir hari ini (untuk struk / riwayat kasir)
    const recentSales = [
      { id: "TRX-104", waktu: "10:42", metode: "Tunai", total: 104500, ringkasan: "Beras Premium 5 kg (1), Minyak Goreng 2 L (1)" },
      { id: "TRX-103", waktu: "09:58", metode: "QRIS", total: 55000, ringkasan: "Telur Ayam Negeri (1), Mi Instan Goreng (5), Teh Celup (1)" },
      { id: "TRX-102", waktu: "08:30", metode: "Tunai", total: 38000, ringkasan: "Gas LPG 3 kg (1), Gula Pasir 1 kg (1)" }
    ];

    return {
      today: HARI_INI_STR,
      user,
      accounts,
      suppliers,
      products,
      shoppingSuggestions,
      shoppingPlan,
      orders,
      dailySales,
      expenses,
      writeoffs,
      recentSales,
      nextOrderNumber: 16
    };
  }

  global.DemandWiseDummy = {
    createInitialState,
    HARI_INI_STR
  };
})(window);
