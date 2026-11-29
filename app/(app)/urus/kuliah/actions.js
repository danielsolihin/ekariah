"use server";

import { revalidatePath } from "next/cache";
import { wajibPeranan } from "@/lib/auth";
import { SENARAI_JENIS_KULIAH } from "@/lib/hebahan";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

export async function simpanPenceramah(dataMentah) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    const id = (dataMentah?.id || "").trim();
    const nama = (dataMentah?.nama || "").trim();
    const gelaran = (dataMentah?.gelaran || "").trim() || null;
    const bio = (dataMentah?.bio || "").trim() || null;
    const gambarUrl = (dataMentah?.gambar_url || "").trim() || null;

    if (!nama || nama.length < 2) {
      return { status: "ralat", mesej: "Sila masukkan nama penceramah." };
    }

    const supabase = await ciptaKlienPelayan();
    const muatan = { nama, gelaran, bio, gambar_url: gambarUrl };

    if (id) {
      const { error } = await supabase
        .from("penceramah")
        .update(muatan)
        .eq("id", id);
      if (error) return { status: "ralat", mesej: error.message };
    } else {
      const { error } = await supabase.from("penceramah").insert(muatan);
      if (error) return { status: "ralat", mesej: error.message };
    }

    revalidatePath("/urus/kuliah");
    revalidatePath("/kuliah");
    revalidatePath("/");

    return {
      status: "berjaya",
      mesej: id ? "Maklumat penceramah dikemas kini." : "Penceramah baharu ditambah.",
    };
  } catch (ralat) {
    return { status: "ralat", mesej: ralat?.message || "Ralat berlaku." };
  }
}

export async function padamPenceramah(id) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase.from("penceramah").delete().eq("id", id);
    if (error) return { status: "ralat", mesej: error.message };

    revalidatePath("/urus/kuliah");
    revalidatePath("/kuliah");
    revalidatePath("/");
    return { status: "berjaya", mesej: "Rekod penceramah telah dipadam." };
  } catch (ralat) {
    return { status: "ralat", mesej: ralat?.message || "Ralat berlaku." };
  }
}

export async function simpanSiriKuliah(dataMentah) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

    const id = (dataMentah?.id || "").trim();
    const tajuk = (dataMentah?.tajuk || "").trim();
    const kitab = (dataMentah?.kitab || "").trim() || null;
    const penceramahId = (dataMentah?.penceramah_id || "").trim() || null;
    const jenis = (dataMentah?.jenis || "Kuliah Maghrib").trim();
    const hariMinggu = Number(dataMentah?.hari_minggu ?? 0);
    const masa = (dataMentah?.masa || "19:45").trim();
    const tempohMinit = Math.max(15, Number(dataMentah?.tempoh_minit) || 60);
    const aktif = Boolean(dataMentah?.aktif);

    const mingguDipilih = Array.isArray(dataMentah?.minggu_bulan)
      ? dataMentah.minggu_bulan
          .map(Number)
          .filter((n) => n >= 1 && n <= 5)
          .sort((a, b) => a - b)
      : [];

    if (!tajuk) {
      return { status: "ralat", mesej: "Sila masukkan tajuk siri kuliah." };
    }
    if (!SENARAI_JENIS_KULIAH.includes(jenis)) {
      return { status: "ralat", mesej: "Jenis kuliah tidak sah." };
    }

    const supabase = await ciptaKlienPelayan();
    const muatan = {
      tajuk,
      kitab,
      penceramah_id: penceramahId,
      jenis,
      hari_minggu: hariMinggu,
      masa,
      tempoh_minit: tempohMinit,
      minggu_bulan: mingguDipilih.length > 0 ? mingguDipilih : null,
      aktif,
    };

    if (id) {
      const { error } = await supabase
        .from("kuliah_siri")
        .update(muatan)
        .eq("id", id);
      if (error) return { status: "ralat", mesej: error.message };
    } else {
      const { error } = await supabase.from("kuliah_siri").insert(muatan);
      if (error) return { status: "ralat", mesej: error.message };
    }

    revalidatePath("/urus/kuliah");
    revalidatePath("/kuliah");
    revalidatePath("/");

    return {
      status: "berjaya",
      mesej: id ? "Siri kuliah berjaya dikemas kini." : "Siri kuliah baharu ditambah.",
    };
  } catch (ralat) {
    return { status: "ralat", mesej: ralat?.message || "Ralat berlaku." };
  }
}

