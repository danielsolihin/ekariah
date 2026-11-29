import { createClient } from "@supabase/supabase-js";
import { normalisasiTelefonMalaysia } from "@/lib/whatsappPautan";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

export const TEMPLAT_WHATSAPP_CADANGAN = [
  {
    kod: "peringatan_kuliah",
    label: "Peringatan Kuliah",
    contoh:
      "Assalamualaikum {{1}}, peringatan mesra: {{2}} akan bermula sebentar lagi di {{3}}.",
  },
  {
    kod: "agihan_bantuan",
    label: "Agihan Bantuan / Sumbangan",
    contoh:
      "Assalamualaikum {{1}}, anda dijemput hadir bagi urusan {{2}} anjuran {{3}}.",
  },
  {
    kod: "hebahan_umum",
    label: "Hebahan Umum Masjid",
    contoh: "Assalamualaikum {{1}}, makluman daripada {{3}}: {{2}}",
  },
  {
    kod: "makluman_kecemasan",
    label: "Makluman Kecemasan / Khairat",
    contoh: "Makluman segera buat {{1}} daripada {{3}}: {{2}}",
  },
];

const KUNCI_TETAPAN_WA = "whatsapp_cloud_api";
const TEMPOH_CACHE_MS = 30000;

let cacheKonfig = {
  data: null,
  tamatPada: 0,
};

export function kosongkanCacheKonfigWhatsApp() {
  cacheKonfig = { data: null, tamatPada: 0 };
}

function topengToken(token) {
  const bersih = String(token || "").trim();
  if (!bersih) return "";
  if (bersih.length <= 10) return `${bersih.slice(0, 3)}••••`;
  return `${bersih.slice(0, 6)}••••••${bersih.slice(-4)}`;
}

