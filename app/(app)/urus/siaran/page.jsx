import { Suspense } from "react";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import { adakahWhatsAppAktif } from "@/lib/saluran/whatsapp";
import PengurusSiaran from "./PengurusSiaran";
import gaya from "./siaran.module.css";

async function KandunganUrusSiaran() {
  await wajibPeranan(["pentadbir", "ajk_kebajikan"]);
  const supabase = await ciptaKlienPelayan();
  const whatsappAktif = await adakahWhatsAppAktif();
  const saluranAwal = whatsappAktif ? "whatsapp" : "push";

  const [
    { data: senaraiZon },
    { data: senaraiSiaran },
    { data: tetapan },
    { data: penerimaSemua },
  ] = await Promise.all([
    supabase.from("zon").select("id, nama").order("nama", { ascending: true }),
    supabase
      .from("siaran")
      .select(
        "id, tajuk, sasaran, saluran, dijadual_pada, status, bil_penerima, bil_berjaya, bil_gagal"
      )
      .order("dicipta_pada", { ascending: false })
      .limit(30),
    supabase
      .from("tetapan_masjid")
      .select("nama_masjid")
      .eq("id", 1)
      .maybeSingle(),
    supabase.rpc("penerima_kumpulan", {
      kod: "semua",
      p_saluran: saluranAwal,
    }),
  ]);

  let bilAwalSemua = Array.isArray(penerimaSemua) ? penerimaSemua.length : 0;

  if (saluranAwal === "whatsapp" && Array.isArray(penerimaSemua) && penerimaSemua.length > 0) {
    const senaraiIsiRumahId = [
      ...new Set(penerimaSemua.map((p) => p.isi_rumah_id).filter(Boolean)),
    ];

    if (senaraiIsiRumahId.length > 0) {
      const { data: tidakSetuju } = await supabase
        .from("isi_rumah")
        .select("id")
        .in("id", senaraiIsiRumahId)
        .eq("persetujuan_whatsapp", false);

      if (Array.isArray(tidakSetuju) && tidakSetuju.length > 0) {
        const setTolak = new Set(tidakSetuju.map((r) => r.id));
        bilAwalSemua = penerimaSemua.filter(
          (p) => !p.isi_rumah_id || !setTolak.has(p.isi_rumah_id)
        ).length;
      }
    }
  }

  return (
    <PengurusSiaran
      senaraiZon={senaraiZon || []}
      senaraiSiaran={senaraiSiaran || []}
      namaMasjid={
        tetapan?.nama_masjid || "Masjid Kariah Seksyen 16 Shah Alam"
      }
      bilAwalSemua={bilAwalSemua}
      whatsappApiAktif={whatsappAktif}
    />
  );
}

export default function HalamanUrusSiaran() {
  return (
    <section className={gaya.halaman}>
      <header className={gaya.kepalaHalaman}>
        <span className={gaya.tagKecil}>KOMUNIKASI &amp; NOTIFIKASI</span>
        <h1 className={gaya.tajukHalaman}>
          Siaran Sasaran &amp; Notifikasi Kariah
        </h1>
        <p className={gaya.subHalaman}>
          Hantar hebahan bersasar melalui Web Push atau WhatsApp dengan
          perlindungan privasi kumpulan sensitif.
        </p>
      </header>

      <Suspense
        fallback={
          <div className={gaya.kad}>Memuatkan pengurus siaran...</div>
        }
      >
        <KandunganUrusSiaran />
      </Suspense>
    </section>
  );
}