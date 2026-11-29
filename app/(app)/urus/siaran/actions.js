"use server";

import { revalidatePath } from "next/cache";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import { adakahWhatsAppAktif } from "@/lib/saluran/whatsapp";

async function tapisPersetujuanWhatsApp(supabase, senarai) {
  if (!Array.isArray(senarai) || senarai.length === 0) return [];

  const senaraiIsiRumahId = [
    ...new Set(senarai.map((p) => p.isi_rumah_id).filter(Boolean)),
  ];

  if (senaraiIsiRumahId.length === 0) return senarai;

  const { data: tidakSetuju, error } = await supabase
    .from("isi_rumah")
    .select("id")
    .in("id", senaraiIsiRumahId)
    .eq("persetujuan_whatsapp", false);

  if (error || !Array.isArray(tidakSetuju) || tidakSetuju.length === 0) {
    return senarai;
  }

  const setTolak = new Set(tidakSetuju.map((r) => r.id));
  return senarai.filter(
    (p) => !p.isi_rumah_id || !setTolak.has(p.isi_rumah_id)
  );
}

export async function kiraPenerimaSasaran(kodSasaran, saluran = "whatsapp") {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    const supabase = await ciptaKlienPelayan();
    const saluranSah = saluran === "push" ? "push" : "whatsapp";

    const { data, error } = await supabase.rpc("penerima_kumpulan", {
      kod: kodSasaran || "semua",
      p_saluran: saluranSah,
    });

    if (error) {
      return { status: "ralat", bil: 0, mesej: error.message };
    }

    const senaraiAsal = Array.isArray(data) ? data : [];
    const senaraiDitapis =
      saluranSah === "whatsapp"
        ? await tapisPersetujuanWhatsApp(supabase, senaraiAsal)
        : senaraiAsal;

    return {
      status: "berjaya",
      bil: senaraiDitapis.length,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      bil: 0,
      mesej: ralat?.message || "Gagal mengira penerima.",
    };
  }
}

