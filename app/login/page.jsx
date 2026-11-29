import { Suspense } from "react";
import BorangLogMasuk from "./BorangLogMasuk";
import gaya from "./login.module.css";

async function KandunganLogMasuk({ searchParams }) {
  const parameter = await searchParams;
  const kodRalat = parameter?.ralat;

  let ralatAwal = "";
  if (kodRalat === "pengesahan_gagal") {
    ralatAwal =
      "Pautan log masuk tidak sah atau telah tamat tempoh. Sila minta pautan baharu.";
  }

  return <BorangLogMasuk ralatAwal={ralatAwal} />;
}

export default function HalamanLogMasuk({ searchParams }) {
  return (
    <main className={gaya.bekas}>
      <section className={gaya.kad}>
        <h1 className={gaya.jenama}>eKariah</h1>
        <p className={gaya.subtajuk}>
          Log masuk ke Sistem Pengurusan Ahli Kariah Masjid
        </p>

        <Suspense fallback={<p>Memuatkan borang log masuk...</p>}>
          <KandunganLogMasuk searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}