"use server";

import { revalidatePath } from "next/cache";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

const MINIT_SAH = [10, 15, 30, 60, 120];

export async function simpanLanggananKuliah(siriId, minitSebelum = 30) {
  try {
    const pengguna = await wajibPeranan([
      "pentadbir",
      "ajk_kebajikan",
      "wakil_zon",
      "ahli",
    ]);

    if (!siriId) {
      return { status: "ralat", mesej: "ID siri kuliah tidak sah." };
    }

    const minitBersih = MINIT_SAH.includes(Number(minitSebelum))
      ? Number(minitSebelum)
      : 30;

    const supabase = await ciptaKlienPelayan();

    const { error } = await supabase.from("langganan_kuliah").upsert(
      {
        profil_id: pengguna.id,
        siri_id: siriId,
        minit_sebelum: minitBersih,
      },
      { onConflict: "profil_id,siri_id" }
    );

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal menyimpan langganan kuliah: ${error.message}`,
      };
    }

    revalidatePath("/kuliah");
    return {
      status: "berjaya",
      mesej: `Peringatan diaktifkan (${minitBersih} minit sebelum kuliah).`,
      minit_sebelum: minitBersih,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function batalLanggananKuliah(siriId) {
  try {
    const pengguna = await wajibPeranan([
      "pentadbir",
      "ajk_kebajikan",
      "wakil_zon",
      "ahli",
    ]);

    if (!siriId) {
      return { status: "ralat", mesej: "ID siri kuliah tidak sah." };
    }

    const supabase = await ciptaKlienPelayan();

    const { error } = await supabase
      .from("langganan_kuliah")
      .delete()
      .eq("profil_id", pengguna.id)
      .eq("siri_id", siriId);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal membatalkan langganan: ${error.message}`,
      };
    }

    revalidatePath("/kuliah");
    return {
      status: "berjaya",
      mesej: "Langganan peringatan kuliah dibatalkan.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}