"use server";

import { revalidatePath } from "next/cache";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

const JENIS_SAH = [
  "tunai",
  "barangan",
  "baucar",
  "yuran_sekolah",
  "perubatan",
];
const SUMBER_SAH = ["tabung masjid", "zakat", "penaja"];
const HAD_MAKSIMUM_BAIT = 3 * 1024 * 1024;

export async function ciptaProgramBantuan(dataMentah) {
  try {
    const pengguna = await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    const supabase = await ciptaKlienPelayan();

    const nama = (dataMentah?.nama || "").trim();
    const jenis = (dataMentah?.jenis || "").trim();
    const sumber = (dataMentah?.sumber || "").trim();
    const tarikh =
      (dataMentah?.tarikh || "").trim() || new Date().toISOString().slice(0, 10);
    const bajet = Number(dataMentah?.bajet) || 0;
    const catatan = (dataMentah?.catatan || "").trim() || null;

    const kriteria = {
      calon_asnaf_sah: Boolean(dataMentah?.kriteria?.calon_asnaf_sah),
      skor_minimum: Math.max(
        0,
        Number(dataMentah?.kriteria?.skor_minimum) || 0
      ),
      kategori: (dataMentah?.kriteria?.kategori || "").trim(),
      ibu_tunggal: Boolean(dataMentah?.kriteria?.ibu_tunggal),
      warga_emas: Boolean(dataMentah?.kriteria?.warga_emas),
      oku: Boolean(dataMentah?.kriteria?.oku),
      penyakit_kronik: Boolean(dataMentah?.kriteria?.penyakit_kronik),
      anak_yatim: Boolean(dataMentah?.kriteria?.anak_yatim),
      zon_id: (dataMentah?.kriteria?.zon_id || "").trim(),
    };

    if (!nama) {
      return { status: "ralat", mesej: "Nama program bantuan wajib diisi." };
    }
    if (!JENIS_SAH.includes(jenis)) {
      return { status: "ralat", mesej: "Jenis bantuan tidak sah." };
    }
    if (!SUMBER_SAH.includes(sumber)) {
      return { status: "ralat", mesej: "Sumber dana bantuan tidak sah." };
    }
    if (bajet < 0) {
      return { status: "ralat", mesej: "Bajet program tidak boleh negatif." };
    }

    const { data, error } = await supabase
      .from("program_bantuan")
      .insert({
        nama,
        jenis,
        sumber,
        tarikh,
        bajet,
        kriteria,
        catatan,
        dicipta_oleh: pengguna.id,
      })
      .select("id, nama")
      .single();

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal mencipta program: ${error.message}`,
      };
    }

    revalidatePath("/urus/bantuan");
    return {
      status: "berjaya",
      mesej: `Program "${data.nama}" berjaya dicipta.`,
      programId: data.id,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat mencipta program.",
    };
  }
}

export async function janaCadanganPenerima(jenisBantuan, kriteria) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan", "wakil_zon"]);
    const supabase = await ciptaKlienPelayan();

    const jenisSah = JENIS_SAH.includes(jenisBantuan) ? jenisBantuan : "tunai";
    const { data, error } = await supabase.rpc("cadangan_penerima_bantuan", {
      p_jenis: jenisSah,
      p_kriteria: kriteria || {},
    });

    if (error) {
      return { status: "ralat", calon: [], mesej: error.message };
    }

    return {
      status: "berjaya",
      calon: Array.isArray(data) ? data : [],
      mesej: `Menjana ${Array.isArray(data) ? data.length : 0} calon penerima.`,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      calon: [],
      mesej: ralat?.message || "Gagal menjana senarai cadangan.",
    };
  }
}

export async function tambahCalonKeAgihan({
  programId,
  senaraiIsiRumahId,
  nilaiLalai,
  itemLalai,
}) {
  try {
    const pengguna = await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    const supabase = await ciptaKlienPelayan();

    if (
      !programId ||
      !Array.isArray(senaraiIsiRumahId) ||
      senaraiIsiRumahId.length === 0
    ) {
      return {
        status: "ralat",
        mesej: "Sila pilih sekurang-kurangnya seorang penerima.",
      };
    }

    const nilai = Math.max(0, Number(nilaiLalai) || 0);
    const item = (itemLalai || "").trim() || null;

    const baris = senaraiIsiRumahId.map((isiRumahId) => ({
      program_id: programId,
      isi_rumah_id: isiRumahId,
      nilai,
      item,
      status: "dicadang",
      dicipta_oleh: pengguna.id,
    }));

    const { error } = await supabase
      .from("agihan")
      .upsert(baris, {
        onConflict: "program_id,isi_rumah_id",
        ignoreDuplicates: true,
      });

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal menambah calon: ${error.message}`,
      };
    }

    revalidatePath("/urus/bantuan");
    return {
      status: "berjaya",
      mesej: `${senaraiIsiRumahId.length} calon penerima berjaya dimasukkan ke senarai agihan (status: dicadang).`,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat menambah calon.",
    };
  }
}

