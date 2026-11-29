"use server";

import { revalidatePath } from "next/cache";
import { dapatkanPengguna, wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import { skemaIsiRumah } from "@/lib/validasi/isiRumah";

export async function simpanIsiRumah(dataMentah) {
  try {
    const pengguna = await dapatkanPengguna();
    if (!pengguna?.id) {
      return {
        status: "ralat",
        mesej: "Sesi tamat. Sila log masuk semula.",
      };
    }

    const disahkan = skemaIsiRumah.safeParse(dataMentah);
    if (!disahkan.success) {
      const ralatPertama =
        disahkan.error.issues[0]?.message || "Maklumat borang tidak sah.";
      return {
        status: "ralat",
        mesej: ralatPertama,
      };
    }

    const mod = disahkan.data.mod;

    if (
      mod === "staf" &&
      !["pentadbir", "ajk_kebajikan", "wakil_zon"].includes(pengguna.peranan)
    ) {
      return {
        status: "ralat",
        mesej: "Anda tidak mempunyai kebenaran untuk mendaftar dalam mod staf.",
      };
    }

    const persetujuanWhatsapp =
      dataMentah?.persetujuan_whatsapp !== undefined
        ? Boolean(dataMentah.persetujuan_whatsapp)
        : true;

    const muatan = {
      ...disahkan.data,
      pemilik_id: mod === "ahli" ? pengguna.id : null,
    };

    const supabase = await ciptaKlienPelayan();
    const { data: isiRumahId, error } = await supabase.rpc("simpan_isi_rumah", {
      p_data: muatan,
    });

    if (error) {
      if (
        error.code === "23505" ||
        error.message?.toLowerCase().includes("duplicate") ||
        error.message?.toLowerCase().includes("no_kp")
      ) {
        return {
          status: "ralat",
          mesej: "No. KP ini sudah didaftarkan. Hubungi pejabat masjid.",
        };
      }

      return {
        status: "ralat",
        mesej: `Gagal menyimpan rekod: ${error.message}`,
      };
    }

    // Simpan status persetujuan (opt-in) WhatsApp selepas rekod isi rumah disimpan
    if (isiRumahId) {
      await supabase
        .from("isi_rumah")
        .update({ persetujuan_whatsapp: persetujuanWhatsapp })
        .eq("id", isiRumahId);
    }

    revalidatePath("/profil-keluarga");
    revalidatePath("/isi-rumah");
    if (isiRumahId) {
      revalidatePath(`/isi-rumah/${isiRumahId}`);
    }

    return {
      status: "berjaya",
      id: isiRumahId,
      mesej: "Rekod isi rumah berjaya disimpan.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function kemaskiniStatusRekod(isiRumahId, statusBaharu) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

    if (!["disahkan", "tidak_aktif", "menunggu"].includes(statusBaharu)) {
      return {
        status: "ralat",
        mesej: "Status rekod tidak sah.",
      };
    }

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase
      .from("isi_rumah")
      .update({ status_rekod: statusBaharu })
      .eq("id", isiRumahId);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal mengemas kini status: ${error.message}`,
      };
    }

    revalidatePath("/isi-rumah");
    revalidatePath(`/isi-rumah/${isiRumahId}`);
    revalidatePath("/profil-keluarga");

    return {
      status: "berjaya",
      mesej:
        statusBaharu === "disahkan"
          ? "Rekod telah disahkan."
          : "Rekod telah ditandakan tidak aktif.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function padamBanyakIsiRumah(senaraiId) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

    if (!Array.isArray(senaraiId) || senaraiId.length === 0) {
      return {
        status: "ralat",
        mesej: "Sila pilih sekurang-kurangnya satu rekod untuk dipadam.",
      };
    }

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase
      .from("isi_rumah")
      .delete()
      .in("id", senaraiId);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal memadam rekod: ${error.message}`,
      };
    }

    revalidatePath("/isi-rumah");
    revalidatePath("/profil-keluarga");

    return {
      status: "berjaya",
      mesej: `${senaraiId.length} rekod berjaya dipadam.`,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}