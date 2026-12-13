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
    const jm = raw.match(/=\s*(wam|wad|jop|wak|wap|wao|wa\w{0,2})\s*=/i) || raw.match(/\b(WAM|WAD|JOP)\b/);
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
      const h = l.match(/^\s*KA\s+(\S+)\s*(?:\(([^)]*)\))?\s*Relasi\s+([A-Z]+)\s*[-–]\s*([A-Z]+)/i);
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
        if (!m || /^\s*(?:KA|Puncak)\b/i.test(r)) break;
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
      if (cur && !/^\s*[a-z]\./i.test(l) && !/^\s*(KA\s|Sta\s|=)/i.test(l)) cur.teks += " " + l.trim();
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

  function teksRingkas(h) {
    const out = [];
    out.push(`*RINGKASAN ${h.jenis}${h.nomor ? " " + h.nomor : ""} UNTUK ${h.stasiun}*`);
    if (h.tglKirim) out.push(`Dikirim: ${h.tglKirim}${h.jamKirim ? " " + h.jamKirim : ""}`);
    if (h.perihal) out.push(`Perihal: ${h.perihal[0].toUpperCase()}${h.perihal.slice(1)}`);
    if (h.berlaku.length) out.push(`Berlaku: ${h.berlaku.join("; ")}`);
    out.push("");
    if (h.ka.length) {
      let tgl = null, no = 0;
      const banyakTgl = new Set(h.ka.map((k) => k.tanggal)).size > 1;
      h.ka.forEach((k) => {
        if (banyakTgl && k.tanggal !== tgl) { if (tgl !== null) out.push(""); tgl = k.tanggal; out.push(`*${tgl || "Tanggal tidak tercantum"}*`); }
        const i = no++;
        const j = [k.jamDatang && `DATANG ${h.stasiun} ${k.jamDatang}`, k.jamBerangkat && `BERANGKAT ${h.stasiun} ${k.jamBerangkat}`].filter(Boolean).join(" / ")
          || (k.gerak === "LANGSUNG" ? `LANGSUNG ${h.stasiun}${k.jamLewat ? " " + k.jamLewat : ""}` : "jam tidak tercantum");
        const d = [k.dinas, k.ket].filter(Boolean).join(" · ");
        out.push(`${i + 1}. ${k.id} ${k.dari}–${k.ke}: *${j}*`);
        if (d) out.push(`   ${d}`);
      });
    } else out.push(`Tidak ada KA yang datang/berangkat ${h.stasiun} di telegram ini.`);
    if (h.rangkaian) { out.push(""); out.push(`Rangkaian: ${h.rangkaian}`); }
    if (h.catatan.length) { out.push(""); out.push(`Catatan ${h.stasiun}:`); h.catatan.forEach((c) => out.push(`- ${c}`)); }
    if (h.kecepatan.length) out.push(`Puncak kecepatan: ${h.kecepatan.join(", ")}`);
    return out.join("\n");
  }

  const api = { bacaTelegram, teksRingkas };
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
      if (a0 < b1 && b0 < a1) masalah.push(`Jalur ${a.jalur} dipakai bersamaan oleh ${a.sf || "KA " + a.kaDatang} (${a.jamDatang}–${a.jamBerangkat}) dan ${b.sf || "KA " + b.kaDatang} (${b.jamDatang}–${b.jamBerangkat}).`);
    }
    for (const t of hasil.tukar) if (t.tunggu !== null && t.tunggu < 0)
      masalah.push(`KA ${t.kaBerangkat} (${t.jamBerangkat}) dijadwalkan berangkat sebelum KA ${t.kaDatang} datang (${t.jamDatang}).`);
    return masalah;
  }

  function teksTukar(h, sta) {
    const out = [`*TUKAR RANGKAIAN ${sta}*${h.tanggal ? " — " + h.tanggal : ""}`];
    const info = [h.waktu && `Waktu: ${h.waktu}`, h.keperluan && `Keperluan: ${h.keperluan}`].filter(Boolean).join(" · ");
    if (info) out.push(info);
    out.push("");
    h.tukar.forEach((t, i) => {
      out.push(`${i + 1}. ${t.sf || "Rangkaian"}${t.relasi ? " · " + t.relasi : ""}`);
      if (t.rangkaian) out.push(`   ${t.rangkaian}`);
      const dat = `DATANG KA ${t.kaDatang}${t.dinasDatang ? " (" + t.dinasDatang + ")" : ""}${t.jamDatang ? " " + t.jamDatang : ""}`;
      const ber = `BERANGKAT KA ${t.kaBerangkat}${t.dinasBerangkat ? " (" + t.dinasBerangkat + ")" : ""}${t.jamBerangkat ? " " + t.jamBerangkat : ""}`;
      out.push(`   *${dat} → ${ber}*`);
      const ex = [t.tunggu !== null && `tunggu ${t.tunggu}'`, t.jalur && `Jalur ${t.jalur}`].filter(Boolean).join(" · ");
      if (ex) out.push(`   ${ex}`);
    });
    const m = cekJalur(h);
    if (m.length) { out.push(""); m.forEach((x) => out.push(`⚠ ${x}`)); }
    return out.join("\n");
  }

  root.TukarParser = { adalahTukar, bacaTukar, lengkapiJam, cekJalur, teksTukar, ROMAWI };
  if (typeof module !== "undefined" && module.exports) module.exports = root.TukarParser;
})(typeof globalThis !== "undefined" ? globalThis : this);
/* ---------- Tampilan aplikasi ---------- */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KEY_HIST = "pembaca-wam-jakk-riwayat-v1", KEY_STA = "pembaca-wam-jakk-stasiun";
  const KRL = typeof JADWAL_KRL !== "undefined" ? JADWAL_KRL : null;
  const P = window.WAMParser, T = window.TukarParser;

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
      if (!hasil.ka.length && !hasil.catatan.length && !hasil.ditujukan)
        return kosong(`Tidak ada KA atau perintah yang berhubungan dengan ${sta()} di teks ini.`);
      renderTelegram();
    }
    $("kosong").hidden = true; $("out").hidden = false;
  }
  function kosong(msg) { $("out").hidden = true; $("kosong").hidden = false; $("kosongMsg").textContent = msg; }

  const m = (label, isi, wide) => isi ? `<div class="m${wide ? " wide" : ""}"><b>${label}</b><span>${isi}</span></div>` : "";
  function jamHtml(kind, j, label) {
    if (!j) return "";
    return `<span class="jam ${kind}"><small>${esc(label)}</small>${esc(j)}</span>`;
  }

  // ---------- telegram WAM / WAD / JOP ----------
  function renderTelegram() {
    const h = hasil, S = h.stasiun;
    $("meta").innerHTML =
      m("Telegram", `${esc(h.jenis)}${h.nomor ? " " + esc(h.nomor) : ""}${h.ditujukan ? ` <span class="badge-tuju">untuk PPKA ${esc(S)}</span>` : ""}`) +
      m("Dikirim", esc([h.tglKirim, h.jamKirim].filter(Boolean).join(" · ")) + (h.asal ? ` <small>(${esc(h.asal)})</small>` : "")) +
      m("Berlaku", h.berlaku.map((b) => `<span class="chip">${esc(b)}</span>`).join("")) +
      m("Perihal", esc(h.perihal), true) +
      m("Menunjuk", h.rujukan.map(esc).join("<br>"), true);

    let html = "", tgl = null;
    const grup = new Set(h.ka.map((k) => k.tanggal)).size > 1;
    const kepala = `<div class="scroll"><table class="main"><thead><tr><th>KA</th><th>RELASI</th><th>${esc(S)}</th><th>DINAS / CATATAN</th></tr></thead><tbody>`;
    h.ka.forEach((k, i) => {
      if (i === 0 || (grup && k.tanggal !== tgl)) {
        if (i) html += "</tbody></table></div>";
        tgl = k.tanggal;
        if (grup || tgl) html += `<h3 class="tgl">${esc(tgl || "Tanggal tidak tercantum")}</h3>`;
        html += kepala;
      }
      const jam = jamHtml("dat", k.jamDatang, "DATANG " + S) + (k.jamDatang && k.jamBerangkat ? " " : "") +
        jamHtml("ber", k.jamBerangkat, "BERANGKAT " + S) + (k.gerak === "LANGSUNG" ? jamHtml("ls", k.jamLewat || "LS", "LANGSUNG " + S) : "") ||
        '<span class="jam none">jam tidak tercantum</span>';
      const rute = k.rute.length ? `<details class="rute"><summary>Lihat perjalanan lengkap</summary><table><thead><tr><th>STA</th><th>DATANG</th><th>BERANGKAT</th><th>KET</th></tr></thead><tbody>${
        k.rute.map((r) => `<tr class="${r.sta === S ? "here" : ""}"><td>${esc(r.sta)}</td><td>${esc(r.datang)}</td><td>${esc(r.berangkat)}</td><td>${esc(r.ket)}</td></tr>`).join("")}</tbody></table></details>` : "";
      const note = k.catatan.map((c) => `<div class="note">${esc(c)}</div>`).join("");
      html += `<tr><td class="ka">${esc(k.id)}</td><td class="rel">${esc(k.dari)} → ${esc(k.ke)}</td><td class="jamcell">${jam}</td>` +
        `<td class="ket"><span class="d">${esc(k.dinas || "")}</span>${esc(k.ket || "")}${note}${rute}</td></tr>`;
    });
    if (h.ka.length) html += "</tbody></table></div>";
    else html = `<p class="hint">Tidak ada tabel perjalanan KA yang melewati ${esc(S)}.</p>`;
    $("tabel").innerHTML = html;

    const catatanUmum = h.catatan.filter((c) => !h.ka.some((k) => c.startsWith(k.id + ":")));
    $("extra").innerHTML =
      (h.rangkaian ? `<div class="box"><h3>Rangkaian</h3>${esc(h.rangkaian)}</div>` : "") +
      (catatanUmum.length ? `<div class="box warn"><h3>Perintah yang menyebut ${esc(S)}</h3><ul>${catatanUmum.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div>` : "") +
      (h.kecepatan.length ? `<div class="box"><h3>Puncak kecepatan</h3>${h.kecepatan.map(esc).join(" · ")}</div>` : "") +
      (h.penanda ? `<div class="box"><h3>Penanda tangan</h3>${esc(h.penanda)}</div>` : "");
    teksWA = P.teksRingkas(h);
    $("waText").textContent = teksWA;
  }

  // ---------- tukar rangkaian ----------
  function renderTukar() {
    const h = hasil, S = sta();
    $("meta").innerHTML =
      m("Surat", "TUKAR RANGKAIAN") + m("Hari / tanggal", esc(h.tanggal)) + m("Waktu", esc(h.waktu)) + m("Keperluan", esc(h.keperluan));
    const pil = (i, v) => `<select class="jalur" data-i="${i}" aria-label="Jalur"><option value="">Pilih jalur</option>${T.ROMAWI.map((r) => `<option${r === v ? " selected" : ""}>${r}</option>`).join("")}</select>`;
    let html = `<div class="scroll"><table class="main tukar"><thead><tr><th>RANGKAIAN</th><th>DATANG ${esc(S)}</th><th></th><th>BERANGKAT ${esc(S)}</th><th>JALUR</th></tr></thead><tbody>`;
    h.tukar.forEach((t, i) => {
      const normal = [t.normalLanjut && t.normalLanjut !== t.kaBerangkat ? `Normal GAPEKA: KA ${t.kaDatang} lanjut ${t.normalLanjut}` : "",
        t.normalDari && t.normalDari !== t.kaDatang ? `KA ${t.kaBerangkat} normalnya dari ${t.normalDari}` : ""].filter(Boolean).join(" · ");
      const tunggu = t.tunggu === null ? "" : t.tunggu < 0 ? `<span class="tunggu bad">berangkat sebelum datang!</span>` : `<span class="tunggu">tunggu ${t.tunggu}'</span>`;
      html += `<tr>
        <td class="ka"><span class="sf">${esc(t.sf || "Rangkaian " + (i + 1))}</span>${t.relasi ? `<small class="rel2">${esc(t.relasi)}</small>` : ""}<small class="kl">${esc(t.rangkaian)}</small></td>
        <td class="jamcell"><b class="kano">KA ${esc(t.kaDatang)}${t.dinasDatang ? ` <small>${esc(t.dinasDatang)}</small>` : ""}</b>${jamHtml("dat", t.jamDatang, "DATANG") || '<span class="jam none">jam tidak ada di data</span>'}</td>
        <td class="arrow">→${tunggu}</td>
        <td class="jamcell"><b class="kano">KA ${esc(t.kaBerangkat)}${t.dinasBerangkat ? ` <small>${esc(t.dinasBerangkat)}</small>` : ""}</b>${jamHtml("ber", t.jamBerangkat, "BERANGKAT") || '<span class="jam none">jam tidak ada di data</span>'}</td>
        <td>${pil(i, t.jalur)}</td></tr>` +
        (normal ? `<tr class="sub"><td colspan="5"><div class="note">${esc(normal)}</div></td></tr>` : "");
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
          return `<span class="bar" style="left:${(a / L * 100).toFixed(2)}%;width:${(t.tunggu / L * 100).toFixed(2)}%" title="${esc(`${t.sf} · KA ${t.kaDatang} ${t.jamDatang} → KA ${t.kaBerangkat} ${t.jamBerangkat}`)}">${esc(t.sf || t.kaDatang)}</span>`;
        }).join("");
        return `<div class="lane"><span class="lname">${r}</span><div class="ltrack">${isi}</div></div>`;
      }).join("");
      const jamLabel = (x) => `${String(Math.floor((x % 1440) / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
      sim = `<div class="box sim"><h3>Simulasi jalur ${esc(S)}</h3><div class="axis"><span>${jamLabel(t0)}</span><span>${jamLabel(Math.round((t0 + t1) / 2))}</span><span>${jamLabel(t1)}</span></div>${baris}<p class="hint">Pilih jalur VII–XI di tabel; batang menunjukkan rangkaian berada di jalur dari datang sampai berangkat.</p></div>`;
    }
    $("extra").innerHTML = sim + (masalah.length ? `<div class="box warn"><h3>Perlu dicek</h3><ul>${masalah.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "");
    teksWA = T.teksTukar(h, S);
    $("waText").textContent = teksWA;
  }

  // ---------- riwayat ----------
  function judulHasil() {
    if (mode === "tukar") return `Tukar rangkaian${hasil.tanggal ? " · " + hasil.tanggal : ""} (${hasil.tukar.map((t) => t.sf || t.kaDatang).join(", ")})`;
    return `${hasil.jenis}${hasil.nomor ? " " + hasil.nomor : ""}${hasil.perihal ? " · " + hasil.perihal : ""}`;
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
