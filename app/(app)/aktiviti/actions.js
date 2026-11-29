"use server";

import { revalidatePath } from "next/cache";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

export async function sertaiAktiviti(aktivitiId) {
  try {
    const pengguna = await wajibPeranan([
      "pentadbir",
      "ajk_kebajikan",
      "wakil_zon",
      "ahli",
    ]);

    if (!aktivitiId) {
      return { status: "ralat", mesej: "ID aktiviti tidak sah." };
    }

    const supabase = await ciptaKlienPelayan();

    const { error } = await supabase.from("penyertaan").insert({
      aktiviti_id: aktivitiId,
      profil_id: pengguna.id,
    });

    if (error) {
      if (error.code === "23505") {
        return { status: "berjaya", mesej: "Anda sudah berdaftar dalam aktiviti ini." };
      }
      return {
        status: "ralat",
        mesej: error.message.includes("penuh")
          ? error.message
          : `Gagal mendaftar penyertaan: ${error.message}`,
      };
    }

    revalidatePath("/aktiviti");
    revalidatePath("/urus/aktiviti");

    return {
      status: "berjaya",
      mesej: "Pendaftaran penyertaan aktiviti berjaya!",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function batalPenyertaanAktiviti(aktivitiId) {
  try {
    const pengguna = await wajibPeranan([
      "pentadbir",
      "ajk_kebajikan",
      "wakil_zon",
      "ahli",
    ]);

    if (!aktivitiId) {
      return { status: "ralat", mesej: "ID aktiviti tidak sah." };
    }

    const supabase = await ciptaKlienPelayan();

    const { error } = await supabase
      .from("penyertaan")
      .delete()
      .eq("aktiviti_id", aktivitiId)
      .eq("profil_id", pengguna.id);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal membatalkan penyertaan: ${error.message}`,
      };
    }

    revalidatePath("/aktiviti");
    revalidatePath("/urus/aktiviti");

    return {
      status: "berjaya",
      mesej: "Penyertaan anda telah dibatalkan.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}