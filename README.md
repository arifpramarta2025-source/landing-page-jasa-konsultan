# Template Landing Page Jasa Konsultan

Template landing page satu halaman untuk konsultan perorangan di bidang apa pun yang menawarkan konsultasi, workshop, dan mentoring. Berbahasa Indonesia, tanpa framework, tanpa pelacak, dan bisa dibuka langsung tanpa proses build.

Semua isi di sini adalah **contoh** ("Nama Anda", "Bidang Anda", "Logo Klien", angka "N+"). Ganti dengan data Anda sendiri.

## Isi halaman

- Hero dengan foto, angka ringkas, dan kredensial.
- Logo klien dan studi kasus dengan angka yang menghitung naik.
- Arsip pengalaman yang bisa dicari dan difilter.
- Layanan dalam tab, harga, FAQ, dan testimoni (carousel dan grid).
- Formulir kontak dengan validasi berbahasa Indonesia di tiap kolom, perkiraan tenggat, penghitung karakter, simpan draf otomatis, dan jalur cadangan (Gmail, aplikasi email, salin ringkasan) bila pengiriman gagal.
- Pencatat asal kunjungan pengirim formulir (`?utm_source=`), tanpa cookie dan tanpa layanan statistik.
- Kebijakan keamanan konten (CSP) dan pelindung agar halaman tidak dibingkai situs lain.
- Dua tampilan: HP/tablet (sampai 960px) dan desktop (961px ke atas).

## Isi dengan bantuan AI

Anda tidak perlu mengedit kode sendiri. Template ini membawa panduan untuk asisten AI: ia akan meminta CV atau resume Anda, bertanya tentang bidang, layanan, harga, dan hasil kerja, lalu mengisi halamannya setelah Anda setuju.

1. Unduh repo ini (**Code > Download ZIP** lalu ekstrak, atau `git clone`).
2. Buka foldernya di Claude Code, Codex, Cursor, atau asisten sejenis.
3. Ketik `halo`. Di Claude Code bisa juga `/mulai`. Bila asistennya tidak langsung bertanya, kirim:

   ```
   Baca AGENTS.md, lalu wawancarai saya untuk mengisi landing page ini.
   ```

Yang sebaiknya disiapkan: CV atau resume, dua atau tiga hasil kerja, foto profil, dan testimoni yang sudah diizinkan pemberinya. Yang belum ada bisa dilewati; bagiannya dihapus dari halaman.

**Jaga data pribadi Anda.** Lampirkan CV di percakapan atau simpan di luar folder ini, supaya tidak ikut terbit bersama situs. Isi CV akan dibaca oleh layanan AI yang Anda pakai, jadi hapus dulu NIK, alamat rumah, dan data lain yang tidak perlu.

Untuk memeriksa apa saja yang belum terisi, jalankan `python3 alat/periksa.py`.

## Mulai cepat

```bash
git clone https://github.com/arifpramarta2025-source/landing-page-jasa-konsultan
cd landing-page-jasa-konsultan
python3 -m http.server 8000     # lalu buka http://localhost:8000
```

Membuka `index.html` langsung dari folder juga bisa, tetapi sebagian fitur (formulir, font) lebih baik dicoba lewat server lokal. Di server lokal, formulir sengaja tidak mengirim email dan hanya menyiapkan draf.

## Menyesuaikan dengan bidang Anda

Mulai dari tiga hal ini, karena paling menentukan apakah calon klien merasa halaman ini untuk mereka:

1. Ganti "Bidang Anda" di `index.html` dengan bidang yang spesifik. "Konsultan pajak UMKM" lebih kuat daripada "konsultan bisnis".
2. Ganti nama ketiga layanan. Nama di daftar "Jenis layanan" harus sama persis dengan `data-select-service` pada tombol di `index.html` dan `LAYANAN_SAH` di `apps-script/Code.gs`.
3. Ganti angka di `case-studies` dengan ukuran yang lazim di bidang Anda.

