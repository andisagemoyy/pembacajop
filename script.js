/* Pembaca WAM / WAD / JOP — pengurai teks telegram.
 * Tidak memakai server atau pustaka luar. Bisa dipakai di browser maupun Node (untuk uji).
 * bacaTelegram(teks, "JAKK") -> ringkasan yang berhubungan dengan satu stasiun.
 */
(function (root) {
  "use strict";

  const HARI = "senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu";
  const BULAN = ["januari", "februari", "maret", "april", "mei", "juni", "juli",
    "agustus", "september", "oktober", "november", "desember"];
  const ANGKA_KATA = /\b(?:nol|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan)(?:\s+(?:nol|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan))+\b/gi;

  const rapikan = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const besar = (s) => rapikan(s).toUpperCase();
  const normKA = (s) => besar(s).replace(/\s+/g, "").replace(/^KA/, "");
  const isJam = (s) => /^\d{1,2}[:.]\d{2}(?:[:.]\d{2})?$/.test(s || "");
  const jam = (s) => { const m = String(s).match(/^(\d{1,2})[:.](\d{2})/); return m ? m[1].padStart(2, "0") + ":" + m[2] : ""; };

  function bacaTelegram(teks, stasiun) {
    const ST = besar(stasiun || "JAKK");
    const reST = new RegExp("(^|[^A-Z0-9])" + ST.replace(/[^A-Z0-9]/g, "") + "(?![A-Z0-9])", "i");
    const raw = String(teks || "").replace(/\r/g, "").replace(/\t/g, "    ");
    const lines = raw.split("\n");
    const hasil = {
      stasiun: ST, jenis: "", kepala: "", nomor: "", tglKirim: "", jamKirim: "",
      ditujukan: false, perihal: "", rujukan: [], berlaku: [], rangkaian: "",
      ka: [], catatan: [], kecepatan: [], penanda: ""
    };

    // ---- jenis telegram ----
    const jm = raw.match(/=\s*(wam|wad|jop|cta|wak|wap|wao|wa\w{0,2})\s*=/i) || raw.match(/\b(WAM|WAD|JOP)\b/);
    hasil.jenis = jm ? jm[1].toUpperCase() : "TELEGRAM";

    // ---- baris kepala: "ka  jakarta1110  po1/244  12/12-'26  0020" ----
    const kepala = lines.find((l) => l.trim());
    if (kepala) {
      hasil.kepala = rapikan(kepala);
      const t = kepala.match(/(?:^|\s)(\d{1,2})\/(\d{1,2})-'?(\d{2,4})(?=\s|$)/) || kepala.match(/(?:^|\s)(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?=\s|$)/);
      if (t) {
        const th = t[3].length === 2 ? "20" + t[3] : t[3];
        hasil.tglKirim = `${t[1].padStart(2, "0")}/${t[2].padStart(2, "0")}/${th}`;
      }
      const j = kepala.match(/(?:\d{2,4})\s+(\d{2})[:.]?(\d{2})\s*$/);
      if (j) hasil.jamKirim = `${j[1]}:${j[2]}`;
      const n = kepala.match(/\b([a-z]{1,4}\d*\/\d{1,6})\b/i) || kepala.match(/\bno\.?\s*(\S+)/i);
      if (n) hasil.nomor = n[1].toUpperCase();
      const asal = kepala.match(/\b([a-z]{3,}\d{2,6})\b/i);
      if (asal) hasil.asal = asal[1].toUpperCase();
    }

    // ---- ditujukan ke PPKA stasiun? ----
    const tuju = lines.slice(0, 12).find((l) => /\bppka\b/i.test(l) && !/^\s*\d+\./.test(l));
    if (tuju && reST.test(tuju)) hasil.ditujukan = true;

    // ---- perihal & rujukan ----
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/perihal\s*:?\s*(.*)$/i);
      if (m) {
        let s = m[1];
        for (let k = i + 1; k < lines.length && k < i + 4; k++) {
          const l = lines[k].trim();
          if (!l || /^[a-z]\.|^\d+\./i.test(l)) break;
          s += " " + l;
        }
        hasil.perihal = rapikan(s);
        break;
      }
    }
    for (const l of lines) {
      const m = l.match(/^\s*[a-z]\.\s*((?:wam|wad|jop|ppk|nota|surat|gapeka)\b.*)$/i);
      if (m && !/\blintas\b/i.test(l)) hasil.rujukan.push(rapikan(m[1].replace(/\s*perihal.*$/i, "")));
    }

    // ---- tanggal berlaku ----
    const fmtTgl = (m) => `${m[1][0].toUpperCase()}${m[1].slice(1).toLowerCase()}, ${+m[2]} ${m[3][0].toUpperCase()}${m[3].slice(1).toLowerCase()} ${m[4]}`;
    const reTgl = new RegExp("(" + HARI + ")\\s*,?\\s*(?:tanggal\\s*|tgl\\.?\\s*)?(\\d{1,2})\\s+(" + BULAN.join("|") + ")\\s+(\\d{4})", "gi");
    const lihat = new Set();
    for (const m of raw.matchAll(reTgl)) {
      const s = fmtTgl(m);
      if (!lihat.has(s)) { lihat.add(s); hasil.berlaku.push(s); }
    }
    if (!hasil.berlaku.length) {
      const m = raw.match(/(?:mulai|tanggal|tgl\.?)\s+(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+(\d{4})/i);
      if (m) hasil.berlaku.push(`${+m[1]} ${m[2][0].toUpperCase()}${m[2].slice(1).toLowerCase()} ${m[3]}`);
    }

    // ---- daftar KA di butir pengaturan: "a.klb d1/satu ... (klb d1/10353) dinas lok klb kp/10268 lintas jng/jakk" ----
    const butir = new Map();
    const reTglSatu = new RegExp(reTgl.source, "i");
    let tglKini = "";
    for (const l of lines) {
      const tm = l.match(reTglSatu);
      if (tm && !/\bperihal\b|\bno\.|\btanggal\s+\d/i.test(l)) tglKini = fmtTgl(tm);
      const m = l.match(/^\s*(?:[a-z]\.|[-•*]|\d+\))\s*((?:klb|ka|kls)\b.*)$/i);
      if (!m || /\b(?:wam|wad|jop|ppk)\b/i.test(l)) continue;
      let s = m[1].replace(ANGKA_KATA, "").replace(/\(\s*\)/g, "");
      const inKurung = s.match(/\(((?:klb|ka|kls)[^)]*)\)/i);
      let id = inKurung ? inKurung[1] : (s.match(/^((?:klb|ka|kls)\s+[a-z0-9/]+)/i) || [])[1] || "";
      const sisa = inKurung ? s.slice(s.indexOf(inKurung[0]) + inKurung[0].length) : s.slice(id.length);
      const ket = besar(sisa.replace(/\blintas\b.*$/i, ""));
      const lin = s.match(/\blintas\s+([a-z]+)\s*[/\-–]\s*([a-z]+)/i);
      if (id) butir.set(normKA(id), { id: besar(id), ket, tanggal: tglKini, dari: lin ? lin[1].toUpperCase() : "", ke: lin ? lin[2].toUpperCase() : "" });
    }

    // ---- tabel perjalanan per KA ----
    let kecTerakhir = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      const kc = l.match(/^\s*([A-Z]{2,5})\s*[-–]\s*([A-Z]{2,5})\s*=\s*(\d+)\s*km/i);
      if (kc) { kecTerakhir.push({ dari: kc[1].toUpperCase(), ke: kc[2].toUpperCase(), kmj: +kc[3] }); continue; }
      const h = l.match(/^\s*(?:KA|KLB|KLS|KAF)\s+(\S+)\s*(?:\(([^)]*)\))?\s*Relasi\s+([A-Z]+)\s*[-–]\s*([A-Z]+)/i);
      if (!h) continue;
      const ka = { id: besar(h[1]), dinas: rapikan(h[2] || ""), dari: h[3].toUpperCase(), ke: h[4].toUpperCase(),
        rute: [], kecepatan: kecTerakhir, ket: "" };
      kecTerakhir = [];
      let k = i + 1;
      while (k < lines.length && !/^\s*sta\b/i.test(lines[k]) && k < i + 4) k++;
      for (k = k + 1; k < lines.length; k++) {
        const r = lines[k];
        if (!r.trim()) { if (ka.rute.length) break; else continue; }
        if (/^\s*=+\s*$/.test(r)) continue;
        const m = r.match(/^\s*([A-Z]{1,5})\s+(\S+)\s+(\S+)\s*(.*)$/i);
        if (!m || /^\s*(?:KA|KLB|KLS|Puncak)\b/i.test(r) || /^\s*\d+\./.test(r)) break;
        ka.rute.push({ sta: m[1].toUpperCase(), datang: m[2], berangkat: m[3], ket: rapikan(m[4]) });
      }
      i = k - 1;
      const b = butir.get(normKA(ka.id)) || butir.get(normKA("KLB " + ka.id)) ||
        [...butir.values()].find((x) => normKA(x.id).endsWith(normKA(ka.id).replace(/^KLB/, "")));
      if (b) { ka.id = b.id; ka.ket = b.ket; ka.tanggal = b.tanggal; b.dipakai = true; }
      hasil.ka.push(ka);
    }

    // ---- ringkas per KA untuk stasiun ----
    hasil.ka = hasil.ka.map((ka) => {
      const r = ka.rute.find((x) => x.sta === ST);
      let gerak = "", jamDatang = "", jamBerangkat = "", jamLewat = "";
      if (r) {
        if (isJam(r.datang)) jamDatang = jam(r.datang);
        if (isJam(r.berangkat)) jamBerangkat = jam(r.berangkat);
        if (/^ls$/i.test(r.datang)) { gerak = "LANGSUNG"; jamLewat = jamBerangkat; jamBerangkat = ""; }
        else if (jamDatang && jamBerangkat) gerak = "BERHENTI";
        else if (jamDatang) gerak = "DATANG";
        else if (jamBerangkat) gerak = "BERANGKAT";
      }
      const catatan = ka.rute.filter((x) => x.ket && (x.sta === ST || reST.test(x.ket))).map((x) => (x.sta === ST ? "" : x.sta + ": ") + x.ket);
      const kec = ka.kecepatan.filter((x) => x.dari === ST || x.ke === ST);
      return { id: ka.id, tanggal: ka.tanggal || (hasil.berlaku.length === 1 ? hasil.berlaku[0] : ""), dinas: ka.dinas, ket: ka.ket, dari: ka.dari, ke: ka.ke, gerak, jamDatang, jamBerangkat, jamLewat,
        lewat: !!r, catatan, kecepatan: kec, rute: ka.rute };
    }).filter((k) => k.lewat || k.dari === ST || k.ke === ST);

    // KA di butir pengaturan yang melintasi stasiun tapi tidak punya tabel jam
    for (const b of butir.values()) {
      if (b.dipakai || !(b.dari === ST || b.ke === ST)) continue;
      hasil.ka.push({ id: b.id, tanggal: b.tanggal || (hasil.berlaku.length === 1 ? hasil.berlaku[0] : ""), dinas: "", ket: b.ket, dari: b.dari, ke: b.ke, gerak: b.ke === ST ? "DATANG" : "BERANGKAT",
        jamDatang: "", jamBerangkat: "", lewat: true, catatan: ["Jam tidak tercantum di telegram"], kecepatan: [], rute: [] });
    }
    const urut = (k) => k.jamDatang || k.jamBerangkat || k.jamLewat || "99";
    const idxTgl = (k) => { const i = hasil.berlaku.indexOf(k.tanggal); return i < 0 ? 99 : i; };
    hasil.ka.sort((a, b) => idxTgl(a) - idxTgl(b) || urut(a).localeCompare(urut(b)));

    // ---- kecepatan yang melibatkan stasiun ----
    const kec = new Map();
    for (const l of lines) {
      const m = l.match(/^\s*([A-Z]{2,5})\s*[-–]\s*([A-Z]{2,5})\s*=\s*(\d+)\s*km/i);
      if (m && (m[1].toUpperCase() === ST || m[2].toUpperCase() === ST)) kec.set(`${m[1].toUpperCase()}–${m[2].toUpperCase()}`, +m[3]);
    }
    hasil.kecepatan = [...kec].map(([k, v]) => `${k} ${v} km/jam`);

    // ---- rangkaian ----
    const rg = raw.match(/^\s*\d*\.?\s*rangkaian\s*:\s*(.+)$/im);
    if (rg) hasil.rangkaian = besar(rg[1]).replace(/\s*-\s*/g, " - ");

    // ---- butir bernomor lain yang menyebut stasiun ----
    const butirNo = [];
    let cur = null;
    for (const l of lines) {
      const m = l.match(/^\s*(\d+)\.\s*(.*)$/);
      if (m) { cur = { no: m[1], teks: m[2] }; butirNo.push(cur); continue; }
      if (!l.trim()) { cur = null; continue; }
      if (cur && !/^\s*[a-z]\./i.test(l) && !/^\s*(KA\s|KLB\s|Sta\s|=)/i.test(l)) cur.teks += " " + l.trim();
    }
    for (const b of butirNo) {
      if (/^menunjuk|^guna|lintas\s+[a-z]+\/[a-z]+/i.test(b.teks)) continue;
      if (reST.test(b.teks) && !/^rangkaian/i.test(b.teks)) hasil.catatan.push(rapikan(b.teks));
    }
    for (const ka of hasil.ka) for (const c of ka.catatan) if (c !== "Jam tidak tercantum di telegram") hasil.catatan.push(`${ka.id}: ${c}`);

    // ---- penanda tangan ----
    const pt = lines.slice().reverse().find((l) => /^\s{6,}\S/.test(l) && !/cc\s*yth/i.test(l));
    if (pt) hasil.penanda = rapikan(pt).toUpperCase();
    return hasil;
  }

  // daftar kejadian di stasiun: satu baris per jam (datang / berangkat / langsung)
  function daftarJam(h) {
    const rows = [];
    for (const k of h.ka) {
      const base = { tanggal: k.tanggal, id: k.id, relasi: `${k.dari}–${k.ke}` };
      if (k.jamDatang) rows.push({ ...base, jam: k.jamDatang, gerak: "DATANG" });
      if (k.jamBerangkat) rows.push({ ...base, jam: k.jamBerangkat, gerak: "BERANGKAT" });
      if (k.gerak === "LANGSUNG") rows.push({ ...base, jam: k.jamLewat || "", gerak: "LANGSUNG" });
      if (!k.jamDatang && !k.jamBerangkat && k.gerak !== "LANGSUNG") rows.push({ ...base, jam: "", gerak: k.gerak || "" });
    }
    const it = (t) => { const i = h.berlaku.indexOf(t); return i < 0 ? 99 : i; };
    return rows.sort((a, b) => it(a.tanggal) - it(b.tanggal) || (a.jam || "99").localeCompare(b.jam || "99"));
  }

  function teksRingkas(h) {
    const out = [`*${h.jenis}${h.nomor ? " " + h.nomor : ""} — ${h.stasiun}*`];
    const rows = daftarJam(h);
    if (!rows.length) { out.push(`Tidak ada KA datang/berangkat ${h.stasiun}.`); return out.join("\n"); }
    let tgl = null;
    for (const r of rows) {
      if (r.tanggal !== tgl) { tgl = r.tanggal; out.push(""); if (tgl) out.push(`*${tgl}*`); }
      out.push(`${r.jam || "--:--"}  ${r.gerak} ${h.stasiun}  ${r.id}  ${r.relasi}`);
    }
    return out.join("\n");
  }

  const api = { bacaTelegram, teksRingkas, daftarJam };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.WAMParser = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
