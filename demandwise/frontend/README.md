# DemandWise Frontend UMKM (HTML / CSS / JavaScript)

Antarmuka frontend **DemandWise** versi HTML mandiri yang terpisah sepenuhnya dari kode backend (`backend/`), dilengkapi data dummy ringan dan saling terhubung untuk simulasi UI/UX pemilik toko sembako / kelontong UMKM.

## Cara Menjalankan
1. Buka langsung berkas `index.html` di browser (Chrome, Edge, atau Firefox), **atau**
2. Jalankan server statis lokal (misalnya `python -m http.server 8080` di dalam folder ini, lalu buka `http://localhost:8080`).

Tidak memerlukan instalasi pustaka eksternal atau koneksi internet.

## Struktur Folder
- `index.html` — Kerangka utama aplikasi (satu layar tanpa scroll halaman di desktop) dan halaman masuk.
- `css/style.css` — Gaya desain "Calm SaaS" DemandWise (navy `#172B4D`, biru `#4F83CC`, latar `#F8FAFC`), penekanan menu **Stok Barang**, dan *internal scrolling* khusus daftar produk di menu **Harga Produk**.
- `js/data-dummy.js` — Data contoh toko sembako (16 produk, 3 toko langganan, riwayat penjualan 90 hari, pengeluaran bulanan, saran belanja, pesanan berjalan & selesai, dan prediksi harga).
- `js/api-adapter.js` — Lapisan pemisah frontend–backend. Semua aksi membaca/menulis data melewati adaptor ini sehingga mudah disambungkan ke REST API / backend Python (`backend/api.py`) serta integrasi Chatbot WhatsApp.
- `js/charts.js` — Grafik SVG interaktif (hover kursor, ganti periode 7 hari / 30 hari / 3 bulan, pindah metrik Uang Masuk / Untung Jualan / Barang Terlaris).
- `js/export-excel.js` — Pembuat berkas Excel `.xlsx` murni di browser (2 sheet: `Rincian Pembelian` dan `Rekap per Toko`).
- `js/guides.js` — Panduan penggunaan langkah demi langkah dengan ilustrasi tampilan aplikasi.
- `js/app.js` — Pengendali seluruh halaman dan interaksi UI.
- `assets/` — Logo dan ikon DemandWise.

## Ringkasan Pembaruan Sesuai Revisi
1. **Satu Layar Tanpa Page Scroll**: Kerangka utama terkunci di tinggi layar (`100vh`) di desktop/laptop.
2. **Panduan Bergambar Step-by-Step**: Halaman **Cara Pakai** menampilkan tahapan bernomor dengan ilustrasi antarmuka aplikasi.
3. **Penekanan Menu Stok Barang**: Tulisan lebih tebal dan menonjol di sidebar.
4. **Penghapusan Barang Datang**: Fitur Barang Datang dihapus; penambahan stok dilakukan lewat **Tambah Barang** atau konfirmasi **Barang Sudah Tiba** di Pesanan Berjalan.
5. **3 Kategori Stok**: **Stok Aman**, **Hampir Habis**, dan **Mendekati Kedaluwarsa**.
6. **Saran Belanja & Rencana Belanja**: Tombol **Terima / Tolak** (dengan alasan sederhana), fitur tambah barang lain, serta menu **Rencana Belanja** tepat di bawah Saran Belanja.
7. **Pesanan Berjalan & Riwayat Excel**: Terhubung dengan **Toko Langganan** (nama toko, pemilik, WhatsApp), pratinjau struktur **Chatbot WhatsApp**, rekap total per toko, dan unduh **Excel (.xlsx)**.
8. **Menu Harga Produk & Prediksi Harga**: Daftar seluruh produk dengan *internal vertical scrolling* (sidebar & header tetap diam) serta opsi prediksi harga interaktif (hover/klik) lengkap dengan arti & dampaknya.
9. **Untung Rugi per Bulan**: Pilihan bulan untuk melihat uang masuk, pengeluaran, keuntungan, dan kerugian.
