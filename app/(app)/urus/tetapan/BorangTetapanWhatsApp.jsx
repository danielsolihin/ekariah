"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { simpanTetapanWhatsApp, ujiHantarWhatsApp } from "./actions";
import gaya from "../urus.module.css";

export default function BorangTetapanWhatsApp({
  tetapanAwal,
  senaraiTemplat = [],
}) {
  const router = useRouter();

  const [enabled, setEnabled] = useState(Boolean(tetapanAwal?.enabled));
  const [phoneNumberId, setPhoneNumberId] = useState(
    tetapanAwal?.phone_number_id || ""
  );
  const [businessAccountId, setBusinessAccountId] = useState(
    tetapanAwal?.business_account_id || ""
  );
  const [accessToken, setAccessToken] = useState("");
  const [defaultTemplate, setDefaultTemplate] = useState(
    tetapanAwal?.default_template || "hebahan_umum"
  );
  const [defaultLanguage, setDefaultLanguage] = useState(
    tetapanAwal?.default_language || "ms"
  );
  const [modUjian, setModUjian] = useState(tetapanAwal?.mod_ujian || "");
  const [namaMasjid, setNamaMasjid] = useState(
    tetapanAwal?.nama_masjid || ""
  );

  const [telefonUjian, setTelefonUjian] = useState("");
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const [sedangUji, setSedangUji] = useState(false);
  const [notis, setNotis] = useState({ jenis: "", mesej: "" });

  async function kendaliSimpan(e) {
    e.preventDefault();
    setSedangSimpan(true);
    setNotis({ jenis: "", mesej: "" });

    try {
      const res = await simpanTetapanWhatsApp({
        enabled,
        phone_number_id: phoneNumberId.trim(),
        business_account_id: businessAccountId.trim(),
        access_token: accessToken.trim(),
        default_template: defaultTemplate.trim(),
        default_language: defaultLanguage.trim(),
        mod_ujian: modUjian,
        nama_masjid: namaMasjid.trim(),
      });

      setNotis({ jenis: res.status, mesej: res.mesej });

      if (res.status === "berjaya") {
        setAccessToken("");
        router.refresh();
      }
    } catch {
      setNotis({
        jenis: "ralat",
        mesej: "Ralat tidak dijangka semasa menyimpan tetapan WhatsApp.",
      });
    } finally {
      setSedangSimpan(false);
    }
  }

  async function kendaliUjiHantar(e) {
    e.preventDefault();
    setSedangUji(true);
    setNotis({ jenis: "", mesej: "" });

    try {
      const res = await ujiHantarWhatsApp({
        telefon: telefonUjian.trim(),
        namaTemplat: defaultTemplate.trim(),
        bahasa: defaultLanguage.trim(),
        konfigSemasa: {
          enabled,
          phone_number_id: phoneNumberId.trim(),
          business_account_id: businessAccountId.trim(),
          access_token: accessToken.trim(),
          default_template: defaultTemplate.trim(),
          default_language: defaultLanguage.trim(),
          mod_ujian: modUjian,
          nama_masjid: namaMasjid.trim(),
        },
      });

      setNotis({ jenis: res.status, mesej: res.mesej });
    } catch {
      setNotis({
        jenis: "ralat",
        mesej: "Ralat tidak dijangka semasa menghantar mesej ujian.",
      });
    } finally {
      setSedangUji(false);
    }
  }

  const labelSumber =
    tetapanAwal?.sumber === "pangkalan_data"
      ? "Pangkalan Data (tetapan_sistem)"
      : ".env.local (Fallback)";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div
        className={gaya.kad}
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <strong style={{ color: "#0b3948", fontSize: "0.95rem" }}>
              Status Integrasi WhatsApp Cloud API
            </strong>
            <span className={gaya.lencana}>
              {enabled ? "Aktif" : "Tidak Aktif"}
            </span>
          </div>
          <div style={{ fontSize: "0.82rem", color: "#475569" }}>
            Sumber aktif: <strong>{labelSumber}</strong>
            {tetapanAwal?.ada_token && (
              <>
                {" "}
                - Token tersimpan:{" "}
                <code>{tetapanAwal.token_bertopeng}</code>
              </>
            )}
          </div>
        </div>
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

      <form onSubmit={kendaliSimpan} className={gaya.kad}>
        <h2
          style={{
            margin: "0 0 14px",
            fontSize: "1.12rem",
            color: "var(--utama, #0f4c5c)",
          }}
        >
          Parameter Sambungan Meta WhatsApp
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <label className={gaya.itemSemak}>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            Aktifkan penghantaran hebahan &amp; peringatan melalui WhatsApp
          </label>

          <div className={gaya.gridDua}>
            <div>
              <label className={gaya.label}>Phone Number ID</label>
              <input
                type="text"
                value={phoneNumberId}
                onChange={(e) => setPhoneNumberId(e.target.value)}
                className={gaya.input}
                placeholder="Contoh: 109876543210987"
              />
            </div>

            <div>
              <label className={gaya.label}>
                WhatsApp Business Account ID (Pilihan)
              </label>
              <input
                type="text"
                value={businessAccountId}
                onChange={(e) => setBusinessAccountId(e.target.value)}
                className={gaya.input}
                placeholder="Contoh: 987654321098765"
              />
            </div>
          </div>

          <div className={gaya.gridDua}>
            <div>
              <label className={gaya.label}>
                Access Token (Biarkan kosong untuk kekalkan token sedia ada)
              </label>
              <input
                type="password"
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                className={gaya.input}
                placeholder={
                  tetapanAwal?.ada_token
                    ? `Tersimpan (${tetapanAwal.token_bertopeng}) — tampal token baharu jika tukar`
                    : "EAAG..."
                }
                autoComplete="off"
              />
            </div>

            <div>
              <label className={gaya.label}>Nama Paparan Masjid</label>
              <input
                type="text"
                value={namaMasjid}
                onChange={(e) => setNamaMasjid(e.target.value)}
                className={gaya.input}
                placeholder="Contoh: Masjid Al-Falah Seksyen 16"
              />
            </div>
          </div>

          <div className={gaya.gridTiga}>
            <div>
              <label className={gaya.label}>Templat Lalai</label>
              <select
                value={defaultTemplate}
                onChange={(e) => setDefaultTemplate(e.target.value)}
                className={gaya.pilih}
              >
                {senaraiTemplat.map((t) => (
                  <option key={t.kod} value={t.kod}>
                    {t.label} ({t.kod})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={gaya.label}>Kod Bahasa Templat</label>
              <input
                type="text"
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value)}
                className={gaya.input}
                placeholder="ms"
              />
            </div>

            <div>
              <label className={gaya.label}>Mod Penghantaran / Ujian</label>
              <select
                value={modUjian}
                onChange={(e) => setModUjian(e.target.value)}
                className={gaya.pilih}
              >
                <option value="">Produksi (Templat Rasmi)</option>
                <option value="hello_world">Ujian: hello_world (en_US)</option>
                <option value="teks">Ujian: Teks Langsung (24 jam)</option>
              </select>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={sedangSimpan}
              className={gaya.butangUtama}
            >
              {sedangSimpan ? "Menyimpan..." : "Simpan Parameter"}
            </button>
          </div>
        </div>
      </form>

      <form onSubmit={kendaliUjiHantar} className={gaya.kad}>
        <h2
          style={{
            margin: "0 0 8px",
            fontSize: "1.12rem",
            color: "var(--utama, #0f4c5c)",
          }}
        >
          Uji Hantar Mesej WhatsApp
        </h2>
        <p style={{ margin: "0 0 14px", fontSize: "0.84rem", color: "#475569" }}>
          Masukkan nombor telefon penerima (pastikan nombor telah didaftarkan
          dalam <em>Allowed List</em> jika akaun Meta masih di peringkat ujian).
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            alignItems: "center",
          }}
        >
          <input
            type="tel"
            value={telefonUjian}
            onChange={(e) => setTelefonUjian(e.target.value)}
            className={gaya.input}
            style={{ maxWidth: "280px" }}
            placeholder="Contoh: 0123456789"
            required
          />
          <button
            type="submit"
            disabled={sedangUji}
            className={gaya.butangSekunder}
          >
            {sedangUji ? "Menghantar Ujian..." : "Hantar Mesej Ujian"}
          </button>
        </div>
      </form>
    </div>
  );
}