# Repository Audit — UNISAFE

> **Phase 0** — Audit & Peta Repository  
> **Tanggal:** 2026-12-30  
> **Branch:** `feat/unisafe-platform-foundation`  
> **Commit dasar:** `5e80e2a` (main)

---

## 1. Ringkasan Eksekutif

`universal-downloader` adalah aplikasi web berbasis Node.js/Express (ESM) yang menyediakan downloader video/audio untuk 5 platform (YouTube, TikTok, Instagram, Facebook, X). Aplikasi ini menggunakan `yt-dlp` sebagai mesin unduhan utama, dengan arsitektur modular berbasis adapter per platform.

**Status saat audit:**
- Aplikasi downloader berfungsi penuh (v3.0.0)
- 30/30 tes unit/integrasi lulus
- Live di Railway (auto-deploy dari `main`)
- Working tree bersih, tidak ada perubahan belum di-commit

**Tujuan evolusi:** Mengubah aplikasi menjadi "Universal Digital Utility Platform" (UNISAFE) — bukan hanya downloader, tapi katalog tool utilitas digital yang lebih luas, tanpa mengubah fungsionalitas downloader yang sudah ada.

---

## 2. Struktur Repository

```
universal-downloader/
├── bin/
│ ├── yt-dlp (macOS binary, 10MB)
│ └── _internal/ (134 file: Python deps, dylib, Cryptodome)
├── docs/ (baru, kosong)
├── node_modules/ (tidak terlacak git)
├── src/
│ ├── config.js (konfigurasi aplikasi)
│ ├── server.js (Express entry point)
│ ├── core/
│ │ ├── downloader.js (yt-dlp spawn, progres parsing)
│ │ ├── errors.js (error classes & sanitasi)
│ │ ├── jobs.js (JobManager in-memory)
│ │ └── url-validator.js (validasi URL & allowlist domain)
│ ├── platforms/
│ │ ├── base.js (PlatformAdapter abstract)
│ │ ├── index.js (registry adapter)
│ │ ├── youtube.js
│ │ ├── tiktok.js
│ │ ├── instagram.js
│ │ ├── facebook.js
│ │ └── x.js
│ ├── routes/
│ │ ├── api.js (health, platforms, detect)
│ │ └── downloads.js (metadata, downloads, cancel)
│ └── public/
│ ├── index.html (UI shell downloader)
│ ├── styles.css (desain monokrom)
│ └── app.js (frontend logic, polling, animasi progres)
├── test/
│ ├── url-validator.test.js
│ ├── platform-detection.test.js
│ ├── jobs.test.js
│ ├── tiktok-and-errors.test.js
│ └── progress-streaming.test.js
├── tmp/ (file sementara, tidak terlacak)
├── Dockerfile
├── render.yaml
├── .replit
├── .dockerignore
├── .gitignore
├── package.json
├── package-lock.json
├── PLAN.md
├── README.md
└── LICENSE
```

---

## 3. Arsitektur & Alur Data

### 3.1 Arsitektur Lapisan