async function dapatkanKlienTetapan() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunciServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (url && kunciServiceRole) {
    return createClient(url, kunciServiceRole, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return ciptaKlienPelayan();
}

async function bacaKonfigDariDB() {
  const sekarang = Date.now();
  if (cacheKonfig.data && sekarang < cacheKonfig.tamatPada) {
    return cacheKonfig.data;
  }

  try {
    const supabase = await dapatkanKlienTetapan();
    const { data, error } = await supabase
      .from("tetapan_sistem")
      .select("nilai, dikemaskini_pada")
      .eq("kunci", KUNCI_TETAPAN_WA)
      .maybeSingle();

    if (error || !data?.nilai) {
      return null;
    }

    const nilai = data.nilai || {};
    const konfigDB = {
      enabled: Boolean(nilai.enabled),
      phoneNumberId: String(nilai.phone_number_id || "").trim(),
      businessAccountId: String(nilai.business_account_id || "").trim(),
      accessToken: String(nilai.access_token || "").trim(),
      defaultTemplate: String(nilai.default_template || "hebahan_umum").trim(),
      defaultLanguage: String(nilai.default_language || "ms").trim() || "ms",
      modUjian: String(nilai.mod_ujian || "").trim().toLowerCase(),
      namaMasjid: String(nilai.nama_masjid || "").trim(),
      dikemaskiniPada: data.dikemaskini_pada || null,
      sumber: "pangkalan_data",
    };

    cacheKonfig = {
      data: konfigDB,
      tamatPada: sekarang + TEMPOH_CACHE_MS,
    };

    return konfigDB;
  } catch {
    return null;
  }
}

/**
 * Membaca konfigurasi WhatsApp Cloud API sepenuhnya daripada pangkalan data (tetapan_sistem).
 * @param {object|null} konfigOverride - Jika dihantar dari UI Tetapan, guna nilai borang semasa.
 */
export async function dapatkanKonfigWhatsApp(konfigOverride = null) {
  const db = await bacaKonfigDariDB();
  const adaRekodDB = Boolean(db);

  const aktif =
    konfigOverride?.enabled !== undefined
      ? Boolean(konfigOverride.enabled)
      : Boolean(db?.enabled);

  const phoneNumberId =
    (konfigOverride?.phone_number_id ?? "").trim() || (db?.phoneNumberId || "");

  const businessAccountId =
    (konfigOverride?.business_account_id ?? "").trim() ||
    (db?.businessAccountId || "");

  const accessToken =
    (konfigOverride?.access_token ?? "").trim() || (db?.accessToken || "");

  const modUjian =
    konfigOverride?.mod_ujian !== undefined
      ? String(konfigOverride.mod_ujian || "").trim().toLowerCase()
      : db?.modUjian || "";

  const defaultTemplate =
    (konfigOverride?.default_template ?? "").trim() ||
    (db?.defaultTemplate || "") ||
    "hebahan_umum";

  const defaultLanguage =
    (konfigOverride?.default_language ?? "").trim() ||
    (db?.defaultLanguage || "") ||
    "ms";

  const namaMasjid =
    (konfigOverride?.nama_masjid ?? "").trim() ||
    (db?.namaMasjid || "") ||
    "Masjid";

  return {
    aktif,
    phoneNumberId,
    businessAccountId,
    accessToken,
    modUjian,
    defaultTemplate,
    defaultLanguage,
    namaMasjid,
    sumber: konfigOverride
      ? "borang_ujian"
      : adaRekodDB
      ? "pangkalan_data"
      : "belum_dikonfigurasi",
    dikemaskiniPada: db?.dikemaskiniPada || null,
  };
}

/**
 * Mengembalikan maklumat selamat untuk dipaparkan di halaman Tetapan Admin (token bertopeng).
 */
export async function dapatkanRingkasanTetapanWhatsApp() {
  const konfig = await dapatkanKonfigWhatsApp();
  return {
    enabled: konfig.aktif,
    phone_number_id: konfig.phoneNumberId,
    business_account_id: konfig.businessAccountId,
    ada_token: Boolean(konfig.accessToken),
    token_bertopeng: topengToken(konfig.accessToken),
    default_template: konfig.defaultTemplate,
    default_language: konfig.defaultLanguage,
    mod_ujian: konfig.modUjian,
    nama_masjid: konfig.namaMasjid,
    sumber: konfig.sumber,
    dikemaskini_pada: konfig.dikemaskiniPada,
  };
}

export async function adakahWhatsAppAktif() {
  const konfig = await dapatkanKonfigWhatsApp();
  return Boolean(konfig.aktif && konfig.phoneNumberId && konfig.accessToken);
}

function binaTeksDaripadaTemplat(namaTemplat, parameter = []) {
  const [nama = "Ahli Kariah", mesej = "", masjid = "Masjid"] = parameter;
  const rekod = TEMPLAT_WHATSAPP_CADANGAN.find((t) => t.kod === namaTemplat);

  if (!rekod) {
    return `*${masjid}*\n\nAssalamualaikum ${nama},\n${mesej}`;
  }

  return rekod.contoh
    .replace("{{1}}", String(nama))
    .replace("{{2}}", String(mesej))
    .replace("{{3}}", String(masjid));
}

/**
 * Menghantar mesej melalui Meta WhatsApp Cloud API berdasarkan konfigurasi dalam pangkalan data.
 */
export async function hantarTemplatWhatsApp({
  telefon,
  namaTemplat,
  bahasa,
  parameter = [],
  konfigOverride = null,
}) {
  const konfig = await dapatkanKonfigWhatsApp(konfigOverride);

  if (!konfig.aktif) {
    return {
      berjaya: false,
      ralat:
        "WhatsApp Cloud API tidak diaktifkan. Sila aktifkan di halaman Tetapan Sistem.",
    };
  }

  if (!konfig.phoneNumberId || !konfig.accessToken) {
    return {
      berjaya: false,
      ralat:
        "Phone Number ID atau Access Token WhatsApp belum ditetapkan dalam Tetapan Sistem.",
    };
  }

  const nomborBersih = normalisasiTelefonMalaysia(telefon);
  if (!nomborBersih || nomborBersih.length < 10) {
    return {
      berjaya: false,
      ralat: "Nombor telefon penerima tidak sah.",
    };
  }

  const templatDigunakan = (
    namaTemplat ||
    konfig.defaultTemplate ||
    "hebahan_umum"
  ).trim();
  const bahasaDigunakan =
    (bahasa || konfig.defaultLanguage || "ms").trim() || "ms";
  const modUjian = konfig.modUjian;

  let muatan;

  if (modUjian === "hello_world") {
    muatan = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: nomborBersih,
      type: "template",
      template: {
        name: "hello_world",
        language: { code: "en_US" },
      },
    };
  } else if (modUjian === "teks") {
    muatan = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: nomborBersih,
      type: "text",
      text: {
        preview_url: false,
        body: binaTeksDaripadaTemplat(templatDigunakan, parameter),
      },
    };
  } else {
    const komponen =
      Array.isArray(parameter) && parameter.length > 0
        ? [
            {
              type: "body",
              parameters: parameter.map((nilai) => ({
                type: "text",
                text: String(nilai ?? "-").slice(0, 900),
              })),
            },
          ]
        : [];

    muatan = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: nomborBersih,
      type: "template",
      template: {
        name: templatDigunakan,
        language: { code: bahasaDigunakan },
        ...(komponen.length > 0 ? { components: komponen } : {}),
      },
    };
  }

  try {
    const respons = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(
        konfig.phoneNumberId
      )}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${konfig.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(muatan),
        signal: AbortSignal.timeout(10000),
      }
    );

    const data = await respons.json().catch(() => ({}));

    if (!respons.ok) {
      const kodMeta = data?.error?.code ? ` (#${data.error.code})` : "";
      const mesejMeta =
        data?.error?.message || `Ralat Meta API (HTTP ${respons.status})`;
      return {
        berjaya: false,
        ralat: `${kodMeta ? `${kodMeta.trim()} ` : ""}${mesejMeta}`,
      };
    }

    const idMesej = data?.messages?.[0]?.id || null;
    return {
      berjaya: true,
      idLuaran: idMesej,
    };
  } catch (ralat) {
    return {
      berjaya: false,
      ralat: ralat?.message || "Gagal menyambung ke Meta WhatsApp Cloud API.",
    };
  }
}