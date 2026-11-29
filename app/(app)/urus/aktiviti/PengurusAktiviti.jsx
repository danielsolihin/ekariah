"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { muatNaikGambarMedia } from "../mediaActions";
import {
  eksportPesertaCsv,
  padamAktiviti,
  padamBanyakAktiviti,
  simpanAktiviti,
} from "./actions";
import gaya from "../urus.module.css";

function keInputDatetimeTempatan(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const ofsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - ofsetMs).toISOString().slice(0, 16);
}

export default function PengurusAktiviti({
  senaraiAktiviti = [],
  petaPeserta = {},
}) {
  const router = useRouter();
  const [bukaBorang, setBukaBorang] = useState(false);
  const [idSunting, setIdSunting] = useState("");
  const [tajuk, setTajuk] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [tempat, setTempat] = useState("");
  const [mula, setMula] = useState("");
  const [tamat, setTamat] = useState("");
  const [hadPeserta, setHadPeserta] = useState("");
  const [awam, setAwam] = useState(true);
  const [gambarUrl, setGambarUrl] = useState("");

  const [aktivitiPesertaId, setAktivitiPesertaId] = useState(null);
  const [sedangMuatNaik, setSedangMuatNaik] = useState(false);
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const [sedangEksport, setSedangEksport] = useState(false);

  // Negeri pilihan pukal
  const [dipilih, setDipilih] = useState([]);
  const [sedangPadamPukal, setSedangPadamPukal] = useState(false);
  const [notis, setNotis] = useState({ jenis: "", mesej: "" });

  const semuaDipilih =
    senaraiAktiviti.length > 0 &&
    senaraiAktiviti.every((item) => dipilih.includes(item.id));

  function togolSemua() {
    setNotis({ jenis: "", mesej: "" });
    if (semuaDipilih) {
      setDipilih([]);
    } else {
      setDipilih(senaraiAktiviti.map((item) => item.id));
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
    setKeterangan("");
    setTempat("");
    setMula("");
    setTamat("");
    setHadPeserta("");
    setAwam(true);
    setGambarUrl("");
  }

  function mulaSunting(ak) {
    setIdSunting(ak.id);
    setTajuk(ak.tajuk || "");
    setKeterangan(ak.keterangan || "");
    setTempat(ak.tempat || "");
    setMula(keInputDatetimeTempatan(ak.mula));
    setTamat(keInputDatetimeTempatan(ak.tamat));
    setHadPeserta(ak.had_peserta ? String(ak.had_peserta) : "");
    setAwam(Boolean(ak.awam));
    setGambarUrl(ak.gambar_url || "");
    setBukaBorang(true);
    setNotis({ jenis: "", mesej: "" });
  }

  async function kendaliPilihGambar(e) {
    const fail = e.target.files?.[0];
    if (!fail) return;
    setSedangMuatNaik(true);
    const fd = new FormData();
    fd.append("fail", fail);
    const res = await muatNaikGambarMedia(fd, "aktiviti");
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

    const res = await simpanAktiviti({
      id: idSunting,
      tajuk,
      keterangan,
      tempat,
      mula,
      tamat,
      had_peserta: hadPeserta,
      awam,
      gambar_url: gambarUrl,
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
    if (!window.confirm("Padam aktiviti ini berserta senarai penyertaannya?")) {
      return;
    }
    const res = await padamAktiviti(id);
    setNotis({ jenis: res.status, mesej: res.mesej });
    if (res.status === "berjaya") {
      setDipilih((semasa) => semasa.filter((x) => x !== id));
      if (aktivitiPesertaId === id) setAktivitiPesertaId(null);
      router.refresh();
    }
  }

  async function kendaliPadamPukal() {
    if (dipilih.length === 0) return;
    const sah = window.confirm(
      `Adakah anda pasti mahu memadam ${dipilih.length} aktiviti yang dipilih berserta senarai penyertaannya?`
    );
    if (!sah) return;

    setSedangPadamPukal(true);
    setNotis({ jenis: "", mesej: "" });

    try {
      const res = await padamBanyakAktiviti(dipilih);
      setNotis({ jenis: res.status, mesej: res.mesej });
      if (res.status === "berjaya") {
        if (aktivitiPesertaId && dipilih.includes(aktivitiPesertaId)) {
          setAktivitiPesertaId(null);
        }
        setDipilih([]);
        router.refresh();
      }
    } catch {
      setNotis({
        jenis: "ralat",
        mesej: "Ralat sambungan berlaku semasa memadam aktiviti.",
      });
    } finally {
      setSedangPadamPukal(false);
    }
  }

  async function kendaliEksportCsv(aktivitiId) {
    setSedangEksport(true);
    const res = await eksportPesertaCsv(aktivitiId);
    setSedangEksport(false);

    if (res.status !== "berjaya") {
      setNotis({ jenis: "ralat", mesej: res.mesej });
      return;
    }

    const blob = new Blob([res.csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = res.namaFail;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setNotis({ jenis: "berjaya", mesej: res.mesej });
  }

  const aktivitiPeserta =
    senaraiAktiviti.find((a) => a.id === aktivitiPesertaId) || null;
  const senaraiPesertaDipilih = aktivitiPesertaId
    ? petaPeserta[aktivitiPesertaId] || []
    : [];

  const gayaSelAtas = { verticalAlign: "top" };

  return (
    <div className={gaya.halaman}>
      <div className={gaya.kepalaBaris}>
        <div style={{ fontSize: "0.88rem", color: "#475569" }}>
          Jumlah rekod aktiviti:{" "}
          <strong style={{ color: "#0b3948" }}>{senaraiAktiviti.length}</strong>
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
          {bukaBorang ? "Tutup Borang" : "+ Tambah Aktiviti"}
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
              {dipilih.length} aktiviti dipilih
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
            {idSunting ? "Kemaskini Aktiviti" : "Cipta Aktiviti Baharu"}
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className={gaya.gridDua}>
              <div>
                <label className={gaya.label}>Tajuk Aktiviti</label>
                <input
                  type="text"
                  value={tajuk}
                  onChange={(e) => setTajuk(e.target.value)}
                  className={gaya.input}
                  placeholder="Contoh: Gotong-Royong Perdana Masjid"
                  required
                />
              </div>

              <div>
                <label className={gaya.label}>Tempat</label>
                <input
                  type="text"
                  value={tempat}
                  onChange={(e) => setTempat(e.target.value)}
                  className={gaya.input}
                  placeholder="Contoh: Dewan Serbaguna Masjid"
                  required
                />
              </div>
            </div>

            <div className={gaya.gridTiga}>
              <div>
                <label className={gaya.label}>Tarikh &amp; Masa Mula</label>
                <input
                  type="datetime-local"
                  value={mula}
                  onChange={(e) => setMula(e.target.value)}
                  className={gaya.input}
                  required
                />
              </div>

              <div>
                <label className={gaya.label}>
                  Tarikh &amp; Masa Tamat (Pilihan)
                </label>
                <input
                  type="datetime-local"
                  value={tamat}
                  onChange={(e) => setTamat(e.target.value)}
                  className={gaya.input}
                />
              </div>

              <div>
                <label className={gaya.label}>
                  Had Peserta (Kosongkan jika tiada had)
                </label>
                <input
                  type="number"
                  min="1"
                  value={hadPeserta}
                  onChange={(e) => setHadPeserta(e.target.value)}
                  className={gaya.input}
                  placeholder="Contoh: 100"
                />
              </div>
            </div>

            <div>
              <label className={gaya.label}>Keterangan Aktiviti</label>
              <textarea
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                className={gaya.teksKawasan}
                placeholder="Maklumat lanjut tentatif, pakaian, atau syarat penyertaan..."
              />
            </div>

            <div>
              <label className={gaya.label}>Poster Aktiviti (Pilihan)</label>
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
                {sedangMuatNaik && <span>Memuat naik poster...</span>}
                {gambarUrl && (
                  <button
                    type="button"
                    onClick={() => setGambarUrl("")}
                    className={gaya.butangBahaya}
                  >
                    Buang Poster
                  </button>
                )}
              </div>
              {gambarUrl && (
                <div style={{ marginTop: "8px" }}>
                  <Image
                    src={gambarUrl}
                    alt="Poster"
                    width={180}
                    height={100}
                    unoptimized
                    style={{
                      height: "100px",
                      width: "auto",
                      borderRadius: "8px",
                      objectFit: "cover",
                    }}
                  />
                </div>
              )}
            </div>

            <label className={gaya.itemSemak}>
              <input
                type="checkbox"
                checked={awam}
                onChange={(e) => setAwam(e.target.checked)}
              />
              🌐 Paparkan di Laman Utama Awam
            </label>

            <div>
              <button
                type="submit"
                disabled={sedangSimpan || sedangMuatNaik}
                className={gaya.butangUtama}
              >
                {sedangSimpan ? "Menyimpan..." : "Simpan Aktiviti"}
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
                  disabled={senaraiAktiviti.length === 0}
                  aria-label="Pilih semua aktiviti"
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
              <th>Tajuk &amp; Tempat</th>
              <th>Masa Mula</th>
              <th>Peserta</th>
              <th>Paparan</th>
              <th>Tindakan</th>
            </tr>
          </thead>
          <tbody>
            {senaraiAktiviti.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: "24px" }}>
                  Belum ada aktiviti didaftarkan.
                </td>
              </tr>
            ) : (
              senaraiAktiviti.map((ak, idx) => {
                const nombor = idx + 1;
                const barisDipilih = dipilih.includes(ak.id);
                const bil = (petaPeserta[ak.id] || []).length;

                return (
                  <tr
                    key={ak.id}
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
                        onChange={() => togolSatu(ak.id)}
                        aria-label={`Pilih ${ak.tajuk}`}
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
                        {ak.tajuk}
                      </strong>
                      <div
                        style={{
                          marginTop: "2px",
                          fontSize: "0.82rem",
                          color: "var(--teks-sederhana, #475569)",
                        }}
                      >
                        📍 {ak.tempat}
                      </div>
                    </td>
                    <td style={{ ...gayaSelAtas, whiteSpace: "nowrap" }}>
                      {ak.mula?.slice(0, 16).replace("T", " ")}
                    </td>
                    <td style={gayaSelAtas}>
                      <button
                        type="button"
                        onClick={() => setAktivitiPesertaId(ak.id)}
                        className={gaya.butangKecil}
                      >
                        👥 {bil}
                        {ak.had_peserta ? ` / ${ak.had_peserta}` : ""} Peserta
                      </button>
                    </td>
                    <td style={{ ...gayaSelAtas, whiteSpace: "nowrap" }}>
                      {ak.awam ? (
                        <span
                          style={{
                            color: "#0f4c5c",
                            fontWeight: 600,
                            fontSize: "0.82rem",
                          }}
                        >
                          🌐 Awam
                        </span>
                      ) : (
                        <span
                          style={{
                            color: "#475569",
                            fontWeight: 600,
                            fontSize: "0.82rem",
                          }}
                        >
                          🔒 Ahli Sahaja
                        </span>
                      )}
                    </td>
                    <td style={gayaSelAtas}>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          type="button"
                          onClick={() => mulaSunting(ak)}
                          className={gaya.butangKecil}
                        >
                          Sunting
                        </button>
                        <button
                          type="button"
                          onClick={() => kendaliPadam(ak.id)}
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

      {/* LACI SENARAI PESERTA & EKSPORT CSV (AUDIT_LOG) */}
      {aktivitiPeserta && (
        <div
          className={gaya.latarModal}
          onClick={(e) => {
            if (e.target === e.currentTarget) setAktivitiPesertaId(null);
          }}
        >
          <aside className={gaya.laci} aria-label="Senarai peserta aktiviti">
            <div className={gaya.kepalaBaris}>
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: "1.2rem",
                    color: "var(--teks-utama, #0b3948)",
                  }}
                >
                  Peserta: {aktivitiPeserta.tajuk}
                </h2>
                <div style={{ fontSize: "0.85rem", color: "#475569" }}>
                  Jumlah berdaftar:{" "}
                  <strong>{senaraiPesertaDipilih.length}</strong> orang
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAktivitiPesertaId(null)}
                className={gaya.butangSekunder}
              >
                Tutup ✕
              </button>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                disabled={sedangEksport || senaraiPesertaDipilih.length === 0}
                onClick={() => kendaliEksportCsv(aktivitiPeserta.id)}
                className={gaya.butangUtama}
              >
                {sedangEksport
                  ? "Menjana CSV..."
                  : "⬇ Eksport CSV Peserta (Direkod Audit)"}
              </button>
            </div>

            {senaraiPesertaDipilih.length === 0 ? (
              <div className={gaya.kad} style={{ color: "#64748b" }}>
                Belum ada ahli kariah mendaftar untuk aktiviti ini.
              </div>
            ) : (
              <div className={gaya.jadualBungkus}>
                <table className={gaya.jadual}>
                  <thead>
                    <tr>
                      <th style={{ width: "44px" }}>Bil.</th>
                      <th>Nama</th>
                      <th>Telefon</th>
                      <th>Tarikh Daftar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {senaraiPesertaDipilih.map((ps, i) => (
                      <tr key={ps.profil_id}>
                        <td>{i + 1}.</td>
                        <td>
                          <strong>{ps.nama}</strong>
                        </td>
                        <td>{ps.telefon || "-"}</td>
                        <td style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}>
                          {ps.pada?.slice(0, 16).replace("T", " ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}