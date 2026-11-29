"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ciptaSiaranSasaran,
  kiraPenerimaSasaran,
  padamSiaranPukal,
} from "./actions";
import gaya from "./siaran.module.css";

const KUMPULAN_SASARAN = [
  { kod: "semua", label: "Semua Ahli Kariah Berdaftar", sensitif: false },
  {
    kod: "calon_asnaf",
    label: "Kumpulan Sasaran Bantuan (Calon Asnaf)",
    sensitif: true,
  },
  { kod: "b40", label: "Isi Rumah Kategori B40", sensitif: true },
  { kod: "ibu_tunggal", label: "Ibu Tunggal", sensitif: true },
  { kod: "warga_emas", label: "Isi Rumah Ada Warga Emas", sensitif: false },
  { kod: "oku", label: "Isi Rumah Ada OKU", sensitif: true },
  {
    kod: "penyakit_kronik",
    label: "Isi Rumah Ada Penyakit Kronik",
    sensitif: true,
  },
  { kod: "anak_yatim", label: "Isi Rumah Ada Anak Yatim", sensitif: true },
  {
    kod: "kritikal_tinggi",
    label: "Keutamaan Kebajikan (Kritikal / Tinggi)",
    sensitif: true,
  },
];

const TEMPLAT_MESEJ = [
  {
    kod: "hebahan_umum",
    label: "Hebahan Umum Masjid",
    tajuk: "Makluman daripada {masjid}",
    mesej:
      "Assalamualaikum {nama}, pihak {masjid} ingin memaklumkan bahawa satu program komuniti akan diadakan hujung minggu ini. Kehadiran tuan/puan amat dialu-alukan.",
    url: "/hebahan",
  },
  {
    kod: "peringatan_kuliah",
    label: "Peringatan Kuliah",
    tajuk: "Peringatan Kuliah Ilmu — {masjid}",
    mesej:
      "Assalamualaikum {nama}, jangan lupa hadir ke majlis ilmu di {masjid} malam ini. Semoga diberkati Allah SWT.",
    url: "/kuliah",
  },
  {
    kod: "agihan_bantuan",
    label: "Jemputan Program Sumbangan (Bahasa Neutral)",
    tajuk: "Jemputan Program Kasih Kariah",
    mesej:
      "Assalamualaikum {nama}, anda dijemput hadir ke pejabat {masjid} bagi urusan Program Kasih Kariah. Sila hubungi urusetia jika memerlukan bantuan pengangkutan.",
    url: "/papan",
  },
  {
    kod: "makluman_kecemasan",
    label: "Makluman Kecemasan / Khairat",
    tajuk: "Makluman Segera — {masjid}",
    mesej:
      "Assalamualaikum {nama}, makluman segera daripada {masjid}: sila semak papan hebahan untuk butiran terkini.",
    url: "/hebahan",
  },
];

const KATA_SENSITIF = [
  "asnaf",
  "miskin",
  "fakir",
  "b40",
  "daif",
  "kronik",
  "oku",
  "melarat",
  "susah",
];

