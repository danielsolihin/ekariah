export const SENARAI_KATEGORI_HEBAHAN = [
  "Penting",
  "Bantuan",
  "Aktiviti",
  "Khairat",
  "Kesihatan",
  "Kuliah",
];

export const SENARAI_JENIS_KULIAH = [
  "Kuliah Maghrib",
  "Kuliah Subuh",
  "Kuliah Dhuha",
  "Muslimat",
  "Kelas",
  "Malam Jumaat",
];

export const NAMA_HARI_MINGGU = [
  "Ahad",
  "Isnin",
  "Selasa",
  "Rabu",
  "Khamis",
  "Jumaat",
  "Sabtu",
];

export const SENARAI_ZON_SELANGOR = [
  {
    kod: "SGR01",
    label:
      "SGR01 — Gombak, Petaling, Sepang, Hulu Langat, Hulu Selangor, Shah Alam",
  },
  {
    kod: "SGR02",
    label: "SGR02 — Kuala Selangor, Sabak Bernam",
  },
  {
    kod: "SGR03",
    label: "SGR03 — Klang, Kuala Langat",
  },
  {
    kod: "WLY01",
    label: "WLY01 — Kuala Lumpur, Putrajaya",
  },
];

export const SASARAN_ASAS = [
  { kunci: "semua", label: "Semua Ahli Kariah" },
  { kunci: "calon_asnaf", label: "Calon Asnaf (Fakir / Miskin / Muallaf)" },
  { kunci: "b40", label: "Keluarga B40" },
  { kunci: "ibu_tunggal", label: "Ibu Tunggal" },
  { kunci: "warga_emas", label: "Warga Emas" },
  { kunci: "oku", label: "Keluarga Ada OKU" },
  { kunci: "penyakit_kronik", label: "Penyakit Kronik" },
  { kunci: "anak_yatim", label: "Keluarga Anak Yatim" },
  { kunci: "kritikal_tinggi", label: "Keutamaan Kritikal & Tinggi" },
];

export function labelSasaranHebahan(kodSasaran, petaZon = {}) {
  if (!kodSasaran || kodSasaran === "semua") return "Semua Ahli Kariah";
  if (kodSasaran === "asnaf") return "Calon Asnaf";
  if (kodSasaran.startsWith("zon:")) {
    const idZon = kodSasaran.slice(4);
    return petaZon[idZon] ? `Zon: ${petaZon[idZon]}` : "Zon Tertentu";
  }
  const jumpa = SASARAN_ASAS.find((s) => s.kunci === kodSasaran);
  return jumpa ? jumpa.label : kodSasaran;
}

export function formatMasaKuliah(masa24) {
  if (!masa24 || typeof masa24 !== "string") return "-";
  const [jStr, mStr] = masa24.split(":");
  const jam = Number(jStr);
  if (Number.isNaN(jam)) return masa24;
  const tempoh = jam >= 12 ? "PTG/MLM" : "PG";
  const jam12 = jam % 12 || 12;
  return `${jam12}:${mStr || "00"} ${tempoh}`;
}