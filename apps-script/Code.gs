/**
 * Penerima formulir "Kirim ringkasan kebutuhan" landing page.
 *
 * Setiap kiriman: (1) dicatat sebagai baris baru di sheet "Kiriman",
 * (2) dikirim sebagai email notifikasi ke pemilik skrip ini,
 * (3) dibalas otomatis ke pengirim (bisa dimatikan di PENGATURAN).
 *
 * Skrip ini ditempel di Google Sheet (Ekstensi > Apps Script) lalu
 * di-deploy sebagai Web app. Langkah lengkap ada di PANDUAN.md.
 */

const PENGATURAN = {
  // GANTI: ID Google Sheet Anda (bagian URL di antara /d/ dan /edit).
  // Biarkan kosong bila skrip ditempel langsung di Sheet (Ekstensi > Apps Script).
  ID_SHEET: "",
  NAMA_SHEET: "Kiriman",
  NAMA_PENGIRIM: "Formulir Landing Page",
  BALASAN_OTOMATIS: true,
  NAMA_PEMILIK: "Nama Anda", // GANTI
  // Rem terhadap kiriman bertubi-tubi (bot/iseng). Dua batas pertama membatasi EMAIL: kiriman di atasnya
  // tetap dicatat di Sheet, hanya tanpa email. Batas ketiga baru benar-benar menolak kiriman.
  MAKS_PER_10_MENIT: 10,
  MAKS_PER_HARI: 40,
  MAKS_CATAT_PER_HARI: 300,
};

// GANTI bila layanan Anda berbeda: harus sama persis dengan nilai <option> "Jenis layanan" di index.html.
const LAYANAN_SAH = [
  "Belum yakin — mohon rekomendasi",
  "Konsultasi Statistika & Analisis Kebijakan",
  "Workshop AI, Excel & Analisis Data",
  "Privat & Mentoring",
];

// Harus sama persis dengan nilai <option> "Perkiraan tenggat" di index.html.
const TENGGAT_SAH = ["Dalam 1 minggu", "Dalam 1 bulan", "1–3 bulan", "Fleksibel"];

// Kolom baru selalu ditambahkan di ujung agar baris lama tetap sejajar.
const JUDUL_KOLOM = [
  "Waktu", "Nama", "Email", "WhatsApp", "Organisasi", "Layanan", "Kebutuhan", "Status email", "Tenggat", "Sumber",
];
const KOLOM_STATUS = JUDUL_KOLOM.indexOf("Status email") + 1;

/** Dipanggil saat formulir di landing page dikirim. */
function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    // Kolom jebakan: manusia tidak mengisinya. Bot dijawab "berhasil" tanpa diproses.
    if (String(data._honey || "").trim()) return jawab_({ success: true });

    const kiriman = periksa_(data);
    if (kiriman.galat) return jawab_({ success: false, message: kiriman.galat });

    const izin = periksaBatas_(kiriman.email);
    if (!izin.catat) {
      return jawab_({ success: false, message: "Terlalu banyak kiriman. Coba lagi nanti." });
    }

    const baris = catat_(kiriman);
    let statusEmail = izin.email ? "terkirim" : "TANPA EMAIL: batas kiriman tercapai";
    try {
      if (izin.email) {
        kirimNotifikasi_(kiriman);
        if (PENGATURAN.BALASAN_OTOMATIS && izin.balas) kirimBalasan_(kiriman);
      } else if (izin.peringatkan) {
        kirimPeringatan_();
      }
    } catch (galatEmail) {
      statusEmail = "GAGAL: " + galatEmail.message;
    }
    baris.sheet.getRange(baris.nomor, KOLOM_STATUS).setValue(statusEmail);

    // Kiriman dianggap berhasil selama sudah tercatat di Sheet.
    return jawab_({ success: true });
  } catch (galat) {
    return jawab_({ success: false, message: "Kiriman belum dapat diproses." });
  }
}

/** Membuka URL web app di browser menampilkan ini (tanda deploy hidup). */
function doGet() {
  return jawab_({ ok: true, pesan: "Penerima formulir aktif." });
}

/**
 * Jalankan fungsi ini SEKALI dari editor (tombol Run) sebelum deploy.
 * Google akan meminta izin; setelah itu satu baris uji tercatat di Sheet
 * dan satu email uji masuk ke inbox Anda.
 */
function ujiKirim() {
  const kiriman = {
    nama: "Uji Coba",
    email: Session.getEffectiveUser().getEmail(),
    whatsapp: "0812 3456 7890",
    organisasi: "Uji",
    layanan: LAYANAN_SAH[0],
    tenggat: TENGGAT_SAH[1],
    sumber: "uji",
    kebutuhan: "Ini kiriman uji dari editor Apps Script, bukan dari landing page.",
  };
  const baris = catat_(kiriman);
  kirimNotifikasi_(kiriman);
  baris.sheet.getRange(baris.nomor, KOLOM_STATUS).setValue("terkirim (uji)");
}

