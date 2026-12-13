# Pembaca JOP & Tukar Rangkaian · JAKK

Aplikasi HTML, CSS, dan JS biasa (tanpa server) dengan 2 opsi:

## 1. Pembaca JOP (WAM / WAD / JOP)
Tempel teks telegram → papan sederhana untuk stasiun (default **JAKK**, bisa diganti di pojok kanan atas):
**Jam · Nomor KA/KLB · Relasi · DATANG / BERANGKAT JAKK**, urut jam dan dikelompokkan per tanggal berjalan.
Judul tabel perjalanan "KA …", "KLB …", atau "KLS … Relasi …" semuanya dikenali. Catatan yang tertulis di baris JAKK (mis. perintah PPKA) ikut ditampilkan.

Telegram **perubahan / penambahan SF** ("tambahkan … pada ka … sf semula … menjadi …") juga dibaca:
KA yang datang/berangkat JAKK (dicocokkan dengan jadwal KA jarak jauh GAPEKA 2026, `data-kajj.js`) tampil di atas dengan jam JAKK, tambahan kereta, dan SF barunya; perubahan SF KA lain diringkas di bawah.

## 2. Simulasi Tukar Rangkaian (KRL)
Tempel surat permohonan tukar rangkaian → **KA datang X (jam) → KA berangkat Y (jam)**, jam dari GAPEKA 2026 (`data-krl.js`) dan waktu tunggu.
Pilih **jalur VII, VIII, IX, X, XI** → gambar pemakaian jalur dan peringatan bila satu jalur dipakai bersamaan.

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
| `data-kajj.js` | Jadwal KA jarak jauh GAPEKA 2026 di JAKK (R..), untuk telegram perubahan SF |
| `logo-kai.png`, `favicon-kai.png` | Logo |

Deploy: Netlify tanpa build command, publish directory = root.
