import { Suspense } from "react";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import { TETAPAN_INDEKS_LALAI } from "@/lib/kebajikan";
import DirektoriKebajikan from "./DirektoriKebajikan";
import gaya from "./kebajikan.module.css";

async function KandunganDirektoriKebajikan() {
  const pengguna = await wajibPeranan(["pentadbir", "ajk_kebajikan"]);

  const supabase = await ciptaKlienPelayan();

  const [
    { data: senaraiZon },
    { data: senaraiProfil, error: ralatProfil },
    { data: senaraiLawatan, error: ralatLawatan },
    { data: senaraiStaf },
    { data: tetapanSemasa },
  ] = await Promise.all([
    supabase.from("zon").select("id, nama").order("nama", { ascending: true }),
    supabase
      .from("v_profil_kebajikan")
      .select("*")
      .neq("status_rekod", "tidak_aktif")
      .order("skor", { ascending: false }),
    supabase
      .from("lawatan")
      .select(
        "id, isi_rumah_id, tarikh, dilawat_oleh, tujuan, catatan, tindakan_susulan, tarikh_susulan"
      )
      .order("tarikh", { ascending: false })
      .order("dicipta_pada", { ascending: false }),
    supabase.from("profiles").select("id, nama_penuh"),
    supabase.from("tetapan_indeks").select("*").eq("id", 1).maybeSingle(),
  ]);

  if (ralatProfil) {
    return (
      <div role="alert" className={gaya.keadaanRalat}>
        Gagal memuatkan direktori kebajikan: {ralatProfil.message}
      </div>
    );
  }

  if (ralatLawatan) {
    return (
      <div role="alert" className={gaya.keadaanRalat}>
        Gagal memuatkan rekod lawatan: {ralatLawatan.message}
      </div>
    );
  }

  const petaNamaStaf = {};
  for (const staf of senaraiStaf || []) {
    petaNamaStaf[staf.id] = staf.nama_penuh;
  }

  const petaLawatan = {};
  for (const item of senaraiLawatan || []) {
    if (!petaLawatan[item.isi_rumah_id]) {
      petaLawatan[item.isi_rumah_id] = [];
    }
    petaLawatan[item.isi_rumah_id].push({
      ...item,
      nama_pelawat: petaNamaStaf[item.dilawat_oleh] || "AJK / Staf",
    });
  }

  return (
    <DirektoriKebajikan
      senaraiProfil={Array.isArray(senaraiProfil) ? senaraiProfil : []}
      senaraiZon={Array.isArray(senaraiZon) ? senaraiZon : []}
      petaLawatan={petaLawatan}
      tetapanAwal={tetapanSemasa || TETAPAN_INDEKS_LALAI}
      adalahPentadbir={pengguna.peranan === "pentadbir"}
    />
  );
}

export default function HalamanDirektoriKebajikan() {
  return (
    <section className={gaya.halaman}>
      <header className={gaya.kepalaBaris}>
        <div>
          <h1 className={gaya.tajuk}>
            Direktori Kebajikan &amp; Indeks Keperluan
          </h1>
          <p className={gaya.penerangan}>
            Penilaian keutamaan bantuan keluarga kariah berdasarkan garis panduan{" "}
            <em>Haddul Kifayah</em> Negeri Selangor.
          </p>
        </div>
      </header>

      <Suspense
        fallback={
          <div className={gaya.keadaanMuat}>
            Memuatkan direktori kebajikan...
          </div>
        }
      >
        <KandunganDirektoriKebajikan />
      </Suspense>
    </section>
  );
}