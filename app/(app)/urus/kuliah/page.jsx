import { Suspense } from "react";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import PengurusKuliah from "./PengurusKuliah";
import gaya from "../urus.module.css";

async function KandunganUrusKuliah() {
  const pengguna = await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
  const supabase = await ciptaKlienPelayan();

  const [
    { data: senaraiSiri, error },
    { data: senaraiPenceramah },
    { data: senaraiPengecualian },
    { data: tetapanMasjid },
  ] = await Promise.all([
    supabase
      .from("kuliah_siri")
      .select("*")
      .order("hari_minggu", { ascending: true })
      .order("masa", { ascending: true }),
    supabase.from("penceramah").select("*").order("nama", { ascending: true }),
    supabase
      .from("kuliah_pengecualian")
      .select("*")
      .order("tarikh", { ascending: false }),
    supabase.from("tetapan_masjid").select("*").eq("id", 1).maybeSingle(),
  ]);

  if (error) {
    return (
      <div role="alert" className={gaya.notisRalat}>
        Gagal memuatkan pengurusan kuliah: {error.message}
      </div>
    );
  }

  return (
    <PengurusKuliah
      senaraiSiri={senaraiSiri || []}
      senaraiPenceramah={senaraiPenceramah || []}
      senaraiPengecualian={senaraiPengecualian || []}
      tetapanMasjid={tetapanMasjid || {}}
      adalahPentadbir={pengguna.peranan === "pentadbir"}
    />
  );
}

export default function HalamanUrusKuliah() {
  return (
    <section className={gaya.halaman}>
      <header>
        <h1 className={gaya.tajuk}>Pengurusan Jadual Kuliah &amp; Penceramah</h1>
        <p className={gaya.penerangan}>
          Susun jadual siri pengajian tetap, direktori penceramah, serta
          makluman sesi batal atau penceramah ganti.
        </p>
      </header>

      <Suspense fallback={<div className={gaya.kad}>Memuatkan pengurusan kuliah...</div>}>
        <KandunganUrusKuliah />
      </Suspense>
    </section>
  );
}