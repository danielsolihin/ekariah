import assert from "node:assert/strict";
import { kiraIndeks } from "../lib/kebajikan.js";

const TARIKH_UJIAN = new Date("2026-11-26T00:00:00Z");

const LIMA_KES_CONTOH = [
  {
    nama: "Kes 1: Ibu Tunggal Fakir + OKU + Sewa (Kritikal)",
    profil: {
      no_kp: "810202105012",
      status_perkahwinan: "ibu_tunggal",
      status_kediaman: "sewa",
      pendapatan_bulanan: 800,
      bantuan_diterima: [],
      penyakit_kronik: "",
      ketua_oku: false,
      ada_terlantar: false,
      ibu_tunggal: true,
      tinggal_sendiri: false,
      mualaf: false,
      bil_anak_yatim: 2,
      tanggungan: [
        { tarikh_lahir: "2008-05-10", pendidikan_pekerjaan: "Pelajar", oku: true, penyakit_kronik: "" },
        { tarikh_lahir: "2011-08-15", pendidikan_pekerjaan: "Sekolah Menengah", oku: false, penyakit_kronik: "Sawan" },
        { tarikh_lahir: "2016-01-20", pendidikan_pekerjaan: "Sekolah Rendah", oku: false, penyakit_kronik: "" },
      ],
    },
    jangkaan: {
      kategori: "B40",
      calon_asnaf: "Fakir",
      tahap: "Kritikal",
    },
  },
  {
    nama: "Kes 2: Keluarga Besar Miskin + 3 OKU (Uji Had Maksimum OKU +20)",
    profil: {
      no_kp: "780512105511",
      status_perkahwinan: "berkahwin",
      status_kediaman: "milik_sendiri",
      pendapatan_bulanan: 2400,
      bantuan_diterima: ["STR"],
      penyakit_kronik: "Kencing Manis",
      ketua_oku: true,
      ada_terlantar: true,
      ibu_tunggal: false,
      tinggal_sendiri: false,
      mualaf: false,
      bil_anak_yatim: 0,
      tanggungan: [
        { tarikh_lahir: "1982-03-01", pendidikan_pekerjaan: "Suri Rumah", oku: true, penyakit_kronik: "" },
        { tarikh_lahir: "2009-07-12", pendidikan_pekerjaan: "Sekolah Menengah", oku: true, penyakit_kronik: "" },
        { tarikh_lahir: "2012-09-14", pendidikan_pekerjaan: "Sekolah Menengah", oku: false, penyakit_kronik: "" },
        { tarikh_lahir: "2015-11-22", pendidikan_pekerjaan: "Sekolah Rendah", oku: false, penyakit_kronik: "" },
        { tarikh_lahir: "2020-02-05", pendidikan_pekerjaan: "Prasekolah", oku: false, penyakit_kronik: "" },
      ],
    },
    jangkaan: {
      kategori: "B40",
      calon_asnaf: "Miskin",
      tahap: "Kritikal",
    },
  },
  {
    nama: "Kes 3: Warga Emas Tinggal Sendirian (Sederhana)",
    profil: {
      no_kp: "580115105122",
      status_perkahwinan: "duda_balu",
      status_kediaman: "milik_sendiri",
      pendapatan_bulanan: 1100,
      bantuan_diterima: ["Bantuan Masjid"],
      penyakit_kronik: "Darah Tinggi",
      ketua_oku: false,
      ada_terlantar: false,
      ibu_tunggal: false,
      tinggal_sendiri: true,
      mualaf: false,
      bil_anak_yatim: 0,
      tanggungan: [],
    },
    jangkaan: {
      kategori: "B40",
      calon_asnaf: null,
      tahap: "Sederhana",
    },
  },
  {
    nama: "Kes 4: Muallaf M40 (Calon Asnaf Muallaf)",
    profil: {
      no_kp: "920410106123",
      status_perkahwinan: "berkahwin",
      status_kediaman: "sewa",
      pendapatan_bulanan: 8500,
      bantuan_diterima: [],
      penyakit_kronik: "",
      ketua_oku: false,
      ada_terlantar: false,
      ibu_tunggal: false,
      tinggal_sendiri: false,
      mualaf: true,
      bil_anak_yatim: 0,
      tanggungan: [
        { tarikh_lahir: "1994-06-18", pendidikan_pekerjaan: "Eksekutif", oku: false, penyakit_kronik: "" },
      ],
    },
    jangkaan: {
      kategori: "M40",
      calon_asnaf: "Muallaf",
      tahap: "Rendah",
    },
  },
  {
    nama: "Kes 5: Isi Rumah T20 Tiada Kerentanan (Rendah, Skor 0)",
    profil: {
      no_kp: "850909105321",
      status_perkahwinan: "berkahwin",
      status_kediaman: "milik_sendiri",
      pendapatan_bulanan: 18000,
      bantuan_diterima: [],
      penyakit_kronik: "",
      ketua_oku: false,
      ada_terlantar: false,
      ibu_tunggal: false,
      tinggal_sendiri: false,
      mualaf: false,
      bil_anak_yatim: 0,
      tanggungan: [
        { tarikh_lahir: "1987-12-12", pendidikan_pekerjaan: "Peguam", oku: false, penyakit_kronik: "" },
        { tarikh_lahir: "2017-04-04", pendidikan_pekerjaan: "Sekolah Rendah", oku: false, penyakit_kronik: "" },
      ],
    },
    jangkaan: {
      kategori: "T20",
      calon_asnaf: null,
      tahap: "Rendah",
    },
  },
];

console.log("=== UJIAN INDEKS KEPERLUAN KEBAJIKAN SELANGOR (5 KES CONTOH) ===\n");

for (const kes of LIMA_KES_CONTOH) {
  const hasil = kiraIndeks(kes.profil, undefined, TARIKH_UJIAN);
  console.log(kes.nama);
  console.log(
    `  HK: RM${hasil.haddul_kifayah} | Nisbah: ${hasil.peratus_kifayah}% | Kategori: ${hasil.kategori} | Skor: ${hasil.skor} (${hasil.tahap}) | Asnaf: ${hasil.calon_asnaf || "-"}`
  );
  console.log(`  Sebab: ${hasil.sebab.join(" ; ") || "Tiada"}\n`);

  assert.equal(hasil.kategori, kes.jangkaan.kategori);
  assert.equal(hasil.calon_asnaf, kes.jangkaan.calon_asnaf);
  assert.equal(hasil.tahap, kes.jangkaan.tahap);
}

console.log("✅ Semua 5 kes contoh lulus pengesahan.");