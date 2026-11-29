"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  formatRM,
  TETAPAN_INDEKS_LALAI,
  topengKP,
} from "@/lib/kebajikan";
import {
  kemaskiniLawatan,
  kemaskiniTetapanIndeks,
  padamLawatan,
  simpanLawatan,
} from "./actions";
import gaya from "./kebajikan.module.css";

function kelasSkor(tahap) {
  if (tahap === "Kritikal") return `${gaya.lencana} ${gaya.skorKritikal}`;
  if (tahap === "Tinggi") return `${gaya.lencana} ${gaya.skorTinggi}`;
  if (tahap === "Sederhana") return `${gaya.lencana} ${gaya.skorSederhana}`;
  return `${gaya.lencana} ${gaya.skorRendah}`;
}

function kelasKategori(kat) {
  if (kat === "B40") return `${gaya.lencana} ${gaya.lencanaB40}`;
  if (kat === "M40") return `${gaya.lencana} ${gaya.lencanaM40}`;
  return `${gaya.lencana} ${gaya.lencanaT20}`;
}

function dapatkanTarikh90HariLalu() {
  const tarikh = new Date();
  tarikh.setDate(tarikh.getDate() - 90);
  return tarikh.toISOString().slice(0, 10);
}

function belumDilawati90Hari(tarikhTerakhir, sempadan90Hari) {
  if (!tarikhTerakhir) return true;
  return String(tarikhTerakhir).slice(0, 10) < sempadan90Hari;
}