export async function ciptaSiaranSasaran(dataMentah) {
  try {
    const pengguna = await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    const supabase = await ciptaKlienPelayan();

    const tajuk = (dataMentah?.tajuk || "").trim();
    const mesej = (dataMentah?.mesej || "").trim();
    const sasaran = (dataMentah?.sasaran || "semua").trim();
    const saluran = (dataMentah?.saluran || "push").trim();
    const templatWhatsapp = (dataMentah?.templat_whatsapp || "").trim() || null;
    const urlSasaran = (dataMentah?.url || "/papan").trim() || "/papan";
    const modMasa = dataMentah?.mod_masa === "jadual" ? "jadual" : "sekarang";
    const dijadualPada =
      modMasa === "jadual" && dataMentah?.dijadual_pada
        ? new Date(dataMentah.dijadual_pada).toISOString()
        : new Date().toISOString();

    if (!tajuk || !mesej) {
      return {
        status: "ralat",
        mesej: "Tajuk dan teks mesej siaran wajib diisi.",
      };
    }

    if (!["push", "whatsapp"].includes(saluran)) {
      return { status: "ralat", mesej: "Saluran siaran tidak sah." };
    }

    // Semak status aktif WhatsApp terus daripada pangkalan data (tetapan_sistem)
    if (saluran === "whatsapp") {
      const whatsappAktif = await adakahWhatsAppAktif();
      if (!whatsappAktif) {
        return {
          status: "ralat",
          mesej:
            "Penghantaran gagal: Integrasi WhatsApp Cloud API tidak diaktifkan atau belum lengkap. Sila semak Tetapan Sistem.",
        };
      }
    }

    const [
      { data: penerimaSenarai, error: ralatPenerima },
      { data: tetapanMasjid },
    ] = await Promise.all([
      supabase.rpc("penerima_kumpulan", {
        kod: sasaran,
        p_saluran: saluran,
      }),
      supabase
        .from("tetapan_masjid")
        .select("nama_masjid")
        .eq("id", 1)
        .maybeSingle(),
    ]);

    if (ralatPenerima) {
      return {
        status: "ralat",
        mesej: `Gagal mendapatkan senarai penerima: ${ralatPenerima.message}`,
      };
    }

    const senaraiAsal = Array.isArray(penerimaSenarai) ? penerimaSenarai : [];
    const senarai =
      saluran === "whatsapp"
        ? await tapisPersetujuanWhatsApp(supabase, senaraiAsal)
        : senaraiAsal;

    if (senarai.length === 0) {
      return {
        status: "ralat",
        mesej:
          saluran === "whatsapp"
            ? "Tiada penerima yang bersetuju menerima WhatsApp bagi kumpulan sasaran ini."
            : "Tiada penerima yang sepadan dengan kumpulan sasaran ini.",
      };
    }

    const namaMasjid =
      tetapanMasjid?.nama_masjid || "Masjid Kariah Seksyen 16 Shah Alam";

    // 1. Cipta rekod induk siaran
    const { data: rekodSiaran, error: ralatSiaran } = await supabase
      .from("siaran")
      .insert({
        tajuk,
        mesej,
        sasaran,
        saluran,
        templat_whatsapp: saluran === "whatsapp" ? templatWhatsapp : null,
        dijadual_pada: dijadualPada,
        status: "dijadual",
        bil_penerima: senarai.length,
        dicipta_oleh: pengguna.id,
      })
      .select("id")
      .single();

    if (ralatSiaran || !rekodSiaran) {
      return {
        status: "ralat",
        mesej: `Gagal mencipta rekod siaran: ${
          ralatSiaran?.message || "Ralat pangkalan data."
        }`,
      };
    }

    // 2. Jana item baris_gilir_notifikasi (menyokong isi_rumah tanpa akaun log masuk)
    const barisGilir = senarai.map((p, idx) => {
      const namaPenerima = p.nama || "Ahli Kariah";
      const telefonPenerima = (p.telefon || "").trim();
      const idSasaranUnik =
        p.isi_rumah_id || p.profil_id || telefonPenerima || String(idx);

      const tajukTerproses = tajuk
        .replaceAll("{nama}", namaPenerima)
        .replaceAll("{masjid}", namaMasjid);
      const mesejTerproses = mesej
        .replaceAll("{nama}", namaPenerima)
        .replaceAll("{masjid}", namaMasjid);

      return {
        siaran_id: rekodSiaran.id,
        profil_id: p.profil_id || null,
        isi_rumah_id: p.isi_rumah_id || null,
        telefon_penerima: telefonPenerima || null,
        saluran,
        tajuk: tajukTerproses,
        mesej: mesejTerproses,
        templat_whatsapp: saluran === "whatsapp" ? templatWhatsapp : null,
        parameter_templat: {
          nama: namaPenerima,
          masjid: namaMasjid,
          telefon: telefonPenerima,
        },
        url: urlSasaran,
        kunci_unik: `siaran:${rekodSiaran.id}:${idSasaranUnik}`,
        hantar_pada: dijadualPada,
        status: "menunggu",
      };
    });

    const { error: ralatGilir } = await supabase
      .from("baris_gilir_notifikasi")
      .insert(barisGilir);

    if (ralatGilir) {
      await supabase
        .from("siaran")
        .update({ status: "gagal" })
        .eq("id", rekodSiaran.id);

      return {
        status: "ralat",
        mesej: `Gagal memasukkan ke baris gilir: ${ralatGilir.message}`,
      };
    }

    revalidatePath("/urus/siaran");

    return {
      status: "berjaya",
      mesej:
        modMasa === "jadual"
          ? `Siaran berjaya dijadualkan untuk ${senarai.length} penerima.`
          : `Siaran dimasukkan ke baris gilir untuk ${senarai.length} penerima dan akan diproses oleh pelayan.`,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka berlaku.",
    };
  }
}

export async function padamSiaranPukal(senaraiId = []) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

    if (!Array.isArray(senaraiId) || senaraiId.length === 0) {
      return {
        status: "ralat",
        mesej: "Sila pilih sekurang-kurangnya satu rekod siaran untuk dipadam.",
      };
    }

    const supabase = await ciptaKlienPelayan();

    // Padam item baris gilir yang berkaitan terlebih dahulu (elak ralat foreign key)
    const { error: ralatGilir } = await supabase
      .from("baris_gilir_notifikasi")
      .delete()
      .in("siaran_id", senaraiId);

    if (ralatGilir) {
      return {
        status: "ralat",
        mesej: `Gagal memadam baris gilir berkaitan: ${ralatGilir.message}`,
      };
    }

    const { error: ralatSiaran } = await supabase
      .from("siaran")
      .delete()
      .in("id", senaraiId);

    if (ralatSiaran) {
      return {
        status: "ralat",
        mesej: `Gagal memadam rekod siaran: ${ralatSiaran.message}`,
      };
    }

    revalidatePath("/urus/siaran");

    return {
      status: "berjaya",
      mesej: `${senaraiId.length} rekod siaran telah berjaya dipadam.`,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat tidak dijangka semasa memadam rekod.",
    };
  }
}