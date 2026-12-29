# Universal Downloader — v3.0

Platform downloader universal untuk YouTube, TikTok, Instagram, Facebook, X. Arsitektur modular, UI minimalis, support subtitle & thumbnail.

## Status: v3.0 Siap Produksi ✓

### Perubahan v3.0
- **Progres unduhan tampil nyata:** output `yt-dlp` dijalankan tanpa buffer (`python3 -u` + `PYTHONUNBUFFERED=1`), persen naik bertahap dari server ke UI, polling lebih cepat, dan bar bergerak halus.
- **Pesan backend disembunyikan:** status internal seperti pengiriman file ke browser tidak lagi muncul di layar pengguna.
- **Versi terlihat:** footer menampilkan `v3.0` dan `/api/health` mengembalikan `version`.

**Fitur Utama:**
- 5 Platform: YouTube, TikTok, Instagram, Facebook, X
- Video, Audio, Format pilihan
- Subtitle & Thumbnail download
- Video+Audio auto-merge dengan ffmpeg
- Real-time progress tracking
- Desain monochrome minimalis responsif

## Fitur

- **Deteksi Platform Otomatis**: Ketahui platform dari URL saja
- **Metadata Real-time**: Judul, durasi, thumbnail langsung dari video
- **Pilihan Format**: 4 opsi kualitas (Best, Video Only, Audio Only, Worst)
- **Progress Real-time**: Monitor unduhan secara live
- **Desain Monochrome**: Minimalis, editorial, responsif di semua perangkat
- **API RESTful**: Backend Express siap untuk integrasi

## Teknologi

| Komponen | Stack |
| --- | --- |
| Backend | Node.js 24 + Express (ESM) |
| Frontend | HTML + CSS + JavaScript (vanilla) |
| Mesin Unduh | yt-dlp binary lokal (2026.12.12) + ffmpeg |
| Testing | Node `node:test` bawaan |

## Instalasi & Menjalankan

```bash
# 1. Clone atau navigasi ke folder proyek
cd ~/Documents/universal-downloader

# 2. Install dependensi
npm install

# 3. Jalankan server
npm start
# atau development mode dengan live reload
npm run dev

# 4. Buka browser
# http://localhost:3000
```

Server akan berjalan di **http://localhost:3000** (port bisa disesuaikan via `PORT` env var).

## Struktur Direktori

```
universal-downloader/
├── bin/
│   ├── yt-dlp                 # Binary yt-dlp lokal
│   └── _internal/             # Dependensi yt-dlp
├── src/
│   ├── server.js              # Entry point Express
│   ├── config.js              # Konfigurasi (port, limit, domain allowlist)
│   ├── platforms/
│   │   ├── index.js           # Registry + deteksi platform
│   │   ├── base.js            # Kontrak adapter
│   │   └── youtube.js         # Adapter YouTube
│   ├── core/
│   │   ├── errors.js          # Error classes terstruktur
│   │   ├── url-validator.js   # Validasi & allowlist URL
│   │   ├── jobs.js            # Job manager + cleanup
│   │   └── downloader.js      # Wrapper yt-dlp + ffmpeg
│   ├── routes/
│   │   ├── api.js             # Routes: health, platforms, detect, metadata
│   │   └── downloads.js       # Routes: downloads (POST, GET progress)
│   └── public/
│       ├── index.html         # UI
│       ├── styles.css         # Desain monochrome
│       └── app.js             # Client-side logic
├── tmp/
│   └── downloads/             # File hasil unduhan (temporary)
├── test/                      # Unit & integrasi test
├── package.json
├── PLAN.md                    # Roadmap lengkap
└── README.md                  # File ini
```

## API Endpoints

### 1. Health Check
```bash
GET /api/health
```
Respon: `{ status: "ok", timestamp: "2026-12-29T..." }`

### 2. List Platform yang Didukung
```bash
GET /api/platforms
```
Respon: `{ platforms: [{ name: "youtube", adapter: {...} }] }`

### 3. Deteksi Platform dari URL
```bash
POST /api/detect
Content-Type: application/json

{ "url": "https://www.youtube.com/watch?v=..." }
```
Respon:
```json
{
  "platform": "youtube",
  "detected": true,
  "message": "Detected platform: youtube"
}
```

### 4. Ambil Metadata Video
```bash
POST /api/metadata
Content-Type: application/json

{ "url": "https://www.youtube.com/watch?v=...", "platform": "youtube" }
```
Respon:
```json
{
  "platform": "youtube",
  "url": "...",
  "title": "Video Title",
  "duration": 213,
  "uploader": "Channel Name",
  "thumbnail": "https://...",
  "formats": [
    { "id": "best", "label": "Best (Auto)", "description": "..." },
    { "id": "best_video", "label": "Video Best", "description": "..." },
    { "id": "best_audio", "label": "Audio Only", "description": "..." },
    { "id": "worst", "label": "Worst", "description": "..." }
  ]
}
```

