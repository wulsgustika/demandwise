# DemandWise — Paket Streamlit Cloud dengan Frontend Terbaru

## Entry point deploy
- Main file path Streamlit Cloud: `app.py`
- Jangan arahkan deploy ke `server.py`.
- `app.py` menampilkan `frontend/index.html` terbaru melalui komponen HTML Streamlit.
- `app_streamlit_lama.py` menyimpan salinan antarmuka Streamlit lama sebagai cadangan.

## Struktur penting
- `frontend/`: HTML, CSS, JavaScript, dan aset frontend terbaru.
- `backend/`: kode backend Python asli, dipertahankan.
- `demandwise.sqlite`: database proyek asli, dipertahankan.
- `requirements.txt`: dependensi proyek.

## Catatan integrasi data — penting
Frontend HTML terbaru yang diberikan masih menggunakan data contoh lokal (`data-dummy.js`) dan `localStorage`. `api-adapter.js` belum mengimplementasikan koneksi penuh ke fungsi backend Python. Karena itu:
- Paket ini mengganti tampilan yang tampil di Streamlit dengan frontend terbaru.
- Backend dan database lama tetap disertakan dan tidak dihapus.
- Data dan aksi pada UI HTML belum boleh dianggap tersimpan ke database backend. Integrasi API penuh masih perlu dikerjakan terpisah.

## Deploy
1. Ekstrak ZIP.
2. Upload seluruh isi folder `demandwise` ke root repository GitHub (jangan membuat folder pembungkus tambahan).
3. Di Streamlit Community Cloud, pilih repository dan branch yang benar.
4. Isi **Main file path** dengan `app.py`.
5. Deploy atau reboot aplikasi.

`server.py` adalah server HTTP mandiri untuk pengembangan lokal, bukan entry point Streamlit Cloud.