export async function padamSiriKuliah(id) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase.from("kuliah_siri").delete().eq("id", id);
    if (error) return { status: "ralat", mesej: error.message };

    revalidatePath("/urus/kuliah");
    revalidatePath("/kuliah");
    revalidatePath("/");
    return { status: "berjaya", mesej: "Siri kuliah berjaya dipadam." };
  } catch (ralat) {
    return { status: "ralat", mesej: ralat?.message || "Ralat berlaku." };
  }
}

export async function simpanPengecualianKuliah(dataMentah) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

    const siriId = (dataMentah?.siri_id || "").trim();
    const tarikh = (dataMentah?.tarikh || "").trim();
    const jenis = (dataMentah?.jenis || "batal").trim();
    const penceramahGantiId =
      jenis === "ganti"
        ? (dataMentah?.penceramah_ganti_id || "").trim() || null
        : null;
    const catatan = (dataMentah?.catatan || "").trim() || null;

    if (!siriId || !tarikh) {
      return { status: "ralat", mesej: "Sila pilih siri kuliah dan tarikh sesi." };
    }
    if (!["batal", "ganti"].includes(jenis)) {
      return { status: "ralat", mesej: "Jenis pengecualian tidak sah." };
    }
    if (jenis === "ganti" && !penceramahGantiId) {
      return { status: "ralat", mesej: "Sila pilih penceramah ganti." };
    }

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase.from("kuliah_pengecualian").upsert(
      {
        siri_id: siriId,
        tarikh,
        jenis,
        penceramah_ganti_id: penceramahGantiId,
        catatan,
      },
      { onConflict: "siri_id,tarikh" }
    );

    if (error) return { status: "ralat", mesej: error.message };

    revalidatePath("/urus/kuliah");
    revalidatePath("/kuliah");
    revalidatePath("/");

    return {
      status: "berjaya",
      mesej:
        jenis === "batal"
          ? "Sesi kuliah telah ditandakan sebagai Batal."
          : "Penceramah ganti berjaya direkodkan.",
    };
  } catch (ralat) {
    return { status: "ralat", mesej: ralat?.message || "Ralat berlaku." };
  }
}

export async function padamPengecualianKuliah(siriId, tarikh) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase
      .from("kuliah_pengecualian")
      .delete()
      .eq("siri_id", siriId)
      .eq("tarikh", tarikh);

    if (error) return { status: "ralat", mesej: error.message };

    revalidatePath("/urus/kuliah");
    revalidatePath("/kuliah");
    revalidatePath("/");
    return { status: "berjaya", mesej: "Sesi dikembalikan kepada jadual asal." };
  } catch (ralat) {
    return { status: "ralat", mesej: ralat?.message || "Ralat berlaku." };
  }
}

export async function kemaskiniTetapanMasjid(dataMentah) {
  try {
    const pengguna = await wajibPeranan(["pentadbir"]);

    const namaMasjid = (dataMentah?.nama_masjid || "").trim();
    const alamatRingkas = (dataMentah?.alamat_ringkas || "").trim();
    const kodZonSolat = (dataMentah?.kod_zon_solat || "SGR01")
      .trim()
      .toUpperCase();
    const noWhatsappUrusetia = (dataMentah?.no_whatsapp_urusetia || "").trim();
    const mesejPembukaWhatsapp =
      (dataMentah?.mesej_pembuka_whatsapp || "").trim() ||
      "Assalamualaikum pihak pengurusan masjid, saya ingin bertanya berkaitan urusan kariah.";

    if (!namaMasjid) {
      return { status: "ralat", mesej: "Sila masukkan nama masjid." };
    }

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase
      .from("tetapan_masjid")
      .update({
        nama_masjid: namaMasjid,
        alamat_ringkas: alamatRingkas,
        kod_zon_solat: kodZonSolat,
        no_whatsapp_urusetia: noWhatsappUrusetia,
        mesej_pembuka_whatsapp: mesejPembukaWhatsapp,
        dikemaskini_pada: new Date().toISOString(),
        dikemaskini_oleh: pengguna.id,
      })
      .eq("id", 1);

    if (error) return { status: "ralat", mesej: error.message };

    revalidatePath("/urus/kuliah");
    revalidatePath("/papan");
    revalidatePath("/");

    return {
      status: "berjaya",
      mesej: `Tetapan masjid & nombor WhatsApp (${kodZonSolat}) berjaya disimpan.`,
    };
  } catch (ralat) {
    return { status: "ralat", mesej: ralat?.message || "Ralat berlaku." };
  }
}