export default function DirektoriKebajikan({
  senaraiProfil = [],
  senaraiZon = [],
  petaLawatan = {},
  tetapanAwal = TETAPAN_INDEKS_LALAI,
  adalahPentadbir = false,
}) {
  const router = useRouter();
  const [tapisanAktif, setTapisanAktif] = useState("semua");
  const [carian, setCarian] = useState("");
  const [susunan, setSusunan] = useState("skor");
  const [profilDipilihId, setProfilDipilihId] = useState(null);
  const [sempadan90Hari] = useState(() => dapatkanTarikh90HariLalu());

  const [lawatanTempatan, setLawatanTempatan] = useState(petaLawatan);
  const [asalPetaLawatan, setAsalPetaLawatan] = useState(petaLawatan);
  if (petaLawatan !== asalPetaLawatan) {
    setAsalPetaLawatan(petaLawatan);
    setLawatanTempatan(petaLawatan);
  }

  // Keadaan laci tetapan Haddul Kifayah (Pentadbir)
  const [bukaLaciTetapan, setBukaLaciTetapan] = useState(false);
  const [borangTetapan, setBorangTetapan] = useState(() => ({
    ...TETAPAN_INDEKS_LALAI,
    ...(tetapanAwal || {}),
  }));
  const [asalTetapan, setAsalTetapan] = useState(tetapanAwal);
  if (tetapanAwal !== asalTetapan) {
    setAsalTetapan(tetapanAwal);
    setBorangTetapan({
      ...TETAPAN_INDEKS_LALAI,
      ...(tetapanAwal || {}),
    });
  }

  const [sedangSimpanTetapan, setSedangSimpanTetapan] = useState(false);
  const [notisTetapan, setNotisTetapan] = useState({ jenis: "", mesej: "" });

  // Keadaan borang tambah / kemaskini lawatan dalam laci profil
  const [bukaBorangLawatan, setBukaBorangLawatan] = useState(false);
  const [lawatanSuntingId, setLawatanSuntingId] = useState(null);
  const [tarikhLawatan, setTarikhLawatan] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [tujuanLawatan, setTujuanLawatan] = useState("");
  const [catatanLawatan, setCatatanLawatan] = useState("");
  const [tindakanSusulan, setTindakanSusulan] = useState("");
  const [tarikhSusulan, setTarikhSusulan] = useState("");
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const [notisLawatan, setNotisLawatan] = useState({ jenis: "", mesej: "" });

  const pilTapisan = useMemo(() => {
    const asas = [
      {
        kunci: "semua",
        label: "Semua",
        bilangan: senaraiProfil.length,
      },
      {
        kunci: "calon_asnaf",
        label: "Calon Asnaf",
        bilangan: senaraiProfil.filter((p) => Boolean(p.calon_asnaf)).length,
      },
      {
        kunci: "b40",
        label: "B40",
        bilangan: senaraiProfil.filter((p) => p.kategori === "B40").length,
      },
      {
        kunci: "ibu_tunggal",
        label: "Ibu Tunggal",
        bilangan: senaraiProfil.filter(
          (p) => p.ibu_tunggal || p.status_perkahwinan === "ibu_tunggal"
        ).length,
      },
      {
        kunci: "warga_emas",
        label: "Warga Emas",
        bilangan: senaraiProfil.filter((p) => (p.bil_warga_emas || 0) > 0)
          .length,
      },
      {
        kunci: "oku",
        label: "OKU",
        bilangan: senaraiProfil.filter((p) => (p.bil_oku || 0) > 0).length,
      },
      {
        kunci: "penyakit_kronik",
        label: "Penyakit Kronik",
        bilangan: senaraiProfil.filter(
          (p) =>
            Boolean((p.penyakit_kronik || "").trim()) ||
            (Array.isArray(p.sebab) &&
              p.sebab.some((s) => s.toLowerCase().includes("penyakit kronik")))
        ).length,
      },
      {
        kunci: "anak_yatim",
        label: "Anak Yatim",
        bilangan: senaraiProfil.filter((p) => (p.bil_anak_yatim || 0) > 0)
          .length,
      },
      {
        kunci: "kritikal_tinggi",
        label: "Kritikal & Tinggi",
        bilangan: senaraiProfil.filter((p) =>
          ["Kritikal", "Tinggi"].includes(p.tahap)
        ).length,
      },
      {
        kunci: "belum_dilawati",
        label: "Belum Dilawati > 90 Hari",
        bilangan: senaraiProfil.filter((p) => {
          const terkini =
            lawatanTempatan[p.id]?.[0]?.tarikh || p.tarikh_lawatan_terakhir;
          return belumDilawati90Hari(terkini, sempadan90Hari);
        }).length,
      },
    ];

    const pilZon = senaraiZon.map((z) => ({
      kunci: `zon:${z.id}`,
      label: z.nama,
      bilangan: senaraiProfil.filter((p) => p.zon_id === z.id).length,
    }));

    return [...asas, ...pilZon];
  }, [senaraiProfil, senaraiZon, lawatanTempatan, sempadan90Hari]);

  const senaraiDitapis = useMemo(() => {
    const kata = carian.trim().toLowerCase();

    const hasil = senaraiProfil.filter((p) => {
      if (tapisanAktif === "calon_asnaf" && !p.calon_asnaf) return false;
      if (tapisanAktif === "b40" && p.kategori !== "B40") return false;
      if (
        tapisanAktif === "ibu_tunggal" &&
        !(p.ibu_tunggal || p.status_perkahwinan === "ibu_tunggal")
      )
        return false;
      if (tapisanAktif === "warga_emas" && (p.bil_warga_emas || 0) === 0)
        return false;
      if (tapisanAktif === "oku" && (p.bil_oku || 0) === 0) return false;
      if (
        tapisanAktif === "penyakit_kronik" &&
        !(
          Boolean((p.penyakit_kronik || "").trim()) ||
          (Array.isArray(p.sebab) &&
            p.sebab.some((s) => s.toLowerCase().includes("penyakit kronik")))
        )
      )
        return false;
      if (tapisanAktif === "anak_yatim" && (p.bil_anak_yatim || 0) === 0)
        return false;
      if (
        tapisanAktif === "kritikal_tinggi" &&
        !["Kritikal", "Tinggi"].includes(p.tahap)
      )
        return false;
      if (tapisanAktif === "belum_dilawati") {
        const terkini =
          lawatanTempatan[p.id]?.[0]?.tarikh || p.tarikh_lawatan_terakhir;
        if (!belumDilawati90Hari(terkini, sempadan90Hari)) return false;
      }
      if (tapisanAktif.startsWith("zon:")) {
        const zonId = tapisanAktif.slice(4);
        if (p.zon_id !== zonId) return false;
      }

      if (kata) {
        const padanNama = (p.nama_ketua || "").toLowerCase().includes(kata);
        const padanAlamat = (p.alamat || "").toLowerCase().includes(kata);
        const padanKp = (p.no_kp || "").toLowerCase().includes(kata);
        if (!padanNama && !padanAlamat && !padanKp) return false;
      }

      return true;
    });

    return [...hasil].sort((a, b) => {
      if (susunan === "skor") {
        return (b.skor || 0) - (a.skor || 0);
      }
      if (susunan === "per_kapita") {
        return (Number(a.per_kapita) || 0) - (Number(b.per_kapita) || 0);
      }
      if (susunan === "nama") {
        return (a.nama_ketua || "").localeCompare(b.nama_ketua || "", "ms");
      }
      return new Date(b.dicipta_pada || 0) - new Date(a.dicipta_pada || 0);
    });
  }, [senaraiProfil, tapisanAktif, carian, susunan, lawatanTempatan, sempadan90Hari]);

  const profilDipilih = useMemo(
    () => senaraiProfil.find((p) => p.id === profilDipilihId) || null,
    [senaraiProfil, profilDipilihId]
  );

  function kosongkanBorangLawatan() {
    setLawatanSuntingId(null);
    setTarikhLawatan(new Date().toISOString().slice(0, 10));
    setTujuanLawatan("");
    setCatatanLawatan("");
    setTindakanSusulan("");
    setTarikhSusulan("");
  }

  function bukaPanelProfil(id) {
    setProfilDipilihId(id);
    setBukaBorangLawatan(false);
    kosongkanBorangLawatan();
    setNotisLawatan({ jenis: "", mesej: "" });
  }

  function mulaSuntingLawatan(lw) {
    setLawatanSuntingId(lw.id);
    setTarikhLawatan(lw.tarikh || new Date().toISOString().slice(0, 10));
    setTujuanLawatan(lw.tujuan || "");
    setCatatanLawatan(lw.catatan || "");
    setTindakanSusulan(lw.tindakan_susulan || "");
    setTarikhSusulan(lw.tarikh_susulan || "");
    setBukaBorangLawatan(true);
    setNotisLawatan({ jenis: "", mesej: "" });
  }

  async function kendaliSimpanLawatan(e) {
    e.preventDefault();
    if (!profilDipilih) return;

    setSedangSimpan(true);
    setNotisLawatan({ jenis: "", mesej: "" });

    try {
      if (lawatanSuntingId) {
        const keputusan = await kemaskiniLawatan({
          id: lawatanSuntingId,
          isi_rumah_id: profilDipilih.id,
          tarikh: tarikhLawatan,
          tujuan: tujuanLawatan,
          catatan: catatanLawatan,
          tindakan_susulan: tindakanSusulan,
          tarikh_susulan: tarikhSusulan,
        });

        setNotisLawatan({
          jenis: keputusan.status,
          mesej: keputusan.mesej,
        });

        if (keputusan.status === "berjaya" && keputusan.rekod) {
          setLawatanTempatan((semasa) => ({
            ...semasa,
            [profilDipilih.id]: (semasa[profilDipilih.id] || []).map((item) =>
              item.id === lawatanSuntingId
                ? { ...item, ...keputusan.rekod }
                : item
            ),
          }));
          kosongkanBorangLawatan();
          setBukaBorangLawatan(false);
          router.refresh();
        }
      } else {
        const keputusan = await simpanLawatan({
          isi_rumah_id: profilDipilih.id,
          tarikh: tarikhLawatan,
          tujuan: tujuanLawatan,
          catatan: catatanLawatan,
          tindakan_susulan: tindakanSusulan,
          tarikh_susulan: tarikhSusulan,
        });

        setNotisLawatan({
          jenis: keputusan.status,
          mesej: keputusan.mesej,
        });

        if (keputusan.status === "berjaya") {
          if (keputusan.rekod) {
            setLawatanTempatan((semasa) => ({
              ...semasa,
              [profilDipilih.id]: [
                keputusan.rekod,
                ...(semasa[profilDipilih.id] || []),
              ],
            }));
          }
          kosongkanBorangLawatan();
          setBukaBorangLawatan(false);
          router.refresh();
        }
      }
    } catch {
      setNotisLawatan({
        jenis: "ralat",
        mesej: "Ralat sambungan berlaku semasa menyimpan lawatan.",
      });
    } finally {
      setSedangSimpan(false);
    }
  }

  async function kendaliPadamLawatan(lawatanId) {
    if (!profilDipilih) return;
    const sah = window.confirm(
      "Adakah anda pasti mahu memadam rekod lawatan ini?"
    );
    if (!sah) return;

    setNotisLawatan({ jenis: "", mesej: "" });

    try {
      const keputusan = await padamLawatan(lawatanId, profilDipilih.id);
      setNotisLawatan({
        jenis: keputusan.status,
        mesej: keputusan.mesej,
      });

      if (keputusan.status === "berjaya") {
        setLawatanTempatan((semasa) => ({
          ...semasa,
          [profilDipilih.id]: (semasa[profilDipilih.id] || []).filter(
            (item) => item.id !== lawatanId
          ),
        }));
        if (lawatanSuntingId === lawatanId) {
          kosongkanBorangLawatan();
          setBukaBorangLawatan(false);
        }
        router.refresh();
      }
    } catch {
      setNotisLawatan({
        jenis: "ralat",
        mesej: "Ralat berlaku semasa memadam rekod lawatan.",
      });
    }
  }

  function ubahTetapan(medan, nilai) {
    setNotisTetapan({ jenis: "", mesej: "" });
    setBorangTetapan((semasa) => ({
      ...semasa,
      [medan]: nilai,
    }));
  }

  async function kendaliSimpanTetapan(e) {
    e.preventDefault();
    setSedangSimpanTetapan(true);
    setNotisTetapan({ jenis: "", mesej: "" });

    try {
      const keputusan = await kemaskiniTetapanIndeks(borangTetapan);
      setNotisTetapan({
        jenis: keputusan.status,
        mesej: keputusan.mesej,
      });
      if (keputusan.status === "berjaya") {
        router.refresh();
      }
    } catch {
      setNotisTetapan({
        jenis: "ralat",
        mesej: "Ralat sambungan berlaku semasa mengemas kini tetapan.",
      });
    } finally {
      setSedangSimpanTetapan(false);
    }
  }

  const sejarahLawatanDipilih = profilDipilih
    ? lawatanTempatan[profilDipilih.id] || []
    : [];

  return (
    <div className={gaya.halaman}>
      {/* RINGKASAN KADAR HADDUL KIFAYAH SEMASA & BUTANG TETAPAN PENTADBIR */}
      <div className={gaya.barInfoKifayah}>
        <div style={{ fontSize: "0.9rem", color: "#111827" }}>
          <strong>Kadar Semasa Selangor:</strong> Asas Ketua{" "}
          {formatRM(borangTetapan.hk_ketua_asas)} • Tambahan Sewa{" "}
          {formatRM(borangTetapan.hk_tambahan_sewa)} • Ambang B40{" "}
          {formatRM(borangTetapan.ambang_b40)}
        </div>

        {adalahPentadbir && (
          <button
            type="button"
            onClick={() => {
              setBukaLaciTetapan(true);
              setNotisTetapan({ jenis: "", mesej: "" });
            }}
            className={gaya.butangSekunder}
          >
            Tetapan Kadar Haddul Kifayah
          </button>
        )}
      </div>

      {/* BAR PIL TAPISAN BERLENCANA BILANGAN */}
      <div className={gaya.barPil} role="tablist" aria-label="Tapisan kebajikan">
        {pilTapisan.map((pil) => {
          const aktif = tapisanAktif === pil.kunci;
          return (
            <button
              key={pil.kunci}
              type="button"
              onClick={() => setTapisanAktif(pil.kunci)}
              className={aktif ? `${gaya.pil} ${gaya.pilAktif}` : gaya.pil}
            >
              <span>{pil.label}</span>
              <span className={gaya.lencanaBil}>{pil.bilangan}</span>
            </button>
          );
        })}
      </div>

      {/* BAR CARIAN & SUSUNAN */}
      <div className={gaya.barKawalan}>
        <input
          type="search"
          value={carian}
          onChange={(e) => setCarian(e.target.value)}
          placeholder="Cari nama ketua keluarga, alamat, atau No. KP..."
          className={gaya.input}
          aria-label="Cari profil kebajikan"
        />

        <select
          value={susunan}
          onChange={(e) => setSusunan(e.target.value)}
          className={gaya.pilih}
          aria-label="Susun mengikut"
        >
          <option value="skor">Susun: Skor Tertinggi</option>
          <option value="per_kapita">Susun: Per Kapita Terendah</option>
          <option value="nama">Susun: Nama (A–Z)</option>
          <option value="terbaru">Susun: Pendaftaran Terbaru</option>
        </select>
      </div>

      {/* JADUAL DIREKTORI KEBAJIKAN */}
      {senaraiDitapis.length === 0 ? (
        <div className={gaya.keadaanKosong}>
          Tiada profil kebajikan ditemui mengikut tapisan semasa.
        </div>
      ) : (
        <div className={gaya.jadualBungkus}>
          <table className={gaya.jadual}>
            <thead>
              <tr>
                <th style={{ width: "54px", textAlign: "center" }}>Bil.</th>
                <th>Nama Ketua Keluarga</th>
                <th>Zon</th>
                <th>Ahli</th>
                <th>Pendapatan</th>
                <th>Per Kapita</th>
                <th>Kategori</th>
                <th>Penanda Kebajikan</th>
                <th>Skor</th>
              </tr>
            </thead>
            <tbody>
              {senaraiDitapis.map((item, idx) => (
                <tr
                  key={item.id}
                  className={gaya.barisKlik}
                  onClick={() => bukaPanelProfil(item.id)}
                >
                  <td
                    style={{
                      textAlign: "center",
                      fontWeight: 700,
                      color: "var(--teks-sederhana, #4b5563)",
                    }}
                  >
                    {idx + 1}
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: "#111827" }}>
                      {item.nama_ketua}
                    </div>
                    <div
                      style={{
                        fontSize: "0.83rem",
                        color: "var(--teks-sederhana, #4b5563)",
                        marginTop: "2px",
                      }}
                    >
                      {item.alamat}
                    </div>
                  </td>
                  <td>{item.nama_zon || "-"}</td>
                  <td>{item.bil_ahli} org</td>
                  <td>{formatRM(item.pendapatan_bulanan)}</td>
                  <td>{formatRM(item.per_kapita)}</td>
                  <td>
                    <span className={kelasKategori(item.kategori)}>
                      {item.kategori}
                    </span>
                  </td>
                  <td>
                    <div className={gaya.kumpulanLencana}>
                      {item.calon_asnaf && (
                        <span className={`${gaya.lencana} ${gaya.lencanaAsnaf}`}>
                          Calon {item.calon_asnaf}
                        </span>
                      )}
                      {(item.ibu_tunggal ||
                        item.status_perkahwinan === "ibu_tunggal") && (
                        <span
                          className={`${gaya.lencana} ${gaya.lencanaPenanda}`}
                        >
                          Ibu Tunggal
                        </span>
                      )}
                      {(item.bil_oku || 0) > 0 && (
                        <span
                          className={`${gaya.lencana} ${gaya.lencanaPenanda}`}
                        >
                          OKU ({item.bil_oku})
                        </span>
                      )}
                      {(item.bil_warga_emas || 0) > 0 && (
                        <span
                          className={`${gaya.lencana} ${gaya.lencanaPenanda}`}
                        >
                          Warga Emas ({item.bil_warga_emas})
                        </span>
                      )}
                      {item.ada_terlantar && (
                        <span
                          className={`${gaya.lencana} ${gaya.lencanaPenanda}`}
                        >
                          Terlantar
                        </span>
                      )}
                      {(item.bil_anak_yatim || 0) > 0 && (
                        <span
                          className={`${gaya.lencana} ${gaya.lencanaPenanda}`}
                        >
                          Anak Yatim ({item.bil_anak_yatim})
                        </span>
                      )}
                      {item.mualaf && (
                        <span
                          className={`${gaya.lencana} ${gaya.lencanaPenanda}`}
                        >
                          Mualaf
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className={kelasSkor(item.tahap)}>
                      {item.skor} • {item.tahap}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* NOTA KAKI RASMI */}
      <div className={gaya.notaKaki}>
        <strong>Nota Penting:</strong> Pengiraan indeks keperluan dan label{" "}
        <em>Calon Asnaf</em> dalam sistem ini adalah rujukan dalaman kariah
        berasaskan garis panduan <em>Haddul Kifayah</em> Negeri Selangor. Status
        asnaf rasmi ditentukan sepenuhnya oleh{" "}
        <strong>
          Lembaga Zakat Selangor (LZS) / Majlis Agama Islam Negeri (MAIN)
        </strong>
        .
      </div>

      {/* PANEL SISI / LACI PROFIL KEBAJIKAN & LAWATAN */}
      {profilDipilih && (
        <div
          className={gaya.latarLaci}
          onClick={(e) => {
            if (e.target === e.currentTarget) setProfilDipilihId(null);
          }}
        >
          <aside className={gaya.laci} aria-label="Panel profil kebajikan">
            <div className={gaya.kepalaBaris}>
              <div>
                <h2 style={{ margin: 0, fontSize: "1.25rem" }}>
                  {profilDipilih.nama_ketua}
                </h2>
                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: "0.88rem",
                    color: "var(--teks-sederhana, #4b5563)",
                  }}
                >
                  {topengKP(profilDipilih.no_kp)} • {profilDipilih.telefon} •{" "}
                  {profilDipilih.nama_zon || "-"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProfilDipilihId(null)}
                className={gaya.butangSekunder}
              >
                Tutup ✕
              </button>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                alignItems: "center",
              }}
            >
              <span className={kelasSkor(profilDipilih.tahap)}>
                Skor {profilDipilih.skor}/100 ({profilDipilih.tahap})
              </span>
              <span className={kelasKategori(profilDipilih.kategori)}>
                {profilDipilih.kategori}
              </span>
              {profilDipilih.calon_asnaf && (
                <span className={`${gaya.lencana} ${gaya.lencanaAsnaf}`}>
                  Calon {profilDipilih.calon_asnaf}
                </span>
              )}
              <Link
                href={`/isi-rumah/${profilDipilih.id}`}
                className={gaya.butangSekunder}
                style={{ marginLeft: "auto" }}
              >
                Profil Penuh →
              </Link>
            </div>

            {/* RINGKASAN HADDUL KIFAYAH SELANGOR */}
            <div className={gaya.seksyenLaci}>
              <h3 className={gaya.tajukSeksyen}>
                Penilaian Haddul Kifayah Selangor
              </h3>
              <p style={{ margin: "0 0 6px", fontSize: "0.92rem" }}>
                <strong>Pendapatan Bulanan:</strong>{" "}
                {formatRM(profilDipilih.pendapatan_bulanan)} (Per Kapita:{" "}
                {formatRM(profilDipilih.per_kapita)})
              </p>
              <p style={{ margin: 0, fontSize: "0.92rem" }}>
                <strong>Anggaran Haddul Kifayah:</strong>{" "}
                {formatRM(profilDipilih.haddul_kifayah)} (Nisbah kecukupan:{" "}
                <strong>{profilDipilih.peratus_kifayah}%</strong>)
              </p>
            </div>

            {/* PECAHAN SEBAB SKOR */}
            <div className={gaya.seksyenLaci}>
              <h3 className={gaya.tajukSeksyen}>
                Sebab Pemberat Skor ({profilDipilih.skor} mata)
              </h3>
              {Array.isArray(profilDipilih.sebab) &&
              profilDipilih.sebab.length > 0 ? (
                <ul className={gaya.senaraiSebab}>
                  {profilDipilih.sebab.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ margin: 0, fontSize: "0.9rem" }}>
                  Tiada faktor pemberat kebajikan direkodkan.
                </p>
              )}
            </div>

            {/* SEJARAH LAWATAN & BORANG REKOD LAWATAN */}
            <div className={gaya.seksyenLaci}>
              <div
                className={gaya.kepalaBaris}
                style={{ marginBottom: "12px" }}
              >
                <h3 className={gaya.tajukSeksyen} style={{ margin: 0 }}>
                  Sejarah Lawatan ({sejarahLawatanDipilih.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    if (bukaBorangLawatan) {
                      setBukaBorangLawatan(false);
                      kosongkanBorangLawatan();
                    } else {
                      kosongkanBorangLawatan();
                      setBukaBorangLawatan(true);
                    }
                    setNotisLawatan({ jenis: "", mesej: "" });
                  }}
                  className={gaya.butangUtama}
                  style={{ minHeight: "38px", padding: "6px 12px" }}
                >
                  {bukaBorangLawatan ? "Batal" : "+ Rekod Lawatan"}
                </button>
              </div>

              {notisLawatan.jenis === "berjaya" && (
                <div
                  role="status"
                  className={gaya.notisBerjaya}
                  style={{ marginBottom: "12px" }}
                >
                  {notisLawatan.mesej}
                </div>
              )}
              {notisLawatan.jenis === "ralat" && (
                <div
                  role="alert"
                  className={gaya.notisRalat}
                  style={{ marginBottom: "12px" }}
                >
                  {notisLawatan.mesej}
                </div>
              )}

              {bukaBorangLawatan && (
                <form
                  onSubmit={kendaliSimpanLawatan}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                    marginBottom: "16px",
                    padding: "12px",
                    background: "#ffffff",
                    borderRadius: "var(--radius-kawalan, 8px)",
                    border: "1px solid var(--sempadan, #d1d5db)",
                  }}
                >
                  <div style={{ fontWeight: 700, color: "#14532d" }}>
                    {lawatanSuntingId
                      ? "Kemaskini Rekod Lawatan"
                      : "Tambah Rekod Lawatan Baharu"}
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontWeight: 600,
                        fontSize: "0.88rem",
                        marginBottom: "4px",
                      }}
                    >
                      Tarikh Lawatan
                    </label>
                    <input
                      type="date"
                      value={tarikhLawatan}
                      onChange={(e) => setTarikhLawatan(e.target.value)}
                      className={gaya.input}
                      required
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontWeight: 600,
                        fontSize: "0.88rem",
                        marginBottom: "4px",
                      }}
                    >
                      Tujuan Lawatan
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Ziarah siasatan asnaf / serahan bakul makanan"
                      value={tujuanLawatan}
                      onChange={(e) => setTujuanLawatan(e.target.value)}
                      className={gaya.input}
                      required
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontWeight: 600,
                        fontSize: "0.88rem",
                        marginBottom: "4px",
                      }}
                    >
                      Catatan Hasil Lawatan
                    </label>
                    <textarea
                      placeholder="Dapatan semasa lawatan ke rumah..."
                      value={catatanLawatan}
                      onChange={(e) => setCatatanLawatan(e.target.value)}
                      className={gaya.teksKawasan}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontWeight: 600,
                        fontSize: "0.88rem",
                        marginBottom: "4px",
                      }}
                    >
                      Tindakan Susulan (jika perlu)
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Rujuk borang permohonan LZS / bantuan bulanan"
                      value={tindakanSusulan}
                      onChange={(e) => setTindakanSusulan(e.target.value)}
                      className={gaya.input}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontWeight: 600,
                        fontSize: "0.88rem",
                        marginBottom: "4px",
                      }}
                    >
                      Tarikh Susulan (jika ada)
                    </label>
                    <input
                      type="date"
                      value={tarikhSusulan}
                      onChange={(e) => setTarikhSusulan(e.target.value)}
                      className={gaya.input}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sedangSimpan}
                    className={gaya.butangUtama}
                  >
                    {sedangSimpan
                      ? "Menyimpan..."
                      : lawatanSuntingId
                      ? "Kemaskini Rekod Lawatan"
                      : "Simpan Rekod Lawatan"}
                  </button>
                </form>
              )}

              {sejarahLawatanDipilih.length === 0 ? (
                <p style={{ margin: 0, fontSize: "0.9rem" }}>
                  Belum ada lawatan kebajikan direkodkan untuk keluarga ini.
                </p>
              ) : (
                sejarahLawatanDipilih.map((lw) => (
                  <div key={lw.id} className={gaya.kadLawatan}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                        fontSize: "0.85rem",
                        color: "var(--teks-sederhana, #4b5563)",
                        marginBottom: "6px",
                      }}
                    >
                      <div>
                        <strong>{lw.tarikh}</strong> • Oleh:{" "}
                        {lw.nama_pelawat || "AJK / Staf"}
                      </div>

                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          type="button"
                          onClick={() => mulaSuntingLawatan(lw)}
                          className={gaya.butangKecil}
                        >
                          Kemaskini
                        </button>
                        <button
                          type="button"
                          onClick={() => kendaliPadamLawatan(lw.id)}
                          className={gaya.butangBahayaKecil}
                        >
                          Padam
                        </button>
                      </div>
                    </div>

                    <div style={{ fontWeight: 600, marginBottom: "4px" }}>
                      {lw.tujuan}
                    </div>
                    {lw.catatan && (
                      <p style={{ margin: "0 0 6px", fontSize: "0.9rem" }}>
                        {lw.catatan}
                      </p>
                    )}
                    {lw.tindakan_susulan && (
                      <div
                        style={{
                          fontSize: "0.84rem",
                          color: "#92400e",
                          background: "#fef3c7",
                          padding: "4px 8px",
                          borderRadius: "6px",
                        }}
                      >
                        <strong>Susulan:</strong> {lw.tindakan_susulan}
                        {lw.tarikh_susulan ? ` (${lw.tarikh_susulan})` : ""}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {/* PANEL LACI TETAPAN KADAR HADDUL KIFAYAH & PEMBERAT (PENTADBIR) */}
      {bukaLaciTetapan && adalahPentadbir && (
        <div
          className={gaya.latarLaci}
          onClick={(e) => {
            if (e.target === e.currentTarget) setBukaLaciTetapan(false);
          }}
        >
          <aside
            className={gaya.laci}
            aria-label="Tetapan kadar Haddul Kifayah"
          >
            <div className={gaya.kepalaBaris}>
              <div>
                <h2 style={{ margin: 0, fontSize: "1.25rem" }}>
                  Tetapan Kadar Haddul Kifayah
                </h2>
                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: "0.86rem",
                    color: "#4b5563",
                  }}
                >
                  Kemas kini kadar garis kemiskinan Selangor &amp; pemberat skor
                  kebajikan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBukaLaciTetapan(false)}
                className={gaya.butangSekunder}
              >
                Tutup ✕
              </button>
            </div>

            {notisTetapan.jenis === "berjaya" && (
              <div role="status" className={gaya.notisBerjaya}>
                {notisTetapan.mesej}
              </div>
            )}
            {notisTetapan.jenis === "ralat" && (
              <div role="alert" className={gaya.notisRalat}>
                {notisTetapan.mesej}
              </div>
            )}

            <form
              onSubmit={kendaliSimpanTetapan}
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              {/* SEKSYEN A: AMBANG KATEGORI PENDAPATAN SELANGOR (3 LAJUR) */}
              <div className={gaya.seksyenLaci}>
                <h3 className={gaya.tajukSeksyen}>
                  1. Had Pendapatan Kategori Isi Rumah Selangor (RM)
                </h3>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                    gap: "12px",
                  }}
                >
                  <div>
                    <label className={gaya.labelKecil}>Had Atas B40 (RM)</label>
                    <input
                      type="number"
                      step="50"
                      value={borangTetapan.ambang_b40}
                      onChange={(e) =>
                        ubahTetapan("ambang_b40", e.target.value)
                      }
                      className={gaya.input}
                      required
                    />
                    <small style={{ color: "#4b5563", fontSize: "0.76rem" }}>
                      RM 0 – RM{" "}
                      {Number(borangTetapan.ambang_b40 || 0).toLocaleString()}
                    </small>
                  </div>

                  <div>
                    <label className={gaya.labelKecil}>Had Atas M40 (RM)</label>
                    <input
                      type="number"
                      step="50"
                      value={borangTetapan.ambang_m40}
                      onChange={(e) =>
                        ubahTetapan("ambang_m40", e.target.value)
                      }
                      className={gaya.input}
                      required
                    />
                    <small style={{ color: "#4b5563", fontSize: "0.76rem" }}>
                      RM{" "}
                      {(
                        Number(borangTetapan.ambang_b40 || 0) + 1
                      ).toLocaleString()}{" "}
                      – RM{" "}
                      {Number(borangTetapan.ambang_m40 || 0).toLocaleString()}
                    </small>
                  </div>

                  <div>
                    <label className={gaya.labelKecil}>
                      Kategori T20 (Auto)
                    </label>
                    <input
                      type="text"
                      value={`≥ RM ${(
                        Number(borangTetapan.ambang_m40 || 0) + 1
                      ).toLocaleString()}`}
                      readOnly
                      disabled
                      className={gaya.input}
                      style={{
                        backgroundColor: "#f3f4f6",
                        color: "#374151",
                        fontWeight: 600,
                        cursor: "not-allowed",
                      }}
                    />
                    <small style={{ color: "#4b5563", fontSize: "0.76rem" }}>
                      Tiada had maksimum (terbuka)
                    </small>
                  </div>
                </div>
              </div>

              {/* SEKSYEN B: KADAR ASAS HADDUL KIFAYAH (RM) */}
              <div className={gaya.seksyenLaci}>
                <h3 className={gaya.tajukSeksyen}>
                  2. Kadar Bulanan Haddul Kifayah LZS (RM)
                </h3>
                <div className={gaya.gridDua}>
                  <div>
                    <label className={gaya.labelKecil}>
                      Asas Ketua Keluarga
                    </label>
                    <input
                      type="number"
                      step="10"
                      value={borangTetapan.hk_ketua_asas}
                      onChange={(e) =>
                        ubahTetapan("hk_ketua_asas", e.target.value)
                      }
                      className={gaya.input}
                      required
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Tambahan Rumah Sewa
                    </label>
                    <input
                      type="number"
                      step="10"
                      value={borangTetapan.hk_tambahan_sewa}
                      onChange={(e) =>
                        ubahTetapan("hk_tambahan_sewa", e.target.value)
                      }
                      className={gaya.input}
                      required
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Dewasa Bekerja (≥18 thn)
                    </label>
                    <input
                      type="number"
                      step="10"
                      value={borangTetapan.hk_dewasa_bekerja}
                      onChange={(e) =>
                        ubahTetapan("hk_dewasa_bekerja", e.target.value)
                      }
                      className={gaya.input}
                      required
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Dewasa Tidak Bekerja / IPT
                    </label>
                    <input
                      type="number"
                      step="10"
                      value={borangTetapan.hk_dewasa_tidak_bekerja}
                      onChange={(e) =>
                        ubahTetapan("hk_dewasa_tidak_bekerja", e.target.value)
                      }
                      className={gaya.input}
                      required
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Remaja Sekolah (13–17 thn)
                    </label>
                    <input
                      type="number"
                      step="10"
                      value={borangTetapan.hk_remaja_sekolah}
                      onChange={(e) =>
                        ubahTetapan("hk_remaja_sekolah", e.target.value)
                      }
                      className={gaya.input}
                      required
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Kanak-kanak Sekolah (7–12)
                    </label>
                    <input
                      type="number"
                      step="10"
                      value={borangTetapan.hk_kanak_sekolah}
                      onChange={(e) =>
                        ubahTetapan("hk_kanak_sekolah", e.target.value)
                      }
                      className={gaya.input}
                      required
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Kanak-kanak Kecil (0–6 thn)
                    </label>
                    <input
                      type="number"
                      step="10"
                      value={borangTetapan.hk_kanak_kecil}
                      onChange={(e) =>
                        ubahTetapan("hk_kanak_kecil", e.target.value)
                      }
                      className={gaya.input}
                      required
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Tambahan Setiap OKU
                    </label>
                    <input
                      type="number"
                      step="10"
                      value={borangTetapan.hk_tambahan_oku}
                      onChange={(e) =>
                        ubahTetapan("hk_tambahan_oku", e.target.value)
                      }
                      className={gaya.input}
                      required
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Tambahan Penyakit Kronik
                    </label>
                    <input
                      type="number"
                      step="10"
                      value={borangTetapan.hk_tambahan_kronik}
                      onChange={(e) =>
                        ubahTetapan("hk_tambahan_kronik", e.target.value)
                      }
                      className={gaya.input}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* SEKSYEN C: PEMBERAT SKOR KEUTAMAAN */}
              <div className={gaya.seksyenLaci}>
                <h3 className={gaya.tajukSeksyen}>
                  3. Pemberat Skor Keutamaan (Mata)
                </h3>
                <div className={gaya.gridDua}>
                  <div>
                    <label className={gaya.labelKecil}>
                      Fakir (&lt;50% Kifayah)
                    </label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_fakir}
                      onChange={(e) =>
                        ubahTetapan("pemberat_fakir", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Miskin Tegar (50–75%)
                    </label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_miskin_tegar}
                      onChange={(e) =>
                        ubahTetapan("pemberat_miskin_tegar", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>Miskin (76–100%)</label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_miskin}
                      onChange={(e) =>
                        ubahTetapan("pemberat_miskin", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Hampir Miskin (101–130%)
                    </label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_hampir_miskin}
                      onChange={(e) =>
                        ubahTetapan("pemberat_hampir_miskin", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>Ibu Tunggal</label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_ibu_tunggal}
                      onChange={(e) =>
                        ubahTetapan("pemberat_ibu_tunggal", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>OKU (Seorang)</label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_oku_seorang}
                      onChange={(e) =>
                        ubahTetapan("pemberat_oku_seorang", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>Had Maksimum OKU</label>
                    <input
                      type="number"
                      value={borangTetapan.had_pemberat_oku}
                      onChange={(e) =>
                        ubahTetapan("had_pemberat_oku", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>Penyakit Kronik</label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_penyakit_kronik}
                      onChange={(e) =>
                        ubahTetapan("pemberat_penyakit_kronik", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>Ahli Terlantar</label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_terlantar}
                      onChange={(e) =>
                        ubahTetapan("pemberat_terlantar", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Warga Emas Sendirian
                    </label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_warga_emas_sendiri}
                      onChange={(e) =>
                        ubahTetapan(
                          "pemberat_warga_emas_sendiri",
                          e.target.value
                        )
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      Isi Rumah Besar (≥6)
                    </label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_isi_rumah_besar}
                      onChange={(e) =>
                        ubahTetapan("pemberat_isi_rumah_besar", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>Anak Yatim</label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_anak_yatim}
                      onChange={(e) =>
                        ubahTetapan("pemberat_anak_yatim", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>Rumah Sewa</label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_rumah_sewa}
                      onChange={(e) =>
                        ubahTetapan("pemberat_rumah_sewa", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>
                      B40 Tiada Bantuan
                    </label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_b40_tiada_bantuan}
                      onChange={(e) =>
                        ubahTetapan(
                          "pemberat_b40_tiada_bantuan",
                          e.target.value
                        )
                      }
                      className={gaya.input}
                    />
                  </div>
                  <div>
                    <label className={gaya.labelKecil}>Mualaf</label>
                    <input
                      type="number"
                      value={borangTetapan.pemberat_mualaf}
                      onChange={(e) =>
                        ubahTetapan("pemberat_mualaf", e.target.value)
                      }
                      className={gaya.input}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={sedangSimpanTetapan}
                className={gaya.butangUtama}
              >
                {sedangSimpanTetapan
                  ? "Menyimpan & Mengira Semula..."
                  : "Simpan Kadar Haddul Kifayah"}
              </button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}