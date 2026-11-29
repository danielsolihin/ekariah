"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  labelSasaranHebahan,
  SASARAN_ASAS,
  SENARAI_KATEGORI_HEBAHAN,
} from "@/lib/hebahan";
import { muatNaikGambarMedia } from "../mediaActions";
import { padamBanyakHebahan, padamHebahan, simpanHebahan } from "./actions";
import gaya from "../urus.module.css";

function keInputDatetimeTempatan(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const ofsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - ofsetMs).toISOString().slice(0, 16);
}

export default function PengurusHebahan({
  senaraiHebahan = [],
  senaraiZon = [],
}) {
  const router = useRouter();
  const [bukaBorang, setBukaBorang] = useState(false);
  const [idSunting, setIdSunting] = useState("");
  const [tajuk, setTajuk] = useState("");
  const [kandungan, setKandungan] = useState("");
  const [kategori, setKategori] = useState("Penting");
  const [sasaran, setSasaran] = useState("semua");
  const [awam, setAwam] = useState(false);
  const [disematkan, setDisematkan] = useState(false);
  const [gambarUrl, setGambarUrl] = useState("");
  const [terbitPada, setTerbitPada] = useState(() =>
    keInputDatetimeTempatan(new Date().toISOString())
  );
  const [tamatPada, setTamatPada] = useState("");
  const [sedangMuatNaik, setSedangMuatNaik] = useState(false);
  const [sedangSimpan, setSedangSimpan] = useState(false);

  // Negeri untuk pilihan pukal
  const [dipilih, setDipilih] = useState([]);
  const [sedangPadamPukal, setSedangPadamPukal] = useState(false);
  const [notis, setNotis] = useState({ jenis: "", mesej: "" });

  const petaZon = useMemo(() => {
    const p = {};
    for (const z of senaraiZon) p[z.id] = z.nama;
    return p;
  }, [senaraiZon]);

  const pilihanSasaran = useMemo(() => {
    const zonPilihan = senaraiZon.map((z) => ({
      kunci: `zon:${z.id}`,
      label: `Zon: ${z.nama}`,
    }));
    return [...SASARAN_ASAS, ...zonPilihan];
  }, [senaraiZon]);

  const semuaDipilih =
    senaraiHebahan.length > 0 &&
    senaraiHebahan.every((item) => dipilih.includes(item.id));

  function togolSemua() {
    setNotis({ jenis: "", mesej: "" });
    if (semuaDipilih) {
      setDipilih([]);
    } else {
      setDipilih(senaraiHebahan.map((item) => item.id));
    }
  }

  function togolSatu(id) {
    setNotis({ jenis: "", mesej: "" });
    setDipilih((semasa) =>
      semasa.includes(id) ? semasa.filter((x) => x !== id) : [...semasa, id]
    );
  }

  function kosongkanBorang() {
    setIdSunting("");
    setTajuk("");
    setKandungan("");
    setKategori("Penting");
    setSasaran("semua");
    setAwam(false);
    setDisematkan(false);
    setGambarUrl("");
    setTerbitPada(keInputDatetimeTempatan(new Date().toISOString()));
    setTamatPada("");
  }

  function mulaSunting(hb) {
    setIdSunting(hb.id);
    setTajuk(hb.tajuk || "");
    setKandungan(hb.kandungan || "");
    setKategori(hb.kategori || "Penting");
    setSasaran(hb.sasaran || "semua");
    setAwam(Boolean(hb.awam));
    setDisematkan(Boolean(hb.disematkan));
    setGambarUrl(hb.gambar_url || "");
    setTerbitPada(keInputDatetimeTempatan(hb.terbit_pada));
    setTamatPada(keInputDatetimeTempatan(hb.tamat_pada));
    setBukaBorang(true);
    setNotis({ jenis: "", mesej: "" });
  }

  async function kendaliPilihGambar(e) {
    const fail = e.target.files?.[0];
    if (!fail) return;
    setSedangMuatNaik(true);
    setNotis({ jenis: "", mesej: "" });

    const fd = new FormData();
    fd.append("fail", fail);

    const res = await muatNaikGambarMedia(fd, "hebahan");
    if (res.status === "berjaya") {
      setGambarUrl(res.url);
    } else {
      setNotis({ jenis: "ralat", mesej: res.mesej });
    }
    setSedangMuatNaik(false);
  }

  async function kendaliSimpan(e) {
    e.preventDefault();
    setSedangSimpan(true);
    setNotis({ jenis: "", mesej: "" });

    const res = await simpanHebahan({
      id: idSunting,
      tajuk,
      kandungan,
      kategori,
      sasaran,
      awam,
      disematkan,
      gambar_url: gambarUrl,
      terbit_pada: terbitPada,
      tamat_pada: tamatPada,
    });

    setNotis({ jenis: res.status, mesej: res.mesej });
    setSedangSimpan(false);

    if (res.status === "berjaya") {
      kosongkanBorang();
      setBukaBorang(false);
      router.refresh();
    }
  }

  async function kendaliPadam(id) {
    if (!window.confirm("Padam hebahan ini secara kekal?")) return;
    const res = await padamHebahan(id);
    setNotis({ jenis: res.status, mesej: res.mesej });
    if (res.status === "berjaya") {
      setDipilih((semasa) => semasa.filter((x) => x !== id));
      router.refresh();
    }
  }

  async function kendaliPadamPukal() {
    if (dipilih.length === 0) return;
    const sah = window.confirm(
      `Adakah anda pasti mahu memadam ${dipilih.length} hebahan yang dipilih secara kekal?`
    );
    if (!sah) return;

    setSedangPadamPukal(true);
    setNotis({ jenis: "", mesej: "" });

    try {
      const res = await padamBanyakHebahan(dipilih);
      setNotis({ jenis: res.status, mesej: res.mesej });
      if (res.status === "berjaya") {
        setDipilih([]);
        router.refresh();
      }
    } catch {
      setNotis({
        jenis: "ralat",
        mesej: "Ralat sambungan berlaku semasa memadam hebahan.",
      });
    } finally {
      setSedangPadamPukal(false);
    }
  }

  const gayaSelAtas = { verticalAlign: "top" };

  return (
    <div className={gaya.halaman}>
      <div className={gaya.kepalaBaris}>
        <div style={{ fontSize: "0.88rem", color: "#475569" }}>
          Jumlah rekod hebahan:{" "}
          <strong style={{ color: "#0b3948" }}>{senaraiHebahan.length}</strong>
        </div>
        <button
          type="button"
          onClick={() => {
            if (bukaBorang) {
              setBukaBorang(false);
              kosongkanBorang();
            } else {
              kosongkanBorang();
              setBukaBorang(true);
            }
          }}
          className={gaya.butangUtama}
        >
          {bukaBorang ? "Tutup Borang" : "+ Cipta Hebahan Baharu"}
        </button>
      </div>

      {dipilih.length > 0 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            padding: "10px 16px",
            borderRadius: "var(--radius-kawalan, 10px)",
            background: "var(--ralat-bg, #fef2f2)",
            border: "1px solid var(--ralat-sempadan, #fecaca)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <strong style={{ color: "#991b1b", fontSize: "0.88rem" }}>
              {dipilih.length} hebahan dipilih
            </strong>
            <button
              type="button"
              onClick={() => setDipilih([])}
              style={{
                background: "transparent",
                border: "none",
                color: "#64748b",
                fontSize: "0.82rem",
                textDecoration: "underline",
                cursor: "pointer",
                padding: 0,
              }}
            >
              Batal pilihan
            </button>
          </div>
          <button
            type="button"
            onClick={kendaliPadamPukal}
            disabled={sedangPadamPukal}
            className={gaya.butangBahaya}
          >
            {sedangPadamPukal
              ? "Memadam..."
              : `🗑️ Padam Dipilih (${dipilih.length})`}
          </button>
        </div>
      )}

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

      {bukaBorang && (
        <form onSubmit={kendaliSimpan} className={gaya.kad}>
          <h2
            style={{
              margin: "0 0 16px",
              fontSize: "1.15rem",
              color: "var(--utama, #0f4c5c)",
            }}
          >
            {idSunting ? "Kemaskini Hebahan" : "Cipta Hebahan Baharu"}
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <label className={gaya.label}>Tajuk Hebahan</label>
              <input
                type="text"
                value={tajuk}
                onChange={(e) => setTajuk(e.target.value)}
                className={gaya.input}
                placeholder="Contoh: Agihan Bakul Makanan Ramadan Zon 1"
                required
              />
            </div>

            <div className={gaya.gridDua}>
              <div>
                <label className={gaya.label}>Kategori</label>
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  className={gaya.pilih}
                >
                  {SENARAI_KATEGORI_HEBAHAN.map((kat) => (
                    <option key={kat} value={kat}>
                      {kat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={gaya.label}>
                  Kumpulan Sasaran (Sama seperti Tapisan Kebajikan)
                </label>
                <select
                  value={sasaran}
                  onChange={(e) => setSasaran(e.target.value)}
                  className={gaya.pilih}
                >
                  {pilihanSasaran.map((s) => (
                    <option key={s.kunci} value={s.kunci}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={gaya.label}>Isi Kandungan Hebahan</label>
              <textarea
                value={kandungan}
                onChange={(e) => setKandungan(e.target.value)}
                className={gaya.teksKawasan}
                placeholder="Tulis maklumat penuh pengumuman..."
                required
              />
            </div>

            <div className={gaya.gridDua}>
              <div>
                <label className={gaya.label}>Jadual Terbit Pada</label>
                <input
                  type="datetime-local"
                  value={terbitPada}
                  onChange={(e) => setTerbitPada(e.target.value)}
                  className={gaya.input}
                  required
                />
              </div>

              <div>
                <label className={gaya.label}>
                  Tarikh Tamat (Pilihan — disembunyikan automatik selepas tamat)
                </label>
                <input
                  type="datetime-local"
                  value={tamatPada}
                  onChange={(e) => setTamatPada(e.target.value)}
                  className={gaya.input}
                />
              </div>
            </div>

            <div>
              <label className={gaya.label}>Gambar / Poster (Pilihan)</label>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "10px",
                  alignItems: "center",
                }}
              >
                <input
                  type="file"
                  accept="image/*"
                  onChange={kendaliPilihGambar}
                  disabled={sedangMuatNaik}
                />
                {sedangMuatNaik && <span>Memuat naik gambar...</span>}
                {gambarUrl && (
                  <button
                    type="button"
                    onClick={() => setGambarUrl("")}
                    className={gaya.butangBahaya}
                  >
                    Buang Gambar
                  </button>
                )}
              </div>
              {gambarUrl && (
                <Image
                  src={gambarUrl}
                  alt="Pratonton"
                  width={200}
                  height={110}
                  unoptimized
                  style={{
                    marginTop: "8px",
                    height: "110px",
                    width: "auto",
                    borderRadius: "8px",
                    objectFit: "cover",
                  }}
                />
              )}
            </div>

            <div className={gaya.barisSemak}>
              <label className={gaya.itemSemak}>
                <input
                  type="checkbox"
                  checked={disematkan}
                  onChange={(e) => setDisematkan(e.target.checked)}
                />
                📌 Sematkan di bahagian paling atas
              </label>

              <label className={gaya.itemSemak}>
                <input
                  type="checkbox"
                  checked={awam}
                  onChange={(e) => setAwam(e.target.checked)}
                />
                🌐 Paparkan di Laman Utama Awam (Tanpa Log Masuk)
              </label>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="submit"
                disabled={sedangSimpan || sedangMuatNaik}
                className={gaya.butangUtama}
              >
                {sedangSimpan
                  ? "Menyimpan..."
                  : idSunting
                  ? "Kemaskini Hebahan"
                  : "Terbitkan Hebahan"}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className={gaya.jadualBungkus}>
        <table className={gaya.jadual}>
          <thead>
            <tr>
              <th
                style={{
                  width: "38px",
                  paddingRight: "6px",
                  textAlign: "center",
                }}
              >
                <input
                  type="checkbox"
                  checked={semuaDipilih}
                  onChange={togolSemua}
                  disabled={senaraiHebahan.length === 0}
                  aria-label="Pilih semua hebahan"
                  style={{
                    width: "16px",
                    height: "16px",
                    cursor: "pointer",
                    verticalAlign: "middle",
                  }}
                />
              </th>
              <th
                style={{
                  width: "40px",
                  paddingLeft: "6px",
                  paddingRight: "8px",
                }}
              >
                Bil.
              </th>
              <th>Tajuk</th>
              <th>Kategori</th>
              <th>Sasaran</th>
              <th>Status</th>
              <th>Terbit / Tamat</th>
              <th>Tindakan</th>
            </tr>
          </thead>
          <tbody>
            {senaraiHebahan.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: "center", padding: "24px" }}>
                  Belum ada hebahan dicipta.
                </td>
              </tr>
            ) : (
              senaraiHebahan.map((hb, idx) => {
                const nombor = idx + 1;
                const barisDipilih = dipilih.includes(hb.id);
                const kini = new Date();
                const belumTerbit = new Date(hb.terbit_pada) > kini;
                const sudahTamat =
                  hb.tamat_pada && new Date(hb.tamat_pada) <= kini;

                return (
                  <tr
                    key={hb.id}
                    style={
                      barisDipilih
                        ? { background: "var(--utama-cair, #f0f9fa)" }
                        : undefined
                    }
                  >
                    <td
                      style={{
                        ...gayaSelAtas,
                        width: "38px",
                        paddingRight: "6px",
                        textAlign: "center",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={barisDipilih}
                        onChange={() => togolSatu(hb.id)}
                        aria-label={`Pilih ${hb.tajuk}`}
                        style={{
                          width: "16px",
                          height: "16px",
                          marginTop: "2px",
                          cursor: "pointer",
                        }}
                      />
                    </td>
                    <td
                      style={{
                        ...gayaSelAtas,
                        width: "40px",
                        paddingLeft: "6px",
                        paddingRight: "8px",
                        color: "var(--teks-lembut, #64748b)",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {nombor}.
                    </td>
                    <td style={gayaSelAtas}>
                      <strong style={{ display: "block", lineHeight: 1.35 }}>
                        {hb.disematkan ? "📌 " : ""}
                        {hb.tajuk}
                      </strong>
                      {hb.awam && (
                        <span
                          style={{
                            display: "inline-block",
                            marginTop: "2px",
                            fontSize: "0.75rem",
                            color: "#0f4c5c",
                            fontWeight: 600,
                          }}
                        >
                          🌐 Awam
                        </span>
                      )}
                    </td>
                    <td style={gayaSelAtas}>
                      <span className={gaya.lencana}>{hb.kategori}</span>
                    </td>
                    <td style={gayaSelAtas}>
                      {labelSasaranHebahan(hb.sasaran, petaZon)}
                    </td>
                    <td style={gayaSelAtas}>
                      {sudahTamat ? (
                        <span style={{ color: "#991b1b", fontWeight: 600 }}>
                          Tamat
                        </span>
                      ) : belumTerbit ? (
                        <span style={{ color: "#92400e", fontWeight: 600 }}>
                          Dijadualkan
                        </span>
                      ) : (
                        <span style={{ color: "#0f4c5c", fontWeight: 600 }}>
                          Aktif
                        </span>
                      )}
                    </td>
                    <td
                      style={{
                        ...gayaSelAtas,
                        fontSize: "0.82rem",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <div>
                        Mula: {hb.terbit_pada?.slice(0, 16).replace("T", " ")}
                      </div>
                      {hb.tamat_pada && (
                        <div>
                          Tamat: {hb.tamat_pada.slice(0, 16).replace("T", " ")}
                        </div>
                      )}
                    </td>
                    <td style={gayaSelAtas}>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          type="button"
                          onClick={() => mulaSunting(hb)}
                          className={gaya.butangKecil}
                        >
                          Sunting
                        </button>
                        <button
                          type="button"
                          onClick={() => kendaliPadam(hb.id)}
                          className={gaya.butangBahaya}
                        >
                          Padam
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}