```
┌─────────────────────────────────────────────────────┐
│  Frontend (src/public/) — HTML/CSS/JS vanilla │
│  - index.html: UI shell downloader │
│  - styles.css: Desain monokrom minimalis │
│  - app.js: Fetch API, polling progres, animasi bar │
└────────────────────────┬────────────────────────────┘
│ HTTP/JSON (Express static serve)
┌─────────────────────────────────────────────────────┐
│  Backend (src/server.js) — Express ESM │
│  - Static serve: src/public/ │
│  - API routes: /api/* │
│  - Error handler middleware │
│  - Graceful shutdown (SIGTERM) │
└────────────────────────┬────────────────────────────┘
│ Internal routing
┌──────────────┬──────────────────────────────────────┐
│ api.js │ downloads.js │
│ - /health │ - /metadata │
│ - /platforms │ - /downloads │
│ - /detect │ - /downloads/:id │
│ │ - /downloads/:id/file │
│ │ - /downloads/:id/cancel │
└──────────────┴──────────────────────────────────────┘
│
┌─────────────────────────────────────────────────────┐
│  Core Logic │
│  - downloader.js: yt-dlp spawn, progres parsing │
│  - jobs.js: JobManager (in-memory Map, TTL 24h) │
│  - url-validator.js: URL parse, allowlist domain │
│  - errors.js: Custom error classes │
└─────────────────────────────────────────────────────┘
│
┌─────────────────────────────────────────────────────┐
│  Platform Adapters (src/platforms/) │
│  - base.js: PlatformAdapter (detect/validate/ │
│  getMetadata/buildDownloadArgs/parseDownloadError) │
│  - youtube.js, tiktok.js, instagram.js, │
│  facebook.js, x.js │
└─────────────────────────────────────────────────────┘
│
┌─────────────────────────────────────────────────────┐
│  External Tools │
│  - yt-dlp (python3 -m yt_dlp) │
│  - ffmpeg (video+audio merge) │
│  - Node.js >= 20 │
└─────────────────────────────────────────────────────┘
```

### 3.2 Kontrak API (tidak boleh diubah tanpa persetujuan)

| Method | Endpoint | Request Body | Response |
|--------|----------|-------------|----------|
| GET | `/api/health` | — | `{ status, version, timestamp }` |
| GET | `/api/platforms` | — | Daftar platform |
| POST | `/api/detect` | `{ url }` | `{ platform, valid, ... }` |
| POST | `/api/metadata` | `{ url, platform? }` | `{ title, duration, thumbnail, formats }` |
| POST | `/api/downloads` | `{ url, format, platform?, downloadSubtitle?, downloadThumbnail? }` | 201 `{ id, status, ... }` |
| GET | `/api/downloads/:id` | — | `{ id, status, progress, ... }` |
| GET | `/api/downloads/:id/file` | — | File attachment (stream) |
| POST | `/api/downloads/:id/cancel` | — | `{ id, status, ... }` |

### 3.3 Alur Downloader

1. **Input URL** → UI mengirim `POST /api/detect`
2. **Validasi** → `url-validator.js` cek format URL & allowlist domain
3. **Deteksi platform** → `platforms/index.js` pilih adapter yang cocok
4. **Metadata** → `downloader.extractMetadata()` via yt-dlp + `adapter.getMetadata()` untuk daftar format
5. **Mulai unduh** → `POST /api/downloads` → buat job, jalankan yt-dlp async (retry transient max 3x)
6. **Progres real-time** → UI polling `GET /api/downloads/:id` tiap 250ms, animasi bar halus (rAF)
7. **Selesai** → File di `tmp/downloads/` → UI fetch `GET /api/downloads/:id/file` → stream sebagai attachment
8. **Batal** → `POST /api/downloads/:id/cancel` → AbortController + cleanup job

### 3.4 Progres Parsing (v3.0)

- Python dijalankan dengan `python3 -u` + `PYTHONUNBUFFERED=1` (non-buffered output)
- `parseYtDlpProgress()` membaca baris streaming dari stderr:
  - Format: `[download] 37.5% of ~10.00MiB at Unknown B/s` (dengan `~` untuk estimasi)
  - Format: `[download] 100.0% of 10.23MiB at 1.23MiB/s` (ukuran pasti)
  - Baris ringkasan akhir diabaikan (hanya untuk log backend)
- UI tidak menampilkan pesan internal backend (mis. "Mengirim file ke browser")

---

## 4. Platform yang Didukung (dari kode)

| Platform | Adapter | Deteksi | Format | Catatan |
|----------|---------|---------|--------|---------|
| YouTube | `youtube.js` | `youtube.com`, `youtu.be` | Best, Video Only, Audio Only, Worst + subtitle | Paling lengkap format |
| TikTok | `tiktok.js` | `vm.tiktok.com`, `vt.tiktok.com` | Best (No Watermark), Audio Only | Filter non-watermark aktif |
| Instagram | `instagram.js` | `instagram.com`, `instagr.am` | Best, Audio Only | Reels + post |
| Facebook | `facebook.js` | `facebook.com`, `fb.watch` | Best, Audio Only | |
| X (Twitter) | `x.js` | `twitter.com`, `x.com` | Best, Audio Only | |