// ---------------------------------------------------------------------------

function periksa_(data) {
  const ambil = (kunci, maks) => String(data[kunci] || "").trim().slice(0, maks);
  const kiriman = {
    nama: ambil("nama", 120),
    email: ambil("email", 160),
    // Tanda hubung, titik, dan kurung pada nomor dirapikan menjadi spasi.
    whatsapp: ambil("whatsapp", 30).replace(/[.\-()]/g, " ").replace(/\s+/g, " ").trim().slice(0, 20),
    organisasi: ambil("organisasi", 160),
    layanan: ambil("layanan", 80),
    kebutuhan: ambil("kebutuhan", 900),
    tenggat: ambil("tenggat", 40),
    // Asal kunjungan (utm_source atau situs perujuk), diisi otomatis oleh situs.
    sumber: ambil("sumber", 60).replace(/[^a-z0-9._-]/gi, ""),
  };
  // Tenggat opsional; nilai di luar daftar diabaikan, bukan ditolak.
  if (TENGGAT_SAH.indexOf(kiriman.tenggat) === -1) kiriman.tenggat = "";

  if (!kiriman.nama) return { galat: "Nama wajib diisi." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kiriman.email)) return { galat: "Format email belum benar." };
  if (kiriman.whatsapp && !/^\+?[0-9 ]{9,20}$/.test(kiriman.whatsapp)) {
    return { galat: "Format nomor WhatsApp belum benar." };
  }
  if (LAYANAN_SAH.indexOf(kiriman.layanan) === -1) return { galat: "Jenis layanan tidak dikenal." };
  if (kiriman.kebutuhan.length < 20) return { galat: "Uraian kebutuhan minimal 20 karakter." };
  return kiriman;
}

/**
 * Tentukan perlakuan untuk satu kiriman. Hasilnya:
 * - catat       : boleh dicatat di Sheet (false hanya bila MAKS_CATAT_PER_HARI terlampaui)
 * - email       : boleh memicu email (batas per 10 menit dan per hari)
 * - balas       : boleh dibalas otomatis; satu alamat paling banyak sekali per 6 jam, supaya formulir
 *                 tidak dipakai membanjiri email orang lain
 * - peringatkan : kiriman pertama hari ini yang melewati batas email; pemilik diberi tahu sekali
 *
 * Hitungan dikunci agar kiriman serentak tidak lolos bersamaan, dan jendela 10 menit
 * dihitung dari kiriman pertamanya (tidak diperpanjang oleh kiriman berikutnya).
 */
function periksaBatas_(alamat) {
  const kunci = LockService.getScriptLock();
  kunci.waitLock(10000);
  try {
    const sekarang = Date.now();
    const cache = CacheService.getScriptCache();
    const props = PropertiesService.getScriptProperties();

    // "harian" berisi: tanggal | jumlah yang memicu email | jumlah yang dicatat
    const hariIni = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd");
    const tersimpan = (props.getProperty("harian") || "").split("|");
    const hariSama = tersimpan[0] === hariIni;
    const jumlahEmail = hariSama ? Number(tersimpan[1] || 0) : 0;
    const jumlahCatat = hariSama ? Number(tersimpan[2] || jumlahEmail) : 0;
    if (jumlahCatat >= PENGATURAN.MAKS_CATAT_PER_HARI) return { catat: false };

    // "jendela" berisi: waktu mulai | jumlah yang memicu email
    const bagian = (cache.get("jendela") || "").split("|");
    let mulai = Number(bagian[0] || 0);
    let jumlahJendela = Number(bagian[1] || 0);
    if (!mulai || sekarang - mulai >= 600000) {
      mulai = sekarang;
      jumlahJendela = 0;
    }

    const email = jumlahJendela < PENGATURAN.MAKS_PER_10_MENIT && jumlahEmail < PENGATURAN.MAKS_PER_HARI;
    props.setProperty("harian", [hariIni, jumlahEmail + (email ? 1 : 0), jumlahCatat + 1].join("|"));

    if (!email) {
      const peringatkan = props.getProperty("peringatan") !== hariIni;
      if (peringatkan) props.setProperty("peringatan", hariIni);
      return { catat: true, email: false, balas: false, peringatkan: peringatkan };
    }

    const sisaDetik = Math.max(1, Math.ceil((600000 - (sekarang - mulai)) / 1000));
    cache.put("jendela", mulai + "|" + (jumlahJendela + 1), sisaDetik);

    const kunciBalasan = "balas:" + alamat.toLowerCase();
    const balas = !cache.get(kunciBalasan);
    if (balas) cache.put(kunciBalasan, "1", 21600);
    return { catat: true, email: true, balas: balas, peringatkan: false };
  } finally {
    kunci.releaseLock();
  }
}

