"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ciptaProgramBantuan,
  janaCadanganPenerima,
  tambahCalonKeAgihan,
  luluskanAgihanPukal,
  tolakAgihan,
  tandaDiserahkanDenganBukti,
  janaPautanBukti,
} from "./actions";

const HAD_MAKSIMUM_BAIT = 3 * 1024 * 1024;

const gayaKad = {
  background: "#ffffff",
  border: "1px solid #d1fae5",
  borderRadius: "10px",
  padding: "18px",
  marginBottom: "18px",
  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
};

const gayaInput = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: "6px",
  border: "1px solid #cbd5e1",
  fontSize: "0.92rem",
  boxSizing: "border-box",
};

const gayaLabel = {
  display: "block",
  fontSize: "0.84rem",
  fontWeight: 600,
  color: "#1e293b",
  marginBottom: "5px",
};

function formatRinggit(n) {
  return `RM ${(Number(n) || 0).toLocaleString("ms-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function lencanaStatus(status) {
  const peta = {
    dicadang: { bg: "#fef3c7", fg: "#92400e", label: "Dicadang" },
    diluluskan: { bg: "#dbeafe", fg: "#1e40af", label: "Diluluskan" },
    diserahkan: { bg: "#dcfce7", fg: "#166534", label: "Diserahkan" },
    ditolak: { bg: "#fee2e2", fg: "#991b1b", label: "Ditolak" },
  };
  const s = peta[status] || { bg: "#f1f5f9", fg: "#334155", label: status };
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 8px",
        borderRadius: "999px",
        fontSize: "0.78rem",
        fontWeight: 700,
        background: s.bg,
        color: s.fg,
      }}
    >
      {s.label}
    </span>
  );
}

async function kecilkanFotoAutomatik(failAsal) {
  if (!failAsal || !failAsal.type.startsWith("image/")) {
    return failAsal;
  }

  const urlObjek = URL.createObjectURL(failAsal);
  try {
    const img = new Image();
    img.src = urlObjek;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });

    const lebarMaks = 1280;
    let lebar = img.naturalWidth || img.width;
    let tinggi = img.naturalHeight || img.height;

    if (lebar > lebarMaks) {
      tinggi = Math.round((tinggi * lebarMaks) / lebar);
      lebar = lebarMaks;
    }

    const kanvas = document.createElement("canvas");
    kanvas.width = lebar;
    kanvas.height = tinggi;
    const ctx = kanvas.getContext("2d");
    ctx.drawImage(img, 0, 0, lebar, tinggi);

    const formatKeluaran =
      failAsal.type === "image/png" ? "image/png" : "image/jpeg";
    const sambungan = formatKeluaran === "image/png" ? "png" : "jpg";
    const namaBaharu =
      failAsal.name.replace(/\.[^.]+$/, "") + `.${sambungan}`;

    for (const kualiti of [0.82, 0.7, 0.55]) {
      const blob = await new Promise((resolve) =>
        kanvas.toBlob(
          resolve,
          formatKeluaran,
          formatKeluaran === "image/png" ? undefined : kualiti
        )
      );
      if (blob && blob.size <= HAD_MAKSIMUM_BAIT) {
        return new File([blob], namaBaharu, { type: formatKeluaran });
      }
    }

    const blobTerakhir = await new Promise((resolve) =>
      kanvas.toBlob(resolve, "image/jpeg", 0.5)
    );
    return blobTerakhir
      ? new File(
          [blobTerakhir],
          failAsal.name.replace(/\.[^.]+$/, "") + ".jpg",
          { type: "image/jpeg" }
        )
      : failAsal;
  } finally {
    URL.revokeObjectURL(urlObjek);
  }
}

export default function PengurusBantuan({
  senaraiProgram = [],
  senaraiAgihan = [],
  senaraiZon = [],
  bolehUrus = false,
}) {
  const router = useRouter();

  // Borang Cipta Program Baharu
  const [namaProg, setNamaProg] = useState("");
  const [jenisProg, setJenisProg] = useState("tunai");
  const [sumberProg, setSumberProg] = useState("tabung masjid");
  const [tarikhProg, setTarikhProg] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [bajetProg, setBajetProg] = useState("5000");
  const [catatanProg, setCatatanProg] = useState("");

  // Kriteria Penjanaan Cadangan
  const [programTerpilihId, setProgramTerpilihId] = useState(
    senaraiProgram[0]?.id || ""
  );
  const [jenisKriteria, setJenisKriteria] = useState(
    senaraiProgram[0]?.jenis || "tunai"
  );
  const [calonAsnafSah, setCalonAsnafSah] = useState(true);
  const [skorMinimum, setSkorMinimum] = useState("40");
  const [kategoriFilter, setKategoriFilter] = useState("");
  const [zonFilter, setZonFilter] = useState("");
  const [ibuTunggalFilter, setIbuTunggalFilter] = useState(false);
  const [wargaEmasFilter, setWargaEmasFilter] = useState(false);
  const [okuFilter, setOkuFilter] = useState(false);
  const [penyakitKronikFilter, setPenyakitKronikFilter] = useState(false);
  const [anakYatimFilter, setAnakYatimFilter] = useState(false);

  // Senarai Calon Dijana
  const [senaraiCalon, setSenaraiCalon] = useState([]);
  const [calonDipilih, setCalonDipilih] = useState([]);
  const [nilaiCadangan, setNilaiCadangan] = useState("150");
  const [itemCadangan, setItemCadangan] = useState("");
  const [sibukJana, setSibukJana] = useState(false);

  // Senarai Rekod Agihan & Tindakan Pukal / Serahan
  const [tapisProgramAgihan, setTapisProgramAgihan] = useState("semua");
  const [agihanDipilih, setAgihanDipilih] = useState([]);
  const [nilaiLulusPukal, setNilaiLulusPukal] = useState("");
  const [modalSerahan, setModalSerahan] = useState(null);
  const [failBukti, setFailBukti] = useState(null);
  const [sedangKecilkanFoto, setSedangKecilkanFoto] = useState(false);
  const [catatanSerahan, setCatatanSerahan] = useState("");
  const [sibukTindakan, setSibukTindakan] = useState(false);
  const [notis, setNotis] = useState({ jenis: "", mesej: "" });

  function kendaliPilihProgram(idProg) {
    setProgramTerpilihId(idProg);
    const jumpa = senaraiProgram.find((p) => p.id === idProg);
    if (jumpa) {
      setJenisKriteria(jumpa.jenis);
      const k = jumpa.kriteria || {};
      setCalonAsnafSah(Boolean(k.calon_asnaf_sah));
      setSkorMinimum(String(k.skor_minimum ?? 0));
      setKategoriFilter(k.kategori || "");
      setZonFilter(k.zon_id || "");
      setIbuTunggalFilter(Boolean(k.ibu_tunggal));
      setWargaEmasFilter(Boolean(k.warga_emas));
      setOkuFilter(Boolean(k.oku));
      setPenyakitKronikFilter(Boolean(k.penyakit_kronik));
      setAnakYatimFilter(Boolean(k.anak_yatim));
    }
  }

  async function kendaliCiptaProgram(e) {
    e.preventDefault();
    setSibukTindakan(true);
    setNotis({ jenis: "", mesej: "" });

    const kriteriaObj = {
      calon_asnaf_sah: calonAsnafSah,
      skor_minimum: Number(skorMinimum) || 0,
      kategori: kategoriFilter,
      zon_id: zonFilter,
      ibu_tunggal: ibuTunggalFilter,
      warga_emas: wargaEmasFilter,
      oku: okuFilter,
      penyakit_kronik: penyakitKronikFilter,
      anak_yatim: anakYatimFilter,
    };

    const res = await ciptaProgramBantuan({
      nama: namaProg,
      jenis: jenisProg,
      sumber: sumberProg,
      tarikh: tarikhProg,
      bajet: Number(bajetProg) || 0,
      catatan: catatanProg,
      kriteria: kriteriaObj,
    });

    setNotis({ jenis: res.status, mesej: res.mesej });
    setSibukTindakan(false);

    if (res.status === "berjaya") {
      setNamaProg("");
      setCatatanProg("");
      if (res.programId) {
        setProgramTerpilihId(res.programId);
        setJenisKriteria(jenisProg);
      }
      router.refresh();
    }
  }

  async function kendaliJanaCadangan() {
    setSibukJana(true);
    setNotis({ jenis: "", mesej: "" });

    const res = await janaCadanganPenerima(jenisKriteria, {
      calon_asnaf_sah: calonAsnafSah,
      skor_minimum: Number(skorMinimum) || 0,
      kategori: kategoriFilter,
      zon_id: zonFilter,
      ibu_tunggal: ibuTunggalFilter,
      warga_emas: wargaEmasFilter,
      oku: okuFilter,
      penyakit_kronik: penyakitKronikFilter,
      anak_yatim: anakYatimFilter,
    });

    setSibukJana(false);
    if (res.status === "ralat") {
      setNotis({ jenis: "ralat", mesej: res.mesej });
      return;
    }

    setSenaraiCalon(res.calon);
    const idSelamat = res.calon
      .filter((c) => !c.amaran_30_hari)
      .map((c) => c.isi_rumah_id);
    setCalonDipilih(idSelamat);
    setNotis({ jenis: "berjaya", mesej: res.mesej });
  }

  function togolCalon(id) {
    setCalonDipilih((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function kendaliTambahCalon() {
    if (!programTerpilihId) {
      setNotis({
        jenis: "ralat",
        mesej: "Sila pilih atau cipta program bantuan terlebih dahulu.",
      });
      return;
    }

    setSibukTindakan(true);
    const res = await tambahCalonKeAgihan({
      programId: programTerpilihId,
      senaraiIsiRumahId: calonDipilih,
      nilaiLalai: Number(nilaiCadangan) || 0,
      itemLalai: itemCadangan,
    });
    setSibukTindakan(false);
    setNotis({ jenis: res.status, mesej: res.mesej });
    if (res.status === "berjaya") {
      router.refresh();
    }
  }

  function togolAgihan(id) {
    setAgihanDipilih((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function kendaliLulusPukal() {
    setSibukTindakan(true);
    const res = await luluskanAgihanPukal(
      agihanDipilih,
      nilaiLulusPukal !== "" ? Number(nilaiLulusPukal) : null
    );
    setSibukTindakan(false);
    setNotis({ jenis: res.status, mesej: res.mesej });
    if (res.status === "berjaya") {
      setAgihanDipilih([]);
      router.refresh();
    }
  }

  async function kendaliTolak(agihanId) {
    setSibukTindakan(true);
    const res = await tolakAgihan(agihanId, "Tidak menepati syarat semasa.");
    setSibukTindakan(false);
    setNotis({ jenis: res.status, mesej: res.mesej });
    if (res.status === "berjaya") router.refresh();
  }

  async function kendaliPilihFailBukti(e) {
    const failDipilih = e.target.files?.[0] || null;
    if (!failDipilih) {
      setFailBukti(null);
      return;
    }

    setSedangKecilkanFoto(true);
    try {
      const failDiproses = await kecilkanFotoAutomatik(failDipilih);
      if (failDiproses.size > HAD_MAKSIMUM_BAIT) {
        setNotis({
          jenis: "ralat",
          mesej: "Saiz foto masih melebihi had 3MB selepas dikecilkan.",
        });
        setFailBukti(null);
        return;
      }
      setFailBukti(failDiproses);
    } finally {
      setSedangKecilkanFoto(false);
    }
  }

  async function kendaliSimpanSerahan(e) {
    e.preventDefault();
    if (!modalSerahan) return;

    setSibukTindakan(true);
    const fd = new FormData();
    fd.append("agihan_id", modalSerahan.id);
    fd.append("isi_rumah_id", modalSerahan.isi_rumah_id);
    fd.append("catatan", catatanSerahan);
    if (failBukti) {
      fd.append("bukti_foto", failBukti);
    }

    const res = await tandaDiserahkanDenganBukti(fd);
    setSibukTindakan(false);
    setNotis({ jenis: res.status, mesej: res.mesej });

    if (res.status === "berjaya") {
      setModalSerahan(null);
      setFailBukti(null);
      setCatatanSerahan("");
      router.refresh();
    }
  }

  async function kendaliLihatBukti(laluanBukti) {
    const res = await janaPautanBukti(laluanBukti);
    if (res.status === "berjaya" && res.url) {
      window.open(res.url, "_blank", "noopener,noreferrer");
    } else {
      setNotis({ jenis: "ralat", mesej: res.mesej || "Gagal membuka bukti." });
    }
  }

  const agihanDitapis =
    tapisProgramAgihan === "semua"
      ? senaraiAgihan
      : senaraiAgihan.filter((a) => a.program_id === tapisProgramAgihan);

  const jumlahBajet = senaraiProgram.reduce(
    (acc, p) => acc + (Number(p.bajet) || 0),
    0
  );
  const jumlahDiserahkan = senaraiAgihan
    .filter((a) => a.status === "diserahkan")
    .reduce((acc, a) => acc + (Number(a.nilai) || 0), 0);

  return (
    <div>
      {notis.mesej && (
        <div
          role={notis.jenis === "ralat" ? "alert" : "status"}
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "16px",
            fontWeight: 600,
            background: notis.jenis === "ralat" ? "#fee2e2" : "#dcfce7",
            color: notis.jenis === "ralat" ? "#991b1b" : "#166534",
          }}
        >
          {notis.mesej}
        </div>
      )}

      {/* RINGKASAN KPI */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <div style={gayaKad}>
          <div style={{ fontSize: "0.82rem", color: "#475569" }}>
            Jumlah Program Bantuan
          </div>
          <div
            style={{ fontSize: "1.45rem", fontWeight: 700, color: "#14532d" }}
          >
            {senaraiProgram.length}
          </div>
        </div>
        <div style={gayaKad}>
          <div style={{ fontSize: "0.82rem", color: "#475569" }}>
            Jumlah Bajet Program
          </div>
          <div
            style={{ fontSize: "1.45rem", fontWeight: 700, color: "#14532d" }}
          >
            {formatRinggit(jumlahBajet)}
          </div>
        </div>
        <div style={gayaKad}>
          <div style={{ fontSize: "0.82rem", color: "#475569" }}>
            Nilai Bantuan Diserahkan
          </div>
          <div
            style={{ fontSize: "1.45rem", fontWeight: 700, color: "#166534" }}
          >
            {formatRinggit(jumlahDiserahkan)}
          </div>
        </div>
      </div>

      {/* CIPTA PROGRAM BANTUAN */}
      {bolehUrus && (
        <form onSubmit={kendaliCiptaProgram} style={gayaKad}>
          <h2
            style={{ margin: "0 0 12px", fontSize: "1.12rem", color: "#14532d" }}
          >
            1. Cipta Program Bantuan Baharu
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "12px",
            }}
          >
            <div>
              <label style={gayaLabel}>Nama Program</label>
              <input
                type="text"
                value={namaProg}
                onChange={(e) => setNamaProg(e.target.value)}
                placeholder="Cth: Sumbangan Ramadan / Bantuan Persekolahan"
                style={gayaInput}
                required
              />
            </div>

            <div>
              <label style={gayaLabel}>Jenis Bantuan</label>
              <select
                value={jenisProg}
                onChange={(e) => {
                  setJenisProg(e.target.value);
                  setJenisKriteria(e.target.value);
                }}
                style={gayaInput}
              >
                <option value="tunai">Tunai</option>
                <option value="barangan">Barangan</option>
                <option value="baucar">Baucar</option>
                <option value="yuran_sekolah">Yuran Sekolah</option>
                <option value="perubatan">Perubatan</option>
              </select>
            </div>

            <div>
              <label style={gayaLabel}>Sumber Dana</label>
              <select
                value={sumberProg}
                onChange={(e) => setSumberProg(e.target.value)}
                style={gayaInput}
              >
                <option value="tabung masjid">Tabung Masjid</option>
                <option value="zakat">Zakat</option>
                <option value="penaja">Penaja</option>
              </select>
            </div>

            <div>
              <label style={gayaLabel}>Tarikh Program</label>
              <input
                type="date"
                value={tarikhProg}
                onChange={(e) => setTarikhProg(e.target.value)}
                style={gayaInput}
                required
              />
            </div>

            <div>
              <label style={gayaLabel}>Bajet (RM)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={bajetProg}
                onChange={(e) => setBajetProg(e.target.value)}
                style={gayaInput}
                required
              />
            </div>

            <div>
              <label style={gayaLabel}>Catatan Program</label>
              <input
                type="text"
                value={catatanProg}
                onChange={(e) => setCatatanProg(e.target.value)}
                placeholder="Pilihan"
                style={gayaInput}
              />
            </div>
          </div>

          <div style={{ marginTop: "14px" }}>
            <button
              type="submit"
              disabled={sibukTindakan}
              style={{
                background: "#15803d",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                padding: "10px 18px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {sibukTindakan ? "Menyimpan..." : "+ Simpan Program Bantuan"}
            </button>
          </div>
        </form>
      )}

      {/* JANA CADANGAN PENERIMA BERDASARKAN KRITERIA */}
      <div style={gayaKad}>
        <h2
          style={{ margin: "0 0 12px", fontSize: "1.12rem", color: "#14532d" }}
        >
          2. Jana Senarai Cadangan Penerima Berdasarkan Kriteria
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "12px",
          }}
        >
          <div>
            <label style={gayaLabel}>Program Sasaran</label>
            <select
              value={programTerpilihId}
              onChange={(e) => kendaliPilihProgram(e.target.value)}
              style={gayaInput}
            >
              <option value="">-- Pilih Program --</option>
              {senaraiProgram.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama} ({p.jenis})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={gayaLabel}>Jenis Bantuan (Semakan 30 Hari)</label>
            <select
              value={jenisKriteria}
              onChange={(e) => setJenisKriteria(e.target.value)}
              style={gayaInput}
            >
              <option value="tunai">Tunai</option>
              <option value="barangan">Barangan</option>
              <option value="baucar">Baucar</option>
              <option value="yuran_sekolah">Yuran Sekolah</option>
              <option value="perubatan">Perubatan</option>
            </select>
          </div>

          <div>
            <label style={gayaLabel}>Skor Kebajikan Minimum</label>
            <input
              type="number"
              min="0"
              max="100"
              value={skorMinimum}
              onChange={(e) => setSkorMinimum(e.target.value)}
              style={gayaInput}
            />
          </div>

          <div>
            <label style={gayaLabel}>Kategori Pendapatan</label>
            <select
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value)}
              style={gayaInput}
            >
              <option value="">Semua Kategori</option>
              <option value="B40">B40</option>
              <option value="M40">M40</option>
              <option value="T20">T20</option>
            </select>
          </div>

          <div>
            <label style={gayaLabel}>Zon Kariah</label>
            <select
              value={zonFilter}
              onChange={(e) => setZonFilter(e.target.value)}
              style={gayaInput}
            >
              <option value="">Semua Zon</option>
              {senaraiZon.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "16px",
            marginTop: "12px",
            fontSize: "0.88rem",
          }}
        >
          <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <input
              type="checkbox"
              checked={calonAsnafSah}
              onChange={(e) => setCalonAsnafSah(e.target.checked)}
            />
            Calon Asnaf Sah
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <input
              type="checkbox"
              checked={ibuTunggalFilter}
              onChange={(e) => setIbuTunggalFilter(e.target.checked)}
            />
            Ibu Tunggal
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <input
              type="checkbox"
              checked={wargaEmasFilter}
              onChange={(e) => setWargaEmasFilter(e.target.checked)}
            />
            Ada Warga Emas
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <input
              type="checkbox"
              checked={okuFilter}
              onChange={(e) => setOkuFilter(e.target.checked)}
            />
            Ada OKU
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <input
              type="checkbox"
              checked={penyakitKronikFilter}
              onChange={(e) => setPenyakitKronikFilter(e.target.checked)}
            />
            Penyakit Kronik
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <input
              type="checkbox"
              checked={anakYatimFilter}
              onChange={(e) => setAnakYatimFilter(e.target.checked)}
            />
            Ada Anak Yatim
          </label>
        </div>

        <div style={{ marginTop: "14px", display: "flex", gap: "10px" }}>
          <button
            type="button"
            onClick={kendaliJanaCadangan}
            disabled={sibukJana}
            style={{
              background: "#0f766e",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              padding: "9px 16px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {sibukJana ? "Menjana..." : "Jana Senarai Cadangan"}
          </button>
        </div>

        {senaraiCalon.length > 0 && (
          <div style={{ marginTop: "16px" }}>
            {bolehUrus && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "12px",
                  alignItems: "end",
                  background: "#f8fafc",
                  padding: "12px",
                  borderRadius: "8px",
                  marginBottom: "12px",
                }}
              >
                <div>
                  <label style={gayaLabel}>Nilai Cadangan (RM)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={nilaiCadangan}
                    onChange={(e) => setNilaiCadangan(e.target.value)}
                    style={{ ...gayaInput, width: "140px" }}
                  />
                </div>
                <div>
                  <label style={gayaLabel}>Item / Butiran (Pilihan)</label>
                  <input
                    type="text"
                    value={itemCadangan}
                    onChange={(e) => setItemCadangan(e.target.value)}
                    placeholder="Cth: Bakul makanan asas"
                    style={{ ...gayaInput, width: "220px" }}
                  />
                </div>
                <button
                  type="button"
                  onClick={kendaliTambahCalon}
                  disabled={sibukTindakan || calonDipilih.length === 0}
                  style={{
                    background: "#15803d",
                    color: "#fff",
                    border: "none",
                    borderRadius: "8px",
                    padding: "9px 16px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Masukkan {calonDipilih.length} Calon ke Senarai Agihan
                </button>
              </div>
            )}

            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: "0.88rem",
                }}
              >
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                    <th style={{ padding: "8px" }}>Pilih</th>
                    <th style={{ padding: "8px" }}>Ketua Isi Rumah</th>
                    <th style={{ padding: "8px" }}>Zon</th>
                    <th style={{ padding: "8px" }}>Kategori / Tahap</th>
                    <th style={{ padding: "8px" }}>Skor</th>
                    <th style={{ padding: "8px" }}>Status 30 Hari</th>
                  </tr>
                </thead>
                <tbody>
                  {senaraiCalon.map((c) => (
                    <tr
                      key={c.isi_rumah_id}
                      style={{ borderBottom: "1px solid #e2e8f0" }}
                    >
                      <td style={{ padding: "8px" }}>
                        <input
                          type="checkbox"
                          checked={calonDipilih.includes(c.isi_rumah_id)}
                          onChange={() => togolCalon(c.isi_rumah_id)}
                        />
                      </td>
                      <td style={{ padding: "8px", fontWeight: 600 }}>
                        <Link
                          href={`/isi-rumah/${c.isi_rumah_id}`}
                          style={{ color: "#14532d" }}
                        >
                          {c.nama_ketua}
                        </Link>
                      </td>
                      <td style={{ padding: "8px" }}>{c.nama_zon}</td>
                      <td style={{ padding: "8px" }}>
                        {c.kategori} • {c.tahap}
                      </td>
                      <td style={{ padding: "8px", fontWeight: 700 }}>
                        {c.skor}
                      </td>
                      <td style={{ padding: "8px" }}>
                        {c.amaran_30_hari ? (
                          <div
                            style={{
                              background: "#fef3c7",
                              color: "#92400e",
                              padding: "6px 8px",
                              borderRadius: "6px",
                              fontWeight: 600,
                              fontSize: "0.8rem",
                            }}
                          >
                            ⚠️ {c.butiran_amaran_30_hari}
                          </div>
                        ) : (
                          <span
                            style={{ color: "#166534", fontSize: "0.82rem" }}
                          >
                            Tiada agihan jenis sama dalam 30 hari
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* REKOD AGIHAN, KELULUSAN PUKAL & TANDA DISERAHKAN */}
      <div style={gayaKad}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            marginBottom: "12px",
          }}
        >
          <h2
            style={{ margin: 0, fontSize: "1.12rem", color: "#14532d" }}
          >
            3. Senarai Rekod Agihan ({agihanDitapis.length})
          </h2>

          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <select
              value={tapisProgramAgihan}
              onChange={(e) => setTapisProgramAgihan(e.target.value)}
              style={{ ...gayaInput, width: "240px" }}
            >
              <option value="semua">Semua Program</option>
              {senaraiProgram.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        {bolehUrus && agihanDipilih.length > 0 && (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
              alignItems: "center",
              background: "#eff6ff",
              padding: "10px 12px",
              borderRadius: "8px",
              marginBottom: "12px",
            }}
          >
            <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>
              {agihanDipilih.length} rekod dipilih:
            </span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={nilaiLulusPukal}
              onChange={(e) => setNilaiLulusPukal(e.target.value)}
              placeholder="Ubah nilai RM (pilihan)"
              style={{ ...gayaInput, width: "180px" }}
            />
            <button
              type="button"
              onClick={kendaliLulusPukal}
              disabled={sibukTindakan}
              style={{
                background: "#1d4ed8",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                padding: "8px 14px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Luluskan Secara Pukal
            </button>
          </div>
        )}

        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "0.88rem",
            }}
          >
            <thead>
              <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                {bolehUrus && <th style={{ padding: "8px" }}>Pilih</th>}
                <th style={{ padding: "8px" }}>Program</th>
                <th style={{ padding: "8px" }}>Isi Rumah</th>
                <th style={{ padding: "8px" }}>Nilai / Item</th>
                <th style={{ padding: "8px" }}>Status</th>
                <th style={{ padding: "8px" }}>Bukti</th>
                {bolehUrus && <th style={{ padding: "8px" }}>Tindakan</th>}
              </tr>
            </thead>
            <tbody>
              {agihanDitapis.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ padding: "18px", textAlign: "center" }}
                  >
                    Belum ada rekod agihan.
                  </td>
                </tr>
              ) : (
                agihanDitapis.map((a) => (
                  <tr
                    key={a.id}
                    style={{ borderBottom: "1px solid #e2e8f0" }}
                  >
                    {bolehUrus && (
                      <td style={{ padding: "8px" }}>
                        <input
                          type="checkbox"
                          checked={agihanDipilih.includes(a.id)}
                          onChange={() => togolAgihan(a.id)}
                        />
                      </td>
                    )}
                    <td style={{ padding: "8px" }}>
                      <div style={{ fontWeight: 600 }}>
                        {a.program?.nama || "-"}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "#64748b" }}>
                        {a.program?.jenis} • {a.program?.sumber}
                      </div>
                    </td>
                    <td style={{ padding: "8px" }}>
                      <Link
                        href={`/isi-rumah/${a.isi_rumah_id}`}
                        style={{ fontWeight: 600, color: "#14532d" }}
                      >
                        {a.isi_rumah?.nama_ketua || a.isi_rumah_id}
                      </Link>
                      <div style={{ fontSize: "0.78rem", color: "#64748b" }}>
                        {a.isi_rumah?.zon?.nama || "-"}
                      </div>
                    </td>
                    <td style={{ padding: "8px" }}>
                      <div>{formatRinggit(a.nilai)}</div>
                      {a.item && (
                        <div style={{ fontSize: "0.78rem", color: "#475569" }}>
                          {a.item}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "8px" }}>
                      {lencanaStatus(a.status)}
                    </td>
                    <td style={{ padding: "8px" }}>
                      {a.bukti_url ? (
                        <button
                          type="button"
                          onClick={() => kendaliLihatBukti(a.bukti_url)}
                          style={{
                            background: "#e2e8f0",
                            border: "none",
                            borderRadius: "6px",
                            padding: "5px 10px",
                            fontSize: "0.8rem",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Lihat Foto Bukti
                        </button>
                      ) : (
                        <span style={{ color: "#94a3b8", fontSize: "0.8rem" }}>
                          Tiada bukti
                        </span>
                      )}
                    </td>
                    {bolehUrus && (
                      <td style={{ padding: "8px" }}>
                        <div
                          style={{
                            display: "flex",
                            gap: "6px",
                            flexWrap: "wrap",
                          }}
                        >
                          {a.status !== "diserahkan" && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalSerahan(a);
                                setCatatanSerahan(a.catatan || "");
                                setFailBukti(null);
                              }}
                              style={{
                                background: "#15803d",
                                color: "#fff",
                                border: "none",
                                borderRadius: "6px",
                                padding: "5px 10px",
                                fontSize: "0.8rem",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Tanda Diserahkan
                            </button>
                          )}
                          {a.status === "dicadang" && (
                            <button
                              type="button"
                              onClick={() => kendaliTolak(a.id)}
                              style={{
                                background: "#fee2e2",
                                color: "#991b1b",
                                border: "none",
                                borderRadius: "6px",
                                padding: "5px 10px",
                                fontSize: "0.8rem",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Tolak
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TANDA DISERAHKAN + FOTO BUKTI KE STORAGE PERIBADI */}
      {modalSerahan && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 50,
          }}
        >
          <form
            onSubmit={kendaliSimpanSerahan}
            style={{
              background: "#fff",
              borderRadius: "10px",
              padding: "20px",
              maxWidth: "460px",
              width: "100%",
            }}
          >
            <h3 style={{ margin: "0 0 8px", color: "#14532d" }}>
              Tanda Bantuan Diserahkan
            </h3>
            <p
              style={{
                margin: "0 0 14px",
                fontSize: "0.88rem",
                color: "#475569",
              }}
            >
              Penerima:{" "}
              <strong>{modalSerahan.isi_rumah?.nama_ketua}</strong> •{" "}
              {modalSerahan.program?.nama}
            </p>

            <div style={{ marginBottom: "12px" }}>
              <label style={gayaLabel}>
                Foto Bukti Penyerahan (JPG/PNG/WEBP, maks 3MB, dikecilkan
                automatik)
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={kendaliPilihFailBukti}
                style={gayaInput}
              />
              {sedangKecilkanFoto && (
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "#0f766e",
                    marginTop: "4px",
                  }}
                >
                  Mengecilkan saiz foto secara automatik...
                </div>
              )}
              {failBukti && !sedangKecilkanFoto && (
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "#166534",
                    marginTop: "4px",
                  }}
                >
                  Sedia dimuat naik: {failBukti.name} (
                  {(failBukti.size / 1024).toFixed(0)} KB)
                </div>
              )}
            </div>

            <div style={{ marginBottom: "14px" }}>
              <label style={gayaLabel}>Catatan Penyerahan</label>
              <input
                type="text"
                value={catatanSerahan}
                onChange={(e) => setCatatanSerahan(e.target.value)}
                placeholder="Cth: Diserahkan oleh AJK di kaunter masjid"
                style={gayaInput}
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "8px",
              }}
            >
              <button
                type="button"
                onClick={() => setModalSerahan(null)}
                style={{
                  background: "#e2e8f0",
                  color: "#1e293b",
                  border: "none",
                  borderRadius: "6px",
                  padding: "8px 14px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={sibukTindakan || sedangKecilkanFoto}
                style={{
                  background: "#15803d",
                  color: "#fff",
                  border: "none",
                  borderRadius: "6px",
                  padding: "8px 14px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {sibukTindakan ? "Menyimpan..." : "Sahkan Diserahkan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}