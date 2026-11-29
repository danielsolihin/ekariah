import { Suspense } from "react";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import PengurusHebahan from "./PengurusHebahan";
import gaya from "../urus.module.css";

async function KandunganUrusHebahan() {
  await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
  const supabase = await ciptaKlienPelayan();

  const [{ data: senaraiHebahan, error }, { data: senaraiZon }] =
    await Promise.all([
      supabase
        .from("hebahan")
        .select("*")
        .order("disematkan", { ascending: false })
        .order("terbit_pada", { ascending: false }),
      supabase.from("zon").select("id, nama").order("nama", { ascending: true }),
    ]);

  if (error) {
    return (
      <div role="alert" className={gaya.notisRalat}>
        Gagal memuatkan rekod hebahan: {error.message}
      </div>
    );
  }

  return (
    <PengurusHebahan
      senaraiHebahan={senaraiHebahan || []}
      senaraiZon={senaraiZon || []}
    />
  );
}

export default function HalamanUrusHebahan() {
  return (
    <section className={gaya.halaman}>
      <header>
        <h1 className={gaya.tajuk}>Pengurusan Hebahan &amp; Pengumuman</h1>
        <p className={gaya.penerangan}>
          Terbitkan pengumuman mengikut kumpulan sasaran kebajikan, zon kariah,
          atau paparan awam masjid.
        </p>
      </header>

      <Suspense fallback={<div className={gaya.kad}>Memuatkan pengurusan hebahan...</div>}>
        <KandunganUrusHebahan />
      </Suspense>
    </section>
  );
}