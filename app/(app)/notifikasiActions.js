"use server";

import { revalidatePath } from "next/cache";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

export async function simpanLanggananPush(dataLangganan) {
  try {
    const pengguna = await wajibPeranan([
      "pentadbir",
      "ajk_kebajikan",
      "wakil_zon",
      "ahli",
    ]);

    const endpoint = (dataLangganan?.endpoint || "").trim();
    const p256dh = (dataLangganan?.keys?.p256dh || "").trim();
    const auth = (dataLangganan?.keys?.auth || "").trim();
    const peranti = (dataLangganan?.peranti || "").trim().slice(0, 200) || null;

    if (!endpoint || !p256dh || !auth) {
      return { status: "ralat", mesej: "Maklumat langganan peranti tidak lengkap." };
    }

    const supabase = await ciptaKlienPelayan();

    const { error } = await supabase.from("langganan_push").upsert(
      {
        profil_id: pengguna.id,
        endpoint,
        p256dh,
        auth,
        peranti,
        pada: new Date().toISOString(),
      },
      { onConflict: "endpoint" }
    );

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal menyimpan langganan notifikasi: ${error.message}`,
      };
    }

    // Pastikan rekod pilihan_notifikasi wujud dengan push = true
    await supabase.from("pilihan_notifikasi").upsert(
      {
        profil_id: pengguna.id,
        push: true,
        dikemaskini_pada: new Date().toISOString(),
      },
      { onConflict: "profil_id" }
    );

    revalidatePath("/akaun");
    revalidatePath("/kuliah");

    return {
      status: "berjaya",
      mesej: "Notifikasi telefon berjaya diaktifkan untuk peranti ini.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function padamLanggananPush(endpoint) {
  try {
    const pengguna = await wajibPeranan([
      "pentadbir",
      "ajk_kebajikan",
      "wakil_zon",
      "ahli",
    ]);

    if (!endpoint) {
      return { status: "ralat", mesej: "Endpoint langganan tidak sah." };
    }

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase
      .from("langganan_push")
      .delete()
      .eq("profil_id", pengguna.id)
      .eq("endpoint", endpoint);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal menyahaktifkan notifikasi: ${error.message}`,
      };
    }

    revalidatePath("/akaun");
    revalidatePath("/kuliah");

    return {
      status: "berjaya",
      mesej: "Notifikasi untuk peranti ini telah dinyahaktifkan.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat berlaku.",
    };
  }
}

export async function simpanPilihanNotifikasi(dataMentah) {
  try {
    const pengguna = await wajibPeranan([
      "pentadbir",
      "ajk_kebajikan",
      "wakil_zon",
      "ahli",
    ]);

    const push = Boolean(dataMentah?.push);
    const whatsapp = Boolean(dataMentah?.whatsapp);
    const waktuMula = (dataMentah?.waktu_senyap_mula || "22:30").trim();
    const waktuTamat = (dataMentah?.waktu_senyap_tamat || "05:30").trim();

    const supabase = await ciptaKlienPelayan();

    const { error } = await supabase.from("pilihan_notifikasi").upsert(
      {
        profil_id: pengguna.id,
        push,
        whatsapp,
        waktu_senyap_mula: waktuMula,
        waktu_senyap_tamat: waktuTamat,
        dikemaskini_pada: new Date().toISOString(),
      },
      { onConflict: "profil_id" }
    );

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal menyimpan tetapan notifikasi: ${error.message}`,
      };
    }

    revalidatePath("/akaun");
    return {
      status: "berjaya",
      mesej: "Tetapan saluran notifikasi & waktu senyap berjaya disimpan.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat berlaku.",
    };
  }
}