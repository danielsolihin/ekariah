"use server";

import { revalidatePath } from "next/cache";
import { wajibPeranan } from "@/lib/auth";
import { SENARAI_KATEGORI_HEBAHAN } from "@/lib/hebahan";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

export async function simpanHebahan(dataMentah) {
  try {
    const pengguna = await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

    const id = (dataMentah?.id || "").trim();
    const tajuk = (dataMentah?.tajuk || "").trim();
    const kandungan = (dataMentah?.kandungan || "").trim();
    const kategori = (dataMentah?.kategori || "Penting").trim();
    const sasaran = (dataMentah?.sasaran || "semua").trim();
    const awam = Boolean(dataMentah?.awam);
    const disematkan = Boolean(dataMentah?.disematkan);
    const gambarUrl = (dataMentah?.gambar_url || "").trim() || null;
    const terbitPada = dataMentah?.terbit_pada
      ? new Date(dataMentah.terbit_pada).toISOString()
      : new Date().toISOString();
    const tamatPada = dataMentah?.tamat_pada
      ? new Date(dataMentah.tamat_pada).toISOString()
      : null;

    if (!tajuk || tajuk.length < 3) {
      return {
        status: "ralat",
        mesej: "Tajuk hebahan mesti sekurang-kurangnya 3 aksara.",
      };
    }
    if (!kandungan || kandungan.length < 5) {
      return {
        status: "ralat",
        mesej: "Sila masukkan isi kandungan hebahan.",
      };
    }
    if (!SENARAI_KATEGORI_HEBAHAN.includes(kategori)) {
      return { status: "ralat", mesej: "Kategori hebahan tidak sah." };
    }
    if (tamatPada && new Date(tamatPada) <= new Date(terbitPada)) {
      return {
        status: "ralat",
        mesej: "Tarikh tamat mestilah selepas tarikh terbit.",
      };
    }

    const supabase = await ciptaKlienPelayan();

    const muatan = {
      tajuk,
      kandungan,
      kategori,
      sasaran,
      awam,
      disematkan,
      gambar_url: gambarUrl,
      terbit_pada: terbitPada,
      tamat_pada: tamatPada,
    };

    if (id) {
      const { error } = await supabase
        .from("hebahan")
        .update(muatan)
        .eq("id", id);

      if (error) {
        return {
          status: "ralat",
          mesej: `Gagal mengemas kini hebahan: ${error.message}`,
        };
      }
    } else {
      const { error } = await supabase.from("hebahan").insert({
        ...muatan,
        dicipta_oleh: pengguna.id,
      });

      if (error) {
        return {
          status: "ralat",
          mesej: `Gagal mencipta hebahan: ${error.message}`,
        };
      }
    }

    revalidatePath("/urus/hebahan");
    revalidatePath("/hebahan");
    revalidatePath("/papan");
    revalidatePath("/");

    return {
      status: "berjaya",
      mesej: id
        ? "Hebahan berjaya dikemas kini."
        : "Hebahan baharu berjaya diterbitkan.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function padamHebahan(id) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    if (!id) return { status: "ralat", mesej: "ID hebahan tidak sah." };

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase.from("hebahan").delete().eq("id", id);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal memadam hebahan: ${error.message}`,
      };
    }

    revalidatePath("/urus/hebahan");
    revalidatePath("/hebahan");
    revalidatePath("/papan");
    revalidatePath("/");

    return { status: "berjaya", mesej: "Hebahan telah dipadam." };
  } catch (ralat) {
    return { status: "ralat", mesej: ralat?.message || "Ralat berlaku." };
  }
}

export async function padamBanyakHebahan(senaraiId) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

    const idBersih = Array.isArray(senaraiId)
      ? senaraiId.map((x) => String(x).trim()).filter(Boolean)
      : [];

    if (idBersih.length === 0) {
      return {
        status: "ralat",
        mesej: "Sila pilih sekurang-kurangnya satu hebahan untuk dipadam.",
      };
    }

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase
      .from("hebahan")
      .delete()
      .in("id", idBersih);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal memadam hebahan terpilih: ${error.message}`,
      };
    }

    revalidatePath("/urus/hebahan");
    revalidatePath("/hebahan");
    revalidatePath("/papan");
    revalidatePath("/");

    return {
      status: "berjaya",
      mesej: `${idBersih.length} rekod hebahan telah berjaya dipadam.`,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat berlaku semasa memadam rekod.",
    };
  }
}