function catat_(kiriman) {
  const kunci = LockService.getScriptLock();
  kunci.waitLock(10000);
  try {
    const buku = PENGATURAN.ID_SHEET
      ? SpreadsheetApp.openById(PENGATURAN.ID_SHEET)
      : SpreadsheetApp.getActiveSpreadsheet();
    let sheet = buku.getSheetByName(PENGATURAN.NAMA_SHEET);
    if (!sheet) sheet = buku.insertSheet(PENGATURAN.NAMA_SHEET);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(JUDUL_KOLOM);
      sheet.setFrozenRows(1);
    } else {
      // Sheet dari versi lama belum punya semua kolom: lengkapi judul yang masih kosong.
      for (let kolom = JUDUL_KOLOM.length; kolom > 0; kolom--) {
        const sel = sheet.getRange(1, kolom);
        if (sel.getValue() !== "") break;
        sel.setValue(JUDUL_KOLOM[kolom - 1]);
      }
    }
    sheet.appendRow([
      new Date(),
      aman_(kiriman.nama),
      aman_(kiriman.email),
      teks_(kiriman.whatsapp),
      aman_(kiriman.organisasi),
      aman_(kiriman.layanan),
      aman_(kiriman.kebutuhan),
      "diproses",
      aman_(kiriman.tenggat),
      aman_(kiriman.sumber),
    ]);
    return { sheet: sheet, nomor: sheet.getLastRow() };
  } finally {
    kunci.releaseLock();
  }
}

/** Cegah isian yang diawali = + - @ dibaca Sheet sebagai rumus. */
function aman_(teks) {
  const nilai = String(teks || "");
  return /^[=+\-@]/.test(nilai) ? "'" + nilai : nilai;
}

/** Paksa isian disimpan sebagai teks, agar nomor seperti 081234567890 tidak kehilangan nol depannya. */
function teks_(teks) {
  const nilai = String(teks || "");
  return nilai ? "'" + nilai : nilai;
}

function kirimNotifikasi_(kiriman) {
  const isi = [
    "Ada kiriman baru dari formulir landing page.",
    "",
    "Nama: " + kiriman.nama,
    "Email: " + kiriman.email,
    "WhatsApp: " + (kiriman.whatsapp || "Tidak dicantumkan"),
    "Organisasi / institusi: " + (kiriman.organisasi || "Tidak dicantumkan"),
    "Jenis layanan: " + kiriman.layanan,
    "Perkiraan tenggat: " + (kiriman.tenggat || "Belum ditentukan"),
    "Asal kunjungan: " + (kiriman.sumber || "Tidak tercatat"),
    "",
    "Ringkasan kebutuhan:",
    kiriman.kebutuhan,
    "",
    "Klik Balas untuk menjawab langsung ke pengirim.",
  ].join("\n");

  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    subject: "Permintaan diskusi — " + kiriman.layanan,
    body: isi,
    replyTo: kiriman.email,
    name: PENGATURAN.NAMA_PENGIRIM,
  });
}

/** Dikirim paling banyak sekali sehari, saat kiriman mulai melewati batas email. */
function kirimPeringatan_() {
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    subject: "Formulir landing page: kiriman melewati batas email",
    body: [
      "Kiriman formulir melewati batas email, kemungkinan karena spam.",
      "",
      "Kiriman berikutnya tetap dicatat di Sheet \"" + PENGATURAN.NAMA_SHEET + "\", tetapi sebagian tidak memicu email.",
      "Periksa baris dengan status \"TANPA EMAIL\", siapa tahu ada klien sungguhan di antaranya.",
      "",
      "Peringatan ini dikirim paling banyak sekali sehari.",
    ].join("\n"),
    name: PENGATURAN.NAMA_PENGIRIM,
  });
}

/** Balasan ke pengirim. Isinya teks tetap, tanpa mengutip isian formulir. */
function kirimBalasan_(kiriman) {
  MailApp.sendEmail({
    to: kiriman.email,
    subject: "Ringkasan kebutuhan Anda sudah saya terima",
    body: [
      "Halo,",
      "",
      "Terima kasih telah menghubungi " + PENGATURAN.NAMA_PEMILIK + ". Ringkasan kebutuhan Anda sudah saya terima dan akan segera saya tinjau. Biasanya saya membalas dalam 1×24 jam kerja.",
      "",
      "Email ini dikirim otomatis dari formulir di landing page. Bila Anda tidak merasa mengisinya, abaikan saja.",
      "",
      "Salam,",
      PENGATURAN.NAMA_PEMILIK,
    ].join("\n"),
    name: PENGATURAN.NAMA_PEMILIK,
  });
}

function jawab_(objek) {
  return ContentService.createTextOutput(JSON.stringify(objek)).setMimeType(ContentService.MimeType.JSON);
}
