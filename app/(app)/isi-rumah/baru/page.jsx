import { Suspense } from "react";
import Link from "next/link";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import BorangIsiRumah from "@/components/pendaftaran/BorangIsiRumah";
import gaya from "../isiRumah.module.css";

async function KandunganDaftarBaru() {
  await wajibPeranan(["pentadbir", "ajk_kebajikan", "wakil_zon"]);

  const supabase = await ciptaKlienPelayan();
  const { data: senaraiZon } = await supabase
    .from("zon")
    .select("id, nama")
    .order("nama", { ascending: true });

  return (
    <BorangIsiRumah
      senaraiZon={Array.isArray(senaraiZon) ? senaraiZon : []}
      mod="staf"
    />
  );
}

export default function HalamanDaftarIsiRumahBaru() {
  return (
    <section className={gaya.halaman}>
      <header className={gaya.kepalaBaris}>
        <div>
          <h1 className={gaya.tajuk}>Daftar Isi Rumah Baharu (Staf)</h1>
          <p className={gaya.penerangan}>
            Pendaftaran berbantu oleh AJK masjid atau wakil zon bagi pihak ahli kariah.
          </p>
        </div>
        <Link href="/isi-rumah" className={gaya.butangSekunder}>
          ← Kembali ke Senarai
        </Link>
      </header>

      <Suspense
        fallback={
          <div className={gaya.keadaanMuat}>Memuatkan borang pendaftaran...</div>
        }
      >
        <KandunganDaftarBaru />
      </Suspense>
    </section>
  );
}