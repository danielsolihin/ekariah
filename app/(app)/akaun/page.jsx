import { Suspense } from "react";
import { dapatkanPengguna } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import AktifkanNotifikasi from "@/components/AktifkanNotifikasi";
import BorangKemaskiniAkaun from "./BorangKemaskiniAkaun";
import gaya from "./akaun.module.css";

async function KandunganAkaun() {
  const pengguna = await dapatkanPengguna();
  if (!pengguna?.id) {
    return (
      <div role="alert" className={gaya.keadaanRalat}>
        Sesi pengguna tidak ditemui. Sila log masuk terlebih dahulu.
      </div>
    );
  }

  const supabase = await ciptaKlienPelayan();
  const [
    { data: profil, error },
    { data: pilihanNotifikasi },
    { count: bilPeranti },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, nama, telefon, peranan, zon_id")
      .eq("id", pengguna.id)
      .single(),
    supabase
      .from("pilihan_notifikasi")
      .select("push, whatsapp, waktu_senyap_mula, waktu_senyap_tamat")
      .eq("profil_id", pengguna.id)
      .maybeSingle(),
    supabase
      .from("langganan_push")
      .select("id", { count: "exact", head: true })
      .eq("profil_id", pengguna.id),
  ]);

  if (error || !profil) {
    return (
      <div role="alert" className={gaya.keadaanRalat}>
        Gagal memuatkan profil akaun: {error?.message || "Rekod tidak dijumpai."}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <BorangKemaskiniAkaun
        profil={{
          ...profil,
          emel: pengguna.email || "",
        }}
      />

      <AktifkanNotifikasi
        bilPerantiAktif={bilPeranti || 0}
        pilihanAwal={pilihanNotifikasi}
        paparTetapanPenuh={true}
      />
    </div>
  );
}

function KeadaanMemuatkanAkaun() {
  return (
    <div className={gaya.keadaanMuat} aria-live="polite">
      Memuatkan maklumat akaun anda...
    </div>
  );
}

export default function HalamanAkaun() {
  return (
    <section className={gaya.halaman}>
      <header className={gaya.kepala}>
        <h1 className={gaya.tajuk}>Akaun Saya</h1>
        <p className={gaya.penerangan}>
          Kemaskini nama penuh, nombor telefon perhubungan, dan tetapan
          notifikasi anda.
        </p>
      </header>

      <Suspense fallback={<KeadaanMemuatkanAkaun />}>
        <KandunganAkaun />
      </Suspense>
    </section>
  );
}