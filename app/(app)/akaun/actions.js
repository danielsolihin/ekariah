"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dapatkanPengguna } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

const skemaKemaskiniAkaun = z.object({
  nama: z
    .string({ required_error: "Nama penuh wajib diisi." })
    .trim()
    .min(2, { message: "Nama penuh mesti sekurang-kurangnya 2 aksara." })
    .max(120, { message: "Nama penuh terlalu panjang." }),
  telefon: z
    .string()
    .trim()
    .max(25, { message: "Nombor telefon tidak sah." })
    .refine(
      (nilai) => nilai === "" || /^[0-9+\-\s()]{7,25}$/.test(nilai),
      { message: "Format nombor telefon tidak sah." }
    )
    .transform((nilai) => (nilai === "" ? null : nilai)),
});

export async function kemaskiniProfilSendiri(keadaanSebelum, formData) {
  try {
    const pengguna = await dapatkanPengguna();
    if (!pengguna?.id) {
      return {
        status: "ralat",
        mesej: "Sesi tamat. Sila log masuk semula.",
      };
    }

    const disahkan = skemaKemaskiniAkaun.safeParse({
      nama: formData.get("nama"),
      telefon: formData.get("telefon") ?? "",
    });

    if (!disahkan.success) {
      return {
        status: "ralat",
        mesej: disahkan.error.issues[0]?.message || "Maklumat tidak sah.",
      };
    }

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase
      .from("profiles")
      .update({
        nama: disahkan.data.nama,
        telefon: disahkan.data.telefon,
      })
      .eq("id", pengguna.id);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal mengemas kini akaun: ${error.message}`,
      };
    }

    revalidatePath("/akaun");
    revalidatePath("/pengguna");

    return {
      status: "berjaya",
      mesej: "Maklumat akaun anda berjaya dikemas kini.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}