/* ---------- Pengurai surat TUKAR RANGKAIAN (KRL) ---------- */
(function (root) {
  "use strict";
  const rapikan = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const ROMAWI = ["VII", "VIII", "IX", "X", "XI"];

  function adalahTukar(teks) {
    return /tukar\s+rangkaian|penukaran\s+rangkaian/i.test(teks) ||
      /ex\.?\s*ka\s*\d+[^\n]*sebagai\s+ka\s*\d+/i.test(teks);
  }

  function bacaTukar(teks) {
    const lines = String(teks || "").replace(/\r/g, "").replace(/\t/g, " ").split("\n");
    const ambil = (re) => { for (const l of lines) { const m = l.match(re); if (m) return rapikan(m[1]); } return ""; };
    const hasil = {
      jenis: "TUKAR RANGKAIAN",
      tanggal: ambil(/hari\s*\/\s*tanggal\s*:\s*(.+)$/i),
      waktu: ambil(/\bwaktu\s*:\s*(.+)$/i),
      keperluan: ambil(/keperluan\s*:\s*(.+)$/i),
      stasiun: (ambil(/penukaran\s+rangkaian\s+di\s+st\.?\s*([a-z ]+?)\s*(?:dengan|$|:)/i) || "Jakarta Kota"),
      tukar: []
    };
    let cur = null;
    for (const l of lines) {
      const rg = l.match(/no\.?\s*rangkaian\s*:\s*(.+)$/i);
      if (rg) {
        const s = rapikan(rg[1]);
        const sf = s.match(/\(\s*(SF\s*\d+)\s*\)/i);
        cur = { rangkaian: rapikan(s.replace(/\(\s*SF\s*\d+\s*\)/i, "")), sf: sf ? sf[1].toUpperCase().replace(/\s+/g, "") : "" };
        continue;
      }
      const ka = l.match(/ex\.?\s*ka\s*(\d+[a-z]?)\s*(?:\(\s*([^)]+?)\s*\))?\s*(?:dilanjut(?:kan)?\s+)?(?:sebagai|menjadi|jadi)\s+ka\s*(\d+[a-z]?)\s*(?:\(\s*([^)]+?)\s*\))?/i);
      if (ka) {
        const t = Object.assign({ rangkaian: "", sf: "" }, cur || {}, {
          kaDatang: ka[1].toUpperCase(), dinasDatang: (ka[2] || "").toUpperCase(),
          kaBerangkat: ka[3].toUpperCase(), dinasBerangkat: (ka[4] || "").toUpperCase(), relasi: ""
        });
        hasil.tukar.push(t); cur = null;
        continue;
      }
      const rel = l.match(/\brelasi\s*:\s*([a-z]+)\s*[-–/]\s*([a-z]+)/i);
      if (rel && hasil.tukar.length && !hasil.tukar[hasil.tukar.length - 1].relasi)
        hasil.tukar[hasil.tukar.length - 1].relasi = `${rel[1].toUpperCase()}–${rel[2].toUpperCase()}`;
    }
    return hasil;
  }

  // Lengkapi jam dari data KRL GAPEKA 2026 (JADWAL_KRL di data-krl.js)
  function lengkapiJam(hasil, data) {
    const cari = (list, ka) => (list || []).find((r) => r.ka.replace(/F$/i, "") === String(ka).replace(/F$/i, ""));
    const menit = (j) => { const [h, m] = j.split(":").map(Number); return h * 60 + m; };
    for (const t of hasil.tukar) {
      const d = data ? cari(data.datang, t.kaDatang) : null;
      const b = data ? cari(data.berangkat, t.kaBerangkat) : null;
      t.jamDatang = d ? d.jam : "";
      t.jamBerangkat = b ? b.jam : "";
      t.normalLanjut = d ? d.lanjut || "" : "";
      t.normalDari = b ? b.dari || "" : "";
      t.tujuan = b ? b.tujuan || "" : "";
      t.tunggu = null;
      if (t.jamDatang && t.jamBerangkat) {
        let x = menit(t.jamBerangkat) - menit(t.jamDatang);
        if (x < -720) x += 1440;
        t.tunggu = x;
      }
    }
    return hasil;
  }

  // Simulasi jalur: cek bentrok pemakaian jalur (datang s.d. berangkat)
  function cekJalur(hasil) {
    const menit = (j) => { const [h, m] = j.split(":").map(Number); return h * 60 + m; };
    const masalah = [];
    const pakai = hasil.tukar.filter((t) => t.jalur && t.jamDatang && t.jamBerangkat && t.tunggu >= 0);
    for (let i = 0; i < pakai.length; i++) for (let j = i + 1; j < pakai.length; j++) {
      const a = pakai[i], b = pakai[j];
      if (a.jalur !== b.jalur) continue;
      const a0 = menit(a.jamDatang), a1 = a0 + a.tunggu, b0 = menit(b.jamDatang), b1 = b0 + b.tunggu;
      if (a0 < b1 && b0 < a1) masalah.push(`Jalur ${a.jalur} dipakai bersamaan: KA ${a.kaDatang}›${a.kaBerangkat} (${a.jamDatang}–${a.jamBerangkat}) dan KA ${b.kaDatang}›${b.kaBerangkat} (${b.jamDatang}–${b.jamBerangkat}).`);
    }
    for (const t of hasil.tukar) if (t.tunggu !== null && t.tunggu < 0)
      masalah.push(`KA ${t.kaBerangkat} (${t.jamBerangkat}) dijadwalkan berangkat sebelum KA ${t.kaDatang} datang (${t.jamDatang}).`);
    return masalah;
  }

  function teksTukar(h, sta) {
    const out = [`*TUKAR RANGKAIAN ${sta}*`];
    if (h.tanggal) out.push(h.tanggal);
    out.push("");
    h.tukar.forEach((t) => {
      out.push(`${t.jamDatang || "--:--"} DATANG KA ${t.kaDatang} → ${t.jamBerangkat || "--:--"} BERANGKAT KA ${t.kaBerangkat}${t.jalur ? " · Jalur " + t.jalur : ""}`);
    });
    const m = cekJalur(h);
    if (m.length) { out.push(""); m.forEach((x) => out.push(`⚠ ${x}`)); }
    return out.join("\n");
  }

  root.TukarParser = { adalahTukar, bacaTukar, lengkapiJam, cekJalur, teksTukar, ROMAWI };
  if (typeof module !== "undefined" && module.exports) module.exports = root.TukarParser;
})(typeof globalThis !== "undefined" ? globalThis : this);
/* ---------- Pengurai telegram PERUBAHAN / PENAMBAHAN SF ----------
   Pola: "tambahkan X pada ka N (nama) relasi A-B", "tanggal ...", "sf semula ... menjadi ..." */
