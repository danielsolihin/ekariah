"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  formatMasaKuliah,
  NAMA_HARI_MINGGU,
  SENARAI_JENIS_KULIAH,
  SENARAI_ZON_SELANGOR,
} from "@/lib/hebahan";
import { muatNaikGambarMedia } from "../mediaActions";
import {
  kemaskiniTetapanMasjid,
  padamPenceramah,
  padamPengecualianKuliah,
  padamSiriKuliah,
  simpanPenceramah,
  simpanPengecualianKuliah,
  simpanSiriKuliah,
} from "./actions";
import gaya from "../urus.module.css";

export default function PengurusKuliah({
  senaraiSiri = [],
  senaraiPenceramah = [],
  senaraiPengecualian = [],
  tetapanMasjid = {},
  adalahPentadbir = false,
}) {
  const router = useRouter();
  const [tabAktif, setTabAktif] = useState("siri");
  const [notis, setNotis] = useState({ jenis: "", mesej: "" });

  // Negeri Borang Siri Kuliah
  const [siriId, setSiriId] = useState("");
  const [tajukSiri, setTajukSiri] = useState("");
  const [kitab, setKitab] = useState("");
  const [penceramahId, setPenceramahId] = useState("");
  const [jenisKuliah, setJenisKuliah] = useState("Kuliah Maghrib");
  const [hariMinggu, setHariMinggu] = useState(0);
  const [masa, setMasa] = useState("19:45");
  const [tempohMinit, setTempohMinit] = useState(60);
  const [mingguBulan, setMingguBulan] = useState([]);
  const [aktifSiri, setAktifSiri] = useState(true);

  // Negeri Borang Penceramah
  const [idPenceramah, setIdPenceramah] = useState("");
  const [namaPenceramah, setNamaPenceramah] = useState("");
  const [gelaranPenceramah, setGelaranPenceramah] = useState("");
  const [bioPenceramah, setBioPenceramah] = useState("");
  const [gambarPenceramah, setGambarPenceramah] = useState("");
  const [sedangMuatNaik, setSedangMuatNaik] = useState(false);

  // Negeri Borang Pengecualian (Batal / Ganti)
  const [kecualiSiriId, setKecualiSiriId] = useState(senaraiSiri[0]?.id || "");
  const [kecualiTarikh, setKecualiTarikh] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [kecualiJenis, setKecualiJenis] = useState("batal");
  const [penceramahGantiId, setPenceramahGantiId] = useState("");
  const [catatanKecuali, setCatatanKecuali] = useState("");

  // Negeri Tetapan Masjid, Zon Waktu Solat & WhatsApp Dinamik (Pentadbir)
  const [namaMasjid, setNamaMasjid] = useState(
    tetapanMasjid?.nama_masjid || "Masjid Kariah Seksyen 16 Shah Alam"
  );
  const [alamatRingkas, setAlamatRingkas] = useState(
    tetapanMasjid?.alamat_ringkas || "Shah Alam, Selangor Darul Ehsan"
  );
  const [kodZonSolat, setKodZonSolat] = useState(
    tetapanMasjid?.kod_zon_solat || "SGR01"
  );
  const [noWhatsappUrusetia, setNoWhatsappUrusetia] = useState(
    tetapanMasjid?.no_whatsapp_urusetia || ""
  );
  const [mesejPembukaWhatsapp, setMesejPembukaWhatsapp] = useState(
    tetapanMasjid?.mesej_pembuka_whatsapp ||
      "Assalamualaikum pihak pengurusan masjid, saya ingin bertanya berkaitan urusan kariah."
  );

  function togolMinggu(m) {
    setMingguBulan((semasa) =>
      semasa.includes(m) ? semasa.filter((x) => x !== m) : [...semasa, m]
    );
  }

  function suntingSiri(s) {
    setSiriId(s.id);
    setTajukSiri(s.tajuk || "");
    setKitab(s.kitab || "");
    setPenceramahId(s.penceramah_id || "");
    setJenisKuliah(s.jenis || "Kuliah Maghrib");
    setHariMinggu(s.hari_minggu ?? 0);
    setMasa((s.masa || "19:45").slice(0, 5));
    setTempohMinit(s.tempoh_minit || 60);
    setMingguBulan(Array.isArray(s.minggu_bulan) ? s.minggu_bulan : []);
    setAktifSiri(Boolean(s.aktif));
  }

  function resetSiri() {
    setSiriId("");
    setTajukSiri("");
    setKitab("");
    setPenceramahId("");
    setJenisKuliah("Kuliah Maghrib");
    setHariMinggu(0);
    setMasa("19:45");
    setTempohMinit(60);
    setMingguBulan([]);
    setAktifSiri(true);
  }

  async function hantarSiri(e) {
    e.preventDefault();
    const res = await simpanSiriKuliah({
      id: siriId,
      tajuk: tajukSiri,
      kitab,
      penceramah_id: penceramahId,
      jenis: jenisKuliah,
      hari_minggu: hariMinggu,
      masa,
      tempoh_minit: tempohMinit,
      minggu_bulan: mingguBulan,
      aktif: aktifSiri,
    });
    setNotis({ jenis: res.status, mesej: res.mesej });
    if (res.status === "berjaya") {
      resetSiri();
      router.refresh();
    }
  }

  async function hantarPenceramah(e) {
    e.preventDefault();
    const res = await simpanPenceramah({
      id: idPenceramah,
      nama: namaPenceramah,
      gelaran: gelaranPenceramah,
      bio: bioPenceramah,
      gambar_url: gambarPenceramah,
    });
    setNotis({ jenis: res.status, mesej: res.mesej });
    if (res.status === "berjaya") {
      setIdPenceramah("");
      setNamaPenceramah("");
      setGelaranPenceramah("");
      setBioPenceramah("");
      setGambarPenceramah("");
      router.refresh();
    }
  }

  async function muatNaikFotoPenceramah(e) {
    const fail = e.target.files?.[0];
    if (!fail) return;
    setSedangMuatNaik(true);
    const fd = new FormData();
    fd.append("fail", fail);
    const res = await muatNaikGambarMedia(fd, "penceramah");
    if (res.status === "berjaya") setGambarPenceramah(res.url);
    else setNotis({ jenis: "ralat", mesej: res.mesej });
    setSedangMuatNaik(false);
  }

  async function hantarPengecualian(e) {
    e.preventDefault();
    const res = await simpanPengecualianKuliah({
      siri_id: kecualiSiriId,
      tarikh: kecualiTarikh,
      jenis: kecualiJenis,
      penceramah_ganti_id: penceramahGantiId,
      catatan: catatanKecuali,
    });
    setNotis({ jenis: res.status, mesej: res.mesej });
    if (res.status === "berjaya") {
      setCatatanKecuali("");
      router.refresh();
    }
  }

  async function hantarTetapanMasjid(e) {
    e.preventDefault();
    const res = await kemaskiniTetapanMasjid({
      nama_masjid: namaMasjid,
      alamat_ringkas: alamatRingkas,
      kod_zon_solat: kodZonSolat,
      no_whatsapp_urusetia: noWhatsappUrusetia,
      mesej_pembuka_whatsapp: mesejPembukaWhatsapp,
    });
    setNotis({ jenis: res.status, mesej: res.mesej });
    if (res.status === "berjaya") router.refresh();
  }

  const petaPenceramah = {};
  for (const p of senaraiPenceramah) {
    petaPenceramah[p.id] = `${p.gelaran ? `${p.gelaran} ` : ""}${p.nama}`;
  }

  const petaSiri = {};
  for (const s of senaraiSiri) {
    petaSiri[s.id] = s.tajuk;
  }

  return (
    <div className={gaya.halaman}>
      {/* BAR TAB MODUL KULIAH */}
      <div className={gaya.barTab} role="tablist">
        <button
          type="button"
          onClick={() => setTabAktif("siri")}
          className={
            tabAktif === "siri" ? `${gaya.tab} ${gaya.tabAktif}` : gaya.tab
          }
        >
          1. Siri Kuliah ({senaraiSiri.length})
        </button>
        <button
          type="button"
          onClick={() => setTabAktif("penceramah")}
          className={
            tabAktif === "penceramah"
              ? `${gaya.tab} ${gaya.tabAktif}`
              : gaya.tab
          }
        >
          2. Senarai Penceramah ({senaraiPenceramah.length})
        </button>
        <button
          type="button"
          onClick={() => setTabAktif("pengecualian")}
          className={
            tabAktif === "pengecualian"
              ? `${gaya.tab} ${gaya.tabAktif}`
              : gaya.tab
          }
        >
          3. Tandakan Batal / Ganti ({senaraiPengecualian.length})
        </button>
        {adalahPentadbir && (
          <button
            type="button"
            onClick={() => setTabAktif("masjid")}
            className={
              tabAktif === "masjid" ? `${gaya.tab} ${gaya.tabAktif}` : gaya.tab
            }
          >
            4. Tetapan Masjid &amp; WhatsApp
          </button>
        )}
      </div>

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

      {/* TAB 1: SIRI KULIAH */}
      {tabAktif === "siri" && (
        <>
          <form onSubmit={hantarSiri} className={gaya.kad}>
            <h2
              style={{
                margin: "0 0 14px",
                fontSize: "1.15rem",
                color: "#14532d",
              }}
            >
              {siriId ? "Kemaskini Siri Kuliah" : "Tambah Siri Kuliah Baharu"}
            </h2>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "14px" }}
            >
              <div className={gaya.gridDua}>
                <div>
                  <label className={gaya.label}>Tajuk Pengajian</label>
                  <input
                    type="text"
                    value={tajukSiri}
                    onChange={(e) => setTajukSiri(e.target.value)}
                    className={gaya.input}
                    placeholder="Contoh: Pengajian Fiqh Ibadah"
                    required
                  />
                </div>
                <div>
                  <label className={gaya.label}>Nama Kitab (Pilihan)</label>
                  <input
                    type="text"
                    value={kitab}
                    onChange={(e) => setKitab(e.target.value)}
                    className={gaya.input}
                    placeholder="Contoh: Matla'ul Badrain / Riyadus Solihin"
                  />
                </div>
              </div>

              <div className={gaya.gridTiga}>
                <div>
                  <label className={gaya.label}>Jenis Kuliah</label>
                  <select
                    value={jenisKuliah}
                    onChange={(e) => setJenisKuliah(e.target.value)}
                    className={gaya.pilih}
                  >
                    {SENARAI_JENIS_KULIAH.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={gaya.label}>Penceramah Tetap</label>
                  <select
                    value={penceramahId}
                    onChange={(e) => setPenceramahId(e.target.value)}
                    className={gaya.pilih}
                  >
                    <option value="">-- Penceramah Jemputan / Tiada --</option>
                    {senaraiPenceramah.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.gelaran ? `${p.gelaran} ` : ""}
                        {p.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={gaya.label}>Hari Mingguan</label>
                  <select
                    value={hariMinggu}
                    onChange={(e) => setHariMinggu(Number(e.target.value))}
                    className={gaya.pilih}
                  >
                    {NAMA_HARI_MINGGU.map((nama, idx) => (
                      <option key={nama} value={idx}>
                        {nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={gaya.gridDua}>
                <div>
                  <label className={gaya.label}>Masa Mula</label>
                  <input
                    type="time"
                    value={masa}
                    onChange={(e) => setMasa(e.target.value)}
                    className={gaya.input}
                    required
                  />
                </div>
                <div>
                  <label className={gaya.label}>Tempoh (Minit)</label>
                  <input
                    type="number"
                    min="15"
                    step="5"
                    value={tempohMinit}
                    onChange={(e) => setTempohMinit(e.target.value)}
                    className={gaya.input}
                  />
                </div>
              </div>

              <div>
                <label className={gaya.label}>
                  Minggu Dalam Bulan (Biarkan kosong semua jika diadakan setiap
                  minggu)
                </label>
                <div className={gaya.barisSemak}>
                  {[1, 2, 3, 4, 5].map((m) => (
                    <label key={m} className={gaya.itemSemak}>
                      <input
                        type="checkbox"
                        checked={mingguBulan.includes(m)}
                        onChange={() => togolMinggu(m)}
                      />
                      Minggu ke-{m}
                    </label>
                  ))}
                </div>
              </div>

              <label className={gaya.itemSemak}>
                <input
                  type="checkbox"
                  checked={aktifSiri}
                  onChange={(e) => setAktifSiri(e.target.checked)}
                />
                Siri Kuliah Aktif
              </label>

              <div style={{ display: "flex", gap: "8px" }}>
                <button type="submit" className={gaya.butangUtama}>
                  {siriId ? "Kemaskini Siri" : "Simpan Siri Kuliah"}
                </button>
                {siriId && (
                  <button
                    type="button"
                    onClick={resetSiri}
                    className={gaya.butangSekunder}
                  >
                    Batal Sunting
                  </button>
                )}
              </div>
            </div>
          </form>

          <div className={gaya.jadualBungkus}>
            <table className={gaya.jadual}>
              <thead>
                <tr>
                  <th>Hari &amp; Masa</th>
                  <th>Tajuk &amp; Kitab</th>
                  <th>Jenis</th>
                  <th>Penceramah</th>
                  <th>Kekerapan</th>
                  <th>Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {senaraiSiri.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{ textAlign: "center", padding: "20px" }}
                    >
                      Tiada siri kuliah didaftarkan.
                    </td>
                  </tr>
                ) : (
                  senaraiSiri.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{NAMA_HARI_MINGGU[s.hari_minggu]}</strong>
                        <div style={{ fontSize: "0.82rem" }}>
                          {formatMasaKuliah(s.masa)}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{s.tajuk}</div>
                        {s.kitab && (
                          <div style={{ fontSize: "0.82rem", color: "#4b5563" }}>
                            Kitab: {s.kitab}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={gaya.lencana}>{s.jenis}</span>
                      </td>
                      <td>{petaPenceramah[s.penceramah_id] || "-"}</td>
                      <td>
                        {Array.isArray(s.minggu_bulan) &&
                        s.minggu_bulan.length > 0
                          ? `Minggu ${s.minggu_bulan.join(", ")}`
                          : "Setiap minggu"}
                        {!s.aktif ? " (Tidak Aktif)" : ""}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            onClick={() => suntingSiri(s)}
                            className={gaya.butangKecil}
                          >
                            Sunting
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm("Padam siri kuliah ini?"))
                                return;
                              const r = await padamSiriKuliah(s.id);
                              setNotis({ jenis: r.status, mesej: r.mesej });
                              router.refresh();
                            }}
                            className={gaya.butangBahaya}
                          >
                            Padam
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* TAB 2: DIREKTORI PENCERAMAH */}
      {tabAktif === "penceramah" && (
        <>
          <form onSubmit={hantarPenceramah} className={gaya.kad}>
            <h2
              style={{
                margin: "0 0 14px",
                fontSize: "1.15rem",
                color: "#14532d",
              }}
            >
              {idPenceramah ? "Kemaskini Penceramah" : "Tambah Penceramah"}
            </h2>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "14px" }}
            >
              <div className={gaya.gridDua}>
                <div>
                  <label className={gaya.label}>Gelaran (Pilihan)</label>
                  <input
                    type="text"
                    value={gelaranPenceramah}
                    onChange={(e) => setGelaranPenceramah(e.target.value)}
                    className={gaya.input}
                    placeholder="Contoh: Ustaz / Ustazah / Dr."
                  />
                </div>
                <div>
                  <label className={gaya.label}>Nama Penuh Penceramah</label>
                  <input
                    type="text"
                    value={namaPenceramah}
                    onChange={(e) => setNamaPenceramah(e.target.value)}
                    className={gaya.input}
                    placeholder="Contoh: Ahmad Fauzi bin Ismail"
                    required
                  />
                </div>
              </div>

              <div>
                <label className={gaya.label}>
                  Biodata / Tauliah MAIS (Pilihan)
                </label>
                <textarea
                  value={bioPenceramah}
                  onChange={(e) => setBioPenceramah(e.target.value)}
                  className={gaya.teksKawasan}
                  placeholder="Kelulusan, bidang kepakaran, atau nombor tauliah..."
                />
              </div>

              <div>
                <label className={gaya.label}>Foto Penceramah (Pilihan)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={muatNaikFotoPenceramah}
                  disabled={sedangMuatNaik}
                />
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button type="submit" className={gaya.butangUtama}>
                  {idPenceramah ? "Kemaskini Penceramah" : "Simpan Penceramah"}
                </button>
              </div>
            </div>
          </form>

          <div className={gaya.jadualBungkus}>
            <table className={gaya.jadual}>
              <thead>
                <tr>
                  <th>Nama Penceramah</th>
                  <th>Biodata</th>
                  <th>Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {senaraiPenceramah.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 700 }}>
                      {p.gelaran ? `${p.gelaran} ` : ""}
                      {p.nama}
                    </td>
                    <td>{p.bio || "-"}</td>
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          type="button"
                          onClick={() => {
                            setIdPenceramah(p.id);
                            setNamaPenceramah(p.nama || "");
                            setGelaranPenceramah(p.gelaran || "");
                            setBioPenceramah(p.bio || "");
                            setGambarPenceramah(p.gambar_url || "");
                          }}
                          className={gaya.butangKecil}
                        >
                          Sunting
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm("Padam rekod penceramah ini?"))
                              return;
                            const r = await padamPenceramah(p.id);
                            setNotis({ jenis: r.status, mesej: r.mesej });
                            router.refresh();
                          }}
                          className={gaya.butangBahaya}
                        >
                          Padam
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* TAB 3: PENGECUALIAN SESI (BATAL / PENCERAMAH GANTI) */}
      {tabAktif === "pengecualian" && (
        <>
          <form onSubmit={hantarPengecualian} className={gaya.kad}>
            <h2
              style={{
                margin: "0 0 14px",
                fontSize: "1.15rem",
                color: "#14532d",
              }}
            >
              Tandakan Sesi Kuliah Batal atau Penceramah Ganti
            </h2>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "14px" }}
            >
              <div className={gaya.gridTiga}>
                <div>
                  <label className={gaya.label}>Pilih Siri Kuliah</label>
                  <select
                    value={kecualiSiriId}
                    onChange={(e) => setKecualiSiriId(e.target.value)}
                    className={gaya.pilih}
                    required
                  >
                    <option value="">-- Pilih Siri --</option>
                    {senaraiSiri.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.tajuk} ({NAMA_HARI_MINGGU[s.hari_minggu]})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={gaya.label}>Tarikh Sesi</label>
                  <input
                    type="date"
                    value={kecualiTarikh}
                    onChange={(e) => setKecualiTarikh(e.target.value)}
                    className={gaya.input}
                    required
                  />
                </div>

                <div>
                  <label className={gaya.label}>Status Sesi</label>
                  <select
                    value={kecualiJenis}
                    onChange={(e) => setKecualiJenis(e.target.value)}
                    className={gaya.pilih}
                  >
                    <option value="batal">Kuliah Batal / Ditangguh</option>
                    <option value="ganti">Penceramah Ganti</option>
                  </select>
                </div>
              </div>

              {kecualiJenis === "ganti" && (
                <div>
                  <label className={gaya.label}>Pilih Penceramah Ganti</label>
                  <select
                    value={penceramahGantiId}
                    onChange={(e) => setPenceramahGantiId(e.target.value)}
                    className={gaya.pilih}
                    required
                  >
                    <option value="">-- Pilih Penceramah Ganti --</option>
                    {senaraiPenceramah.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.gelaran ? `${p.gelaran} ` : ""}
                        {p.nama}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className={gaya.label}>Catatan Makluman Jemaah</label>
                <input
                  type="text"
                  value={catatanKecuali}
                  onChange={(e) => setCatatanKecuali(e.target.value)}
                  className={gaya.input}
                  placeholder="Contoh: Ustaz uzur / Majlis bacaan Yasin khas"
                />
              </div>

              <div>
                <button type="submit" className={gaya.butangUtama}>
                  Simpan Pengecualian Sesi
                </button>
              </div>
            </div>
          </form>

          <div className={gaya.jadualBungkus}>
            <table className={gaya.jadual}>
              <thead>
                <tr>
                  <th>Tarikh</th>
                  <th>Siri Kuliah</th>
                  <th>Status</th>
                  <th>Catatan / Ganti</th>
                  <th>Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {senaraiPengecualian.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      style={{ textAlign: "center", padding: "20px" }}
                    >
                      Tiada pengecualian sesi direkodkan.
                    </td>
                  </tr>
                ) : (
                  senaraiPengecualian.map((kp) => (
                    <tr key={`${kp.siri_id}-${kp.tarikh}`}>
                      <td>{kp.tarikh}</td>
                      <td style={{ fontWeight: 700 }}>
                        {petaSiri[kp.siri_id] || "-"}
                      </td>
                      <td>
                        {kp.jenis === "batal" ? (
                          <span style={{ color: "#991b1b", fontWeight: 700 }}>
                            Batal
                          </span>
                        ) : (
                          <span style={{ color: "#92400e", fontWeight: 700 }}>
                            Ganti
                          </span>
                        )}
                      </td>
                      <td>
                        {kp.jenis === "ganti" &&
                          `Diganti oleh: ${petaPenceramah[kp.penceramah_ganti_id] || "-"} `}
                        {kp.catatan ? `(${kp.catatan})` : ""}
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={async () => {
                            const r = await padamPengecualianKuliah(
                              kp.siri_id,
                              kp.tarikh
                            );
                            setNotis({ jenis: r.status, mesej: r.mesej });
                            router.refresh();
                          }}
                          className={gaya.butangBahaya}
                        >
                          Pulihkan Jadual
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* TAB 4: TETAPAN MASJID, ZON WAKTU SOLAT JAKIM & WHATSAPP DINAMIK (PENTADBIR) */}
      {tabAktif === "masjid" && adalahPentadbir && (
        <form onSubmit={hantarTetapanMasjid} className={gaya.kad}>
          <h2
            style={{
              margin: "0 0 14px",
              fontSize: "1.15rem",
              color: "#14532d",
            }}
          >
            Tetapan Laman Awam Masjid, Zon Solat &amp; WhatsApp Urusetia
          </h2>
          <div
            style={{ display: "flex", flexDirection: "column", gap: "14px" }}
          >
            <div>
              <label className={gaya.label}>Nama Rasmi Masjid</label>
              <input
                type="text"
                value={namaMasjid}
                onChange={(e) => setNamaMasjid(e.target.value)}
                className={gaya.input}
                required
              />
            </div>

            <div>
              <label className={gaya.label}>Alamat / Keterangan Ringkas</label>
              <input
                type="text"
                value={alamatRingkas}
                onChange={(e) => setAlamatRingkas(e.target.value)}
                className={gaya.input}
              />
            </div>

            <div>
              <label className={gaya.label}>Kod Zon Waktu Solat JAKIM</label>
              <select
                value={kodZonSolat}
                onChange={(e) => setKodZonSolat(e.target.value)}
                className={gaya.pilih}
              >
                {SENARAI_ZON_SELANGOR.map((z) => (
                  <option key={z.kod} value={z.kod}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={gaya.gridDua}>
              <div>
                <label className={gaya.label}>
                  No. WhatsApp Rasmi Masjid (Untuk Pautan wa.me)
                </label>
                <input
                  type="text"
                  value={noWhatsappUrusetia}
                  onChange={(e) => setNoWhatsappUrusetia(e.target.value)}
                  className={gaya.input}
                  placeholder="Contoh: 012-3456789 atau 60123456789"
                />
                <small style={{ color: "#4b5563", fontSize: "0.78rem" }}>
                  Semasa ujian anda boleh letak nombor sendiri; admin masjid
                  boleh menukarnya bila-bila masa tanpa ubah kod.
                </small>
              </div>

              <div>
                <label className={gaya.label}>
                  Mesej Pembuka WhatsApp Ahli
                </label>
                <input
                  type="text"
                  value={mesejPembukaWhatsapp}
                  onChange={(e) => setMesejPembukaWhatsapp(e.target.value)}
                  className={gaya.input}
                />
              </div>
            </div>

            <div>
              <button type="submit" className={gaya.butangUtama}>
                Simpan Tetapan Masjid
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}