export async function luluskanAgihanPukal(senaraiAgihanId, nilaiTersuai = null) {
  try {
    const pengguna = await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    const supabase = await ciptaKlienPelayan();

    if (!Array.isArray(senaraiAgihanId) || senaraiAgihanId.length === 0) {
      return {
        status: "ralat",
        mesej: "Sila pilih sekurang-kurangnya satu rekod agihan.",
      };
    }

    const kemasKini = {
      status: "diluluskan",
      diluluskan_oleh: pengguna.id,
      diluluskan_pada: new Date().toISOString(),
    };

    if (
      nilaiTersuai !== null &&
      nilaiTersuai !== "" &&
      !Number.isNaN(Number(nilaiTersuai))
    ) {
      kemasKini.nilai = Math.max(0, Number(nilaiTersuai));
    }

    const { error } = await supabase
      .from("agihan")
      .update(kemasKini)
      .in("id", senaraiAgihanId);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal meluluskan agihan: ${error.message}`,
      };
    }

    revalidatePath("/urus/bantuan");
    return {
      status: "berjaya",
      mesej: `${senaraiAgihanId.length} rekod agihan berjaya diluluskan secara pukal.`,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat kelulusan pukal.",
    };
  }
}

export async function tolakAgihan(agihanId, catatanPenolakan = "") {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    const supabase = await ciptaKlienPelayan();

    if (!agihanId) {
      return { status: "ralat", mesej: "ID agihan tidak sah." };
    }

    const { error } = await supabase
      .from("agihan")
      .update({
        status: "ditolak",
        catatan: (catatanPenolakan || "").trim() || "Ditolak oleh urusetia.",
      })
      .eq("id", agihanId);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal menolak rekod: ${error.message}`,
      };
    }

    revalidatePath("/urus/bantuan");
    return {
      status: "berjaya",
      mesej: "Rekod agihan ditandakan sebagai ditolak.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat mengemas kini rekod.",
    };
  }
}

export async function tandaDiserahkanDenganBukti(formData) {
  try {
    const pengguna = await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    const supabase = await ciptaKlienPelayan();

    const agihanId = String(formData.get("agihan_id") || "").trim();
    const isiRumahId = String(formData.get("isi_rumah_id") || "").trim();
    const catatan = String(formData.get("catatan") || "").trim();
    const failBukti = formData.get("bukti_foto");

    if (!agihanId) {
      return { status: "ralat", mesej: "Rekod agihan tidak ditemui." };
    }

    let laluanStorage = null;

    if (failBukti && typeof failBukti === "object" && failBukti.size > 0) {
      if (failBukti.size > HAD_MAKSIMUM_BAIT) {
        return {
          status: "ralat",
          mesej: "Saiz foto bukti melebihi had 3MB.",
        };
      }

      const jenisMime = failBukti.type || "image/jpeg";
      if (!["image/jpeg", "image/png", "image/webp"].includes(jenisMime)) {
        return {
          status: "ralat",
          mesej: "Hanya format foto JPG, PNG, atau WEBP dibenarkan.",
        };
      }

      const sambungan =
        jenisMime === "image/png"
          ? "png"
          : jenisMime === "image/webp"
          ? "webp"
          : "jpg";
      const namaFail = `${
        isiRumahId || "umum"
      }/${agihanId}-${Date.now()}.${sambungan}`;
      const buffer = Buffer.from(await failBukti.arrayBuffer());

      const { error: ralatMuatNaik } = await supabase.storage
        .from("bukti-agihan")
        .upload(namaFail, buffer, {
          contentType: jenisMime,
          upsert: true,
        });

      if (ralatMuatNaik) {
        return {
          status: "ralat",
          mesej: `Gagal memuat naik foto bukti: ${ralatMuatNaik.message}`,
        };
      }

      laluanStorage = namaFail;
    }

    const muatanKemasKini = {
      status: "diserahkan",
      diserahkan_pada: new Date().toISOString(),
      diluluskan_oleh: pengguna.id,
    };

    if (laluanStorage) {
      muatanKemasKini.bukti_url = laluanStorage;
    }
    if (catatan) {
      muatanKemasKini.catatan = catatan;
    }

    const { error } = await supabase
      .from("agihan")
      .update(muatanKemasKini)
      .eq("id", agihanId);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal menandakan diserahkan: ${error.message}`,
      };
    }

    revalidatePath("/urus/bantuan");
    if (isiRumahId) {
      revalidatePath(`/isi-rumah/${isiRumahId}`);
    }

    return {
      status: "berjaya",
      mesej: laluanStorage
        ? "Agihan ditandakan sebagai diserahkan beserta foto bukti ke Storage peribadi."
        : "Agihan berjaya ditandakan sebagai diserahkan.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat menandakan penyerahan.",
    };
  }
}

export async function janaPautanBukti(laluanBukti) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan", "wakil_zon", "ahli"]);
    const supabase = await ciptaKlienPelayan();

    if (!laluanBukti) {
      return { status: "ralat", url: null, mesej: "Tiada fail bukti." };
    }

    const { data, error } = await supabase.storage
      .from("bukti-agihan")
      .createSignedUrl(laluanBukti, 120);

    if (error || !data?.signedUrl) {
      return {
        status: "ralat",
        url: null,
        mesej: error?.message || "Gagal menjana pautan bukti.",
      };
    }

    return { status: "berjaya", url: data.signedUrl, mesej: "" };
  } catch (ralat) {
    return {
      status: "ralat",
      url: null,
      mesej: ralat?.message || "Ralat menjana pautan bukti.",
    };
  }
}