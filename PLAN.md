# UNIVERSAL DOWNLOADER — Rencana Proyek

## 1. Hasil Pemeriksaan Awal

- Folder `~/Documents/universal-downloader/` sebelumnya belum ada, jadi proyek dimulai dari nol di folder ini.
- Mesin: macOS 15.6, Apple Silicon (arm64).
- Tersedia: Node.js v24.15.0, npm 11.12.1, ffmpeg 9.0.2, git 2.39.5, Python 3.9.6.
- Belum tersedia: `yt-dlp` (akan dipasang sebagai binary lokal di dalam proyek, bukan global).
- Akses internet ke registry npm dan GitHub: tersedia.

## 2. Pilihan Teknologi

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Backend / API | Node.js 24 + Express (ESM, JavaScript) | Ringan, matang, mudah diuji, Node 24 sudah terpasang |
| Mesin unduhan | Binary `yt-dlp` lokal di `bin/` + `ffmpeg` sistem | Paling andal untuk YouTube, aktif diperbarui; diganti/ditambah adapter per platform |
| Frontend | HTML + CSS + JavaScript vanilla, disajikan backend | Tanpa build step, cepat, kontrol penuh untuk desain editorial monokrom |
| Testing | `node:test` bawaan Node + tes integrasi HTTP | Tanpa dependensi tambahan |

Catatan: pemasangan `yt-dlp` dilakukan sebagai file lokal di dalam folder proyek (tidak mengubah sistem global).

## 3. Arsitektur Modular

```
universal-downloader/
├── bin/                      # yt-dlp lokal (tidak di-commit)
├── docs/                     # rencana & catatan
├── src/
│   ├── server.js             # entry point Express
│   ├── config.js             # konfigurasi & batas aman
│   ├── platforms/
│   │   ├── index.js          # registry + deteksi platform dari URL
│   │   ├── youtube.js        # adapter YouTube (aktif)
│   │   └── base.js           # kontrak adapter (untuk platform berikutnya)
│   ├── core/
│   │   ├── url-validator.js  # validasi URL, blokir skema/domain asing
│   │   ├── metadata.js       # ambil judul, durasi, thumbnail, daftar format
│   │   ├── downloader.js     # proses unduh via yt-dlp (tanpa shell)
│   │   ├── jobs.js           # manajemen job, progres, TTL, pembersihan
│   │   └── errors.js         # error terstruktur
│   ├── routes/
│   │   ├── platforms.js      # GET /api/platforms, POST /api/detect
│   │   ├── metadata.js       # POST /api/metadata
│   │   └── downloads.js      # POST /api/downloads, GET progres, GET file
│   └── public/               # frontend statis
│       ├── index.html
│       ├── styles.css
│       └── app.js
├── test/                     # unit & integrasi
├── package.json
├── PLAN.md
└── README.md
```

Prinsip:
- Setiap platform punya adapter dengan kontrak sama: `detect(url)`, `validate(url)`, `getMetadata(url)`, `buildDownloadArgs(format)`.
- Menambah TikTok/Instagram/Facebook/X nanti cukup menambah adapter dan mendaftarkannya di registry.
- Backend tidak pernah menjalankan perintah lewat shell string; argumen dikirim sebagai array.
- File unduhan disimpan di folder sementara terisolasi dengan nama acak, lalu dihapus otomatis.
- Tidak ada login, registrasi, profil, atau dashboard pengguna.

## 4. Alur Pengguna

1. Tempel URL → backend mendeteksi platform dan memvalidasi.
2. Backend mengambil metadata (judul, durasi, thumbnail) dan daftar format.
3. Pengguna memilih format (kualitas video / audio saja).
4. Backend membuat job unduhan, mengirim progres (Server-Sent Events).
5. Setelah selesai, file diunduh lewat endpoint yang hanya melayani file milik job tersebut.
6. Job dan file dibersihkan otomatis setelah waktu tertentu.

## 5. Endpoint Awal yang Direncanakan

| Metode | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/health` | Cek status server |
| GET | `/api/platforms` | Daftar platform (aktif & segera hadir) |
| POST | `/api/detect` | Deteksi platform dari URL |
| POST | `/api/metadata` | Ambil metadata + daftar format |
| POST | `/api/downloads` | Mulai job unduhan |
| GET | `/api/downloads/:id` | Status & progres (SSE) |
| GET | `/api/downloads/:id/file` | Unduh hasil |

## 6. Roadmap

### Tahap 1 — Fondasi
- Inisialisasi `package.json`, server Express, health check, struktur folder modular.
- Pasang binary `yt-dlp` lokal di `bin/` dan verifikasi bisa dijalankan.

### Tahap 2 — Inti YouTube
- Deteksi platform + validasi URL.
- Adapter YouTube: metadata dan daftar format.
- Unduhan nyata via `yt-dlp` + `ffmpeg`, progres real-time.
- Uji dengan video YouTube publik.

### Tahap 3 — Antarmuka
- Desain monochrome minimalis editorial: putih, hitam, abu-abu; tipografi tegas; garis tipis; whitespace luas.
- Responsif untuk ponsel dan desktop.
- Alur: tempel URL → pratinjau → pilih format → progres → unduh.

### Tahap 4 — Keamanan & Ketahanan
- Allowlist domain platform, tolak URL tidak valid.
- Rate limit, batas ukuran/durasi, pembersihan file sementara dan job kedaluwarsa.
- Penanganan error yang jelas (video privat, dibatasi usia, butuh login, dsb.) tanpa menembus pembatasan akses.
- Tidak ada bypass DRM, autentikasi, paywall, atau pembatasan akses.

### Tahap 5 — Pengujian & Dokumentasi
- Unit test validator, deteksi platform, pemilihan format.
- Tes integrasi endpoint.
- Tes manual end-to-end YouTube.
- README: cara menjalankan, arsitektur, batasan.

### Tahap 6 — Platform Berikutnya (setelah MVP YouTube stabil)
- Adapter TikTok, Instagram, Facebook, X di atas kontrak adapter yang sama.
- Diaktifkan satu per satu setelah diuji nyata.

## 7. Batasan & Risiko

- YouTube dapat mengubah struktur halaman; `yt-dlp` perlu diperbarui berkala.
- Sebagian video memerlukan login, dibatasi usia, atau bersifat privat; aplikasi akan melaporkan error dengan jelas dan tidak mencoba melewatinya.
- Penggunaan pribadi: pengguna bertanggung jawab mematuhi hak cipta dan ketentuan layanan platform.
