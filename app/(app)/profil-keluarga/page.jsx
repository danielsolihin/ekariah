import { Suspense } from "react";
import Link from "next/link";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import {
  formatRM,
  kategoriPendapatan,
  perKapita,
  topengKP,
} from "@/lib/kebajikan";
import BorangIsiRumah from "@/components/pendaftaran/BorangIsiRumah";
import gaya from "../isi-rumah/isiRumah.module.css";

const LABEL_KEDIAMAN = {
  milik_sendiri: "Milik Sendiri",
  sewa: "Sewa",
  menumpang: "Menumpang Keluarga",
  kuarters: "Kuarters",
  lain_lain: "Lain-lain",
};

function kelasStatus(status) {
  if (status === "disahkan") return `${gaya.lencana} ${gaya.lencanaDisahkan}`;
  if (status === "tidak_aktif")
    return `${gaya.lencana} ${gaya.lencanaTidakAktif}`;
  return `${gaya.lencana} ${gaya.lencanaMenunggu}`;
}

function labelStatus(status) {
  if (status === "disahkan") return "Disahkan";
  if (status === "tidak_aktif") return "Tidak Aktif";
  return "Menunggu Pengesahan";
}

async function KandunganProfilKeluarga({ searchParams }) {
  const pengguna = await wajibPeranan([
    "pentadbir",
    "ajk_kebajikan",
    "wakil_zon",
    "ahli",
  ]);
  const parameter = await searchParams;
  const modKemaskini = parameter?.kemaskini === "1";

  const supabase = await ciptaKlienPelayan();

  const [{ data: senaraiZon }, { data: rekod, error }] = await Promise.all([
    supabase.from("zon").select("id, nama").order("nama", { ascending: true }),
    supabase
      .from("isi_rumah")
      .select(
        `
        *,
        zon:zon_id (id, nama),
        kebajikan (*),
        tanggungan (*)
      `
      )
      .eq("pemilik_id", pengguna.id)
      .maybeSingle(),
  ]);

  if (error) {
    return (
      <div role="alert" className={gaya.keadaanRalat}>
        Gagal memuatkan profil keluarga: {error.message}
      </div>
    );
  }

  const pilihanZon = Array.isArray(senaraiZon) ? senaraiZon : [];

  // Jika belum ada rekod atau pengguna menekan "Kemas Kini"
  if (!rekod || modKemaskini) {
    const kebajikan = Array.isArray(rekod?.kebajikan)
      ? rekod.kebajikan[0]
      : rekod?.kebajikan;

    const nilaiAwal = rekod
      ? {
          ...(kebajikan || {}),
          ...rekod,
          id: rekod.id,
          tanggungan: Array.isArray(rekod.tanggungan) ? rekod.tanggungan : [],
        }
      : null;

    return (
      <div>
        {modKemaskini && (
          <div style={{ marginBottom: "16px" }}>
            <Link href="/profil-keluarga" className={gaya.butangSekunder}>
              ← Batal Kemas Kini
            </Link>
          </div>
        )}
        <BorangIsiRumah
          senaraiZon={pilihanZon}
          nilaiAwal={nilaiAwal}
          mod="ahli"
          laluanSelepasBerjaya="/profil-keluarga"
        />
      </div>
    );
  }

  const kebajikan = Array.isArray(rekod.kebajikan)
    ? rekod.kebajikan[0]
    : rekod.kebajikan;
  const tanggungan = Array.isArray(rekod.tanggungan) ? rekod.tanggungan : [];
  const pendapatan = Number(kebajikan?.pendapatan_bulanan) || 0;
  const kunciKediaman = rekod.status_kediaman || kebajikan?.status_kediaman;
  const paparanKediaman = LABEL_KEDIAMAN[kunciKediaman] || kunciKediaman || "-";

  return (
    <div>
      <div className={gaya.kad}>
        <div className={gaya.kepalaBaris}>
          <div>
            <h2 className={gaya.tajukSeksyen}>Maklumat Ketua Keluarga</h2>
            <span className={kelasStatus(rekod.status_rekod)}>
              {labelStatus(rekod.status_rekod)}
            </span>
          </div>
          <Link
            href="/profil-keluarga?kemaskini=1"
            className={gaya.butangUtama}
          >
            Kemas Kini Profil
          </Link>
        </div>

        <div className={gaya.gridInfo}>
          <div className={gaya.itemInfo}>
            <strong>Nama Ketua Keluarga</strong>
            {rekod.nama_ketua}
          </div>
          <div className={gaya.itemInfo}>
            <strong>No. KP</strong>
            {topengKP(rekod.no_kp)}
          </div>
          <div className={gaya.itemInfo}>
            <strong>No. Telefon</strong>
            {rekod.telefon}
          </div>
          <div className={gaya.itemInfo}>
            <strong>Zon Kariah</strong>
            {rekod.zon?.nama || "-"}
          </div>
          <div className={gaya.itemInfo}>
            <strong>Alamat</strong>
            {rekod.alamat}
          </div>
          <div className={gaya.itemInfo}>
            <strong>Pekerjaan</strong>
            {rekod.pekerjaan || "-"}
          </div>
        </div>
      </div>

      <div className={gaya.kad}>
        <h2 className={gaya.tajukSeksyen}>Ringkasan Ekonomi &amp; Tanggungan</h2>
        <div className={gaya.gridInfo}>
          <div className={gaya.itemInfo}>
            <strong>Pendapatan Bulanan</strong>
            {formatRM(pendapatan)} ({kategoriPendapatan(pendapatan)})
          </div>
          <div className={gaya.itemInfo}>
            <strong>Pendapatan Per Kapita</strong>
            {formatRM(perKapita(pendapatan, tanggungan.length))}
          </div>
          <div className={gaya.itemInfo}>
            <strong>Bilangan Tanggungan</strong>
            {tanggungan.length} orang
          </div>
          <div className={gaya.itemInfo}>
            <strong>Status Kediaman</strong>
            {paparanKediaman}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HalamanProfilKeluarga({ searchParams }) {
  return (
    <section className={gaya.halaman}>
      <header className={gaya.kepalaBaris}>
        <div>
          <h1 className={gaya.tajuk}>Profil Keluarga Saya</h1>
          <p className={gaya.penerangan}>
            Daftar atau semak maklumat isi rumah anda untuk rekod kariah masjid.
          </p>
        </div>
      </header>

      <Suspense
        fallback={
          <div className={gaya.keadaanMuat}>Memuatkan profil keluarga...</div>
        }
      >
        <KandunganProfilKeluarga searchParams={searchParams} />
      </Suspense>
    </section>
  );
}