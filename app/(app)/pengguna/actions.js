"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

const skemaKemaskiniPengguna = z.object({
  profilId: z.string().uuid({ message: "ID pengguna tidak sah." }),
  peranan: z.enum(["pentadbir", "ajk_kebajikan", "wakil_zon", "ahli"], {
    message: "Peranan tidak sah.",
  }),
  zonId: z
    .string()
    .uuid({ message: "Zon tidak sah." })
    .nullable()
    .or(z.literal(""))
    .transform((nilai) => (!nilai ? null : nilai)),
});

const skemaPadamPukal = z
  .array(z.string().uuid({ message: "ID pengguna tidak sah." }))
  .min(1, { message: "Sila pilih sekurang-kurangnya seorang pengguna." });

export async function kemaskiniPerananDanZon(keadaanSebelum, formData) {
  try {
    await wajibPeranan(["pentadbir"]);

    const mentah = {
      profilId: formData.get("profilId"),
      peranan: formData.get("peranan"),
      zonId: formData.get("zonId"),
    };

    const disahkan = skemaKemaskiniPengguna.safeParse(mentah);
    if (!disahkan.success) {
      const mesejPertama =
        disahkan.error.issues[0]?.message || "Data input tidak sah.";
      return {
        status: "ralat",
        mesej: mesejPertama,
      };
    }

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase
      .from("profiles")
      .update({
        peranan: disahkan.data.peranan,
        zon_id: disahkan.data.zonId,
      })
      .eq("id", disahkan.data.profilId);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal mengemas kini pengguna: ${error.message}`,
      };
    }

    revalidatePath("/pengguna");
    revalidatePath("/akaun");

    return {
      status: "berjaya",
      mesej: "Peranan dan zon disimpan.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function padamBanyakPengguna(senaraiId) {
  try {
    const pentadbirSemasa = await wajibPeranan(["pentadbir"]);

    const disahkan = skemaPadamPukal.safeParse(senaraiId);
    if (!disahkan.success) {
      return {
        status: "ralat",
        mesej:
          disahkan.error.issues[0]?.message || "Senarai pilihan tidak sah.",
      };
    }

    // Halang pentadbir daripada memadam akaun sendiri
    const idSelamat = disahkan.data.filter((id) => id !== pentadbirSemasa.id);
    if (idSelamat.length === 0) {
      return {
        status: "ralat",
        mesej: "Anda tidak dibenarkan memadam akaun anda sendiri.",
      };
    }

    const supabase = await ciptaKlienPelayan();

    // Jika SUPABASE_SERVICE_ROLE_KEY wujud, padam terus akaun Auth sekali
    const urlSupabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const kunciServis = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (urlSupabase && kunciServis) {
      const supabaseAdmin = createClient(urlSupabase, kunciServis, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      await supabaseAdmin.from("profiles").delete().in("id", idSelamat);

      for (const uid of idSelamat) {
        await supabaseAdmin.auth.admin.deleteUser(uid);
      }
    } else {
      const { error } = await supabase
        .from("profiles")
        .delete()
        .in("id", idSelamat);

      if (error) {
        return {
          status: "ralat",
          mesej: `Gagal memadam rekod pengguna: ${error.message}`,
        };
      }
    }

    revalidatePath("/pengguna");

    return {
      status: "berjaya",
      mesej: `${idSelamat.length} rekod pengguna telah berjaya dipadamkan.`,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka semasa memadam pengguna.",
    };
  }
}