**Adapter contract** (dari `base.js`):
- `detect(url)` → boolean
- `validate(url)` → `{ normalized, ...platformSpecific }`
- `getMetadata(validated)` → `{ platform, url, formats: [...] }`
- `buildDownloadArgs(validated, format)` → `string[]` (argumen yt-dlp)
- `parseDownloadError(err)` → `DownloadError`

---

## 5. Temuan & Risiko

### 5.1 Keamanan (sudah baik)
- ✅ Allowlist domain (hanya platform yang diizinkan)
- ✅ Validasi URL strict (HTTP/HTTPS only, max 2000 karakter)
- ✅ Argumen yt-dlp sebagai array (bukan shell string → anti command injection)
- ✅ Path traversal dicegah di endpoint file serve (`basename` + prefix check)
- ✅ Pesan error mentah disanitasi (`errorToJSON`)
- ✅ Tidak ada `.env`/secret yang terlacak di git
- ✅ JSON body limit 10KB

### 5.2 Keamanan (perlu perhatian)
- ⚠️ **Batasan config belum ditegakkan:** `maxConcurrentDownloads`, `maxVideoLengthSeconds`, `maxFileSizeGB`, `requestTimeoutMs` ada di `config.js` tapi tidak dipakai aktif di kode
- ⚠️ **Rate limiting tidak ada** — tidak ada proteksi terhadap abuse/flood API
- ⚠️ **Cleanup file temp tidak menyeluruh:** Job expired dihapus dari memori, tapi file fisik di `tmp/downloads/` tidak dihapus otomatis
- ⚠️ **Sisa file sementara:** `tmp/downloads/_v3probe.mp4` ada di disk (tidak terlacak git)

### 5.3 Kualitas Kode
- ✅ Arsitektur modular (adapter pattern untuk platform)
- ✅ Error handling konsisten (custom error classes)
- ✅ Progres parsing robust (support estimasi `~`, `Unknown B/s`, stderr fallback)
- ✅ Tes unit/integrasi lengkap (30/30 lulus)
- ⚠️ **Tidak ada tes end-to-end live** ke platform eksternal (verifikasi live dilakukan manual)
- ⚠️ **Tidak ada TypeScript/bundler** — murni vanilla JS (sesuai filosofi proyek, tapi perlu dipertimbangkan untuk skalabilitas)

### 5.4 Inefisiensi / Inkonsistensi
- ⚠️ **`bin/` terlacak di git (134 file, ~10MB):** Binary macOS + Python deps. Runtime aktual pakai `python3 -m yt_dlp` (pip install), jadi binari ini membingungkan dan membesarkan repo
- ⚠️ **`package-lock.json` versi tidak sinkron:** `package.json` = `3.0.0`, `package-lock.json` root = `0.2.0`
- ⚠️ **Pesan error tidak konsisten:** Beberapa pesan error Instagram/Facebook/X masih bahasa Inggris (UI menggunakan Indonesia)
- ⚠️ **`/api/platforms` mengembalikan objek adapter internal** (bukan data ringkas untuk UI)
- ⚠️ **Tidak ada folder `docs/`** — dokumentasi hanya `README.md` dan `PLAN.md` (keduanya masih framing "Universal Downloader" lama)

### 5.5 Deploy & Infrastruktur
- ✅ Railway live (auto-deploy dari `main`), health check `/api/health` OK
- ✅ `Dockerfile` lengkap (Node 20 + ffmpeg + Python + yt-dlp)
- ✅ `render.yaml` & `.replit` ada (opsional)
- ✅ `.dockerignore` & `.gitignore` cukup baik (tapi `.dockerignore` tidak exclude `bin/`)
- ⚠️ **Tidak ada CI/CD** (GitHub Actions, dll.)
- ⚠️ **Tidak ada monitoring/logging** (selain console.log)

