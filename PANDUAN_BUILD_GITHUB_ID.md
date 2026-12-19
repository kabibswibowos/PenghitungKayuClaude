# Build APK Penghitung Kayu PT. Belgindo Raya (GitHub Actions)

Hanya **2 secret**: `KEYSTORE_PASSWORD` dan `KEYSTORE_BASE64`. Tidak perlu key alias maupun key password
(alias `belgindo` dan password kunci sudah diatur otomatis).

1. Upload seluruh isi zip ke repo GitHub (pastikan folder `.github/workflows` berisi
   `1-buat-keystore.yml` dan `2-build-apk.yml`; tidak boleh ada workflow lain).
2. Settings → Secrets and variables → Actions → buat secret **KEYSTORE_PASSWORD** (password bebas, catat).
3. Actions → **1 - Buat keystore (sekali saja)** → Run workflow. Unduh artifact `keystore-rahasia`
   (isinya `keystore.b64.txt`), lalu simpan cadangannya di tempat aman.
4. Buat secret **KEYSTORE_BASE64** dengan isi teks `keystore.b64.txt`.
5. Actions → **2 - Build APK** → Run workflow. Unduh artifact `penghitung-kayu-apk` (isi: file APK).
6. Pasang APK di HP (izinkan instal dari sumber tidak dikenal).

Opsional: Variable `VERSION_NAME` (mis. `1.0.1`) untuk nomor versi; kode versi naik otomatis.
Jangan jalankan workflow 1 lagi setelah `KEYSTORE_BASE64` ada, karena keystore baru membuat APK lama tidak bisa di-update.

| Isi proyek | Fungsi |
|---|---|
| `app/src/main/assets/kayu.js` | Semua rumus (port dari `kalkulator_kayu.py` revisi4) |
| `app/src/main/assets/index.html`, `style.css`, `app.js` | Tampilan |
| `app/src/main/java/.../MainActivity.java` | Pembungkus WebView + salin clipboard |
| `app/build.gradle` | Paket `com.belgindo.penghitungkayu`, versi, tanda tangan |
