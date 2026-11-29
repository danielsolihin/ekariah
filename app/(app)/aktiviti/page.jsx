import { Suspense } from "react";
import Link from "next/link";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import SenaraiAktivitiAhli from "./SenaraiAktivitiAhli";
import gaya from "./aktiviti.module.css";

async function KandunganAktiviti() {
  const pengguna = await wajibPeranan([
    "pentadbir",
    "ajk_kebajikan",
    "wakil_zon",
    "ahli",
  ]);
  const supabase = await ciptaKlienPelayan();
  const sekarangIso = new Date().toISOString();

  const { data: senaraiAktiviti, error } = await supabase
    .from("aktiviti")
    .select("id, tajuk, keterangan, mula, tamat, tempat, had_peserta, gambar_url")
    .gte("mula", sekarangIso)
    .order("mula", { ascending: true });

  if (error) {
    return (
      <div role="alert" className={gaya.kotakKosong}>
        Gagal memuatkan aktiviti: {error.message}
      </div>
    );
  }

  const aktiviti = Array.isArray(senaraiAktiviti) ? senaraiAktiviti : [];
  const senaraiId = aktiviti.map((a) => a.id);

  let semuaPenyertaan = [];
  if (senaraiId.length > 0) {
    const { data: dataPenyertaan } = await supabase
      .from("penyertaan")
      .select("aktiviti_id, profil_id")
      .in("aktiviti_id", senaraiId);
    semuaPenyertaan = dataPenyertaan || [];
  }

  const aktivitiLengkap = aktiviti.map((ak) => {
    const pesertaAktiviti = semuaPenyertaan.filter(
      (p) => p.aktiviti_id === ak.id
    );
    return {
      ...ak,
      kiraan_peserta: pesertaAktiviti.length,
      disertai: pesertaAktiviti.some((p) => p.profil_id === pengguna.id),
    };
  });

  const bolehUrus = ["pentadbir", "ajk_kebajikan"].includes(pengguna.peranan);

  return (
    <>
      {bolehUrus && (
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Link
            href="/urus/aktiviti"
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              background: "#14532d",
              color: "#ffffff",
              textDecoration: "none",
              fontWeight: 600,
              fontSize: "0.9rem",
            }}
          >
            Urus Aktiviti &amp; Peserta →
          </Link>
        </div>
      )}

      <SenaraiAktivitiAhli senaraiAktiviti={aktivitiLengkap} />
    </>
  );
}

export default function HalamanAktiviti() {
  return (
    <section className={gaya.halaman}>
      <header>
        <h1 className={gaya.tajuk}>Aktiviti &amp; Program Kariah</h1>
        <p className={gaya.penerangan}>
          Program kemasyarakatan, gotong-royong, kursus, dan aktiviti masjid
          akan datang.
        </p>
      </header>

      <Suspense fallback={<div className={gaya.kotakKosong}>Memuatkan aktiviti...</div>}>
        <KandunganAktiviti />
      </Suspense>
    </section>
  );
}