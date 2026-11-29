"use server";

import { revalidatePath } from "next/cache";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import {
  dapatkanKonfigWhatsApp,
  hantarTemplatWhatsApp,
  kosongkanCacheKonfigWhatsApp,
} from "@/lib/saluran/whatsapp";

const KUNCI_TETAPAN_WA = "whatsapp_cloud_api";

export async function simpanTetapanWhatsApp(dataMentah) {
  try {
    const pentadbir = await wajibPeranan(["pentadbir"]);

    const enabled = Boolean(dataMentah?.enabled);
    const phoneNumberId = String(dataMentah?.phone_number_id || "").trim();
    const businessAccountId = String(
      dataMentah?.business_account_id || ""
    ).trim();
    const accessTokenInput = String(dataMentah?.access_token || "").trim();
    const defaultTemplate =
      String(dataMentah?.default_template || "hebahan_umum").trim() ||
      "hebahan_umum";
    const defaultLanguage =
      String(dataMentah?.default_language || "ms").trim() || "ms";
    const modUjian = String(dataMentah?.mod_ujian || "")
      .trim()
      .toLowerCase();
    const namaMasjid = String(dataMentah?.nama_masjid || "").trim();

    if (!["", "hello_world", "teks"].includes(modUjian)) {
      return { status: "ralat", mesej: "Mod ujian tidak sah." };
    }

    const supabase = await ciptaKlienPelayan();

    // Kekalkan token sedia ada jika ruangan token dibiarkan kosong semasa kemaskini
    const { data: sediaAda } = await supabase
      .from("tetapan_sistem")
      .select("nilai")
      .eq("kunci", KUNCI_TETAPAN_WA)
      .maybeSingle();

    const tokenAkhir =
      accessTokenInput || String(sediaAda?.nilai?.access_token || "").trim();

    if (enabled && (!phoneNumberId || !tokenAkhir)) {
      return {
        status: "ralat",
        mesej:
          "Sila masukkan Phone Number ID dan Access Token sebelum mengaktifkan WhatsApp.",
      };
    }

    const muatan = {
      enabled,
      phone_number_id: phoneNumberId,
      business_account_id: businessAccountId,
      access_token: tokenAkhir,
      default_template: defaultTemplate,
      default_language: defaultLanguage,
      mod_ujian: modUjian,
      nama_masjid: namaMasjid,
    };

    const { error } = await supabase.from("tetapan_sistem").upsert(
      {
        kunci: KUNCI_TETAPAN_WA,
        nilai: muatan,
        dikemaskini_oleh: pentadbir.id,
        dikemaskini_pada: new Date().toISOString(),
      },
      { onConflict: "kunci" }
    );

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal menyimpan tetapan WhatsApp: ${error.message}`,
      };
    }

    kosongkanCacheKonfigWhatsApp();
    revalidatePath("/urus/tetapan");

    return {
      status: "berjaya",
      mesej: "Parameter WhatsApp berjaya disimpan ke pangkalan data.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function ujiHantarWhatsApp({
  telefon,
  namaTemplat,
  bahasa,
  konfigSemasa,
}) {
  try {
    await wajibPeranan(["pentadbir"]);

    const telefonBersih = String(telefon || "").trim();
    if (!telefonBersih) {
      return {
        status: "ralat",
        mesej: "Sila masukkan nombor telefon ujian (contoh: 0123456789).",
      };
    }

    const konfigGabungan = await dapatkanKonfigWhatsApp({
      ...konfigSemasa,
      enabled: true,
      access_token: String(konfigSemasa?.access_token || "").trim(),
    });

    const keputusan = await hantarTemplatWhatsApp({
      telefon: telefonBersih,
      namaTemplat: namaTemplat || konfigGabungan.defaultTemplate,
      bahasa: bahasa || konfigGabungan.defaultLanguage,
      parameter: [
        "Pentadbir eKariah",
        "Mesej ujian sambungan WhatsApp Cloud API.",
        konfigGabungan.namaMasjid || "Masjid",
      ],
      konfigOverride: {
        enabled: true,
        phone_number_id: konfigGabungan.phoneNumberId,
        business_account_id: konfigGabungan.businessAccountId,
        access_token: konfigGabungan.accessToken,
        default_template: konfigGabungan.defaultTemplate,
        default_language: konfigGabungan.defaultLanguage,
        mod_ujian: konfigGabungan.modUjian,
        nama_masjid: konfigGabungan.namaMasjid,
      },
    });

    if (!keputusan.berjaya) {
      return {
        status: "ralat",
        mesej: `Ujian gagal: ${keputusan.ralat}`,
      };
    }

    return {
      status: "berjaya",
      mesej: `Mesej ujian berjaya dihantar ke ${telefonBersih}${
        keputusan.idLuaran ? ` (ID: ${keputusan.idLuaran})` : ""
      }.`,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat berlaku semasa menguji WhatsApp.",
    };
  }
}