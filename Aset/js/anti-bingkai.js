// Cegah situs lain menampilkan halaman ini di dalam bingkai (iframe) untuk menjebak klik pengunjung.
// Banyak hosting statis tidak mengirim header anti-iframe, jadi pemeriksaannya dilakukan di sini.
// Bingkai dari situs sendiri, Google (pratinjau AI Studio), dan localhost tetap diizinkan. Bila asal bingkai
// tidak bisa diketahui (sebagian browser tidak melaporkannya), halaman tetap ditampilkan.
// GANTI bila perlu: sesuaikan daftar domain di fungsi "diizinkan" dengan alat pratinjau Anda.
(() => {
  "use strict";
  if (window.top === window.self) return;

  const diizinkan = (host) =>
    host === window.location.hostname ||
    /(^|\.)(google\.com|googleusercontent\.com)$|^(localhost|127\.0\.0\.1)$/.test(host);

  let asal = [];
  try {
    if (window.location.ancestorOrigins) asal = Array.from(window.location.ancestorOrigins);
  } catch (_) {
    // properti tidak tersedia; lanjut ke document.referrer
  }
  if (!asal.length && document.referrer) asal = [document.referrer];
  if (!asal.length) return;

  const semuaDiizinkan = asal.every((alamat) => {
    try {
      return diizinkan(new URL(alamat).hostname);
    } catch (_) {
      return false;
    }
  });
  if (!semuaDiizinkan) document.documentElement.style.display = "none";
})();
