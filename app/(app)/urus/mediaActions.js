"use server";

import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

const JENIS_GAMBAR_DIBENARKAN = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

export async function muatNaikGambarMedia(formData, folder = "umum") {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

    const fail = formData?.get("fail");
    if (!fail || typeof fail === "string" || fail.size === 0) {
      return { status: "ralat", mesej: "Sila pilih fail gambar." };
    }

    if (!JENIS_GAMBAR_DIBENARKAN.includes(fail.type)) {
      return {
        status: "ralat",
        mesej: "Hanya format gambar JPG, PNG, WEBP atau GIF dibenarkan.",
      };
    }

    if (fail.size > 5 * 1024 * 1024) {
      return {
        status: "ralat",
        mesej: "Saiz fail gambar melebihi had maksimum 5MB.",
      };
    }

    const sambungan = (fail.name.split(".").pop() || "jpg")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    const namaUnik = `${folder}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 9)}.${sambungan || "jpg"}`;

    const supabase = await ciptaKlienPelayan();

    const { error: ralatMuatNaik } = await supabase.storage
      .from("media")
      .upload(namaUnik, fail, {
        contentType: fail.type,
        upsert: false,
      });

    if (ralatMuatNaik) {
      return {
        status: "ralat",
        mesej: `Gagal memuat naik gambar: ${ralatMuatNaik.message}`,
      };
    }

    const { data: urlData } = supabase.storage
      .from("media")
      .getPublicUrl(namaUnik);

    return {
      status: "berjaya",
      url: urlData.publicUrl,
      mesej: "Gambar berjaya dimuat naik.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat semasa memuat naik gambar.",
    };
  }
}