function kesanKataSensitif(teksGabungan) {
  const rendah = (teksGabungan || "").toLowerCase();
  return KATA_SENSITIF.filter((kata) => {
    const regex = new RegExp(`\\b${kata}\\b`, "i");
    return regex.test(rendah);
  });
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
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function PengurusSiaran({
  senaraiZon = [],
  senaraiSiaran = [],
  namaMasjid = "Masjid Kariah Seksyen 16 Shah Alam",
  bilAwalSemua = 0,
  whatsappApiAktif = false,
}) {
  const router = useRouter();

  const [sasaran, setSasaran] = useState("semua");
  const [saluran, setSaluran] = useState(whatsappApiAktif ? "whatsapp" : "push");
  const [bilPenerima, setBilPenerima] = useState(bilAwalSemua);
  const [sedangKira, setSedangKira] = useState(false);

  const [templatKod, setTemplatKod] = useState("hebahan_umum");
  const [tajuk, setTajuk] = useState(TEMPLAT_MESEJ[0].tajuk);
  const [mesej, setMesej] = useState(TEMPLAT_MESEJ[0].mesej);
  const [urlSasaran, setUrlSasaran] = useState("/hebahan");

  const [modMasa, setModMasa] = useState("sekarang");
  const [dijadualPada, setDijadualPada] = useState("");

  const [bukaModalSah, setBukaModalSah] = useState(false);
  const [sibukHantar, setSibukHantar] = useState(false);
  const [notis, setNotis] = useState({ jenis: "", mesej: "" });

  // Negeri pilihan pukal (Select All & Padam)
  const [idDipilih, setIdDipilih] = useState([]);
  const [bukaModalPadam, setBukaModalPadam] = useState(false);
  const [sibukPadam, setSibukPadam] = useState(false);

  // Kemas kini bilangan penerima setiap kali kumpulan sasaran ATAU saluran berubah
  useEffect(() => {
    let aktif = true;
    async function semakBilangan() {
      setSedangKira(true);
      try {
        const res = await kiraPenerimaSasaran(sasaran, saluran);
        if (aktif && res?.status === "berjaya") {
          setBilPenerima(res.bil);
        }
      } finally {
        if (aktif) setSedangKira(false);
      }
    }
    semakBilangan();
    return () => {
      aktif = false;
    };
  }, [sasaran, saluran]);

  // Bersihkan pilihan jika senarai siaran berubah
  useEffect(() => {
    const idSah = new Set(senaraiSiaran.map((s) => s.id));
    setIdDipilih((prev) => prev.filter((id) => idSah.has(id)));
  }, [senaraiSiaran]);

  const semuaDipilih =
    senaraiSiaran.length > 0 && idDipilih.length === senaraiSiaran.length;

  function togolPilihSemua() {
    if (semuaDipilih) {
      setIdDipilih([]);
    } else {
      setIdDipilih(senaraiSiaran.map((s) => s.id));
    }
  }

  function togolPilihSatu(id) {
    setIdDipilih((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function laksanaPadamPukal() {
    if (idDipilih.length === 0) return;
    setSibukPadam(true);
    setBukaModalPadam(false);
    setNotis({ jenis: "", mesej: "" });

    try {
      const res = await padamSiaranPukal(idDipilih);
      setNotis({ jenis: res.status, mesej: res.mesej });

      if (res.status === "berjaya") {
        setIdDipilih([]);
        router.refresh();
      }
    } catch {
      setNotis({
        jenis: "ralat",
        mesej: "Ralat tidak dijangka semasa memadam rekod siaran.",
      });
    } finally {
      setSibukPadam(false);
    }
  }

  const kataDikesan = kesanKataSensitif(`${tajuk} ${mesej}`);
  const pilihanSasaranSemasa = KUMPULAN_SASARAN.find((k) => k.kod === sasaran);
  const ialahKumpulanSensitif = Boolean(pilihanSasaranSemasa?.sensitif);

  function gunaTemplat(kod) {
    setTemplatKod(kod);
    const t = TEMPLAT_MESEJ.find((x) => x.kod === kod);
    if (t) {
      setTajuk(t.tajuk);
      setMesej(t.mesej);
      setUrlSasaran(t.url);
    }
  }

  function selitPembolehubah(token) {
    setMesej(
      (semasa) => `${semasa}${semasa.endsWith(" ") || !semasa ? "" : " "}${token}`
    );
  }

  async function laksanaHantar() {
    setSibukHantar(true);
    setBukaModalSah(false);
    setNotis({ jenis: "", mesej: "" });

    try {
      const res = await ciptaSiaranSasaran({
        tajuk,
        mesej,
        sasaran,
        saluran,
        templat_whatsapp: templatKod,
        url: urlSasaran,
        mod_masa: modMasa,
        dijadual_pada: dijadualPada,
      });

      setNotis({ jenis: res.status, mesej: res.mesej });

      if (res.status === "berjaya") {
        router.refresh();
      }
    } catch {
      setNotis({
        jenis: "ralat",
        mesej: "Ralat tidak dijangka semasa menghantar siaran.",
      });
    } finally {
      setSibukHantar(false);
    }
  }

  function kendaliSubmit(e) {
    e.preventDefault();
    if (bilPenerima === 0) {
      setNotis({
        jenis: "ralat",
        mesej: "Tiada penerima dalam kumpulan sasaran yang dipilih.",
      });
      return;
    }

    if (bilPenerima > 50) {
      setBukaModalSah(true);
      return;
    }

    laksanaHantar();
  }

  const tajukPratonton = (tajuk || "Tajuk Siaran")
    .replaceAll("{nama}", "Encik Ahmad")
    .replaceAll("{masjid}", namaMasjid);

  const mesejPratonton = (mesej || "Pratonton mesej akan dipaparkan di sini...")
    .replaceAll("{nama}", "Encik Ahmad")
    .replaceAll("{masjid}", namaMasjid);

  return (
    <div className={gaya.halaman}>
      {notis.mesej && (
        <div
          role={notis.jenis === "ralat" ? "alert" : "status"}
          className={
            notis.jenis === "ralat" ? gaya.notisRalat : gaya.notisBerjaya
          }
        >
          {notis.mesej}
        </div>
      )}

      <div className={gaya.gridUtama}>
        {/* BORANG SIARAN SASARAN */}
        <form onSubmit={kendaliSubmit} className={`${gaya.kad} ${gaya.borang}`}>
          <div className={gaya.gridDua}>
            <div>
              <label className={gaya.label}>Kumpulan Sasaran</label>
              <select
                value={sasaran}
                onChange={(e) => setSasaran(e.target.value)}
                className={gaya.pilih}
              >
                <optgroup label="Kumpulan Kariah & Kebajikan">
                  {KUMPULAN_SASARAN.map((k) => (
                    <option key={k.kod} value={k.kod}>
                      {k.label}
                    </option>
                  ))}
                </optgroup>
                {senaraiZon.length > 0 && (
                  <optgroup label="Mengikut Zon Kariah">
                    {senaraiZon.map((z) => (
                      <option key={z.id} value={`zon:${z.id}`}>
                        Zon: {z.nama}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div>
              <label className={gaya.label}>Saluran Penghantaran</label>
              <select
                value={saluran}
                onChange={(e) => setSaluran(e.target.value)}
                className={gaya.pilih}
              >
                <option value="push">🔔 Web Push Notification (Percuma)</option>
                <option value="whatsapp">
                  💬 WhatsApp Cloud API{" "}
                  {whatsappApiAktif ? "(Aktif)" : "(Tidak Aktif)"}
                </option>
              </select>
            </div>
          </div>

          {/* KIRAAN PENERIMA LANGSUNG */}
          <div className={gaya.barisKiraan}>
            <div>
              <span>
                Anggaran Penerima Sasaran:{" "}
                <strong>
                  {sedangKira ? "Mengira..." : `${bilPenerima} orang`}
                </strong>
              </span>
              <div
                style={{ fontSize: "0.78rem", opacity: 0.85, marginTop: "2px" }}
              >
                {saluran === "whatsapp"
                  ? "Sumber: Senarai Isi Rumah berstatus Disahkan (mempunyai no. telefon)"
                  : "Sumber: Ahli kariah yang mempunyai akaun log masuk aplikasi"}
              </div>
            </div>
            {bilPenerima > 50 && (
              <span style={{ fontSize: "0.82rem", fontWeight: 700 }}>
                ⚠️ Pengesahan 2 langkah diperlukan (lebih 50 penerima)
              </span>
            )}
          </div>

          {saluran === "whatsapp" && !whatsappApiAktif && (
            <div className={gaya.amaranInfo}>
              <strong>Nota WhatsApp Cloud API:</strong> Integrasi WhatsApp Cloud
              API belum diaktifkan. Sila aktifkan di halaman{" "}
              <strong>Tetapan Sistem</strong> atau gunakan saluran{" "}
              <strong>Web Push Notification</strong> untuk penghantaran percuma
              serta-merta.
            </div>
          )}

          {ialahKumpulanSensitif && (
            <div className={gaya.amaranInfo}>
              <strong>🔒 Perlindungan Privasi Kumpulan Sensitif:</strong> Sistem
              tidak akan menyebut nama kategori sasaran di dalam teks mesej
              secara automatik. Sila gunakan bahasa neutral dan bermaruah.
            </div>
          )}

          <div className={gaya.gridDua}>
            <div>
              <label className={gaya.label}>Templat Pantas</label>
              <select
                value={templatKod}
                onChange={(e) => gunaTemplat(e.target.value)}
                className={gaya.pilih}
              >
                {TEMPLAT_MESEJ.map((t) => (
                  <option key={t.kod} value={t.kod}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={gaya.label}>
                Halaman Sasaran Apabila Diketuk
              </label>
              <select
                value={urlSasaran}
                onChange={(e) => setUrlSasaran(e.target.value)}
                className={gaya.pilih}
              >
                <option value="/papan">Papan Utama (/papan)</option>
                <option value="/hebahan">Hebahan Masjid (/hebahan)</option>
                <option value="/kuliah">Jadual Kuliah (/kuliah)</option>
                <option value="/aktiviti">Aktiviti Masjid (/aktiviti)</option>
              </select>
            </div>
          </div>

          <div>
            <label className={gaya.label}>Tajuk Notifikasi</label>
            <input
              type="text"
              value={tajuk}
              onChange={(e) => setTajuk(e.target.value)}
              className={gaya.input}
              required
            />
          </div>

          <div>
            <label className={gaya.label}>Teks Mesej Siaran</label>
            <textarea
              value={mesej}
              onChange={(e) => setMesej(e.target.value)}
              className={gaya.teksKawasan}
              required
            />
            <div className={gaya.barisPembolehubah}>
              <button
                type="button"
                onClick={() => selitPembolehubah("{nama}")}
                className={gaya.butangCip}
              >
                + Selit {"{nama}"}
              </button>
              <button
                type="button"
                onClick={() => selitPembolehubah("{masjid}")}
                className={gaya.butangCip}
              >
                + Selit {"{masjid}"}
              </button>
            </div>
          </div>

          {/* AMARAN KATA SENSITIF */}
          {kataDikesan.length > 0 && (
            <div role="alert" className={gaya.amaranSensitif}>
              <strong>⚠️ Amaran Privasi &amp; Maruah Penerima:</strong> Teks
              mesej anda mengandungi perkataan sensitif:{" "}
              <strong>{kataDikesan.join(", ")}</strong>. Elakkan menyebut status
              ekonomi atau kesihatan penerima dalam notifikasi telefon yang boleh
              terbaca oleh orang lain di skrin kunci.
            </div>
          )}

          {/* MASA PENGHANTARAN */}
          <div className={gaya.gridDua}>
            <div>
              <label className={gaya.label}>Masa Penghantaran</label>
              <select
                value={modMasa}
                onChange={(e) => setModMasa(e.target.value)}
                className={gaya.pilih}
              >
                <option value="sekarang">
                  Hantar Sekarang (Baris Gilir Seterusnya)
                </option>
                <option value="jadual">Jadualkan Tarikh &amp; Masa</option>
              </select>
            </div>

            {modMasa === "jadual" && (
              <div>
                <label className={gaya.label}>
                  Tarikh &amp; Masa Dijadualkan
                </label>
                <input
                  type="datetime-local"
                  value={dijadualPada}
                  onChange={(e) => setDijadualPada(e.target.value)}
                  className={gaya.input}
                  required
                />
              </div>
            )}
          </div>

          <div>
            <button
              type="submit"
              disabled={sibukHantar || bilPenerima === 0}
              className={gaya.butangUtama}
            >
              {sibukHantar
                ? "Memproses Siaran..."
                : modMasa === "jadual"
                ? `Jadualkan Siaran (${bilPenerima} Penerima)`
                : `Hantar Siaran Sekarang (${bilPenerima} Penerima)`}
            </button>
          </div>
        </form>

        {/* PRATONTON GAYA TELEFON PINTAR */}
        <aside className={gaya.kad} aria-label="Pratonton telefon pintar">
          <h2 className={gaya.tajukPratonton}>
            Pratonton Skrin Telefon Penerima
          </h2>

          <div className={gaya.bingkaiTelefon}>
            <div className={gaya.barStatusTelefon}>
              <span>09:41</span>
              <span>eKariah • 5G</span>
            </div>

            <div className={gaya.skrinTelefon}>
              {saluran === "push" ? (
                <div className={gaya.kadNotifPush}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.74rem",
                      color: "#64748b",
                      marginBottom: "4px",
                    }}
                  >
                    <strong>🕌 eKariah</strong>
                    <span>sekarang</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                    {tajukPratonton}
                  </div>
                  <div
                    style={{
                      marginTop: "4px",
                      fontSize: "0.84rem",
                      color: "#334155",
                      whiteSpace: "pre-line",
                    }}
                  >
                    {mesejPratonton}
                  </div>
                </div>
              ) : (
                <div className={gaya.gelembungWhatsapp}>
                  <div
                    style={{
                      fontWeight: 700,
                      marginBottom: "4px",
                      fontSize: "0.84rem",
                    }}
                  >
                    {namaMasjid} ✓
                  </div>
                  {mesejPratonton}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* REKOD SEJARAH SIARAN + SELECT ALL & PADAM */}
      <section className={gaya.kad}>
        <div className={gaya.barisTajukRekod}>
          <div>
            <span className={gaya.tagKecil}>SEJARAH PENGHANTARAN</span>
            <h2 className={gaya.tajukSeksyen}>Rekod &amp; Status Siaran</h2>
          </div>

          <div className={gaya.barTindakanPukal}>
            {idDipilih.length > 0 && (
              <span className={gaya.teksDipilih}>
                {idDipilih.length} rekod dipilih
              </span>
            )}
            <button
              type="button"
              disabled={idDipilih.length === 0 || sibukPadam}
              onClick={() => setBukaModalPadam(true)}
              className={gaya.butangPadam}
            >
              🗑️ {sibukPadam ? "Memadam..." : "Padam Pilihan"}
            </button>
          </div>
        </div>

        <div className={gaya.jadualBungkus}>
          <table className={gaya.jadual}>
            <thead>
              <tr>
                <th style={{ width: "44px", textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={semuaDipilih}
                    onChange={togolPilihSemua}
                    disabled={senaraiSiaran.length === 0}
                    aria-label="Pilih semua rekod siaran"
                    className={gaya.kotakSemak}
                  />
                </th>
                <th>Masa Dijadual</th>
                <th>Tajuk</th>
                <th>Sasaran</th>
                <th>Saluran</th>
                <th>Status</th>
                <th>Berjaya / Gagal</th>
              </tr>
            </thead>
            <tbody>
              {senaraiSiaran.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      textAlign: "center",
                      padding: "24px",
                      color: "#64748b",
                    }}
                  >
                    Belum ada rekod siaran dihantar.
                  </td>
                </tr>
              ) : (
                senaraiSiaran.map((s) => {
                  const dipilih = idDipilih.includes(s.id);
                  return (
                    <tr
                      key={s.id}
                      className={dipilih ? gaya.barisDipilih : undefined}
                    >
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          checked={dipilih}
                          onChange={() => togolPilihSatu(s.id)}
                          aria-label={`Pilih siaran ${s.tajuk}`}
                          className={gaya.kotakSemak}
                        />
                      </td>
                      <td>{formatTarikhMY(s.dijadual_pada)}</td>
                      <td style={{ fontWeight: 700, color: "#0b3948" }}>
                        {s.tajuk}
                      </td>
                      <td>{s.sasaran}</td>
                      <td style={{ textTransform: "uppercase", fontWeight: 600 }}>
                        {s.saluran}
                      </td>
                      <td>
                        <span
                          className={gaya.lencana}
                          style={{
                            background:
                              s.status === "dihantar"
                                ? "#e0f2fe"
                                : s.status === "gagal"
                                ? "#fee2e2"
                                : "#fef3c7",
                            color:
                              s.status === "dihantar"
                                ? "#0f4c5c"
                                : s.status === "gagal"
                                ? "#991b1b"
                                : "#92400e",
                          }}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td>
                        <strong>{s.bil_berjaya}</strong> / {s.bil_penerima}{" "}
                        {s.bil_gagal > 0 && (
                          <span style={{ color: "#991b1b" }}>
                            ({s.bil_gagal} gagal)
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* MODAL PENGESAHAN DUA LANGKAH (LEBIH 50 PENERIMA) */}
      {bukaModalSah && (
        <div className={gaya.lapisanModal} role="dialog" aria-modal="true">
          <div className={gaya.kotakModal}>
            <h3 className={gaya.tajukModal}>Pengesahan Penghantaran Pukal</h3>
            <p className={gaya.teksModal}>
              Anda akan menghantar siaran kepada{" "}
              <strong>{bilPenerima} orang penerima</strong> melalui saluran{" "}
              <strong>{saluran.toUpperCase()}</strong>. Sila pastikan tajuk dan
              mesej sudah disemak dengan teliti.
            </p>
            <div className={gaya.tindakanModal}>
              <button
                type="button"
                onClick={() => setBukaModalSah(false)}
                className={gaya.butangSekunder}
              >
                Semak Semula
              </button>
              <button
                type="button"
                onClick={laksanaHantar}
                className={gaya.butangUtama}
              >
                Ya, Sahkan &amp; Hantar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PENGESAHAN PADAM PUKAL */}
      {bukaModalPadam && (
        <div className={gaya.lapisanModal} role="dialog" aria-modal="true">
          <div className={gaya.kotakModal}>
            <h3 className={gaya.tajukModal} style={{ color: "#991b1b" }}>
              Padam Rekod Siaran?
            </h3>
            <p className={gaya.teksModal}>
              Anda pasti mahu memadam{" "}
              <strong>{idDipilih.length} rekod siaran</strong> yang dipilih?
              Tindakan ini tidak boleh diundur.
            </p>
            <div className={gaya.tindakanModal}>
              <button
                type="button"
                onClick={() => setBukaModalPadam(false)}
                className={gaya.butangSekunder}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={laksanaPadamPukal}
                className={gaya.butangPadamSah}
              >
                Ya, Padam Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}