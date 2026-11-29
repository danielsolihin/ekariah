"use server";

import { revalidatePath } from "next/cache";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

export async function simpanLawatan(dataMentah) {
  try {
    const pengguna = await wajibPeranan([
      "pentadbir",
      "ajk_kebajikan",
      "wakil_zon",
    ]);

    const isiRumahId = (dataMentah?.isi_rumah_id || "").trim();
    const tarikh = (dataMentah?.tarikh || "").trim();
    const tujuan = (dataMentah?.tujuan || "").trim();
    const catatan = (dataMentah?.catatan || "").trim();
    const tindakanSusulan = (dataMentah?.tindakan_susulan || "").trim();
    const tarikhSusulan = (dataMentah?.tarikh_susulan || "").trim();

    if (!isiRumahId) {
      return { status: "ralat", mesej: "ID isi rumah tidak sah." };
    }
    if (!tarikh) {
      return { status: "ralat", mesej: "Sila masukkan tarikh lawatan." };
    }
    if (!tujuan || tujuan.length < 3) {
      return {
        status: "ralat",
        mesej: "Sila nyatakan tujuan lawatan (minimum 3 aksara).",
      };
    }

    const supabase = await ciptaKlienPelayan();

    const { data: rekodBaharu, error } = await supabase
      .from("lawatan")
      .insert({
        isi_rumah_id: isiRumahId,
        tarikh,
        dilawat_oleh: pengguna.id,
        tujuan,
        catatan: catatan || null,
        tindakan_susulan: tindakanSusulan || null,
        tarikh_susulan: tarikhSusulan || null,
      })
      .select(
        "id, isi_rumah_id, tarikh, dilawat_oleh, tujuan, catatan, tindakan_susulan, tarikh_susulan"
      )
      .single();

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal menyimpan rekod lawatan: ${error.message}`,
      };
    }

    revalidatePath("/kebajikan");
    revalidatePath("/");
    revalidatePath(`/isi-rumah/${isiRumahId}`);

    return {
      status: "berjaya",
      mesej: "Rekod lawatan berjaya disimpan.",
      rekod: {
        ...rekodBaharu,
        nama_pelawat: pengguna.nama_penuh || pengguna.email || "AJK / Staf",
      },
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function kemaskiniLawatan(dataMentah) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan", "wakil_zon"]);

    const id = (dataMentah?.id || "").trim();
    const isiRumahId = (dataMentah?.isi_rumah_id || "").trim();
    const tarikh = (dataMentah?.tarikh || "").trim();
    const tujuan = (dataMentah?.tujuan || "").trim();
    const catatan = (dataMentah?.catatan || "").trim();
    const tindakanSusulan = (dataMentah?.tindakan_susulan || "").trim();
    const tarikhSusulan = (dataMentah?.tarikh_susulan || "").trim();

    if (!id) {
      return { status: "ralat", mesej: "ID rekod lawatan tidak sah." };
    }
    if (!tarikh) {
      return { status: "ralat", mesej: "Sila masukkan tarikh lawatan." };
    }
    if (!tujuan || tujuan.length < 3) {
      return {
        status: "ralat",
        mesej: "Sila nyatakan tujuan lawatan (minimum 3 aksara).",
      };
    }

    const supabase = await ciptaKlienPelayan();

    const { data: dikemaskini, error } = await supabase
      .from("lawatan")
      .update({
        tarikh,
        tujuan,
        catatan: catatan || null,
        tindakan_susulan: tindakanSusulan || null,
        tarikh_susulan: tarikhSusulan || null,
      })
      .eq("id", id)
      .select(
        "id, isi_rumah_id, tarikh, dilawat_oleh, tujuan, catatan, tindakan_susulan, tarikh_susulan"
      )
      .single();

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal mengemas kini lawatan: ${error.message}`,
      };
    }

    revalidatePath("/kebajikan");
    revalidatePath("/");
    if (isiRumahId) {
      revalidatePath(`/isi-rumah/${isiRumahId}`);
    }

    return {
      status: "berjaya",
      mesej: "Rekod lawatan berjaya dikemas kini.",
      rekod: dikemaskini,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function padamLawatan(lawatanId, isiRumahId) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

    if (!lawatanId) {
      return { status: "ralat", mesej: "ID rekod lawatan tidak sah." };
    }

    const supabase = await ciptaKlienPelayan();

    const { error } = await supabase
      .from("lawatan")
      .delete()
      .eq("id", lawatanId);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal memadam rekod lawatan: ${error.message}`,
      };
    }

    revalidatePath("/kebajikan");
    revalidatePath("/");
    if (isiRumahId) {
      revalidatePath(`/isi-rumah/${isiRumahId}`);
    }

    return {
      status: "berjaya",
      mesej: "Rekod lawatan berjaya dipadam.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function kemaskiniTetapanIndeks(dataMentah) {
  try {
    const pengguna = await wajibPeranan(["pentadbir"]);

    const muatan = {
      ambang_b40: Math.max(0, Number(dataMentah?.ambang_b40) || 7000),
      ambang_m40: Math.max(0, Number(dataMentah?.ambang_m40) || 15000),
      hk_ketua_asas: Math.max(0, Number(dataMentah?.hk_ketua_asas) || 0),
      hk_tambahan_sewa: Math.max(0, Number(dataMentah?.hk_tambahan_sewa) || 0),
      hk_dewasa_bekerja: Math.max(
        0,
        Number(dataMentah?.hk_dewasa_bekerja) || 0
      ),
      hk_dewasa_tidak_bekerja: Math.max(
        0,
        Number(dataMentah?.hk_dewasa_tidak_bekerja) || 0
      ),
      hk_remaja_sekolah: Math.max(
        0,
        Number(dataMentah?.hk_remaja_sekolah) || 0
      ),
      hk_kanak_sekolah: Math.max(0, Number(dataMentah?.hk_kanak_sekolah) || 0),
      hk_kanak_kecil: Math.max(0, Number(dataMentah?.hk_kanak_kecil) || 0),
      hk_tambahan_oku: Math.max(0, Number(dataMentah?.hk_tambahan_oku) || 0),
      hk_tambahan_kronik: Math.max(
        0,
        Number(dataMentah?.hk_tambahan_kronik) || 0
      ),
      pemberat_fakir: Math.max(0, Number(dataMentah?.pemberat_fakir) || 0),
      pemberat_miskin_tegar: Math.max(
        0,
        Number(dataMentah?.pemberat_miskin_tegar) || 0
      ),
      pemberat_miskin: Math.max(0, Number(dataMentah?.pemberat_miskin) || 0),
      pemberat_hampir_miskin: Math.max(
        0,
        Number(dataMentah?.pemberat_hampir_miskin) || 0
      ),
      pemberat_ibu_tunggal: Math.max(
        0,
        Number(dataMentah?.pemberat_ibu_tunggal) || 0
      ),
      pemberat_oku_seorang: Math.max(
        0,
        Number(dataMentah?.pemberat_oku_seorang) || 0
      ),
      had_pemberat_oku: Math.max(0, Number(dataMentah?.had_pemberat_oku) || 0),
      pemberat_penyakit_kronik: Math.max(
        0,
        Number(dataMentah?.pemberat_penyakit_kronik) || 0
      ),
      pemberat_terlantar: Math.max(
        0,
        Number(dataMentah?.pemberat_terlantar) || 0
      ),
      pemberat_warga_emas_sendiri: Math.max(
        0,
        Number(dataMentah?.pemberat_warga_emas_sendiri) || 0
      ),
      pemberat_isi_rumah_besar: Math.max(
        0,
        Number(dataMentah?.pemberat_isi_rumah_besar) || 0
      ),
      pemberat_anak_yatim: Math.max(
        0,
        Number(dataMentah?.pemberat_anak_yatim) || 0
      ),
      pemberat_rumah_sewa: Math.max(
        0,
        Number(dataMentah?.pemberat_rumah_sewa) || 0
      ),
      pemberat_b40_tiada_bantuan: Math.max(
        0,
        Number(dataMentah?.pemberat_b40_tiada_bantuan) || 0
      ),
      pemberat_mualaf: Math.max(0, Number(dataMentah?.pemberat_mualaf) || 0),
      dikemaskini_pada: new Date().toISOString(),
      dikemaskini_oleh: pengguna.id,
    };

    if (muatan.ambang_m40 <= muatan.ambang_b40) {
      return {
        status: "ralat",
        mesej: "Ambang M40 mesti lebih tinggi daripada ambang B40.",
      };
    }

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase
      .from("tetapan_indeks")
      .update(muatan)
      .eq("id", 1);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal mengemas kini tetapan Haddul Kifayah: ${error.message}`,
      };
    }

    revalidatePath("/kebajikan");
    revalidatePath("/");

    return {
      status: "berjaya",
      mesej:
        "Kadar semasa Haddul Kifayah & pemberat skor berjaya dikemas kini. Semua indeks telah dikira semula.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}