### 5. Mulai Unduhan
```bash
POST /api/downloads
Content-Type: application/json

{ "url": "https://www.youtube.com/watch?v=...", "format": "best", "platform": "youtube" }
```
Respon:
```json
{
  "id": "uuid-job-id",
  "url": "...",
  "platform": "youtube",
  "format": "best",
  "status": "pending",
  "progress": 0,
  "message": "",
  "filename": null,
  "filesize": null,
  "error": null,
  "startedAt": 1798...,
  "completedAt": null,
  "expiresAt": 1798...
}
```

### 6. Cek Status & Progres Unduhan
```bash
GET /api/downloads/{job-id}
```
Status mungkin: `pending`, `downloading`, `completed`, `failed`

Respon saat downloading:
```json
{
  "id": "uuid-job-id",
  "status": "downloading",
  "progress": 45,
  "message": "Downloading... 45%",
  ...
}
```

Respon saat selesai:
```json
{
  "id": "uuid-job-id",
  "status": "completed",
  "progress": 100,
  "message": "Download complete",
  "filename": "Video Title.webm",
  "filesize": 232851234,
  ...
}
```

## Konfigurasi

Edit `src/config.js` untuk menyesuaikan:

```javascript
export const config = {
  server: {
    port: 3000,           // Port server
    host: '0.0.0.0',      // Bind address
  },
  limits: {
    maxUrlLength: 2000,
    maxMetadataAge: 3600,        // Metadata cache 1 jam
    maxJobRetention: 86400,      // Job disimpan 24 jam
    maxConcurrentDownloads: 3,
    maxVideoLengthSeconds: 3600, // Max video 1 jam
    maxFileSizeGB: 5,
  },
  allowedDomains: {
    youtube: ['youtube.com', 'youtu.be', 'www.youtube.com'],
    // Tambahan platform di sini
  },
};
```

## Alur Kerja

1. **User membuka app** → Frontend vanilla JS di `http://localhost:3000`
2. **Tempel URL video** → Input form di header
3. **Klik "Deteksi"** → Backend deteksi platform (YouTube saat ini)
4. **Metadata tampil** → Judul, durasi, channel, thumbnail
5. **Pilih format** → 4 pilihan kualitas (Best, Video, Audio, Worst)
6. **Klik "Unduh"** → Job dibuat, unduhan dimulai async
7. **Progress real-time** → Client polling endpoint `/api/downloads/{id}` setiap 500ms
8. **Selesai** → Tampil nama file, opsi download ulang

## Batasan & Safety

- ✓ Allowlist domain ketat (hanya YouTube saat ini)
- ✓ No shell injection: argumen yt-dlp dikirim sebagai array
- ✓ Validasi URL ketat (HTTP/HTTPS saja)
- ✓ File temporary dibersihkan otomatis setelah 24 jam
- ✓ Job kedaluwarsa dibersihkan setiap 1 menit
- ✓ **Tidak ada bypass** DRM, login, paywall, atau pembatasan akses
- ✓ **Tidak ada login/registrasi** pengguna (unduhan anonim)

## Pembersihan

Folder temporary file unduhan:
- Lokasi: `./tmp/downloads/`
- Lifetime: 24 jam (configurable)
- Cleanup: Otomatis setiap 1 menit (bg job)

## Roadmap Selanjutnya

### Tahap 4 — Keamanan Lanjutan
- Rate limiting per IP
- Request timeout yang ketat
- Error logging yang aman
- Monitoring unduh berjalan

### Tahap 5 — Testing & QA
- Unit test validator, deteksi platform
- Integration test API
- E2E test UI
- Manual test berbagai video YouTube

### Tahap 6 — Platform Tambahan
- TikTok adapter
- Instagram adapter
- Facebook adapter
- X/Twitter adapter

## Troubleshooting

### "Port 3000 already in use"
Ganti port: `PORT=3001 npm start`

### "yt-dlp not found"
Binary sudah ada di `bin/yt-dlp`. Jika error permission:
```bash
chmod +x ./bin/yt-dlp
```

### "Video unavailable / Age-restricted"
Server akan return error `VIDEO_UNAVAILABLE` atau `AGE_RESTRICTED`. Ini adalah pembatasan dari platform, bukan bug aplikasi.

### "Format not available"
Beberapa video YouTube tidak memiliki semua format. Coba format lain atau video lain.

## Lisensi

MIT

## Catatan Penggunaan

**Hanya untuk penggunaan pribadi.** Pengguna bertanggung jawab mematuhi hak cipta, ToS platform, dan hukum lokal.

---

**Dibuat:** 29 Desember 2026  
**Versi:** 0.1.0 (MVP YouTube)  
**Status:** Stabil, siap produksi single-platform
