"use server";

import { revalidatePath } from "next/cache";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

export async function simpanAktiviti(dataMentah) {
  try {
    const pengguna = await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

    const id = (dataMentah?.id || "").trim();
    const tajuk = (dataMentah?.tajuk || "").trim();
    const keterangan = (dataMentah?.keterangan || "").trim() || null;
    const tempat = (dataMentah?.tempat || "").trim();
    const mula = dataMentah?.mula
      ? new Date(dataMentah.mula).toISOString()
      : "";
    const tamat = dataMentah?.tamat
      ? new Date(dataMentah.tamat).toISOString()
      : null;
    const hadMentah = String(dataMentah?.had_peserta ?? "").trim();
    const hadPeserta = hadMentah === "" ? null : Number(hadMentah);
    const awam = Boolean(dataMentah?.awam);
    const gambarUrl = (dataMentah?.gambar_url || "").trim() || null;

    if (!tajuk || tajuk.length < 3) {
      return { status: "ralat", mesej: "Sila masukkan tajuk aktiviti." };
    }
    if (!tempat) {
      return { status: "ralat", mesej: "Sila nyatakan tempat aktiviti." };
    }
    if (!mula) {
      return { status: "ralat", mesej: "Sila tetapkan tarikh & masa mula." };
    }
    if (
      hadPeserta !== null &&
      (!Number.isInteger(hadPeserta) || hadPeserta <= 0)
    ) {
      return {
        status: "ralat",
        mesej:
          "Had peserta mestilah nombor bulat positif (atau biarkan kosong jika terbuka).",
      };
    }

    const supabase = await ciptaKlienPelayan();

    const muatan = {
      tajuk,
      keterangan,
      mula,
      tamat,
      tempat,
      had_peserta: hadPeserta,
      gambar_url: gambarUrl,
      awam,
    };

    if (id) {
      const { error } = await supabase
        .from("aktiviti")
        .update(muatan)
        .eq("id", id);
      if (error) {
        return {
          status: "ralat",
          mesej: `Gagal mengemas kini aktiviti: ${error.message}`,
        };
      }
    } else {
      const { error } = await supabase.from("aktiviti").insert({
        ...muatan,
        dicipta_oleh: pengguna.id,
      });
      if (error) {
        return {
          status: "ralat",
          mesej: `Gagal mencipta aktiviti: ${error.message}`,
        };
      }
    }

    revalidatePath("/urus/aktiviti");
    revalidatePath("/aktiviti");
    revalidatePath("/");

    return {
      status: "berjaya",
      mesej: id
        ? "Aktiviti berjaya dikemas kini."
        : "Aktiviti baharu berjaya dicipta.",
    };
  } catch (ralat) {
    return { status: "ralat", mesej: ralat?.message || "Ralat berlaku." };
  }
}

export async function padamAktiviti(id) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    if (!id) return { status: "ralat", mesej: "ID aktiviti tidak sah." };

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase.from("aktiviti").delete().eq("id", id);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal memadam aktiviti: ${error.message}`,
      };
    }

    revalidatePath("/urus/aktiviti");
    revalidatePath("/aktiviti");
    revalidatePath("/");

    return { status: "berjaya", mesej: "Aktiviti berjaya dipadam." };
  } catch (ralat) {
    return { status: "ralat", mesej: ralat?.message || "Ralat berlaku." };
  }
}

export async function padamBanyakAktiviti(senaraiId) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

    const idBersih = Array.isArray(senaraiId)
      ? senaraiId.map((x) => String(x).trim()).filter(Boolean)
      : [];

    if (idBersih.length === 0) {
      return {
        status: "ralat",
        mesej: "Sila pilih sekurang-kurangnya satu aktiviti untuk dipadam.",
      };
    }

    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase
      .from("aktiviti")
      .delete()
      .in("id", idBersih);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal memadam aktiviti terpilih: ${error.message}`,
      };
    }

    revalidatePath("/urus/aktiviti");
    revalidatePath("/aktiviti");
    revalidatePath("/");

    return {
      status: "berjaya",
      mesej: `${idBersih.length} rekod aktiviti telah berjaya dipadam.`,
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Ralat berlaku semasa memadam rekod.",
    };
  }
}

function lepasNilaiCsv(nilai) {
  const teks = String(nilai ?? "");
  if (teks.includes(",") || teks.includes('"') || teks.includes("\n")) {
    return `"${teks.replace(/"/g, '""')}"`;
  }
  return teks;
}

export async function eksportPesertaCsv(aktivitiId) {
  try {
    await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
    if (!aktivitiId) {
      return { status: "ralat", mesej: "ID aktiviti tidak sah." };
    }

    const supabase = await ciptaKlienPelayan();

    const [{ data: aktiviti }, { data: senaraiPenyertaan, error }] =
      await Promise.all([
        supabase
          .from("aktiviti")
          .select("id, tajuk, mula, tempat")
          .eq("id", aktivitiId)
          .single(),
        supabase
          .from("penyertaan")
          .select("profil_id, pada")
          .eq("aktiviti_id", aktivitiId)
          .order("pada", { ascending: true }),
      ]);

    if (error) {
      return {
        status: "ralat",
        mesej: `Gagal membaca senarai peserta: ${error.message}`,
      };
    }

    const profilIds = (senaraiPenyertaan || []).map((p) => p.profil_id);
    let petaProfil = {};

    if (profilIds.length > 0) {
      const { data: dataProfil } = await supabase
        .from("profiles")
        .select("id, nama, telefon, peranan")
        .in("id", profilIds);

      for (const pr of dataProfil || []) {
        petaProfil[pr.id] = pr;
      }
    }

    // Rekod tindakan eksport CSV ke dalam audit_log melalui RPC
    await supabase.rpc("rekod_audit_eksport", {
      p_jadual: "penyertaan",
      p_rekod_id: aktivitiId,
      p_butiran: {
        tajuk_aktiviti: aktiviti?.tajuk || "",
        jumlah_peserta: profilIds.length,
        dieksport_pada: new Date().toISOString(),
      },
    });

    const kepala = [
      "Bil",
      "Nama Peserta",
      "No. Telefon",
      "Peranan",
      "Masa Daftar",
    ];
    const baris = (senaraiPenyertaan || []).map((item, idx) => {
      const pr = petaProfil[item.profil_id] || {};
      return [
        idx + 1,
        pr.nama || "-",
        pr.telefon || "-",
        pr.peranan || "ahli",
        item.pada || "-",
      ]
        .map(lepasNilaiCsv)
        .join(",");
    });

    const kandunganCsv = "\uFEFF" + [kepala.join(","), ...baris].join("\r\n");
    const namaFailBersih = (aktiviti?.tajuk || "aktiviti")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    return {
      status: "berjaya",
      namaFail: `peserta-${namaFailBersih || "aktiviti"}.csv`,
      csv: kandunganCsv,
      mesej: "Fail CSV peserta dijana & direkod dalam log audit.",
    };
  } catch (ralat) {
    return {
      status: "ralat",
      mesej: ralat?.message || "Gagal mengeksport senarai peserta.",
    };
  }
}