---

## 6. Dependensi

### 6.1 Runtime Dependencies
| Package | Version | Purpose |
|---------|---------|---------|
| `express` | `^4.21.0` | Web framework |

### 6.2 System Dependencies (tidak di npm)
| Tool | Purpose | Install |
|------|---------|---------|
| `yt-dlp` | Mesin unduhan utama | `pip3 install yt-dlp` (Docker) atau binary lokal |
| `ffmpeg` | Video+audio merge | `apt-get install ffmpeg` (Docker) atau sistem |
| `python3` | Eksekusi yt-dlp | `apt-get install python3` (Docker) atau sistem |

### 6.3 Dev Dependencies
- **Tidak ada** (tes pakai `node:test` bawaan Node.js)

---

## 7. Rencana Evolusi ke UNISAFE Platform

### Prinsip
1. **Jangan ubah kontrak API downloader** — semua endpoint `/api/downloads/*` tetap berfungsi
2. **Jangan rewrite** — tetap Express + HTML/CSS/JS vanilla ESM
3. **Jangan ubah Docker/Railway/Replit/env** tanpa persetujuan eksplisit
4. **Jangan deploy** tanpa persetujuan eksplisit
5. **Tambah bertahap** — setiap fase harus bisa diuji dan di-revert

### Phase 1 — Fondasi UI & Shell Platform (Rencana)
**Tujuan:** Ubah tampilan dari "satu halaman downloader" menjadi "platform dengan navigasi & katalog tool", tanpa mengubah logika downloader.

**Yang akan dilakukan:**
1. Tambah shell navigasi (Home, Explore, Download Tools, About, Privacy, Terms, Contact)
2. Tambah design token editorial-minimal (background `#F3F2EE`, aksen `#315CFF`, radius minimal, tipografi tegas)
3. Pindahkan UI downloader ke halaman/kategori "Download Tools" sebagai fitur utama
4. Buat komponen kartu tool & layout workspace yang konsisten
5. Buat halaman Home dengan deskripsi platform & fitur

**Yang TIDAK akan diubah:**
- Semua route API (`/api/*`)
- Logika downloader (`src/core/`, `src/platforms/`)
- Kontrak respons API
- Docker/Railway/Replit config

**File yang akan ditambah/diubah:**
- `src/public/index.html` — tambah shell navigasi, section per tool
- `src/public/styles.css` — tambah design token, navigasi, layout workspace
- `src/public/app.js` — tambah routing halaman (tanpa ubah logika downloader)
- `docs/REPOSITORY_AUDIT.md` — dokumen audit ini

**Estimasi risiko:** Rendah (hanya UI/struktur, tidak sentuh logika backend)

### Phase 2 — Registry & Katalog Tool (Rencana)
**Tujuan:** Buat sistem registry tool pusat yang bisa menampilkan, mencari, dan memfilter tool utilitas.

**Yang akan dilakukan:**
1. Buat `src/tools/registry.js` — registry tool (id, slug, kategori, deskripsi, keyword, status, inputType, processingMode, route/view)
2. Tambah endpoint `GET /api/tools` — daftar tool yang `status: "stable"`
3. Tambah endpoint `GET /api/tools/:slug` — detail tool
4. Tambah pencarian/filter di UI
5. Tandai tool non-siap sebagai bukan "available"

**File yang akan ditambah/diubah:**
- `src/tools/registry.js` (baru)
- `src/routes/api.js` — tambah endpoint `/tools`
- `src/public/app.js` — tambah fetch & render katalog tool
- `src/public/index.html` — tambah section katalog

**Estimasi risiko:** Rendah (tambah fitur baru, tidak sentuh downloader)

### Phase 3 — MVP Tool Utilitas (Rencana)
**Tujuan:** Tambah tool utilitas browser-first yang aman & lokal (tanpa dependensi berat).

