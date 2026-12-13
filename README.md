# Pembaca JOP & Tukar Rangkaian · JAKK

Aplikasi HTML, CSS, dan JS biasa (tanpa server) dengan 2 opsi:

## 1. Pembaca JOP (WAM / WAD / JOP)
Tempel teks telegram → ringkasan khusus stasiun (default **JAKK**, bisa diganti di pojok kanan atas):
- Nomor telegram, tanggal kirim, perihal, dasar (menunjuk), tanggal berlaku, dan tanda "untuk PPKA JAKK".
- Tabel KA yang **DATANG JAKK / BERANGKAT JAKK / LANGSUNG** beserta jamnya, dikelompokkan per tanggal berjalan.
- Keterangan dinas (kirim lok / dinas rangkaian), catatan di baris JAKK, rangkaian, puncak kecepatan, dan butir perintah yang menyebut JAKK.
- Perjalanan lengkap tiap KA bisa dibuka.

## 2. Simulasi Tukar Rangkaian (KRL)
Tempel surat permohonan tukar rangkaian → untuk tiap rangkaian (SF):
- **KA datang X → KA berangkat Y**, dinasan (L.xx), relasi, nomor rangkaian.
- Jam **datang & berangkat JAKK dari GAPEKA 2026** (`data-krl.js`), waktu tunggu, dan perbandingan dengan pasangan normal GAPEKA.
- Pilih **jalur VII, VIII, IX, X, XI** → simulasi pemakaian jalur dan peringatan bila satu jalur dipakai bersamaan.

Surat tukar rangkaian yang ditempel di opsi 1 otomatis dipindah ke opsi 2.

## Lainnya
- **Salin ringkasan**: teks siap kirim WA.
- **Riwayat**: disimpan di browser perangkat ini (maks. 60), termasuk pilihan jalur.
- Alamat langsung: `#jop` dan `#tukar`.

## File
| File | Isi |
|---|---|
| `index.html` | Halaman |
| `style.css` | Tampilan |
| `script.js` | Pengurai telegram, pengurai tukar rangkaian, dan tampilan |
| `data-krl.js` | Jadwal KRL GAPEKA 2026 di JAKK (KA datang ganjil / berangkat genap) |
| `logo-kai.png`, `favicon-kai.png` | Logo |

Deploy: Netlify tanpa build command, publish directory = root.
