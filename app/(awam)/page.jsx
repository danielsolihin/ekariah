import { Suspense } from "react";
import { connection } from "next/server";
import { dapatkanPengguna } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import { dapatkanWaktuSolatHariIni } from "@/lib/waktuSolat";
import { binaPautanWhatsApp } from "@/lib/whatsappPautan";
import LandingAwam from "./LandingAwam";

async function KandunganPortalAwam() {
  await connection();

  const supabase = await ciptaKlienPelayan();
  const pengguna = await dapatkanPengguna();

  const masaKini = new Date();
  const sekarangIso = masaKini.toISOString();
  const tahunSemasa = masaKini.getFullYear();
  const kunciHariMY = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
  }).format(masaKini);

  const [
    { data: tetapanMasjid },
    { data: sesiKuliah },
    { data: hebahanAwam },
    { data: aktivitiAwam },
  ] = await Promise.all([
    supabase.from("tetapan_masjid").select("*").eq("id", 1).maybeSingle(),
    supabase.rpc("sesi_kuliah_akan_datang", {
      dari: sekarangIso,
      hari: 14,
    }),
    supabase
      .from("hebahan")
      .select(
        "id, tajuk, kandungan, kategori, disematkan, gambar_url, terbit_pada"
      )
      .eq("awam", true)
      .lte("terbit_pada", sekarangIso)
      .or(`tamat_pada.is.null,tamat_pada.gt.${sekarangIso}`)
      .order("disematkan", { ascending: false })
      .order("terbit_pada", { ascending: false })
      .limit(6),
    supabase
      .from("aktiviti")
      .select(
        "id, tajuk, keterangan, mula, tamat, tempat, had_peserta, gambar_url"
      )
      .eq("awam", true)
      .gte("mula", sekarangIso)
      .order("mula", { ascending: true })
      .limit(4),
  ]);

  const kodZonSolat = tetapanMasjid?.kod_zon_solat || "SGR01";
  const waktuSolat = await dapatkanWaktuSolatHariIni(kodZonSolat, kunciHariMY);

  const namaMasjid =
    tetapanMasjid?.nama_masjid || "Masjid Kariah Seksyen 16 Shah Alam";
  const alamatRingkas =
    tetapanMasjid?.alamat_ringkas ||
    "Jalan 16/2, Seksyen 16, 40200 Shah Alam, Selangor Darul Ehsan";
  const pautanWhatsappMasjid = binaPautanWhatsApp(
    tetapanMasjid?.no_whatsapp_urusetia,
    tetapanMasjid?.mesej_pembuka_whatsapp
  );

  const kuliahSeterusnya =
    (sesiKuliah || []).find(
      (s) => s.status_sesi !== "batal" && new Date(s.mula_pada) >= masaKini
    ) || null;

  return (
    <LandingAwam
      pengguna={pengguna ? { id: pengguna.id, peranan: pengguna.peranan } : null}
      namaMasjid={namaMasjid}
      alamatRingkas={alamatRingkas}
      noTelefonMasjid={tetapanMasjid?.no_whatsapp_urusetia || "03-5510 1616"}
      pautanWhatsappMasjid={pautanWhatsappMasjid}
      waktuSolat={waktuSolat}
      kuliahSeterusnya={kuliahSeterusnya}
      hebahanAwam={Array.isArray(hebahanAwam) ? hebahanAwam : []}
      aktivitiAwam={Array.isArray(aktivitiAwam) ? aktivitiAwam : []}
      tahunSemasa={tahunSemasa}
    />
  );
}

export default function HalamanUtamaAwam() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#062c21",
            color: "#e2e8f0",
            fontFamily: "sans-serif",
          }}
        >
          Memuatkan portal rasmi eKariah...
        </div>
      }
    >
      <KandunganPortalAwam />
    </Suspense>
  );
}