(function (root) {
  "use strict";
  const rapikan = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const besar = (s) => rapikan(s).toUpperCase();
  const judul = (s) => rapikan(s).toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  const reKA = "ka\\s+([0-9]+[a-z]?(?:\\s*[-/]\\s*[0-9]+[a-z]?)*)\\s*\\(([^)]+)\\)\\s*(?:relasi\\s+([a-z/\\-]+))?";

  function adalahSF(teks) { return /\bsf\s+semula\b/i.test(teks) && /\bmenjadi\b/i.test(teks); }

  function bacaSF(teks) {
    const lines = String(teks || "").replace(/\r/g, "").split("\n");
    const out = [];
    let cur = null, mulai = false;
    const baru = (warisan) => ({ ka: "", nama: "", relasi: "", tanggal: "", tambah: "", semula: "", menjadi: "", pelaksana: "", catatan: "", ...(warisan || {}) });
    for (const raw of lines) {
      const l = raw.trim();
      if (!l) continue;
      // butir baru "2.1." atau sub butir "a."
      const item = l.match(/^\d+\.\d+\.?\s+(.*)$/);
      if (item) {
        mulai = true;
        const k = item[1].match(new RegExp(reKA, "i"));
        cur = baru(k ? { ka: besar(k[1]).replace(/\s+/g, ""), nama: judul(k[2]), relasi: besar(k[3] || "") } : {});
        continue;
      }
      if (!mulai) continue;
      if (/^[a-z]\.\s+manager/i.test(l) && cur && (cur.menjadi || cur.tambah)) cur = baru({ ka: cur.ka, nama: cur.nama, relasi: cur.relasi });
      if (!cur) cur = baru();
      let m;
      if ((m = l.match(/manager\s+operasi\s+(daop\s*\d+\s*[a-z]*)/i))) cur.pelaksana = besar(m[1]).replace(/DAOP\s*/, "DAOP ");
      if ((m = l.match(/\btanggal\s+(\d{1,2}\s+[a-z]+\s+\d{4})/i)) && !/\bno\.|perihal/i.test(l)) cur.tanggal = judul(m[1]);
      if ((m = l.match(/tambahkan\s+(.+?)(?:\s+pada\s+|$)/i))) cur.tambah = besar(m[1]);
      if ((m = l.match(new RegExp("pada\\s+" + reKA, "i")))) { cur.ka = besar(m[1]).replace(/\s+/g, ""); cur.nama = judul(m[2]); if (m[3]) cur.relasi = besar(m[3]); }
      if ((m = l.match(/sesuai\s+(kedatangan\s+.+)$/i))) cur.catatan = rapikan(m[1]);
      if ((m = l.match(/sf\s+semula\s+(\S+)/i))) cur.semula = besar(m[1]);
      if ((m = l.match(/(?:^|\s)menjadi\s+(\S+)/i))) {
        cur.menjadi = besar(m[1]).replace(/-{2,}/g, "-");
        out.push(cur);
        cur = baru({ ka: cur.ka, nama: cur.nama, relasi: cur.relasi, tanggal: cur.tanggal, pelaksana: cur.pelaksana });
      }
      if (/^\d+\.\s/.test(l)) mulai = false; // butir utama berikutnya (3., 4.) = selesai
    }
    return out;
  }

  // cocokkan dengan jadwal KA jarak jauh JAKK (JADWAL_KAJJ: nomor "R..")
  function hubungkanStasiun(list, data) {
    for (const s of list) {
      s.stasiun = [];
      if (!data) continue;
      for (const no of s.ka.split(/[-/]/)) {
        const r = "R" + no.toUpperCase();
        for (const d of data.datang || []) if (d.ka === r) s.stasiun.push({ gerak: "DATANG", ka: r, jam: d.jam, lain: d.lanjut ? `lanjut ${d.lanjut}` : "" });
        for (const b of data.berangkat || []) if (b.ka === r) s.stasiun.push({ gerak: "BERANGKAT", ka: r, jam: b.jam, lain: b.dari ? `dari ${b.dari}` : "" });
      }
    }
    return list;
  }

  function teksSF(list, kepala, sta) {
    const out = [`*${kepala} — PERUBAHAN SF*`];
    const tgl = [...new Set(list.map((s) => s.tanggal).filter(Boolean))];
    if (tgl.length) out.push(`Tanggal: ${tgl.join(", ")}`);
    const kait = list.filter((s) => s.stasiun && s.stasiun.length).sort((a, b) => a.stasiun[0].jam.localeCompare(b.stasiun[0].jam)), lain = list.filter((s) => !s.stasiun || !s.stasiun.length);
    if (kait.length) {
      out.push("", `*Terkait ${sta}:*`);
      for (const s of kait) {
        const j = s.stasiun.map((x) => `${x.jam} ${x.gerak} ${sta} ${x.ka}`).join(" / ");
        out.push(`• KA ${s.ka} ${s.nama} (${j})`, `  +${s.tambah} → SF ${s.menjadi}`);
      }
    }
    if (lain.length) {
      out.push("", "Lainnya:");
      for (const s of lain) out.push(`• KA ${s.ka} ${s.nama} ${s.relasi}: +${s.tambah}`);
    }
    return out.join("\n");
  }

  root.SFParser = { adalahSF, bacaSF, hubungkanStasiun, teksSF };
  if (typeof module !== "undefined" && module.exports) module.exports = root.SFParser;
})(typeof globalThis !== "undefined" ? globalThis : this);
/* ---------- Tampilan aplikasi ---------- */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KEY_HIST = "pembaca-wam-jakk-riwayat-v1", KEY_STA = "pembaca-wam-jakk-stasiun";
  const KRL = typeof JADWAL_KRL !== "undefined" ? JADWAL_KRL : null;
  const P = window.WAMParser, T = window.TukarParser, SF = window.SFParser;
  const KAJJ = typeof JADWAL_KAJJ !== "undefined" ? JADWAL_KAJJ : null;

  let hasil = null, mode = "", teksWA = "", jalurPilih = {};
  let tab = "jop";
  const teksTab = { jop: "", tukar: "" };
  const INFO_TAB = {
    jop: { judul: "Tempel teks telegram", ph: "Tempel teks WAM / WAD / JOP di sini (Ctrl+V). Ringkasan KA yang datang & berangkat di stasiun langsung muncul di bawah." },
    tukar: { judul: "Tempel surat tukar rangkaian", ph: "Tempel surat permohonan tukar rangkaian di sini (Ctrl+V). KA datang → KA berangkat, jam GAPEKA 2026, lalu pilih jalur VII–XI untuk simulasi." }
  };
  function pilihTab(t, pindahTeks) {
    if (!INFO_TAB[t]) t = "jop";
    if (pindahTeks === undefined) teksTab[tab] = $("raw").value;
    tab = t;
    if (pindahTeks !== undefined) teksTab[t] = pindahTeks;
    document.querySelectorAll(".mode").forEach((b) => { const on = b.dataset.tab === t; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    document.body.classList.toggle("tab-tukar", t === "tukar");
    $("inTitle").textContent = INFO_TAB[t].judul;
    $("raw").placeholder = INFO_TAB[t].ph;
    $("raw").value = teksTab[t];
    if (location.hash !== "#" + t) history.replaceState(null, "", "#" + t);
    baca();
  }

  const simpanLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* penyimpanan penuh / diblokir */ } };
  const bacaLS = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };

  function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 2200); }
  const sta = () => ($("sta").value.trim().toUpperCase().replace(/[^A-Z]/g, "") || "JAKK");

  // ---------- baca ----------
  function baca() {
    const teks = $("raw").value;
    $("staLabel").textContent = sta();
    if (!teks.trim()) { $("out").hidden = true; $("kosong").hidden = true; hasil = null; return; }
    if (tab === "jop" && T.adalahTukar(teks)) {
      $("raw").value = ""; teksTab.jop = "";
      toast("Ini surat tukar rangkaian, dipindah ke opsi Simulasi Tukar Rangkaian.");
      return pilihTab("tukar", teks);
    }
    if (tab === "tukar") {
      mode = "tukar";
      hasil = T.lengkapiJam(T.bacaTukar(teks), sta() === "JAKK" ? KRL : null);
      hasil.tukar.forEach((t, i) => { t.jalur = jalurPilih[i] || ""; });
      if (!hasil.tukar.length) return kosong("Baris \"Ex KA … sebagai KA …\" tidak ditemukan. Pastikan yang ditempel adalah surat tukar rangkaian, atau pakai opsi Pembaca JOP untuk telegram WAM/WAD/JOP.");
      renderTukar();
    } else {
      mode = "telegram";
      hasil = P.bacaTelegram(teks, sta());
      hasil.sf = SF.adalahSF(teks) ? SF.hubungkanStasiun(SF.bacaSF(teks), sta() === "JAKK" ? KAJJ : null) : [];
      if (!hasil.ka.length && !hasil.catatan.length && !hasil.ditujukan && !hasil.sf.length)
        return kosong(`Tidak ada KA atau perintah yang berhubungan dengan ${sta()} di teks ini.`);
      renderTelegram();
    }
    $("kosong").hidden = true; $("out").hidden = false;
  }
  function kosong(msg) { $("out").hidden = true; $("kosong").hidden = false; $("kosongMsg").textContent = msg; }

  const m = (label, isi, wide) => isi ? `<div class="m${wide ? " wide" : ""}"><b>${label}</b><span>${isi}</span></div>` : "";
  // jam ditulis per digit seperti papan informasi stasiun
  const tiles = (j, kind = "") => `<span class="clock ${kind}">${esc(j)}</span>`;
  function jamHtml(kind, j, label) {
    if (!j) return "";
    return `<span class="jam ${kind}"><small>${esc(label)}</small>${tiles(j)}</span>`;
  }

  // ---------- telegram WAM / WAD / JOP (tampilan sederhana) ----------
  function renderTelegram() {
    const h = hasil, S = h.stasiun;
    const rows = P.daftarJam(h);
    const nama = h.nomor && h.nomor.startsWith(h.jenis) ? h.nomor : `${h.jenis}${h.nomor ? " " + h.nomor : ""}`;
    $("meta").innerHTML = `<p class="line"><b>${esc(nama)}</b>${h.tglKirim ? ` · dikirim ${esc(h.tglKirim)}${h.jamKirim ? " " + esc(h.jamKirim) : ""}` : ""}</p>`;
    let html = "", tgl = null;
    rows.forEach((r, i) => {
      if (i === 0 || r.tanggal !== tgl) {
        if (i) html += "</tbody></table>";
        tgl = r.tanggal;
        html += `<h3 class="tgl">${esc(tgl || "Tanggal tidak tercantum")}</h3><table class="simple"><thead><tr><th>Jam</th><th>Nomor KA / KLB</th><th>Relasi</th><th>Keterangan</th></tr></thead><tbody>`;
      }
      const kelas = r.gerak === "DATANG" ? "dat" : r.gerak === "BERANGKAT" ? "ber" : "ls";
      html += `<tr><td class="j">${tiles(r.jam || "--:--", kelas)}</td><td class="n">${esc(r.id)}<span class="rm">${esc(r.relasi).replace("–", " › ")}</span></td><td class="r">${esc(r.relasi).replace("–", " <i>›</i> ")}</td><td><span class="g ${kelas}"><span class="lamp"></span>${esc(r.gerak)} ${esc(S)}</span></td></tr>`;
    });
    if (rows.length) html += "</tbody></table>";
    else if (!h.sf.length) html = `<p class="hint">Tidak ada KA yang datang atau berangkat ${esc(S)}.</p>`;
    if (h.sf.length) html += htmlSF(h.sf, S);
    $("tabel").innerHTML = html;
    // hanya catatan yang tertulis di baris stasiun pada tabel perjalanan (mis. perintah PPKA)
    const notes = h.ka.flatMap((k) => k.catatan.filter((c) => c !== "Jam tidak tercantum di telegram").map((c) => `${k.id}: ${c}`));
    $("extra").innerHTML = notes.length ? `<div class="box warn"><h3>Catatan ${esc(S)}</h3><ul>${notes.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div>` : "";
    teksWA = h.sf.length && !rows.length ? SF.teksSF(h.sf, nama, S) : P.teksRingkas(h) + (h.sf.length ? "\n\n" + SF.teksSF(h.sf, nama, S) : "");
    $("waText").textContent = teksWA;
  }

  // perubahan / penambahan SF: yang terkait stasiun di atas, sisanya ringkas di bawah
  function htmlSF(list, S) {
    const kait = list.flatMap((s) => (s.stasiun || []).map((x) => ({ s, x }))).sort((a, b) => a.x.jam.localeCompare(b.x.jam));
    const lain = list.filter((s) => !s.stasiun || !s.stasiun.length);
    const tgl = [...new Set(list.map((s) => s.tanggal).filter(Boolean))];
    let html = `<h3 class="tgl">Perubahan SF${tgl.length ? " · " + esc(tgl.join(", ")) : ""}</h3>`;
    if (kait.length) {
      html += `<table class="simple sf"><thead><tr><th>Jam</th><th>KA</th><th>Keterangan</th><th>Tambahan</th><th>SF menjadi</th></tr></thead><tbody>`;
      for (const { s, x } of kait) {
        const kelas = x.gerak === "DATANG" ? "dat" : "ber";
        html += `<tr><td class="j">${tiles(x.jam, kelas)}</td><td class="n">${esc(x.ka)}<span class="nm">${esc(s.nama)}</span></td>` +
          `<td><span class="g ${kelas}"><span class="lamp"></span>${esc(x.gerak)} ${esc(S)}</span></td>` +
          `<td class="plus">+${esc(s.tambah)}</td><td class="sfb">${esc(s.menjadi)}</td></tr>`;
      }
      html += "</tbody></table>";
    } else html += `<p class="hint">Tidak ada perubahan SF untuk rangkaian yang datang atau berangkat ${esc(S)}.</p>`;
    if (lain.length) {
      html += `<details class="lain"><summary>${lain.length} perubahan SF lain (tidak lewat ${esc(S)})</summary><table class="simple mini"><tbody>` +
        lain.map((s) => `<tr><td class="n">KA ${esc(s.ka)}<span class="nm">${esc(s.nama)}</span></td><td class="r">${esc(s.relasi)}</td><td class="plus">+${esc(s.tambah)}</td></tr>`).join("") +
        "</tbody></table></details>";
    }
    return html;
  }

  // ---------- tukar rangkaian ----------
  function renderTukar() {
    const h = hasil, S = sta();
    $("meta").innerHTML = `<p class="line"><b>TUKAR RANGKAIAN</b>${h.tanggal ? " · " + esc(h.tanggal) : ""}</p>`;
    const pil = (i, v) => `<select class="jalur" data-i="${i}" aria-label="Jalur"><option value="">Pilih jalur</option>${T.ROMAWI.map((r) => `<option${r === v ? " selected" : ""}>${r}</option>`).join("")}</select>`;
    let html = `<div class="scroll"><table class="main tukar"><thead><tr><th>Datang ${esc(S)}</th><th></th><th>Berangkat ${esc(S)}</th><th>Jalur</th></tr></thead><tbody>`;
    h.tukar.forEach((t, i) => {
      const tunggu = t.tunggu === null ? "" : t.tunggu < 0 ? `<span class="tunggu bad">berangkat sebelum datang!</span>` : `<span class="tunggu">${t.tunggu} menit</span>`;
      html += `<tr>
        <td class="jamcell"><small class="lbl dat">Datang</small><span class="slot">${t.jamDatang ? tiles(t.jamDatang, "dat") : '<span class="jam none">--:--</span>'}<b class="kano">KA ${esc(t.kaDatang)}</b></span></td>
        <td class="arrow"><span class="arr">›</span>${tunggu}</td>
        <td class="jamcell"><small class="lbl ber">Berangkat</small><span class="slot">${t.jamBerangkat ? tiles(t.jamBerangkat, "ber") : '<span class="jam none">--:--</span>'}<b class="kano">KA ${esc(t.kaBerangkat)}</b></span></td>
        <td>${pil(i, t.jalur)}</td></tr>`;
    });
    html += "</tbody></table></div>";
    $("tabel").innerHTML = html;
    renderSimulasi();
  }

  function renderSimulasi() {
    const h = hasil, S = sta();
    const masalah = T.cekJalur(h);
    const menit = (j) => { const [a, b] = j.split(":").map(Number); return a * 60 + b; };
    const ada = h.tukar.filter((t) => t.jamDatang && t.jamBerangkat && t.tunggu >= 0);
    let sim = "";
    if (ada.length) {
      const t0 = Math.min(...ada.map((t) => menit(t.jamDatang))) - 5, t1 = Math.max(...ada.map((t) => menit(t.jamDatang) + t.tunggu)) + 5, L = t1 - t0;
      const baris = T.ROMAWI.map((r) => {
        const isi = ada.filter((t) => t.jalur === r).map((t) => {
          const a = menit(t.jamDatang) - t0;
          return `<span class="bar" style="left:${(a / L * 100).toFixed(2)}%;width:${(t.tunggu / L * 100).toFixed(2)}%" title="${esc(`KA ${t.kaDatang} ${t.jamDatang} → KA ${t.kaBerangkat} ${t.jamBerangkat}`)}">${esc(t.kaDatang + " › " + t.kaBerangkat)}</span>`;
        }).join("");
        return `<div class="lane"><span class="lname">${r}</span><div class="ltrack">${isi}</div></div>`;
      }).join("");
      const jamLabel = (x) => `${String(Math.floor((x % 1440) / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
      sim = `<div class="box sim"><h3>Pemakaian jalur ${esc(S)}</h3><div class="axis"><span>${jamLabel(t0)}</span><span>${jamLabel(Math.round((t0 + t1) / 2))}</span><span>${jamLabel(t1)}</span></div>${baris}<p class="hint">Batang = rangkaian di jalur, dari datang sampai berangkat.</p></div>`;
    }
    $("extra").innerHTML = sim + (masalah.length ? `<div class="box warn"><h3>Perlu dicek</h3><ul>${masalah.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "");
    teksWA = T.teksTukar(h, S);
    $("waText").textContent = teksWA;
  }

  // ---------- riwayat ----------
  function judulHasil() {
    if (mode === "tukar") return `Tukar rangkaian ${hasil.tukar.map((t) => t.kaDatang + "›" + t.kaBerangkat).join(", ")}${hasil.tanggal ? " · " + hasil.tanggal : ""}`;
    const nm = hasil.nomor && hasil.nomor.startsWith(hasil.jenis) ? hasil.nomor : `${hasil.jenis}${hasil.nomor ? " " + hasil.nomor : ""}`;
    return `${nm}${hasil.sf && hasil.sf.length ? " · perubahan SF" : ""}${hasil.perihal ? " · " + hasil.perihal : ""}`;
  }
  function simpanRiwayat() {
    if (!hasil) return;
    const list = bacaLS(KEY_HIST, []);
    const teks = $("raw").value;
    const ada = list.findIndex((x) => x.teks === teks);
    const item = { judul: judulHasil(), tab, teks, jalur: { ...jalurPilih }, waktu: new Date().toISOString(), berlaku: mode === "tukar" ? hasil.tanggal : (hasil.berlaku || []).join("; ") };
    if (ada >= 0) list.splice(ada, 1);
    list.unshift(item);
    simpanLS(KEY_HIST, list.slice(0, 60));
    renderRiwayat(); toast("Tersimpan di riwayat perangkat ini.");
  }
  function renderRiwayat() {
    const list = bacaLS(KEY_HIST, []);
    $("histInfo").textContent = list.length ? `${list.length} tersimpan di perangkat ini` : "";
    $("hist").innerHTML = list.length ? list.map((x, i) => `<div class="hist-item"><div><b>${esc(x.judul)}</b><small>${esc(x.berlaku || "")}${x.berlaku ? " · " : ""}disimpan ${esc(new Date(x.waktu).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }))}</small></div><div class="tools"><button class="btn ghost" data-buka="${i}" type="button">Buka</button><button class="btn ghost" data-hapus="${i}" type="button" aria-label="Hapus dari riwayat">Hapus</button></div></div>`).join("")
      : '<p class="hint">Belum ada. Tekan "Simpan ke riwayat" setelah membaca telegram atau surat tukar rangkaian.</p>';
  }

  // ---------- salin ----------
  async function salin() {
    if (!teksWA) return;
    try { await navigator.clipboard.writeText(teksWA); toast("Ringkasan disalin. Tinggal tempel di WA."); }
    catch (e) {
      const ta = document.createElement("textarea"); ta.value = teksWA; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); toast("Ringkasan disalin."); } catch (x) { toast("Gagal menyalin, salin manual dari kotak teks."); }
      ta.remove();
    }
  }

  // ---------- contoh ----------
  const CONTOH = `ka         jakarta1110            po1/244           12/12-'26            0020

=wam=

ppka kkt jng/pse/kmo/kpb/jakk/gmr jak bd

1.menunjuk:
  a.wam direksi pt kai no.jop/108ka tanggal 11 desember 2026 perihal
    pengaturan Perjalanan KA Nusantara Eksplorer untuk rombongan komisaris utama pt kai
  b.ppk no.12 bulan desember 2026, gapeka 2026.

2.guna dukungan klb tsb, perka diatur sbb,
  minggu 13 desember  2026 BERJALAN:
  a.klb d1/satu nol tiga lima tiga (klb d1/10353) dinas lok klb kp/10268 lintas jng/jakk
  b.klb d1/satu nol tiga lima empat (klb d1/10354) dinas rangkaian klb kp/10268 lintas jakk/gmr

Puncak Kecepatan Lintas :
JNG - KPB = 70 km/jam
KPB - JAKK = 40 km/jam

KA D1/10353 (Kirim Lok) Relasi JNG - JAKK
=========================================
Sta   Datang    Berangkat  Keterangan
JNG   -         07:52:00
KPB   08:11:00  08:12:00
JAKK  08:17:00  -


Puncak Kecepatan Lintas :
JAKK - GMR = 70 km/jam

KA D1/10354 (Dinas Rangkaian Kirim Rangkaian) Relasi JAKK - GMR
===============================================================
Sta   Datang    Berangkat  Keterangan
JAKK  -         09:16:00   ppka jakk tahan ka 1200 di sta nya berangkatkan setelah klb d1/10354 masuk dua petak blok muka nya
GMR   09:28:00  -

3.rangkaian : 3t1 - 3m1 (nusantara eksplorer) - 1p

                            EVP 1 jak`;

  // ---------- event ----------
  let tunda;
  $("raw").addEventListener("input", () => { clearTimeout(tunda); jalurPilih = {}; tunda = setTimeout(baca, 250); });
  $("sta").addEventListener("input", () => { simpanLS(KEY_STA, sta()); clearTimeout(tunda); tunda = setTimeout(baca, 250); });
  const CONTOH_TUKAR = `1.	Disampaikan dengan hormat, bersama ini kami mengajukan surat permohonan tukar rangkaian pada :
1.1	Hari / Tanggal	: Sabtu, 12 Desember 2026
1.2	Waktu	: Diatur PerKA
1.3	No. Rangkaian	: KL1. 205.57 - 205.5031 - 204.5031 - 205.113 - 205.114 - 205.5032 - 204.5032 - 204.57 (SF8)
1.4	KA	: Ex KA 1357 (L.10) dilanjut sebagai KA 1364 (L.04)
1.5	Relasi	: JAKK - BOO
1.6	Keperluan         : Program Penyesuaian SF
**) Untuk dilakukan penukaran rangkaian di St. Jakarta Kota dengan :
1.7	No. Rangkaian	: KL1. 205.64 - 205.357 - 204.357 - 204.64 - 205.83 - 205.225 - 204.225 - 205.143 - 205.226 - 204.226 - 204.123 - 204.83 (SF12)
1.8	KA	: Ex KA 1361 (L.04) sebagai KA 1362 (L.10)
1.9	Relasi	: JAKK - BOO`;
  $("bContoh").onclick = () => { $("raw").value = tab === "tukar" ? CONTOH_TUKAR : CONTOH; jalurPilih = {}; baca(); };
  document.querySelector(".modes").addEventListener("click", (e) => { const b = e.target.closest(".mode"); if (b) pilihTab(b.dataset.tab); });
  window.addEventListener("hashchange", () => { const t = location.hash.slice(1); if (t !== tab && INFO_TAB[t]) pilihTab(t); });
  $("bHapus").onclick = () => { $("raw").value = ""; jalurPilih = {}; baca(); $("raw").focus(); };
  $("bSalin").onclick = salin;
  $("bSimpan").onclick = simpanRiwayat;
  $("file").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; $("raw").value = await f.text(); jalurPilih = {}; baca(); };
  $("tabel").addEventListener("change", (e) => {
    const s = e.target.closest("select.jalur"); if (!s || !hasil || mode !== "tukar") return;
    const i = +s.dataset.i; jalurPilih[i] = s.value; hasil.tukar[i].jalur = s.value; renderSimulasi();
  });
  $("hist").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const list = bacaLS(KEY_HIST, []);
    if (b.dataset.buka !== undefined) { const x = list[+b.dataset.buka]; if (!x) return; jalurPilih = { ...(x.jalur || {}) }; teksTab[tab] = $("raw").value; pilihTab(x.tab || (T.adalahTukar(x.teks) ? "tukar" : "jop"), x.teks); window.scrollTo({ top: 0, behavior: "smooth" }); }
    if (b.dataset.hapus !== undefined) { list.splice(+b.dataset.hapus, 1); simpanLS(KEY_HIST, list); renderRiwayat(); toast("Dihapus dari riwayat."); }
  });

  $("sta").value = bacaLS(KEY_STA, "JAKK") || "JAKK";
  renderRiwayat();
  pilihTab(location.hash.slice(1) || "jop", "");
})();