| Bidang | Konsultasi | Workshop | Mentoring | Contoh ukuran hasil |
|---|---|---|---|---|
| Pajak & keuangan | Penataan pembukuan dan pajak | Pelatihan pajak untuk UMKM | Pendampingan pemilik usaha | Jumlah usaha yang didampingi |
| SDM | Struktur organisasi dan penilaian kinerja | Pelatihan atasan baru | Pendampingan karier | Jumlah karyawan yang tercakup |
| Statistika & data | Analisis data dan survei | Pelatihan Excel dan analisis data | Privat statistika | Jumlah responden atau catatan data |
| Pemasaran | Strategi merek dan kanal | Pelatihan konten | Pendampingan pemilik merek | Perubahan jumlah prospek |

Bila Anda hanya punya dua layanan, hapus tab, panel, kartu harga, dan pilihan formulir layanan yang tidak dipakai.

## Yang perlu Anda ganti

Cari komentar `GANTI` di `index.html`. Daftar lengkapnya:

| Apa | Di mana |
|---|---|
| Nama, peran, judul halaman, deskripsi | `index.html` (cari "Nama Anda" dan "Bidang Anda"), data terstruktur JSON-LD di bagian `<head>` |
| Foto profil | `Foto/portrait-640.webp`, `portrait-960.webp`, `portrait-960.jpg`. `portrait-cutout-960.webp` adalah foto tanpa latar untuk desktop (PNG/WebP transparan 960×1440) |
| Pratinjau saat tautan dibagikan | `Aset/social-preview.jpg` (1200×630) |
| Ikon tab | `Aset/favicon-transparent-32.png`, `Aset/apple-touch-icon-transparent.png` |
| Logo klien | `Logo Klien/web/klien-1.webp` sampai `klien-4.webp` (2:1). Hapus bagian `client-logos` bila belum ada klien yang boleh disebut |
| Angka ringkas, kredensial, hasil kerja | `index.html`, bagian hero dan `case-studies` (angka "N" adalah penanda; isi dengan angka yang bisa Anda buktikan) |
| Riwayat pengalaman | `index.html`, bagian `experience-archive` (empat grup: strategi, konsultasi, pengajaran, kepemimpinan; hapus grup yang tidak relevan) |
| Layanan dan harga | `index.html`, bagian `features` dan `pricing`. Harga di sini hanya contoh |
| Testimoni | `Aset/js/testimoni.js` (gunakan kutipan nyata dan minta izin pemberinya) |
| Tautan LinkedIn, Instagram, portofolio | `index.html` (cari "username-anda", "username_anda", dan "portofolio-anda") |
| Kebijakan privasi | `index.html`, bagian `#privasi` |
| Alamat situs (pratinjau tautan, sitemap) | Cari `domain-anda.com` di `index.html`, `sitemap.xml`, dan `robots.txt` |
| Tujuan formulir | `URL-APPS-SCRIPT-ANDA` di `index.html` (lihat "Mengaktifkan formulir") |

Jangan menampilkan angka, klien, atau testimoni yang tidak benar-benar Anda miliki.

## Mengaktifkan formulir

Formulir mengirim ke Google Apps Script milik Anda sendiri (gratis, tanpa server). Setiap kiriman dicatat sebagai baris di Google Sheet dan dikirim sebagai email notifikasi ke Gmail Anda; pengirim menerima balasan otomatis singkat.

1. Ikuti `apps-script/PANDUAN.md` untuk memasang `apps-script/Code.gs` di akun Google Anda (sekitar 10 menit) dan mendapatkan URL yang berakhiran `/exec`.
2. Di `index.html`, ganti `URL-APPS-SCRIPT-ANDA` pada `<form id="contact-form">` dengan URL itu.
3. Ganti `email-anda` dan `contoh.com` di `Aset/js/formulir-kontak.js` (alamat untuk tombol cadangan) serta di menu HP dan footer `index.html`.
4. Setelah situs tayang, kirim satu formulir uji, lalu periksa Sheet dan Inbox Anda.

