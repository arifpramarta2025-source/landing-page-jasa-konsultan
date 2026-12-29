"""Periksa apakah landing page sudah selesai diisi.

Pemakaian: python3 alat/periksa.py
Skrip ini hanya membaca berkas; tidak mengubah atau mengirim apa pun.
"""
import hashlib
import html
import json
import re
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

AKAR = Path(__file__).resolve().parent.parent
BERKAS = [
    "index.html", "404.html", "sitemap.xml", "robots.txt",
    "Aset/js/testimoni.js", "Aset/js/formulir-kontak.js", "apps-script/Code.gs",
]
PENANDA = {
    "Nama": r"Nama Anda|nama-anda",
    "Bidang": r"Bidang Anda|Keahlian [123]\b",
    "Angka contoh": r">N,N<|>N\+?<|\bNN (?:ulasan|peserta)|\bN\+ tahun|\bN sesi",
    "Kredensial contoh": r"Sertifikasi Anda|lembaga penerbit|jenis klien Anda|Program studi · Kampus|Penyelenggara [ABC]\b|profesional Anda \(tahun\)",
    "Isi contoh": r"Contoh (?:proyek|hasil|testimoni|rekomendasi|ulasan)\b|(?:PT|Yayasan|Lembaga|Instansi|Dinas|Komunitas|Platform Mentoring|Program Kepemimpinan) (?:\w+ )?Contoh\b|(?:Klien|Rekan|Peserta \w+) Contoh\b|Contoh Corp",
    "Logo contoh": r'alt="Logo klien \d"',
    "Harga contoh": r"Tarif di atas hanya contoh|\(contoh; ubah",
    "Email": r"email-anda|contoh\.com(?!/)",
    "Tautan profil": r"username[-_]anda|portofolio-anda",
    "Alamat situs": r"domain-anda\.com",
    "Penerima formulir": r'data-form-endpoint="URL-APPS-SCRIPT-ANDA"',
}

# Sidik gambar bawaan template, untuk mengenali gambar yang belum diganti.
GAMBAR_CONTOH = {
    "Foto/portrait-640.webp": "48f1444d7d2135df",
    "Foto/portrait-960.webp": "19ac045dea92a9c3",
    "Foto/portrait-960.jpg": "4fcb530d6ce8bdf0",
    "Foto/portrait-cutout-960.webp": "b4db5b1cac9f715b",
    "Aset/social-preview.jpg": "9906007f4023720d",
}


def tanpa_komentar(teks, akhiran):
    """Kosongkan komentar tanpa menggeser nomor baris."""
    kosongkan = lambda m: "\n" * m[0].count("\n")
    if akhiran in (".html", ".xml"):
        return re.sub(r"<!--.*?-->", kosongkan, teks, flags=re.S)
    teks = re.sub(r"/\*.*?\*/", kosongkan, teks, flags=re.S)
    return re.sub(r"(?m)(^|\s)//.*$", "", teks)


def cek_penanda():
    hasil = {}
    for nama in BERKAS:
        jalur = AKAR / nama
        if not jalur.exists():
            continue
        isi = tanpa_komentar(jalur.read_text(encoding="utf-8"), jalur.suffix)
        for nomor, baris in enumerate(isi.splitlines(), 1):
            for jenis, pola in PENANDA.items():
                if re.search(pola, baris):
                    hasil.setdefault(jenis, {}).setdefault(nama, []).append(nomor)
    return hasil


def cek_gambar():
    def sidik(jalur):
        return hashlib.sha256(jalur.read_bytes()).hexdigest()[:16] if jalur.exists() else ""
    return [nama for nama, asli in GAMBAR_CONTOH.items() if sidik(AKAR / nama) == asli]


def cek_konsistensi():
    masalah = []
    halaman = tanpa_komentar((AKAR / "index.html").read_text(encoding="utf-8"), ".html")
    skrip = tanpa_komentar((AKAR / "apps-script/Code.gs").read_text(encoding="utf-8"), ".gs")

    def pilihan(nama):
        blok = re.search(rf'<select[^>]*name="{nama}".*?</select>', halaman, re.S)
        nilai = re.findall(r'<option value="([^"]+)"', blok[0]) if blok else []
        return {html.unescape(n) for n in nilai}

    def daftar(konstanta):
        blok = re.search(rf"const {konstanta} = \[(.*?)\];", skrip, re.S)
        return set(re.findall(r'"([^"]+)"', blok[1])) if blok else set()

    for label, nama, konstanta in (("Jenis layanan", "layanan", "LAYANAN_SAH"), ("Perkiraan tenggat", "tenggat", "TENGGAT_SAH")):
        for beda in sorted(pilihan(nama) ^ daftar(konstanta)):
            masalah.append(f'{label}: "{beda}" tidak sama antara index.html dan {konstanta} di Code.gs')

    tombol = {html.unescape(n) for n in re.findall(r'data-select-service="([^"]+)"', halaman)}
    for beda in sorted(tombol - pilihan("layanan")):
        masalah.append(f'Tombol memilih layanan "{beda}", tetapi tidak ada di formulir')

    id_ada = set(re.findall(r'\bid="([^"]+)"', halaman))
    for tujuan in sorted(set(re.findall(r'href="#([^"]+)"', halaman)) - id_ada):
        masalah.append(f"Tautan #{tujuan} menuju bagian yang sudah tidak ada")

    for blok in re.findall(r'<script type="application/ld\+json">(.*?)</script>', halaman, re.S):
        try:
            json.loads(blok)
        except ValueError as galat:
            masalah.append(f"Data untuk mesin pencari (JSON-LD) rusak: {galat}")

    for jalur in sorted(set(re.findall(r'(?:src|href)="((?:Aset|Foto|Logo)[^"?]*)', halaman))):
        if not (AKAR / jalur.replace("%20", " ")).exists():
            masalah.append(f"Berkas tidak ditemukan: {jalur}")
    return masalah


def cek_dokumen_pribadi():
    akhiran = {".pdf", ".doc", ".docx", ".odt", ".rtf"}
    return [
        str(p.relative_to(AKAR)) for p in sorted(AKAR.rglob("*"))
        if p.is_file() and ".git" not in p.parts
        and (p.suffix.lower() in akhiran or re.match(r"(cv|resume)\b", p.name, re.I))
    ]


def main():
    penanda, masalah, dokumen = cek_penanda(), cek_konsistensi(), cek_dokumen_pribadi()
    gambar = cek_gambar()
    if penanda or gambar:
        print("BELUM DIGANTI")
        for jenis, lokasi in penanda.items():
            rincian = "; ".join(
                f"{b} baris {', '.join(map(str, n[:6]))}{' ...' if len(n) > 6 else ''}" for b, n in lokasi.items())
            print(f"  - {jenis}: {rincian}")
    if gambar:
        print(f"  - Gambar contoh: {', '.join(gambar)}")
    if masalah:
        print("PERLU DIPERBAIKI")
        for m in masalah:
            print(f"  - {m}")
    if dokumen:
        print("PINDAHKAN KE LUAR FOLDER INI (bisa ikut terbit bersama situs)")
        for d in dokumen:
            print(f"  - {d}")
    if not (penanda or gambar or masalah or dokumen):
        print("Siap: tidak ada penanda contoh yang tersisa.")
        return 0
    return 1


if __name__ == "__main__":
    sys.exit(main())
