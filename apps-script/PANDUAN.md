# Memasang penerima formulir (Google Apps Script)

Tujuannya: setiap kiriman formulir landing page tercatat di Google Sheet dan masuk sebagai email ke Gmail Anda. Waktu pengerjaan sekitar 10 menit. Kerjakan sambil login ke akun Google yang ingin menerima emailnya.

## 1. Buat Sheet

1. Buka <https://sheets.new>.
2. Beri nama, misalnya `Kiriman Formulir Landing Page`.

Sheet tidak perlu diisi apa pun. Tab "Kiriman" dan judul kolomnya dibuat otomatis oleh skrip.

## 2. Tempel skrip

1. Di Sheet itu, buka menu **Ekstensi > Apps Script**.
2. Hapus semua isi `Code.gs` yang ada di editor.
3. Salin seluruh isi berkas `apps-script/Code.gs` dari repo ini, tempel ke editor.
4. Ganti `NAMA_PEMILIK` di bagian `PENGATURAN` dengan nama Anda.
5. Klik ikon simpan (atau Ctrl+S).

Bila **Ekstensi > Apps Script** menampilkan "Sorry, unable to open the file" (sering terjadi saat browser login ke beberapa akun Google sekaligus), pakai cara lain: buka <https://script.google.com>, pastikan akun di pojok kanan atas benar, klik **Project baru**, tempel skripnya, lalu isi `ID_SHEET` dengan ID Sheet Anda (bagian URL Sheet di antara `/d/` dan `/edit`).

## 3. Beri izin dan uji dari editor

1. Di bagian atas editor, pilih fungsi **`ujiKirim`** pada menu tarik-turun, lalu klik **Run**.
2. Google meminta izin. Pilih akun Anda, lalu **Advanced > Go to (nama proyek) > Allow**.
   Peringatan "Google hasn't verified this app" itu wajar: skripnya milik Anda sendiri.
3. Periksa hasilnya:
   - Sheet punya tab **Kiriman** dengan satu baris "Uji Coba".
   - Kolom **Tenggat** berisi "Dalam 1 bulan" dan kolom **Sumber** berisi "uji".
   - Inbox Anda menerima email "Permintaan diskusi — Belum yakin — mohon rekomendasi".

Kalau semuanya muncul, skripnya bekerja.

## 4. Deploy sebagai Web app

1. Klik **Deploy > New deployment**.
2. Klik ikon roda gigi di samping "Select type", pilih **Web app**.
3. Isi:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Klik **Deploy**, lalu salin **Web app URL**. Bentuknya:
   `https://script.google.com/macros/s/AKfy.../exec`
5. Buka URL itu di tab baru. Bila tampil `{"ok":true,"pesan":"Penerima formulir aktif."}`, deploy berhasil.

## 5. Pasang URL-nya di situs

Di `index.html`, cari `URL-APPS-SCRIPT-ANDA` pada `<form id="contact-form">` dan ganti dengan URL `/exec` tadi. Setelah situs tayang, kirim satu formulir uji dan periksa Sheet serta Inbox Anda.

URL ini boleh tampil di kode situs. Ia hanya bisa menerima kiriman formulir, tidak membuka akses ke Sheet atau email Anda.

Di `localhost`, formulir sengaja tidak mengirim dan hanya menyiapkan draf email, jadi uji pengiriman dilakukan di situs yang sudah tayang.

## Yang perlu diketahui

- **Mengubah skrip nanti.** Setelah mengedit `Code.gs`, buka **Deploy > Manage deployments > ikon pensil > Version: New version > Deploy**. URL tetap sama. Tanpa langkah ini, web app masih menjalankan versi lama.
- **Batas kiriman.** Akun Gmail gratis bisa mengirim sekitar 100 email per hari. Skrip hanya mengirim email untuk 10 kiriman per 10 menit dan 40 kiriman per hari supaya kuota tidak dihabiskan bot. Angkanya ada di `PENGATURAN`:
  - Kiriman di atas batas email tetap dicatat di Sheet dengan status "TANPA EMAIL: batas kiriman tercapai". Periksa baris itu, siapa tahu ada klien sungguhan di antaranya.
  - Anda menerima satu email peringatan per hari saat batas email mulai terlewati.
  - Setelah 300 kiriman tercatat dalam sehari, kiriman berikutnya ditolak dan pengunjung diarahkan ke jalur cadangan.
- **Balasan otomatis.** Pengirim menerima email singkat "sudah saya terima", paling banyak sekali per 6 jam untuk satu alamat. Untuk mematikannya, ubah `BALASAN_OTOMATIS` menjadi `false`, lalu deploy versi baru.
- **Email gagal terkirim.** Kiriman tetap tercatat di Sheet, dan kolom "Status email" berisi `GAGAL: ...`. Sheet adalah catatan utamanya.
- **Kolom Tenggat.** Berisi pilihan "Perkiraan tenggat" dari formulir. Kolom ini opsional; bila dikosongkan pengirim, selnya kosong.
- **Kolom Sumber.** Berisi asal kunjungan pengirim: nilai `utm_source` di tautan, situs perujuk, atau "langsung". Bagikan tautan seperti `https://domain-anda.com/?utm_source=instagram` untuk membedakan kanal. Nilainya diubah ke huruf kecil dan hanya memuat huruf, angka, titik, garis bawah, dan tanda hubung.
- **Mengubah daftar layanan atau tenggat.** Bila pilihan "Jenis layanan" di `index.html` diubah, samakan `LAYANAN_SAH` di `Code.gs`; kiriman dengan layanan di luar daftar itu ditolak. Bila pilihan "Perkiraan tenggat" diubah, samakan `TENGGAT_SAH`; nilai di luar daftar itu dikosongkan.
- **Memperbarui dari versi template sebelumnya.** Tempel ulang `Code.gs`, isi kembali `ID_SHEET` dan `NAMA_PEMILIK`, lalu deploy versi baru. Judul kolom Tenggat dan Sumber ditambahkan otomatis di ujung kanan pada kiriman berikutnya, tanpa menggeser baris lama.
- **Data pribadi.** Sheet berisi nama, email, dan nomor WhatsApp pengirim. Jangan dibagikan ke orang lain.
