import { Suspense } from "react";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import PengurusAktiviti from "./PengurusAktiviti";
import gaya from "../urus.module.css";

async function KandunganUrusAktiviti() {
  await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
  const supabase = await ciptaKlienPelayan();

  const [
    { data: senaraiAktiviti, error },
    { data: senaraiPenyertaan },
    { data: senaraiProfil },
  ] = await Promise.all([
    supabase.from("aktiviti").select("*").order("mula", { ascending: false }),
    supabase
      .from("penyertaan")
      .select("aktiviti_id, profil_id, pada")
      .order("pada", { ascending: true }),
    supabase.from("profiles").select("id, nama, telefon"),
  ]);

  if (error) {
    return (
      <div role="alert" className={gaya.notisRalat}>
        Gagal memuatkan rekod aktiviti: {error.message}
      </div>
    );
  }

  const petaProfil = {};
  for (const p of senaraiProfil || []) {
    petaProfil[p.id] = p;
  }

  const petaPeserta = {};
  for (const py of senaraiPenyertaan || []) {
    if (!petaPeserta[py.aktiviti_id]) {
      petaPeserta[py.aktiviti_id] = [];
    }
    const pr = petaProfil[py.profil_id] || {};
    petaPeserta[py.aktiviti_id].push({
      profil_id: py.profil_id,
      nama: pr.nama || "Ahli Kariah",
      telefon: pr.telefon || "-",
      pada: py.pada,
    });
  }

  return (
    <PengurusAktiviti
      senaraiAktiviti={senaraiAktiviti || []}
      petaPeserta={petaPeserta}
    />
  );
}

export default function HalamanUrusAktiviti() {
  return (
    <section className={gaya.halaman}>
      <header>
        <h1 className={gaya.tajuk}>Pengurusan Aktiviti &amp; Senarai Peserta</h1>
        <p className={gaya.penerangan}>
          Urus program masjid, semak kapasiti penyertaan ahli, dan eksport
          senarai kehadiran CSV.
        </p>
      </header>

      <Suspense fallback={<div className={gaya.kad}>Memuatkan pengurusan aktiviti...</div>}>
        <KandunganUrusAktiviti />
      </Suspense>
    </section>
  );
}