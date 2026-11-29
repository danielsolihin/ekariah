import { z } from "zod";
import { umurDariKP } from "@/lib/kebajikan";

const REGEX_NO_KP = /^\d{12}$/;
const REGEX_TELEFON_MY = /^01\d{8,9}$/;

export function normalDigit(nilai) {
  if (typeof nilai !== "string") return "";
  return nilai.replace(/[\s-]+/g, "").trim();
}

function tarikhTidakMasaDepan(nilaiTarikh) {
  if (!nilaiTarikh) return false;
  const tarikh = new Date(nilaiTarikh);
  if (Number.isNaN(tarikh.getTime())) return false;

  const hariIni = new Date();
  hariIni.setHours(23, 59, 59, 999);
  return tarikh <= hariIni;
}

export const skemaTanggungan = z.object({
  nama: z
    .string({ required_error: "Nama tanggungan wajib diisi." })
    .trim()
    .min(2, { message: "Nama tanggungan mesti sekurang-kurangnya 2 aksara." })
    .max(120, { message: "Nama tanggungan terlalu panjang." }),
  hubungan: z
    .string({ required_error: "Hubungan wajib dipilih." })
    .trim()
    .min(1, { message: "Hubungan wajib dipilih." }),
  tarikh_lahir: z
    .string({ required_error: "Tarikh lahir wajib diisi." })
    .refine(tarikhTidakMasaDepan, {
      message: "Tarikh lahir tidak boleh pada masa hadapan.",
    }),
  pendidikan_pekerjaan: z
    .string()
    .trim()
    .max(120, { message: "Maklumat pendidikan/pekerjaan terlalu panjang." })
    .optional()
    .default(""),
  oku: z.boolean().default(false),
  penyakit_kronik: z
    .string()
    .trim()
    .max(200, { message: "Catatan penyakit kronik terlalu panjang." })
    .optional()
    .default(""),
});

export const skemaLangkah1 = z.object({
  nama_ketua: z
    .string({ required_error: "Nama ketua keluarga wajib diisi." })
    .trim()
    .min(2, { message: "Nama ketua keluarga mesti sekurang-kurangnya 2 aksara." })
    .max(120, { message: "Nama ketua keluarga terlalu panjang." }),
  no_kp: z
    .string({ required_error: "No. KP wajib diisi." })
    .transform(normalDigit)
    .refine((nilai) => REGEX_NO_KP.test(nilai), {
      message: "No. KP mesti mengandungi 12 digit nombor.",
    })
    .refine(
      (nilai) => {
        const umur = umurDariKP(nilai);
        return umur !== null && umur >= 15 && umur <= 110;
      },
      {
        message:
          "Tarikh lahir pada No. KP tidak sah atau umur mesti antara 15 hingga 110 tahun.",
      }
    ),
  jantina: z.enum(["lelaki", "perempuan"], {
    message: "Sila pilih jantina.",
  }),
  telefon: z
    .string({ required_error: "Nombor telefon wajib diisi." })
    .transform(normalDigit)
    .refine((nilai) => REGEX_TELEFON_MY.test(nilai), {
      message: "No. telefon Malaysia mesti bermula dengan 01 (10 atau 11 digit).",
    }),
  status_perkahwinan: z.enum(
    ["berkahwin", "bujang", "ibu_tunggal", "bapa_tunggal", "duda_balu"],
    { message: "Sila pilih status perkahwinan." }
  ),
  alamat: z
    .string({ required_error: "Alamat kediaman wajib diisi." })
    .trim()
    .min(5, { message: "Sila masukkan alamat lengkap." })
    .max(300, { message: "Alamat terlalu panjang." }),
  zon_id: z.string().uuid({ message: "Sila pilih zon kariah yang sah." }),
  pekerjaan: z
    .string()
    .trim()
    .max(120, { message: "Maklumat pekerjaan terlalu panjang." })
    .optional()
    .default(""),
});

export const skemaLangkah2 = z.object({
  pendapatan_bulanan: z.coerce
    .number({ invalid_type_error: "Pendapatan mesti dalam angka." })
    .min(0, { message: "Pendapatan tidak boleh kurang daripada 0." }),
  status_kediaman: z.enum(
    ["milik_sendiri", "sewa", "menumpang", "kuarters", "lain_lain"],
    { message: "Sila pilih status kediaman." }
  ),
  bantuan_diterima: z.array(z.string()).default([]),
});

export const skemaLangkah3 = z.object({
  tanggungan: z
    .array(skemaTanggungan)
    .max(20, { message: "Bilangan tanggungan maksimum ialah 20 orang." })
    .default([]),
});

export const skemaLangkah4 = z.object({
  penyakit_kronik: z
    .string()
    .trim()
    .max(300, { message: "Catatan penyakit kronik terlalu panjang." })
    .optional()
    .default(""),
  ketua_oku: z.boolean().default(false),
  ada_terlantar: z.boolean().default(false),
  ibu_tunggal: z.boolean().default(false),
  tinggal_sendiri: z.boolean().default(false),
  mualaf: z.boolean().default(false),
  bil_anak_yatim: z.coerce
    .number({ invalid_type_error: "Bilangan anak yatim mesti dalam angka." })
    .int({ message: "Bilangan anak yatim mesti nombor bulat." })
    .min(0, { message: "Bilangan anak yatim tidak boleh negatif." })
    .max(20, { message: "Bilangan anak yatim tidak munasabah." })
    .default(0),
  catatan: z
    .string()
    .trim()
    .max(500, { message: "Catatan maksimum 500 aksara." })
    .optional()
    .default(""),
});

export const skemaLangkah5 = z.object({
  persetujuanPdpa: z.literal(true, {
    errorMap: () => ({
      message: "Anda mesti bersetuju dengan notis PDPA sebelum menghantar pendaftaran.",
    }),
  }),
});

export const skemaIsiRumah = skemaLangkah1
  .merge(skemaLangkah2)
  .merge(skemaLangkah3)
  .merge(skemaLangkah4)
  .merge(skemaLangkah5)
  .extend({
    id: z.string().uuid().optional(),
    mod: z.enum(["ahli", "staf"]).default("ahli"),
  });