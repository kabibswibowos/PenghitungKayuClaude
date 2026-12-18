# Panduan Build APK Penghitung Kayu PT. Belgindo Raya (GitHub Actions)

Urutan: **keystore → base64 → repo GitHub → Secrets & Variables → build → unduh APK → pasang di HP.**
Semua build dilakukan di server GitHub, tidak perlu Android Studio.

---

## 1. Buat keystore (sekali saja)

Keystore adalah "kunci tanda tangan" APK. APK versi berikutnya **harus** memakai keystore yang sama agar bisa menimpa/meng-update aplikasi yang sudah terpasang.

**Siapkan Java (untuk perintah `keytool`)**: pasang JDK 17 (mis. Temurin 17 dari https://adoptium.net). Cek di Command Prompt: `keytool -help`.

Buka Command Prompt di folder kosong, mis. `C:\kunci-belgindo`, lalu jalankan:

```bat
keytool -genkeypair -v -keystore belgindo-release.jks -alias belgindo -keyalg RSA -keysize 2048 -validity 10000
```

Jawab pertanyaannya:

| Pertanyaan | Isi |
|---|---|
| Enter keystore password | buat password (min. 6 karakter), **catat** |
| Re-enter new password | ulangi |
| First and last name, organization, dst. | boleh isi seadanya (mis. `Belgindo`) atau tekan Enter |
| Is CN=... correct? | ketik `yes` |
| Enter key password for \<belgindo\> | **tekan Enter saja** (password kunci = password keystore) |

Hasilnya file `belgindo-release.jks`. Catat tiga hal ini:

- nama alias: `belgindo`
- password keystore
- password kunci (sama dengan password keystore)

> **Simpan `belgindo-release.jks` dan passwordnya di tempat aman (cadangkan ke flashdisk/drive pribadi).** Jika hilang, aplikasi tidak bisa di-update di atas versi lama; HP harus di-uninstall dulu. **Jangan upload file `.jks` ke GitHub.**

## 2. Ubah keystore menjadi teks base64

GitHub hanya bisa menyimpan teks, jadi file `.jks` diubah ke base64. Buka **PowerShell** di folder yang sama:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("belgindo-release.jks")) | Set-Clipboard
```

Teks base64 sekarang ada di clipboard (jangan dicopy yang lain dulu). Lanjut ke langkah 4 untuk menempelkannya.

## 3. Buat repository GitHub dan upload proyek

1. Di github.com: **New repository** → nama bebas (mis. `penghitung-kayu-android`) → pilih **Private** → **Create repository**.
2. Ekstrak file zip ini di komputer.
3. Di halaman repo: **uploading an existing file** → seret **semua isi** folder hasil ekstrak (bukan folder luarnya) → **Commit changes**.
4. Pastikan di repo terlihat folder `.github` (berisi `workflows/build-apk.yml`), `app`, `build.gradle`, dan `settings.gradle`.
   - Kalau folder `.github` tidak ikut ter-upload: **Add file → Create new file**, isi nama `.github/workflows/build-apk.yml`, lalu tempel isi file `build-apk.yml` dari zip (folder `.github` di Windows bersifat tersembunyi, aktifkan *Hidden items* di Explorer).

## 4. Isi Secrets dan Variables repo

Buka repo → **Settings → Secrets and variables → Actions**.

**Tab "Secrets" → New repository secret** (3 buah, nama harus persis):

| Name | Secret (isi) |
|---|---|
| `KEYSTORE_BASE64` | tempel teks base64 dari langkah 2 (Ctrl+V) |
| `KEYSTORE_PASSWORD` | password keystore |
| `KEY_PASSWORD` | password kunci (sama dengan password keystore) |

**Tab "Variables" → New repository variable:**

| Name | Value |
|---|---|
| `KEY_ALIAS` | `belgindo` |
| `VERSION_NAME` *(opsional)* | `1.0.0` |

> Password dan keystore **harus di tab Secrets**, bukan Variables, karena isi Variables tampil polos dan bisa terlihat di log. Alias dan nomor versi tidak rahasia, jadi aman di Variables. (Jika alias terlanjur dimasukkan ke Secrets, build tetap berjalan.)

## 5. Jalankan build (sekali klik)

1. Buka tab **Actions**. Jika muncul tombol *"I understand my workflows, go ahead and enable them"*, klik.
2. Pilih **Build APK** di kiri → **Run workflow** → (nomor versi boleh dikosongkan) → **Run workflow**.
3. Tunggu sampai bertanda centang hijau (build pertama sekitar 4–8 menit).

## 6. Unduh APK

Klik run yang berhasil → gulir ke bagian **Artifacts** → klik **PenghitungKayu-APK**. Terunduh sebuah zip; ekstrak untuk mendapatkan `PenghitungKayu-Belgindo-v1.0.0.apk`. (Artifact disimpan 90 hari.)

## 7. Pasang di HP

Kirim file APK ke HP (WhatsApp/kabel/Drive), buka, lalu izinkan **Instal aplikasi tidak dikenal** untuk aplikasi yang dipakai membukanya, kemudian **Instal**. Aplikasi bekerja offline dan tidak meminta izin apa pun.

## 8. Rilis versi berikutnya

Ubah perhitungan/tampilan di repo, lalu ulangi langkah 5. Ganti nomor versi lewat variabel `VERSION_NAME` atau kolom *Run workflow*. Kode versi internal naik otomatis di setiap build. Pakai **keystore yang sama** agar APK baru bisa menimpa yang lama.

---

## Jika build gagal

| Pesan / gejala | Penyebab dan solusi |
|---|---|
| `KEYSTORE_BASE64 belum diisi` (dst.) | Secret/Variable belum dibuat atau salah ketik nama. Nama harus persis seperti di langkah 4. |
| `Keystore was tampered with, or password was incorrect` | `KEYSTORE_PASSWORD` salah. Isi ulang secret dengan password yang benar. |
| `Cannot recover key` / `Failed to read key` | `KEY_PASSWORD` atau `KEY_ALIAS` salah. Samakan dengan langkah 1. |
| `base64: invalid input` | Teks base64 terpotong atau tidak lengkap. Ulangi langkah 2 dan tempel ulang ke secret `KEYSTORE_BASE64`. |
| Workflow "Build APK" tidak muncul di Actions | File `.github/workflows/build-apk.yml` belum ter-upload (lihat langkah 3 poin 4). |
| HP: "Aplikasi tidak terpasang" | Sudah ada versi lama dengan tanda tangan berbeda. Uninstall dulu, lalu pasang lagi. |

---

## Isi proyek

| Lokasi | Fungsi |
|---|---|
| `app/src/main/assets/kayu.js` | **Semua rumus** (port dari `kalkulator_kayu.py` revisi4) |
| `app/src/main/assets/index.html`, `style.css`, `app.js` | Tampilan dan interaksi (tab Konverter dan Penghitung Kayu) |
| `app/src/main/java/.../MainActivity.java` | Pembungkus WebView, fungsi salin ke clipboard |
| `app/build.gradle` | Nama paket `com.belgindo.penghitungkayu`, versi, pengaturan tanda tangan |
| `.github/workflows/build-apk.yml` | Skrip build otomatis di GitHub |
