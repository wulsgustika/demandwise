"""
server.py - Jembatan HTTP / REST API untuk menghubungkan DemandWise_Frontend dengan backend/api.py.
Jalankan:
    python server.py
Lalu buka di browser:
    http://localhost:8000
"""

from __future__ import annotations

import json
import mimetypes
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

# Pastikan root project berada di sys.path
BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from backend import api  # noqa: E402

# Lokasi folder DemandWise_Frontend (di dalam folder backend)
DEFAULT_FRONTEND_DIR = BASE_DIR / "frontend"
FRONTEND_DIR = Path(os.environ.get("DEMANDWISE_FRONTEND_DIR", str(DEFAULT_FRONTEND_DIR))).resolve()

PORT = int(os.environ.get("DEMANDWISE_PORT", "8000"))


def json_default(obj):
    if hasattr(obj, "isoformat"):
        return obj.isoformat()
    return str(obj)


class DemandWiseHandler(BaseHTTPRequestHandler):
    server_version = "DemandWiseHTTP/1.0"

    def _send_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")

    def _send_json(self, status: int, payload):
        body = json.dumps(payload, default=json_default, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        if path.startswith("/api/"):
            return self._handle_api_get(path, qs)

        return self._serve_static(path)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        if path.startswith("/api/"):
            return self._handle_api_post(path)
        self._send_json(404, {"ok": False, "pesan": "Endpoint tidak ditemukan."})

    def _handle_api_get(self, path: str, qs: dict):
        try:
            if path == "/api/health":
                return self._send_json(200, {"ok": True, "status": "Backend DemandWise aktif"})
            if path == "/api/session":
                token = (qs.get("token") or [""])[0]
                return self._send_json(200, {"ok": True, "data": api.cek_sesi(token) if token else None})
            if path == "/api/dashboard":
                return self._send_json(200, {"ok": True, "data": api.get_ringkasan_dashboard()})
            if path == "/api/produk":
                return self._send_json(200, {"ok": True, "data": api.get_produk()})
            if path == "/api/stok-status":
                return self._send_json(200, {"ok": True, "data": api.get_stok_status()})
            if path == "/api/rekomendasi-pembelian":
                return self._send_json(200, {"ok": True, "data": api.get_rekomendasi_pembelian()})
            if path == "/api/rekomendasi-harga":
                pid = qs.get("produk_id", [None])[0]
                return self._send_json(200, {"ok": True, "data": api.get_rekomendasi_harga(int(pid)) if pid else []})
            if path == "/api/laporan-laba":
                bulan = (qs.get("bulan") or [None])[0]
                return self._send_json(200, {"ok": True, "data": api.get_laporan_laba(bulan)})
            if path == "/api/evaluasi-model":
                return self._send_json(200, {"ok": True, "data": api.get_evaluasi_model()})
            return self._send_json(404, {"ok": False, "pesan": f"Endpoint GET {path} tidak dikenal."})
        except Exception as exc:
            return self._send_json(500, {"ok": False, "pesan": str(exc)})

    def _handle_api_post(self, path: str):
        try:
            body = self._read_json_body()
            if path == "/api/login":
                res = api.login(body.get("identifier", ""), body.get("password", ""))
                return self._send_json(200, {"ok": bool(res), "data": res})
            if path == "/api/register":
                res = api.daftar_akun(
                    nama_usaha=body.get("namaUsaha", ""),
                    nama_pemilik=body.get("namaPemilik", ""),
                    email=body.get("email", ""),
                    username=body.get("username", ""),
                    password=body.get("password", ""),
                )
                return self._send_json(200, {"ok": True, "data": res})
            if path == "/api/logout":
                token = body.get("token", "")
                if token:
                    api.cabut_sesi(token)
                return self._send_json(200, {"ok": True})
            if path == "/api/penjualan":
                res = api.simpan_penjualan(body.get("items", []))
                return self._send_json(200, {"ok": True, "data": res})
            if path == "/api/produk":
                res = api.tambah_produk(body)
                return self._send_json(200, {"ok": True, "data": res})
            if path == "/api/biaya":
                res = api.simpan_biaya(body)
                return self._send_json(200, {"ok": True, "data": res})
            if path == "/api/harga/setujui":
                res = api.setujui_harga(body.get("produkId"), body.get("harga"))
                return self._send_json(200, {"ok": True, "data": res})
            if path == "/api/harga/manual":
                res = api.ubah_harga_manual(body.get("produkId"), body.get("harga"))
                return self._send_json(200, {"ok": True, "data": res})
            if path == "/api/koreksi":
                res = api.simpan_koreksi(
                    body.get("produkId"),
                    body.get("koreksi"),
                    body.get("alasan", ""),
                )
                return self._send_json(200, {"ok": True, "data": res})
            return self._send_json(404, {"ok": False, "pesan": f"Endpoint POST {path} tidak dikenal."})
        except Exception as exc:
            return self._send_json(500, {"ok": False, "pesan": str(exc)})

    def _serve_static(self, path: str):
        if not FRONTEND_DIR.exists():
            return self._send_json(500, {"ok": False, "pesan": f"Folder frontend tidak ditemukan: {FRONTEND_DIR}"})

        rel = path.lstrip("/") or "index.html"
        target = (FRONTEND_DIR / rel).resolve()
        if not str(target).startswith(str(FRONTEND_DIR)) or not target.is_file():
            target = FRONTEND_DIR / "index.html"

        mime, _ = mimetypes.guess_type(str(target))
        data = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def main():
    print(f"Menjalankan DemandWise Server di http://localhost:{PORT}")
    print(f"Frontend: {FRONTEND_DIR}")
    server = ThreadingHTTPServer(("0.0.0.0", PORT), DemandWiseHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer dihentikan.")
        server.server_close()


if __name__ == "__main__":
    main()
