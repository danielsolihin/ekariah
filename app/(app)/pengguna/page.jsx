import { Suspense } from "react";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import JadualPengguna from "./JadualPengguna";
import gaya from "./pengguna.module.css";

async function KandunganSenaraiPengguna() {
  const pentadbir = await wajibPeranan(["pentadbir"]);

  const supabase = await ciptaKlienPelayan();

  const [
    { data: senaraiPengguna, error: ralatPengguna },
    { data: senaraiZon, error: ralatZon },
  ] = await Promise.all([
    supabase.rpc("senarai_pengguna"),
    supabase.from("zon").select("id, nama").order("nama", { ascending: true }),
  ]);

  if (ralatPengguna || ralatZon) {
    return (
      <div role="alert" className={gaya.keadaanRalat}>
        <strong>Ralat memuatkan data pengguna:</strong>{" "}
        {ralatPengguna?.message || ralatZon?.message || "Sila cuba semula."}
      </div>
    );
  }

  const barisPengguna = Array.isArray(senaraiPengguna) ? senaraiPengguna : [];
  const pilihanZon = Array.isArray(senaraiZon) ? senaraiZon : [];

  if (barisPengguna.length === 0) {
    return (
      <div className={gaya.keadaanKosong}>
        Tiada rekod pengguna berdaftar ditemui buat masa ini.
      </div>
    );
  }

  const jumlahPentadbir = barisPengguna.filter(
    (p) => p.peranan === "pentadbir"
  ).length;
  const jumlahPetugas = barisPengguna.filter((p) =>
    ["ajk_kebajikan", "wakil_zon"].includes(p.peranan)
  ).length;

  return (
    <div>
      <div className={gaya.barRingkasan}>
        <span className={gaya.cipRingkasan}>
          Jumlah Berdaftar: <strong>{barisPengguna.length}</strong>
        </span>
        <span className={gaya.cipRingkasan}>
          Pentadbir: <strong>{jumlahPentadbir}</strong>
        </span>
        <span className={gaya.cipRingkasan}>
          AJK &amp; Wakil Zon: <strong>{jumlahPetugas}</strong>
        </span>
      </div>

      <JadualPengguna
        baris={barisPengguna}
        senaraiZon={pilihanZon}
        idPenggunaSemasa={pentadbir.id}
      />
    </div>
  );
}

function KeadaanMemuatkanPengguna() {
  return (
    <div className={gaya.keadaanMuat} aria-live="polite">
      Memuatkan senarai pengguna kariah...
    </div>
  );
}

export default function HalamanPengguna() {
  return (
    <section className={gaya.halaman}>
      <header className={gaya.kepala}>
        <h1 className={gaya.tajuk}>Pengurusan Pengguna &amp; Peranan</h1>
        <p className={gaya.penerangan}>
          Khusus untuk pentadbir sistem bagi menyemak senarai akaun pengguna,
          mengemas kini peranan dan zon kariah, atau memadam akaun tidak aktif.
        </p>
      </header>

      <Suspense fallback={<KeadaanMemuatkanPengguna />}>
        <KandunganSenaraiPengguna />
      </Suspense>
    </section>
  );
}