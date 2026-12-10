/**
 * guides.js
 * Panduan Cara Penggunaan berbentuk tahapan (step-by-step) dengan ilustrasi tampilan aplikasi
 * dan bahasa sederhana untuk pemilik toko sembako / kelontong (Revisi 1 & 12).
 */

(function (global) {
  "use strict";

  // Helper membuat ilustrasi SVG mini yang menunjukkan antarmuka & tombol tindakan pengguna
  function svgMockup(title, bodySvg, calloutText) {
    return `
      <svg viewBox="0 0 260 132" class="guide-svg" role="img" aria-label="${title}">
        <rect x="2" y="2" width="256" height="128" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
        <rect x="2" y="2" width="256" height="24" rx="12" fill="#172B4D"/>
        <rect x="2" y="16" width="256" height="10" fill="#172B4D"/>
        <circle cx="14" cy="14" r="3.5" fill="#4F83CC"/>
        <text x="24" y="17.5" fill="#FFFFFF" font-size="9.5" font-weight="700" font-family="Inter, sans-serif">${title}</text>
        ${bodySvg}
        <g transform="translate(10, 108)">
          <rect x="0" y="0" width="240" height="18" rx="6" fill="#EAF3FF" stroke="#4F83CC" stroke-width="1"/>
          <text x="120" y="12" text-anchor="middle" fill="#172B4D" font-size="8.5" font-weight="700" font-family="Inter, sans-serif">${calloutText}</text>
        </g>
      </svg>
    `;
  }

  const GUIDE_SECTIONS = [
    {
      id: "mulai",
      label: "1. Mulai Pakai",
      ringkas: "3 langkah ringan setiap hari agar stok dan untung toko selalu rapi.",
      steps: [
        {
          judul: "Buka Beranda setiap pagi",
          teks: "Lihat grafik penjualan di kiri dan daftar pengingat penting di kanan.",
          svg: svgMockup(
            "Beranda Toko",
            `<rect x="12" y="34" width="136" height="66" rx="8" fill="#FFFFFF" stroke="#E3E9F1"/>
             <path d="M22 86 Q50 72 78 76 T136 48" fill="none" stroke="#2F9E6E" stroke-width="3" stroke-linecap="round"/>
             <text x="22" y="50" fill="#2F9E6E" font-size="10" font-weight="800">&#9650; NAIK 14%</text>
             <rect x="156" y="34" width="92" height="30" rx="6" fill="#FFF2E1" stroke="#E58A2E"/>
             <text x="163" y="48" fill="#9A5410" font-size="8.5" font-weight="700">4 Hampir Habis</text>
             <rect x="156" y="70" width="92" height="30" rx="6" fill="#FDECEB" stroke="#D9534F"/>
             <text x="163" y="84" fill="#AE2F2B" font-size="8.5" font-weight="700">3 Dekat Exp</text>`,
            "Cek grafik & pengingat di sebelah kanan"
          )
        },
        {
          judul: "Gunakan menu di sebelah kiri",
          teks: "Pilih menu sesuai keperluan: Catat Penjualan, Stok Barang, Saran Belanja, hingga Untung Rugi.",
          svg: svgMockup(
            "Menu Kiri Aplikasi",
            `<rect x="12" y="32" width="102" height="70" rx="8" fill="#FFFFFF" stroke="#E3E9F1"/>
             <rect x="18" y="38" width="90" height="14" rx="4" fill="#EAF3FF"/>
             <text x="26" y="48" fill="#335F9E" font-size="8.5" font-weight="700">Beranda</text>
             <rect x="18" y="56" width="90" height="15" rx="4" fill="#172B4D"/>
             <text x="26" y="66.5" fill="#FFFFFF" font-size="8.8" font-weight="800">Stok Barang</text>
             <text x="26" y="82" fill="#475569" font-size="8.5">Saran Belanja</text>
             <text x="26" y="95" fill="#475569" font-size="8.5">Rencana Belanja</text>
             <path d="M126 63 L148 63" stroke="#E58A2E" stroke-width="2.5" marker-end="url(#arr)"/>
             <rect x="150" y="48" width="98" height="30" rx="6" fill="#FFF2E1" stroke="#E58A2E"/>
             <text x="199" y="66" text-anchor="middle" fill="#9A5410" font-size="8.5" font-weight="700">Klik menu yang dituju</text>`,
            "Tekan nama menu di samping kiri layar"
          )
        },
        {
          judul: "Jika bingung, tekan tombol Info (i)",
          teks: "Di pojok kanan atas setiap halaman ada tombol Info untuk melihat penjelasan singkat.",
          svg: svgMockup(
            "Pojok Kanan Atas",
            `<rect x="12" y="36" width="144" height="62" rx="8" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="22" y="56" fill="#172B4D" font-size="11" font-weight="800">Stok Barang</text>
             <text x="22" y="70" fill="#64748B" font-size="8.5">Cek barang aman &amp; menipis</text>
             <rect x="174" y="40" width="70" height="22" rx="11" fill="#EAF3FF" stroke="#4F83CC" stroke-width="1.5"/>
             <text x="209" y="54" text-anchor="middle" fill="#335F9E" font-size="9" font-weight="800">i  Info</text>
             <circle cx="236" cy="58" r="7" fill="#E58A2E" opacity="0.9"/>`,
            "Tekan tombol Info kapan saja bila butuh bantuan"
          )
        }
      ]
    },
    {
      id: "jual",
      label: "2. Catat Penjualan",
      ringkas: "Catat belanja pembeli dengan cepat. Stok toko otomatis berkurang sendiri.",
      steps: [
        {
          judul: "Pilih barang yang dibeli pelanggan",
          teks: "Ketik nama barang atau tekan langsung kotak barang paling laris.",
          svg: svgMockup(
            "1. Pilih Barang",
            `<rect x="12" y="34" width="236" height="24" rx="6" fill="#FFFFFF" stroke="#4F83CC" stroke-width="1.5"/>
             <text x="22" y="49" fill="#64748B" font-size="9">Ketik nama barang... (mis. Beras)</text>
             <rect x="12" y="66" width="74" height="28" rx="6" fill="#EAF3FF" stroke="#4F83CC"/>
             <text x="49" y="83" text-anchor="middle" fill="#335F9E" font-size="8.2" font-weight="700">+ Beras 5kg</text>
             <rect x="93" y="66" width="74" height="28" rx="6" fill="#EAF3FF" stroke="#4F83CC"/>
             <text x="130" y="83" text-anchor="middle" fill="#335F9E" font-size="8.2" font-weight="700">+ Minyak 1L</text>
             <rect x="174" y="66" width="74" height="28" rx="6" fill="#EAF3FF" stroke="#4F83CC"/>
             <text x="211" y="83" text-anchor="middle" fill="#335F9E" font-size="8.2" font-weight="700">+ Mi Goreng</text>`,
            "Tekan barang laris untuk langsung masuk daftar"
          )
        },
        {
          judul: "Atur jumlah dan cek kembalian",
          teks: "Gunakan tombol − atau + untuk ubah jumlah, lalu masukkan uang yang dibayar.",
          svg: svgMockup(
            "2. Yang Dijual",
            `<rect x="12" y="34" width="236" height="32" rx="6" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="20" y="53" fill="#172B4D" font-size="9.5" font-weight="700">Beras Premium 5 kg</text>
             <rect x="164" y="40" width="20" height="20" rx="5" fill="#F1F5F9" stroke="#CBD5E1"/>
             <text x="174" y="53" text-anchor="middle" font-size="11" font-weight="700">-</text>
             <text x="196" y="53" text-anchor="middle" font-size="10" font-weight="800">2</text>
             <rect x="208" y="40" width="20" height="20" rx="5" fill="#EAF3FF" stroke="#4F83CC"/>
             <text x="218" y="53" text-anchor="middle" fill="#335F9E" font-size="11" font-weight="700">+</text>
             <rect x="12" y="72" width="236" height="28" rx="6" fill="#E8F6EF" stroke="#2F9E6E"/>
             <text x="22" y="89" fill="#1B7550" font-size="9" font-weight="700">Total: Rp 138.000   |   Kembalian: Rp 12.000</text>`,
            "Atur jumlah lalu pastikan total sudah sesuai"
          )
        },
        {
          judul: "Tekan Simpan Penjualan",
          teks: "Setelah disimpan, jumlah stok di gudang otomatis berkurang.",
          svg: svgMockup(
            "Simpan Transaksi",
            `<rect x="12" y="36" width="236" height="28" rx="6" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="22" y="54" fill="#172B4D" font-size="9.5" font-weight="700">Metode Bayar:  [ Tunai ]  [ QRIS ]</text>
             <rect x="44" y="72" width="172" height="28" rx="8" fill="#3F72B8"/>
             <text x="130" y="90" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700">Simpan Penjualan</text>
             <circle cx="195" cy="92" r="7" fill="#E58A2E"/>`,
            "Tekan Simpan Penjualan untuk mencatat"
          )
        }
      ]
    },
    {
      id: "stok",
      label: "3. Stok Barang",
      ringkas: "Stok dibagi 3 kelompok agar Anda langsung tahu barang mana yang perlu dicek.",
      steps: [
        {
          judul: "Pilih 3 kategori kondisi stok",
          teks: "Tekan kartu Stok Aman (hijau), Hampir Habis (oranye), atau Mendekati Kedaluwarsa (merah).",
          svg: svgMockup(
            "Kondisi Stok Toko",
            `<rect x="12" y="36" width="74" height="58" rx="8" fill="#E8F6EF" stroke="#2F9E6E" stroke-width="1.5"/>
             <text x="49" y="55" text-anchor="middle" fill="#1B7550" font-size="14" font-weight="800">9</text>
             <text x="49" y="70" text-anchor="middle" fill="#1B7550" font-size="8" font-weight="700">Stok Aman</text>
             <rect x="93" y="36" width="74" height="58" rx="8" fill="#FFF2E1" stroke="#E58A2E" stroke-width="1.5"/>
             <text x="130" y="55" text-anchor="middle" fill="#9A5410" font-size="14" font-weight="800">4</text>
             <text x="130" y="70" text-anchor="middle" fill="#9A5410" font-size="8" font-weight="700">Hampir Habis</text>
             <rect x="174" y="36" width="74" height="58" rx="8" fill="#FDECEB" stroke="#D9534F" stroke-width="1.5"/>
             <text x="211" y="55" text-anchor="middle" fill="#AE2F2B" font-size="14" font-weight="800">3</text>
             <text x="211" y="70" text-anchor="middle" fill="#AE2F2B" font-size="8" font-weight="700">Dekat Exp</text>`,
            "Klik salah satu kartu untuk menyaring daftar barang"
          )
        },
        {
          judul: "Tambah barang baru ke toko",
          teks: "Tekan + Tambah Barang untuk mendaftarkan barang baru beserta jumlah stok awalnya.",
          svg: svgMockup(
            "Tambah Barang Baru",
            `<rect x="12" y="36" width="128" height="24" rx="6" fill="#FFFFFF" stroke="#CBD5E1"/>
             <text x="20" y="51" fill="#64748B" font-size="8.5">Cari nama barang...</text>
             <rect x="148" y="36" width="100" height="24" rx="6" fill="#3F72B8"/>
             <text x="198" y="51" text-anchor="middle" fill="#FFFFFF" font-size="8.5" font-weight="700">+ Tambah Barang</text>
             <rect x="12" y="68" width="236" height="32" rx="6" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="22" y="87" fill="#172B4D" font-size="8.8">Isi Nama, Harga Beli, Harga Jual, Stok Awal &amp; Exp</text>`,
            "Stok baru otomatis bertambah saat pesanan tiba"
          )
        },
        {
          judul: "Ambil tindakan langsung dari tabel",
          teks: "Untuk barang Hampir Habis tekan + Rencana Belanja. Untuk barang Dekat Exp tekan Atur Harga Promo.",
          svg: svgMockup(
            "Tindakan Cepat Stok",
            `<rect x="12" y="34" width="236" height="30" rx="6" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="20" y="52" fill="#172B4D" font-size="8.5" font-weight="700">Minyak Goreng 1 L (5 btl)</text>
             <rect x="142" y="39" width="98" height="20" rx="5" fill="#3F72B8"/>
             <text x="191" y="52" text-anchor="middle" fill="#FFFFFF" font-size="7.8" font-weight="700">+ Rencana Belanja</text>
             <rect x="12" y="69" width="236" height="30" rx="6" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="20" y="87" fill="#172B4D" font-size="8.5" font-weight="700">Roti Tawar (Exp 3 hari)</text>
             <rect x="142" y="74" width="98" height="20" rx="5" fill="#FFF2E1" stroke="#E58A2E"/>
             <text x="191" y="87" text-anchor="middle" fill="#9A5410" font-size="7.8" font-weight="700">Atur Harga Promo</text>`,
            "Langsung tindak lanjuti stok yang butuh perhatian"
          )
        }
      ]
    },
    {
      id: "belanja",
      label: "4. Saran & Rencana Belanja",
      ringkas: "Setujui atau tolak saran belanja, atur jumlah di Rencana Belanja, lalu buat pesanan.",
      steps: [
        {
          judul: "Terima atau Tolak saran sistem",
          teks: "Di menu Saran Belanja, tekan Terima untuk memasukkan barang ke Rencana Belanja, atau Tolak dengan alasan singkat.",
          svg: svgMockup(
            "Menu Saran Belanja",
            `<rect x="12" y="34" width="236" height="66" rx="8" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="22" y="50" fill="#172B4D" font-size="9.5" font-weight="700">Minyak Goreng 1 L (Sisa: 5 botol)</text>
             <text x="22" y="63" fill="#64748B" font-size="8">Saran beli: 24 botol · Perkiraan Rp 384.000</text>
             <rect x="22" y="72" width="96" height="22" rx="6" fill="#2F9E6E"/>
             <text x="70" y="86" text-anchor="middle" fill="#FFFFFF" font-size="8.5" font-weight="700">&#10003; Terima</text>
             <rect x="126" y="72" width="96" height="22" rx="6" fill="#FFFFFF" stroke="#D9534F"/>
             <text x="174" y="86" text-anchor="middle" fill="#D9534F" font-size="8.5" font-weight="700">&#10005; Tolak</text>`,
            "Barang yang diterima otomatis pindah ke Rencana Belanja"
          )
        },
        {
          judul: "Tambah barang lain di luar saran",
          teks: "Jika ingin membeli barang yang tidak masuk saran sistem, tekan + Tambah Barang Lain.",
          svg: svgMockup(
            "Tambah Barang Sendiri",
            `<rect x="12" y="34" width="118" height="24" rx="6" fill="#3F72B8"/>
             <text x="71" y="49" text-anchor="middle" fill="#FFFFFF" font-size="8.2" font-weight="700">+ Tambah Barang Lain</text>
             <rect x="12" y="64" width="236" height="36" rx="6" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="22" y="80" fill="#172B4D" font-size="8.5" font-weight="700">Pilih Barang: Gula Pasir 1 kg</text>
             <text x="22" y="93" fill="#64748B" font-size="8">Jumlah: 15 kg · Masuk ke Rencana Belanja</text>`,
            "Bebas tambah barang sesuai kebutuhan toko"
          )
        },
        {
          judul: "Periksa Rencana Belanja & Buat Pesanan",
          teks: "Di menu Rencana Belanja (tepat di bawah Saran Belanja), ubah jumlah atau hapus barang sebelum menekan Buat Pesanan.",
          svg: svgMockup(
            "Menu Rencana Belanja",
            `<rect x="12" y="34" width="236" height="34" rx="6" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="20" y="49" fill="#172B4D" font-size="8.8" font-weight="700">Gula Pasir 1 kg  |  15 kg  |  Rp 217.500</text>
             <text x="20" y="61" fill="#64748B" font-size="7.8">Supplier: UD Sumber Pangan</text>
             <rect x="12" y="74" width="110" height="26" rx="6" fill="#FFFFFF" stroke="#4F83CC"/>
             <text x="67" y="90" text-anchor="middle" fill="#335F9E" font-size="8.5" font-weight="700">+ Tambah Barang</text>
             <rect x="130" y="74" width="118" height="26" rx="6" fill="#3F72B8"/>
             <text x="189" y="90" text-anchor="middle" fill="#FFFFFF" font-size="8.5" font-weight="700">Buat Pesanan</text>`,
            "Tekan Buat Pesanan jika daftar belanja sudah sesuai"
          )
        }
      ]
    },
    {
      id: "pesanan",
      label: "5. Pesanan & Excel",
      ringkas: "Hubungi toko langganan lewat WhatsApp, catat barang tiba, dan unduh laporan Excel.",
      steps: [
        {
          judul: "Hubungi Toko Langganan via WhatsApp",
          teks: "Di Pesanan Berjalan, lihat nama toko, pemilik, dan nomor WA. Tekan Hubungi WhatsApp untuk kirim daftar pesanan.",
          svg: svgMockup(
            "Pesanan Berjalan",
            `<rect x="12" y="34" width="236" height="66" rx="8" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="22" y="49" fill="#172B4D" font-size="9.5" font-weight="700">UD Sumber Pangan (Pak Haji Ahmad)</text>
             <text x="22" y="62" fill="#64748B" font-size="8">WA: 0812-3456-7890 · Total Rp 1.297.500</text>
             <rect x="22" y="71" width="112" height="22" rx="6" fill="#16A34A"/>
             <text x="78" y="85" text-anchor="middle" fill="#FFFFFF" font-size="8.2" font-weight="700">Chat WhatsApp</text>
             <rect x="140" y="71" width="98" height="22" rx="6" fill="#3F72B8"/>
             <text x="189" y="85" text-anchor="middle" fill="#FFFFFF" font-size="8.2" font-weight="700">Barang Tiba</text>`,
            "Kirim pesan langsung atau lewat pratinjau Bot WA"
          )
        },
        {
          judul: "Tekan Barang Sudah Tiba saat kiriman datang",
          teks: "Saat kurir toko langganan mengantar barang, tekan Barang Sudah Tiba agar stok toko bertambah otomatis.",
          svg: svgMockup(
            "Konfirmasi Barang Tiba",
            `<rect x="12" y="34" width="236" height="36" rx="6" fill="#E8F6EF" stroke="#2F9E6E"/>
             <text x="22" y="50" fill="#1B7550" font-size="9" font-weight="700">&#10003; Pesanan PO-2026-015 Sudah Tiba</text>
             <text x="22" y="62" fill="#1B7550" font-size="8">Stok Susu UHT (+12) &amp; Deterjen (+10) bertambah</text>
             <rect x="12" y="76" width="236" height="24" rx="6" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="130" y="91" text-anchor="middle" fill="#64748B" font-size="8">Pesanan otomatis pindah ke Riwayat Pesanan</text>`,
            "Tidak perlu input stok manual lagi saat pesanan tiba"
          )
        },
        {
          judul: "Download Laporan Excel di Riwayat Pesanan",
          teks: "Buka tab Pesanan yang Telah Dibuat untuk melihat total belanja per toko dan unduh file Excel.",
          svg: svgMockup(
            "Pesanan yang Telah Dibuat",
            `<rect x="12" y="34" width="112" height="32" rx="6" fill="#EAF3FF" stroke="#4F83CC"/>
             <text x="20" y="48" fill="#172B4D" font-size="8" font-weight="700">UD Sumber Pangan</text>
             <text x="20" y="59" fill="#335F9E" font-size="8.5" font-weight="800">Total: Rp 3.748.000</text>
             <rect x="132" y="34" width="116" height="32" rx="6" fill="#2F9E6E"/>
             <text x="190" y="53" text-anchor="middle" fill="#FFFFFF" font-size="8.5" font-weight="700">Download Excel (.xlsx)</text>
             <rect x="12" y="72" width="236" height="28" rx="6" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="22" y="89" fill="#64748B" font-size="8">Berisi rincian barang, harga, toko &amp; rekap per toko</text>`,
            "File Excel langsung terunduh ke laptop atau HP Anda"
          )
        }
      ]
    },
    {
      id: "harga",
      label: "6. Harga & Prediksi",
      ringkas: "Cek seluruh harga produk, arahkan kursor ke pilihan prediksi, lalu pilih harga terbaik.",
      steps: [
        {
          judul: "Cari & gulir daftar Harga Produk",
          teks: "Gulir daftar produk di sebelah kiri (layar utama tetap diam) atau ketik nama barang untuk mencarinya.",
          svg: svgMockup(
            "Daftar Harga Produk",
            `<rect x="12" y="34" width="110" height="66" rx="6" fill="#FFFFFF" stroke="#4F83CC"/>
             <rect x="18" y="40" width="98" height="16" rx="4" fill="#EAF3FF"/>
             <text x="24" y="51" fill="#172B4D" font-size="8" font-weight="700">Minyak Goreng 1 L</text>
             <text x="24" y="68" fill="#64748B" font-size="7.8">Saat ini: Rp 18.000</text>
             <text x="24" y="80" fill="#2F9E6E" font-size="7.8" font-weight="700">Saran: Rp 19.000</text>
             <rect x="130" y="34" width="118" height="66" rx="6" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="138" y="50" fill="#172B4D" font-size="8.5" font-weight="700">Prediksi Harga</text>
             <text x="138" y="64" fill="#64748B" font-size="7.5">Pilih produk di kiri untuk</text>
             <text x="138" y="74" fill="#64748B" font-size="7.5">lihat arti &amp; dampaknya</text>`,
            "Hanya daftar barang yang bergulir, menu kiri tetap diam"
          )
        },
        {
          judul: "Arahkan kursor / klik pilihan Prediksi Harga",
          teks: "Setiap pilihan prediksi menjelaskan arti dan dampaknya bagi untung dan ramainya pembeli.",
          svg: svgMockup(
            "Pilihan Prediksi Harga",
            `<rect x="12" y="34" width="74" height="32" rx="6" fill="#FFFFFF" stroke="#CBD5E1"/>
             <text x="49" y="48" text-anchor="middle" fill="#172B4D" font-size="7.5" font-weight="700">Harga Hemat</text>
             <text x="49" y="59" text-anchor="middle" fill="#4F83CC" font-size="8.5" font-weight="800">Rp 18.000</text>
             <rect x="93" y="34" width="74" height="32" rx="6" fill="#E8F6EF" stroke="#2F9E6E" stroke-width="1.5"/>
             <text x="130" y="48" text-anchor="middle" fill="#1B7550" font-size="7.5" font-weight="700">Saran Sistem</text>
             <text x="130" y="59" text-anchor="middle" fill="#1B7550" font-size="8.5" font-weight="800">Rp 19.000</text>
             <rect x="174" y="34" width="74" height="32" rx="6" fill="#FFFFFF" stroke="#CBD5E1"/>
             <text x="211" y="48" text-anchor="middle" fill="#172B4D" font-size="7.5" font-weight="700">Untung Besar</text>
             <text x="211" y="59" text-anchor="middle" fill="#E58A2E" font-size="8.5" font-weight="800">Rp 20.000</text>
             <rect x="12" y="72" width="236" height="28" rx="6" fill="#F8FAFC" stroke="#CBD5E1"/>
             <text x="20" y="88" fill="#172B4D" font-size="7.8">Arti: Seimbang antara untung &amp; daya beli pelanggan</text>`,
            "Keterangan berubah otomatis saat kursor diarahkan"
          )
        },
        {
          judul: "Terapkan harga pilihan ke kasir",
          teks: "Tekan tombol Pakai Harga atau ketik angka sendiri lalu tekan Pasang Manual. Harga kasir langsung berubah.",
          svg: svgMockup(
            "Terapkan Harga Baru",
            `<rect x="12" y="40" width="94" height="24" rx="6" fill="#FFFFFF" stroke="#CBD5E1"/>
             <text x="22" y="55" fill="#172B4D" font-size="8.5">Rp 19.000</text>
             <rect x="112" y="40" width="60" height="24" rx="6" fill="#FFFFFF" stroke="#CBD5E1"/>
             <text x="142" y="55" text-anchor="middle" fill="#172B4D" font-size="7.8" font-weight="700">Manual</text>
             <rect x="12" y="72" width="236" height="26" rx="7" fill="#3F72B8"/>
             <text x="130" y="88" text-anchor="middle" fill="#FFFFFF" font-size="8.8" font-weight="700">Pakai Harga Rp 19.000</text>`,
            "Harga baru langsung aktif di menu Catat Penjualan"
          )
        }
      ]
    },
    {
      id: "untung",
      label: "7. Untung Rugi",
      ringkas: "Pilih bulan untuk melihat uang masuk, pengeluaran, keuntungan, dan kerugian toko.",
      steps: [
        {
          judul: "Pilih bulan laporan yang ingin dilihat",
          teks: "Gunakan pilihan Bulan di bagian atas untuk berpindah antar-bulan dengan cepat.",
          svg: svgMockup(
            "Pilih Bulan Laporan",
            `<rect x="12" y="36" width="236" height="28" rx="7" fill="#FFFFFF" stroke="#4F83CC" stroke-width="1.5"/>
             <text x="24" y="54" fill="#172B4D" font-size="9" font-weight="700">Pilih Bulan: November 2026 &#9662;</text>
             <rect x="12" y="72" width="114" height="28" rx="6" fill="#EAF3FF" stroke="#4F83CC"/>
             <text x="69" y="89" text-anchor="middle" fill="#335F9E" font-size="8" font-weight="700">Uang Masuk: Rp 47 jt</text>
             <rect x="134" y="72" width="114" height="28" rx="6" fill="#FFF2E1" stroke="#E58A2E"/>
             <text x="191" y="89" text-anchor="middle" fill="#9A5410" font-size="8" font-weight="700">Keluar: Rp 42,7 jt</text>`,
            "Setiap bulan memiliki rincian pemasukan & pengeluaran"
          )
        },
        {
          judul: "Catat pengeluaran rutin toko",
          teks: "Tekan + Catat Pengeluaran untuk memasukkan biaya listrik, sewa kios, gaji, atau plastik belanja.",
          svg: svgMockup(
            "Catat Pengeluaran Toko",
            `<rect x="136" y="34" width="112" height="24" rx="6" fill="#3F72B8"/>
             <text x="192" y="49" text-anchor="middle" fill="#FFFFFF" font-size="8" font-weight="700">+ Catat Pengeluaran</text>
             <rect x="12" y="66" width="236" height="34" rx="6" fill="#FFFFFF" stroke="#E3E9F1"/>
             <text x="22" y="80" fill="#172B4D" font-size="8.2" font-weight="700">Listrik &amp; Air · Rp 485.000</text>
             <text x="22" y="92" fill="#64748B" font-size="7.8">Sewa Kios · Rp 1.500.000</text>`,
            "Catat pengeluaran agar hitungan untung bersih tepat"
          )
        },
        {
          judul: "Baca keuntungan bersih & kerugian barang",
          teks: "Kotak hijau menunjukkan keuntungan bersih toko, sedangkan kotak merah menunjukkan rugi barang rusak/kedaluwarsa.",
          svg: svgMockup(
            "Untung & Rugi Bersih",
            `<rect x="12" y="40" width="114" height="54" rx="8" fill="#E8F6EF" stroke="#2F9E6E" stroke-width="1.5"/>
             <text x="22" y="58" fill="#1B7550" font-size="8.2" font-weight="700">Keuntungan Bersih</text>
             <text x="22" y="78" fill="#1B7550" font-size="11" font-weight="800">Rp 4.195.000</text>
             <rect x="134" y="40" width="114" height="54" rx="8" fill="#FDECEB" stroke="#D9534F" stroke-width="1.5"/>
             <text x="144" y="58" fill="#AE2F2B" font-size="8.2" font-weight="700">Kerugian Barang</text>
             <text x="144" y="78" fill="#AE2F2B" font-size="11" font-weight="800">Rp 122.500</text>`,
            "Pantau keuntungan bersih setiap akhir bulan"
          )
        }
      ]
    }
  ];

  const INFO_HALAMAN = {
    Beranda: "Ringkasan kondisi toko hari ini. Grafik di kiri bisa diarahkan kursornya untuk melihat angka harian, ganti periode, dan pindah jenis data.",
    Jual: "Catat barang yang dibeli pelanggan. Stok otomatis berkurang sesuai barang yang terjual.",
    Stok: "Pantau seluruh persediaan barang yang dibagi menjadi 3 kategori jelas: Stok Aman, Hampir Habis, dan Mendekati Kedaluwarsa.",
    SaranBelanja: "Daftar barang yang disarankan sistem untuk segera dibeli. Anda bisa memilih Terima (masuk ke Rencana Belanja) atau Tolak dengan alasan sederhana.",
    RencanaBelanja: "Daftar belanja yang sudah Anda setujui. Ubah jumlah, tambah, atau hapus barang sebelum menekan Buat Pesanan.",
    Pesanan: "Kelola pesanan yang sedang berjalan ke toko langganan lewat WhatsApp, tandai barang tiba, dan download laporan Excel per toko.",
    Harga: "Atur harga seluruh barang toko. Gulir daftar produk di kiri, lalu klik atau arahkan kursor pada pilihan Prediksi Harga untuk melihat arti dan dampaknya.",
    Untung: "Pilih bulan untuk melihat total uang masuk, pengeluaran toko, keuntungan bersih, dan kerugian barang kedaluwarsa.",
    Panduan: "Panduan langkah demi langkah lengkap dengan contoh gambar tampilan aplikasi."
  };

  global.DemandWiseGuides = {
    GUIDE_SECTIONS,
    INFO_HALAMAN
  };
})(window);
