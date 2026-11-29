import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import {
  formatRM,
  kategoriPendapatan,
  perKapita,
  topengKP,
  umurDariKP,
  umurDariTarikh,
} from "@/lib/kebajikan";
import BorangIsiRumah from "@/components/pendaftaran/BorangIsiRumah";
import TindakanStatusRekod from "./TindakanStatusRekod";
import ButangCetak from "./ButangCetak";
import gaya from "../isiRumah.module.css";

const REGEX_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

function labelStatusAgihan(status) {
  const peta = {
    dicadang: "Dicadang",
    diluluskan: "Diluluskan",
    diserahkan: "Diserahkan",
    ditolak: "Ditolak",
  };
  return peta[status] || status;
}

function formatTarikhMY(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ms-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

async function KandunganProfilIsiRumah({ params, searchParams }) {
  const pengguna = await wajibPeranan([
    "pentadbir",
    "ajk_kebajikan",
    "wakil_zon",
    "ahli",
  ]);
  const { id } = await params;
  const parameter = await searchParams;
  const modKemaskini = parameter?.kemaskini === "1";
  const tabAktif = parameter?.tab === "bantuan" ? "bantuan" : "profil";

  if (!REGEX_UUID.test(id)) {
    notFound();
  }

  const supabase = await ciptaKlienPelayan();

  const [{ data: senaraiZon }, { data: rekod, error }, { data: sejarahBantuan }] =
    await Promise.all([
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
        .eq("id", id)
        .maybeSingle(),
      supabase
        .from("agihan")
        .select(
          `
          id,
          nilai,
          item,
          status,
          diserahkan_pada,
          diluluskan_pada,
          dicipta_pada,
          catatan,
          program:program_id (id, nama, jenis, sumber, tarikh)
        `
        )
        .eq("isi_rumah_id", id)
        .order("dicipta_pada", { ascending: false }),
    ]);

  if (error) {
    return (
      <div role="alert" className={gaya.keadaanRalat}>
        Gagal memuatkan rekod: {error.message}
      </div>
    );
  }

  if (!rekod) {
    notFound();
  }

  const kebajikan = Array.isArray(rekod.kebajikan)
    ? rekod.kebajikan[0]
    : rekod.kebajikan;
  const tanggungan = Array.isArray(rekod.tanggungan) ? rekod.tanggungan : [];
  const senaraiBantuan = Array.isArray(sejarahBantuan) ? sejarahBantuan : [];
  const bolehKemaskini = [
    "pentadbir",
    "ajk_kebajikan",
    "wakil_zon",
  ].includes(pengguna.peranan);
  const bolehSahkan = ["pentadbir", "ajk_kebajikan"].includes(pengguna.peranan);

  if (modKemaskini && bolehKemaskini) {
    const nilaiAwal = {
      ...(kebajikan || {}),
      ...rekod,
      id: rekod.id,
      tanggungan,
    };

    return (
      <div>
        <div style={{ marginBottom: "16px" }}>
          <Link href={`/isi-rumah/${rekod.id}`} className={gaya.butangSekunder}>
            ← Batal Kemas Kini
          </Link>
        </div>

        <BorangIsiRumah
          senaraiZon={Array.isArray(senaraiZon) ? senaraiZon : []}
          nilaiAwal={nilaiAwal}
          mod="staf"
          laluanSelepasBerjaya={`/isi-rumah/${rekod.id}`}
        />
      </div>
    );
  }

  const pendapatan = Number(kebajikan?.pendapatan_bulanan) || 0;
  const kunciKediaman = rekod.status_kediaman || kebajikan?.status_kediaman;
  const paparanKediaman = LABEL_KEDIAMAN[kunciKediaman] || kunciKediaman || "-";

  return (
    <div>
      <style>{`
        @media print {
          nav, aside, header a, .no-print {
            display: none !important;
          }
          body {
            background: #ffffff !important;
          }
        }
      `}</style>

      {/* TAB NAVIGASI PROFIL / SEJARAH BANTUAN */}
      <div
        className="no-print"
        style={{
          display: "flex",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        <Link
          href={`/isi-rumah/${rekod.id}`}
          className={
            tabAktif === "profil" ? gaya.butangUtama : gaya.butangSekunder
          }
        >
          Profil &amp; Tanggungan
        </Link>
        <Link
          href={`/isi-rumah/${rekod.id}?tab=bantuan`}
          className={
            tabAktif === "bantuan" ? gaya.butangUtama : gaya.butangSekunder
          }
        >
          Sejarah bantuan ({senaraiBantuan.length})
        </Link>
      </div>

      {tabAktif === "bantuan" ? (
        <div className={gaya.kad}>
          <h2 className={gaya.tajukSeksyen}>
            Sejarah Bantuan — {rekod.nama_ketua}
          </h2>

          {senaraiBantuan.length === 0 ? (
            <p>Tiada rekod bantuan direkodkan untuk isi rumah ini.</p>
          ) : (
            <div className={gaya.jadualBungkus}>
              <table className={gaya.jadual}>
                <thead>
                  <tr>
                    <th>Program</th>
                    <th>Jenis / Sumber</th>
                    <th>Nilai</th>
                    <th>Item / Catatan</th>
                    <th>Status</th>
                    <th>Tarikh</th>
                  </tr>
                </thead>
                <tbody>
                  {senaraiBantuan.map((b) => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 600 }}>
                        {b.program?.nama || "-"}
                      </td>
                      <td>
                        {b.program?.jenis || "-"} ({b.program?.sumber || "-"})
                      </td>
                      <td>{formatRM(Number(b.nilai) || 0)}</td>
                      <td>
                        {[b.item, b.catatan].filter(Boolean).join(" — ") || "-"}
                      </td>
                      <td>{labelStatusAgihan(b.status)}</td>
                      <td>
                        {formatTarikhMY(
                          b.diserahkan_pada || b.diluluskan_pada || b.dicipta_pada
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className={gaya.kad}>
            <div
              className={gaya.kepalaBaris}
              style={{ alignItems: "center", gap: "16px" }}
            >
              <div>
                <h2 className={gaya.tajukSeksyen}>{rekod.nama_ketua}</h2>
                <span className={kelasStatus(rekod.status_rekod)}>
                  {labelStatus(rekod.status_rekod)}
                </span>
              </div>

              <div
                className="no-print"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: "10px",
                }}
              >
                <ButangCetak />

                {bolehKemaskini && (
                  <Link
                    href={`/isi-rumah/${rekod.id}?kemaskini=1`}
                    className={gaya.butangUtama}
                    style={{
                      height: "44px",
                      display: "inline-flex",
                      alignItems: "center",
                      padding: "0 16px",
                      margin: 0,
                    }}
                  >
                    Kemaskini Maklumat Profil
                  </Link>
                )}

                {bolehSahkan && (
                  <TindakanStatusRekod
                    isiRumahId={rekod.id}
                    statusSemasa={rekod.status_rekod}
                  />
                )}
              </div>
            </div>

            <div className={gaya.gridInfo}>
              <div className={gaya.itemInfo}>
                <strong>No. KP (Bertopeng)</strong>
                {topengKP(rekod.no_kp)} ({umurDariKP(rekod.no_kp) ?? "-"} tahun)
              </div>
              <div className={gaya.itemInfo}>
                <strong>No. Telefon</strong>
                {rekod.telefon}
              </div>
              <div className={gaya.itemInfo}>
                <strong>Jantina &amp; Status Perkahwinan</strong>
                {rekod.jantina} / {rekod.status_perkahwinan}
              </div>
              <div className={gaya.itemInfo}>
                <strong>Zon Kariah</strong>
                {rekod.zon?.nama || "-"}
              </div>
              <div className={gaya.itemInfo}>
                <strong>Pekerjaan</strong>
                {rekod.pekerjaan || "-"}
              </div>
              <div className={gaya.itemInfo}>
                <strong>Alamat</strong>
                {rekod.alamat}
              </div>
            </div>
          </div>

          <div className={gaya.kad}>
            <h2 className={gaya.tajukSeksyen}>Ekonomi &amp; Kebajikan</h2>
            <div className={gaya.gridInfo}>
              <div className={gaya.itemInfo}>
                <strong>Pendapatan Isi Rumah</strong>
                {formatRM(pendapatan)} ({kategoriPendapatan(pendapatan)})
              </div>
              <div className={gaya.itemInfo}>
                <strong>Per Kapita ({1 + tanggungan.length} ahli)</strong>
                {formatRM(perKapita(pendapatan, tanggungan.length))}
              </div>
              <div className={gaya.itemInfo}>
                <strong>Status Kediaman</strong>
                {paparanKediaman}
              </div>
              <div className={gaya.itemInfo}>
                <strong>Bantuan Diterima</strong>
                {Array.isArray(kebajikan?.bantuan_diterima) &&
                kebajikan.bantuan_diterima.length > 0
                  ? kebajikan.bantuan_diterima.join(", ")
                  : "Tiada"}
              </div>
              <div className={gaya.itemInfo}>
                <strong>Penyakit Kronik</strong>
                {kebajikan?.penyakit_kronik || "Tiada"}
              </div>
              <div className={gaya.itemInfo}>
                <strong>Bil. Anak Yatim</strong>
                {kebajikan?.bil_anak_yatim ?? 0}
              </div>
              <div className={gaya.itemInfo}>
                <strong>Indikator Khas</strong>
                {[
                  kebajikan?.ketua_oku && "Ketua OKU",
                  kebajikan?.ada_terlantar && "Ahli Terlantar",
                  kebajikan?.ibu_tunggal && "Ibu Tunggal",
                  kebajikan?.tinggal_sendiri && "Tinggal Sendiri",
                  kebajikan?.mualaf && "Mualaf",
                ]
                  .filter(Boolean)
                  .join(", ") || "Tiada"}
              </div>
              <div className={gaya.itemInfo}>
                <strong>Catatan</strong>
                {kebajikan?.catatan || "-"}
              </div>
            </div>
          </div>

          <div className={gaya.kad}>
            <h2 className={gaya.tajukSeksyen}>
              Senarai Tanggungan ({tanggungan.length})
            </h2>
            {tanggungan.length === 0 ? (
              <p>Tiada tanggungan direkodkan.</p>
            ) : (
              <div className={gaya.jadualBungkus}>
                <table className={gaya.jadual}>
                  <thead>
                    <tr>
                      <th>Nama</th>
                      <th>Hubungan</th>
                      <th>Umur</th>
                      <th>Pendidikan / Pekerjaan</th>
                      <th>OKU</th>
                      <th>Penyakit Kronik</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tanggungan.map((t) => (
                      <tr key={t.id}>
                        <td>{t.nama}</td>
                        <td>{t.hubungan}</td>
                        <td>{umurDariTarikh(t.tarikh_lahir) ?? "-"} tahun</td>
                        <td>{t.pendidikan_pekerjaan || "-"}</td>
                        <td>{t.oku ? "Ya" : "Tidak"}</td>
                        <td>{t.penyakit_kronik || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function HalamanDetailIsiRumah({ params, searchParams }) {
  return (
    <section className={gaya.halaman}>
      <header className={gaya.kepalaBaris}>
        <div>
          <h1 className={gaya.tajuk}>Profil Penuh Isi Rumah</h1>
        </div>
        <Link href="/isi-rumah" className={gaya.butangSekunder}>
          ← Kembali ke Senarai
        </Link>
      </header>

      <Suspense
        fallback={
          <div className={gaya.keadaanMuat}>Memuatkan profil penuh...</div>
        }
      >
        <KandunganProfilIsiRumah params={params} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}