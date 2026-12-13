// Jadwal KA Stasiun Jakarta Kota (JAKK) - GAPEKA 2026
// datang = KA nomor ganjil, berangkat = KA nomor genap. Jam = jam di JAKK.
const JADWAL_KAJJ = {
 "datang": [
  {
   "ka": "R53",
   "nama": "BRAWIJAYA",
   "relasi": "ML-GMR",
   "jam": "00:19",
   "gmr": "23:58",
   "lanjut": "R54",
   "stamformasi": "8 K1 NI, 1 M1, 1 P (10)",
   "ket": "L"
  },
  {
   "ka": "R127",
   "nama": "PANGANDARAN",
   "relasi": "SDR-GMR",
   "jam": "01:33",
   "gmr": "01:12",
   "lanjut": "R130",
   "stamformasi": "1 K1 WIS, 3 K1 SS, 4 K3 SS, 1 M1, 1 P (10)",
   "ket": "D"
  },
  {
   "ka": "R25",
   "nama": "MURIA",
   "relasi": "SMT-GMR",
   "jam": "01:01",
   "gmr": "00:35",
   "lanjut": "R26",
   "stamformasi": "9 K1 NI, 1 M1, 1 P (11)",
   "ket": "L"
  },
  {
   "ka": "R49",
   "nama": "GAJAYANA",
   "relasi": "ML-GMR",
   "jam": "03:47",
   "gmr": "03:26",
   "lanjut": "R132",
   "stamformasi": "1 K1 LUX 26, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R71F",
   "nama": "PURWOJAYA",
   "relasi": "CP-GMR",
   "jam": "02:59",
   "gmr": "02:38",
   "lanjut": "R64F",
   "stamformasi": "8 K1 NI, 1 M1, 1 P (10)",
   "ket": "D"
  },
  {
   "ka": "R33",
   "nama": "TAKSAKA",
   "relasi": "YK-GMR",
   "jam": "22:22",
   "gmr": "22:00",
   "lanjut": "R32",
   "stamformasi": "2 K1 LUX 26, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (12)",
   "ket": "D"
  },
  {
   "ka": "R19",
   "nama": "MURIA",
   "relasi": "SMT-GMR",
   "jam": "04:16",
   "gmr": "03:54",
   "lanjut": "R20",
   "stamformasi": "9 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R41",
   "nama": "PANDALUNGAN",
   "relasi": "JR-GMR",
   "jam": "05:14",
   "gmr": "04:39",
   "lanjut": "R138",
   "stamformasi": "8 K1 SS, 1 M1, 1 P, 1 B/BP (11)",
   "ket": "D"
  },
  {
   "ka": "R15",
   "nama": "ARGO DWIPANGGA",
   "relasi": "SLO-GMR",
   "jam": "03:57",
   "gmr": "03:35",
   "lanjut": "R16",
   "stamformasi": "2 K1 LUX 26, 7 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R3",
   "nama": "ANGGREK",
   "relasi": "SBI-GMR",
   "jam": "04:47",
   "gmr": "04:27",
   "lanjut": "R2",
   "stamformasi": "1 T, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R57",
   "nama": "SEMBRANI",
   "relasi": "SBI-GMR",
   "jam": "06:20",
   "gmr": "05:51",
   "lanjut": "R56",
   "stamformasi": "2 K1 LUX 26, 8 K1 SS, 1 M1, 1 P (12)",
   "ket": "D"
  },
  {
   "ka": "R45",
   "nama": "PANDALUNGAN 2",
   "relasi": "JR-GMR",
   "jam": "21:23",
   "gmr": "20:59",
   "lanjut": "R46",
   "stamformasi": "8 K1 SS, 1 M1, 1 P (10)",
   "ket": "D"
  },
  {
   "ka": "R125",
   "nama": "BATAVIA",
   "relasi": "SLO-GMR",
   "jam": "06:39",
   "gmr": "06:19",
   "lanjut": "R126",
   "stamformasi": "4 K1 SS(NG), 4 K3 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (10)",
   "ket": "D"
  },
  {
   "ka": "R61",
   "nama": "MANAHAN",
   "relasi": "SLO-GMR",
   "jam": "06:56",
   "gmr": "06:27",
   "lanjut": "R60",
   "stamformasi": "1 K1 WIS, 8 K1 SS, 1 M1, 1 P (11)",
   "ket": "D"
  },
  {
   "ka": "R17",
   "nama": "MURIA",
   "relasi": "SMT-GMR",
   "jam": "11:23",
   "gmr": "11:02",
   "lanjut": "R18",
   "stamformasi": "9 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "L"
  },
  {
   "ka": "R51",
   "nama": "BRAWIJAYA",
   "relasi": "ML-GMR",
   "jam": "09:47",
   "gmr": "09:21",
   "lanjut": "R52",
   "stamformasi": "8 K1 NI, 1 M1, 1 P (10)",
   "ket": "L"
  },
  {
   "ka": "R75F",
   "nama": "BOROBUDUR",
   "relasi": "LPN-GMR",
   "jam": "14:21",
   "gmr": "13:54",
   "lanjut": "R76F",
   "stamformasi": "8 K1 (NG), 1 M1, 1 P (10)",
   "ket": "D"
  },
  {
   "ka": "R55",
   "nama": "SEMBRANI",
   "relasi": "SBI-GMR",
   "jam": "16:15",
   "gmr": "15:44",
   "lanjut": "R58",
   "stamformasi": "2 K1 LUX 26, 8 K1 SS, 1 M1, 1 P (12)",
   "ket": "L"
  },
  {
   "ka": "R133",
   "nama": "PARAHYANGAN",
   "relasi": "BD-GMR",
   "jam": "14:08",
   "gmr": "13:43",
   "lanjut": "R50",
   "stamformasi": "1 K1 LUX 26, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R1",
   "nama": "ANGGREK",
   "relasi": "SBI-GMR",
   "jam": "16:40",
   "gmr": "16:12",
   "lanjut": "R4",
   "stamformasi": "1 T, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "L"
  },
  {
   "ka": "R13",
   "nama": "ARGO LAWU",
   "relasi": "SLO-GMR",
   "jam": "15:57",
   "gmr": "15:29",
   "lanjut": "R14",
   "stamformasi": "2 K1 LUX 26, 7 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R137",
   "nama": "PARAHYANGAN",
   "relasi": "BD-GMR",
   "jam": "15:40",
   "gmr": "15:19",
   "lanjut": "R42",
   "stamformasi": "8 K1 SS, 1 M1, 1 P (10)",
   "ket": "D"
  },
  {
   "ka": "R29",
   "nama": "TAKSAKA",
   "relasi": "YK-GMR",
   "jam": "15:23",
   "gmr": "15:02",
   "lanjut": "R34",
   "stamformasi": "2 K1 LUX 26, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (12)",
   "ket": "D"
  },
  {
   "ka": "R59",
   "nama": "MANAHAN",
   "relasi": "SLO-GMR",
   "jam": "18:28",
   "gmr": "18:09",
   "lanjut": "R62",
   "stamformasi": "1 K1 WIS, 8 K1 SS, 1 M1, 1 P (11)",
   "ket": "L"
  },
  {
   "ka": "R35",
   "nama": "ARGO ANJASMORO",
   "relasi": "SBI-GMR",
   "jam": "19:05",
   "gmr": "18:40",
   "lanjut": "R36",
   "stamformasi": "8 K1 SS, 1 M1, 1 P (10)",
   "ket": "L"
  },
  {
   "ka": "R79F",
   "nama": "GAJAYANA FAKULTATIF",
   "relasi": "ML-GMR",
   "jam": "09:35",
   "gmr": "09:08",
   "lanjut": "R80F",
   "stamformasi": "8 K1 (NG), 1 M1, 1 P (10)",
   "ket": "D"
  }
 ],
 "berangkat": [
  {
   "ka": "R54",
   "nama": "BRAWIJAYA",
   "relasi": "GMR-ML",
   "jam": "04:56",
   "gmr": "05:20",
   "dari": "R53",
   "stamformasi": "8 K1 NI, 1 M1, 1 P (10)",
   "ket": "L"
  },
  {
   "ka": "R130",
   "nama": "PAPANDAYAN",
   "relasi": "GMR-GRT",
   "jam": "05:07",
   "gmr": "05:35",
   "dari": "R127",
   "stamformasi": "1 K1 WIS, 3 K1 SS, 4 K3 SS, 1 M1, 1 P (10)",
   "ket": "D"
  },
  {
   "ka": "R26",
   "nama": "MURIA",
   "relasi": "GMR-SMT",
   "jam": "05:49",
   "gmr": "06:20",
   "dari": "R25",
   "stamformasi": "9 K1 NI, 1 M1, 1 P (11)",
   "ket": "L"
  },
  {
   "ka": "R132",
   "nama": "PARAHYANGAN",
   "relasi": "GMR-BD",
   "jam": "06:05",
   "gmr": "06:30",
   "dari": "R49",
   "stamformasi": "1 K1 LUX 26, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R64F",
   "nama": "PURWOJAYA",
   "relasi": "GMR-CP",
   "jam": "06:25",
   "gmr": "06:45",
   "dari": "R71F",
   "stamformasi": "8 K1 NI, 1 M1, 1 P (10)",
   "ket": "D"
  },
  {
   "ka": "R32",
   "nama": "TAKSAKA",
   "relasi": "GMR-YK",
   "jam": "06:40",
   "gmr": "07:00",
   "dari": "R33",
   "stamformasi": "2 K1 LUX 26, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (12)",
   "ket": "D"
  },
  {
   "ka": "R20",
   "nama": "MURIA",
   "relasi": "GMR-SMT",
   "jam": "06:53",
   "gmr": "07:20",
   "dari": "R19",
   "stamformasi": "9 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R138",
   "nama": "PARAHYANGAN",
   "relasi": "GMR-BD",
   "jam": "07:05",
   "gmr": "07:35",
   "dari": "R41",
   "stamformasi": "8 K1 SS, 1 M1, 1 P (10)",
   "ket": "D"
  },
  {
   "ka": "R16",
   "nama": "ARGO DWIPANGGA",
   "relasi": "GMR-SLO",
   "jam": "07:53",
   "gmr": "08:15",
   "dari": "R15",
   "stamformasi": "2 K1 LUX 26, 7 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R2",
   "nama": "ANGGREK",
   "relasi": "GMR-SBI",
   "jam": "07:24",
   "gmr": "08:00",
   "dari": "R3",
   "stamformasi": "1 T, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R56",
   "nama": "SEMBRANI",
   "relasi": "GMR-SBI",
   "jam": "08:21",
   "gmr": "08:45",
   "dari": "R57",
   "stamformasi": "2 K1 LUX 26, 8 K1 SS, 1 M1, 1 P (12)",
   "ket": "D"
  },
  {
   "ka": "R46",
   "nama": "PANDALUNGAN 2",
   "relasi": "GMR-JR",
   "jam": "08:41",
   "gmr": "09:10",
   "dari": "R45",
   "stamformasi": "8 K1 SS, 1 M1, 1 P (10)",
   "ket": "D"
  },
  {
   "ka": "R126",
   "nama": "BATAVIA",
   "relasi": "GMR-SLO",
   "jam": "09:12",
   "gmr": "09:40",
   "dari": "R125",
   "stamformasi": "4 K1 SS(NG), 4 K3 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (10)",
   "ket": "D"
  },
  {
   "ka": "R60",
   "nama": "MANAHAN",
   "relasi": "GMR-SLO",
   "jam": "10:13",
   "gmr": "10:35",
   "dari": "R61",
   "stamformasi": "1 K1 WIS, 8 K1 SS, 1 M1, 1 P (11)",
   "ket": "D"
  },
  {
   "ka": "R18",
   "nama": "MURIA",
   "relasi": "GMR-SMT",
   "jam": "16:07",
   "gmr": "16:35",
   "dari": "R17",
   "stamformasi": "9 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "L"
  },
  {
   "ka": "R52",
   "nama": "BRAWIJAYA",
   "relasi": "GMR-ML",
   "jam": "16:47",
   "gmr": "17:10",
   "dari": "R51",
   "stamformasi": "8 K1 NI, 1 M1, 1 P (10)",
   "ket": "L"
  },
  {
   "ka": "R76F",
   "nama": "BOROBUDUR",
   "relasi": "GMR-LPN",
   "jam": "16:33",
   "gmr": "17:00",
   "dari": "R75F",
   "stamformasi": "8 K1 (NG), 1 M1, 1 P (10)",
   "ket": "D"
  },
  {
   "ka": "R58",
   "nama": "SEMBRANI",
   "relasi": "GMR-SBI",
   "jam": "18:10",
   "gmr": "18:35",
   "dari": "R55",
   "stamformasi": "2 K1 LUX 26, 8 K1 SS, 1 M1, 1 P (12)",
   "ket": "L"
  },
  {
   "ka": "R50",
   "nama": "GAJAYANA",
   "relasi": "GMR-ML",
   "jam": "18:47",
   "gmr": "19:10",
   "dari": "R133",
   "stamformasi": "1 K1 LUX 26, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R4",
   "nama": "ANGGREK",
   "relasi": "GMR-SBI",
   "jam": "19:30",
   "gmr": "19:55",
   "dari": "R1",
   "stamformasi": "1 T, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "L"
  },
  {
   "ka": "R14",
   "nama": "ARGO LAWU",
   "relasi": "GMR-SLO",
   "jam": "20:08",
   "gmr": "20:30",
   "dari": "R13",
   "stamformasi": "2 K1 LUX 26, 7 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (11)",
   "ket": "D"
  },
  {
   "ka": "R42",
   "nama": "PANDALUNGAN",
   "relasi": "GMR-JR",
   "jam": "20:38",
   "gmr": "21:00",
   "dari": "R137",
   "stamformasi": "8 K1 SS, 1 M1, 1 P, 1 B/BP (11)",
   "ket": "D"
  },
  {
   "ka": "R34",
   "nama": "TAKSAKA",
   "relasi": "GMR-YK",
   "jam": "21:33",
   "gmr": "22:00",
   "dari": "R29",
   "stamformasi": "2 K1 LUX 26, 8 K1 SS(NG), 1 M1 SS(NG), 1 P SS(NG) (12)",
   "ket": "D"
  },
  {
   "ka": "R62",
   "nama": "MANAHAN",
   "relasi": "GMR-SLO",
   "jam": "22:11",
   "gmr": "22:35",
   "dari": "R59",
   "stamformasi": "1 K1 WIS, 8 K1 SS, 1 M1, 1 P (11)",
   "ket": "L"
  },
  {
   "ka": "R36",
   "nama": "ARGO ANJASMORO",
   "relasi": "GMR-SBI",
   "jam": "23:02",
   "gmr": "23:25",
   "dari": "R35",
   "stamformasi": "8 K1 SS, 1 M1, 1 P (10)",
   "ket": "L"
  },
  {
   "ka": "R80F",
   "nama": "GAJAYANA FAKULTATIF",
   "relasi": "GMR-ML",
   "jam": "23:35",
   "gmr": "00:05",
   "dari": "R79F",
   "stamformasi": "8 K1 (NG), 1 M1, 1 P (10)",
   "ket": "D"
  }
 ]
};