Perlu diketahui: Sheet adalah catatan utamanya. Bila email gagal terkirim, kiriman tetap tercatat dan kolom "Status email" menunjukkan penyebabnya. Akun Gmail gratis bisa mengirim sekitar 100 email per hari, jadi skrip hanya mengirim email untuk 10 kiriman per 10 menit dan 40 kiriman per hari. Kiriman di atas batas itu tetap dicatat di Sheet dengan status "TANPA EMAIL", dan baru ditolak setelah 300 kiriman per hari. Anda menerima satu email peringatan per hari saat batas email mulai terlewati. Bila pengiriman dari browser pengunjung gagal, formulir menampilkan jalur cadangan (Gmail, aplikasi email, salin ringkasan). Sesuaikan juga Kebijakan Privasi di `index.html` dengan cara Anda menyimpan data.

Menambah kolom formulir berarti mengubah tiga berkas: `index.html`, `Aset/js/formulir-kontak.js` (draf), dan `apps-script/Code.gs`. Setelah mengubah `Code.gs`, deploy versi baru (lihat `apps-script/PANDUAN.md`).

## Mengetahui asal pengunjung

Kolom "Sumber" di Sheet mencatat dari mana pengirim formulir datang. Bagikan tautan dengan penanda yang berbeda di tiap kanal:

```
https://domain-anda.com/?utm_source=instagram
https://domain-anda.com/?utm_source=linkedin
https://domain-anda.com/?utm_source=kartu-nama
```

Tanpa penanda, yang dicatat adalah situs perujuknya (misalnya `google.com`), atau "langsung" bila browser tidak menyebutkannya. Tautan tanpa penanda yang dibuka dari WhatsApp umumnya tercatat "langsung". Yang tercatat hanya pengunjung yang mengirim formulir, bukan semua pengunjung.

## Keamanan halaman (CSP)

Baris `Content-Security-Policy` di awal `index.html` membuat browser hanya memuat berkas dari situs ini dan hanya mengizinkan formulir terhubung ke Google Apps Script. Bila Anda menambah statistik pengunjung, Google Fonts, video, atau peta, daftarkan domainnya di baris itu; contohnya ada di komentar tepat di atasnya. Domain yang tidak terdaftar diblokir, dan pesannya hanya tampil di Console browser. Skrip yang ditulis langsung di HTML juga diblokir, jadi taruh di berkas `.js`.

`Aset/js/anti-bingkai.js` menyembunyikan halaman bila ditampilkan di dalam bingkai (iframe) situs lain.

## Setelah mengubah CSS atau JS

Naikkan angka `?v=` pada tautan berkas itu di `index.html`, misalnya `landing.css?v=3` menjadi `?v=4`. Tanpa itu, pengunjung lama bisa tetap melihat versi yang tersimpan di browsernya.

## Deploy

Situs ini statis. Di Cloudflare Pages atau GitHub Pages: framework **None**, build command kosong, output directory `/`.

## Struktur

```
index.html            konten halaman
Aset/landing.css      gaya utama, diawali daftar isi bernomor dan catatan breakpoint
Aset/js/              satu file JavaScript per fitur
  navigasi.js  tab-layanan.js  testimoni.js  arsip-pengalaman.js
  formulir-kontak.js  animasi-gulir.js  angka-studi-kasus.js
  cta-melayang-hp.js  tombol-menu-hp.js  anti-bingkai.js
Aset/*.css, *.js      hero, logo klien, kursor hero
Aset/fonts/           font Plus Jakarta Sans (dihosting sendiri)
apps-script/          penerima formulir (Code.gs) dan panduan pemasangannya
sitemap.xml, robots.txt
AGENTS.md, CLAUDE.md   panduan wawancara untuk asisten AI (.claude/ berisi perintah /mulai)
alat/periksa.py       memeriksa penanda contoh yang belum diganti
Foto/, Logo Klien/    gambar contoh
```

Buka `Aset/landing.css` dan baca daftar isi di bagian atas sebelum mengubah gaya. Bagian 14 sampai 17 menimpa bagian 1 sampai 13 untuk ukuran layar tertentu, jadi cari selector yang sama di sana bila sebuah nilai tampak tidak berlaku.

## Lisensi

MIT untuk kode (lihat `LICENSE`). Font Plus Jakarta Sans memakai SIL Open Font License 1.1 (lihat `Aset/fonts/OFL.txt`). Gambar contoh di repo ini dibuat sebagai penampung dan bebas diganti.