**Yang akan dilakukan (bertahap):**
1. **Batch 1 — Tool lokal 100%:** Text Editor, Developer Tools (JSON formatter, base64, URL encode/decode), Calculator
2. **Batch 2 — Tool image/browser:** Image compressor (Canvas), Image converter (WebP/PNG/JPEG)
3. **Batch 3 — Tool PDF (jika perlu):** PDF merge/split (pdf-lib, perlu cek lisensi/ukuran)

**Prinsip:**
- Tiap tool = modul independen + halaman workspace konsisten
- Tool lokal (browser-only) didahulukan, tool server-side hanya bila perlu
- Tidak ada tool "planned" yang ditampilkan sebagai "available"
- Tiap tool + tes + update katalog/docs

**Estimasi risiko:** Rendah-Sedang (tergantung kompleksitas tool)

### Phase 4 — Hardening & QA (Rencana)
**Tujuan:** Pastikan downloader tetap stabil, tool baru berfungsi, dan aplikasi siap produksi.

**Yang akan dilakukan:**
1. Regresi downloader — pastikan semua 30 tes tetap lulus
2. Tes per tool (unit + integrasi)
3. Cek aksesibilitas & mobile responsiveness
4. Perbaikan cleanup file temp & batasan aman
5. Update `README.md`, `CHANGELOG.md`

**Estimasi risiko:** Rendah (hanya QA & dokumentasi)

---

## 8. Approval yang Dibutuhkan

Sebelum melanjutkan ke Phase 1, saya membutuhkan konfirmasi:

1. ✅ **Setuju rencana fase di atas** (atau mau urutan/prioritas berbeda)?
2. ✅ **Branch kerja:** `feat/unisafe-platform-foundation` (sudah dibuat)
3. ✅ **Folder `docs/`** boleh ditambah (sudah dibuat)
4. ⏳ **Housekeeping yang belum dilakukan:**
  - Sinkronkan versi `package-lock.json` (3.0.0 vs 0.2.0)
  - Rapikan `tmp/downloads/_v3probe.mp4`
  - Putuskan nasib `bin/` yang terlacak (macOS binary, 134 file)
5. ⏳ **Phase 3:** Izinkan dependensi kecil yang sudah terverifikasi lisensi/ukuran bila perlu (contoh: pdf-lib untuk tool PDF) — konfirmasi per dependensi sebelum install
6. ✅ **Tidak ada perubahan deploy** (Railway/Docker/Replit/env) dan **tidak ada deploy sekarang**

---

## 9. Catatan Tambahan

### 9.1 File yang Perlu Keputusan
| File | Masalah | Opsi |
|------|---------|------|
| `bin/yt-dlp` + `_internal/` | 134 file terlacak, 10MB, macOS-only | A) Hapus dari git & `.gitignore` B) Biarkan (tidak mengganggu) C) Pindah ke release GitHub |
| `package-lock.json` | Versi root `0.2.0`, tidak sinkron `package.json` (`3.0.0`) | A) Regenerate `npm install` B) Update manual version di lock |
| `tmp/downloads/_v3probe.mp4` | Sisa file probe, tidak terlacak git | A) Hapus B) Tambah ke `.gitignore` (sudah tidak terlacak) |

### 9.2 Rekomendasi Jangka Panjang
1. Tambah CI/CD (GitHub Actions) untuk auto-test & auto-deploy ke Railway
2. Tambah monitoring/logging (Winston, Pino, atau layanan eksternal)
3. Pertimbangkan TypeScript untuk skalabilitas (bukan sekarang, nanti)
4. Tambah rate limiting (express-rate-limit) untuk proteksi API
5. Implementasi cleanup file temp otomatis (cron/interval di JobManager)

---

*Dokumen ini dibuat berdasarkan audit faktual repository `universal-downloader` pada 2026-12-30. Tidak ada perubahan kode, dependensi, atau deploy yang dilakukan.*
