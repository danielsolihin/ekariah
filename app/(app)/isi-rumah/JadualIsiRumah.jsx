"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { topengKP } from "@/lib/kebajikan";
import { padamBanyakIsiRumah } from "@/app/(app)/daftar/actions";
import gaya from "./isiRumah.module.css";

function kelasStatus(status) {
  if (status === "disahkan") return `${gaya.lencana} ${gaya.lencanaDisahkan}`;
  if (status === "tidak_aktif")
    return `${gaya.lencana} ${gaya.lencanaTidakAktif}`;
  return `${gaya.lencana} ${gaya.lencanaMenunggu}`;
}

function labelStatus(status) {
  if (status === "disahkan") return "Disahkan";
  if (status === "tidak_aktif") return "Tidak Aktif";
  return "Menunggu";
}

export default function JadualIsiRumah({
  baris = [],
  indeksMula = 0,
  bolehPadam = false,
}) {
  const router = useRouter();
  const [dipilih, setDipilih] = useState([]);
  const [sedangPadam, setSedangPadam] = useState(false);
  const [notis, setNotis] = useState({ jenis: "", mesej: "" });

  const semuaDipilih =
    baris.length > 0 && baris.every((item) => dipilih.includes(item.id));

  function togolSemua() {
    setNotis({ jenis: "", mesej: "" });
    if (semuaDipilih) {
      setDipilih([]);
    } else {
      setDipilih(baris.map((item) => item.id));
    }
  }

  function togolSatu(id) {
    setNotis({ jenis: "", mesej: "" });
    setDipilih((semasa) =>
      semasa.includes(id) ? semasa.filter((x) => x !== id) : [...semasa, id]
    );
  }

  async function kendaliPadam() {
    if (dipilih.length === 0) return;

    const sah = window.confirm(
      `Adakah anda pasti mahu memadam ${dipilih.length} rekod isi rumah yang dipilih? Tindakan ini tidak boleh diundur.`
    );
    if (!sah) return;

    setSedangPadam(true);
    setNotis({ jenis: "", mesej: "" });

    try {
      const keputusan = await padamBanyakIsiRumah(dipilih);
      setNotis({
        jenis: keputusan.status,
        mesej: keputusan.mesej,
      });

      if (keputusan.status === "berjaya") {
        setDipilih([]);
        router.refresh();
      }
    } catch {
      setNotis({
        jenis: "ralat",
        mesej: "Ralat sambungan berlaku semasa memadam rekod.",
      });
    } finally {
      setSedangPadam(false);
    }
  }

  const gayaSelAtas = { verticalAlign: "top" };

  return (
    <div>
      {bolehPadam && dipilih.length > 0 && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            marginBottom: "12px",
            padding: "12px 16px",
            borderRadius: "var(--radius-kawalan)",
            background: "var(--ralat-bg)",
            border: "1px solid var(--ralat-sempadan)",
          }}
        >
          <strong style={{ color: "var(--ralat-teks)" }}>
            {dipilih.length} rekod dipilih
          </strong>
          <button
            type="button"
            onClick={kendaliPadam}
            disabled={sedangPadam}
            className={gaya.butangBahaya}
          >
            {sedangPadam ? "Memadam..." : `Padam (${dipilih.length})`}
          </button>
        </div>
      )}

      {notis.jenis === "berjaya" && (
        <div
          role="status"
          className={gaya.notisBerjaya}
          style={{ marginBottom: "12px" }}
        >
          {notis.mesej}
        </div>
      )}
      {notis.jenis === "ralat" && (
        <div
          role="alert"
          className={gaya.notisRalat}
          style={{ marginBottom: "12px" }}
        >
          {notis.mesej}
        </div>
      )}

      <div className={gaya.jadualBungkus}>
        <table className={gaya.jadual}>
          <thead>
            <tr>
              {bolehPadam && (
                <th
                  style={{
                    width: "40px",
                    paddingRight: "6px",
                    textAlign: "center",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={semuaDipilih}
                    onChange={togolSemua}
                    aria-label="Pilih semua rekod"
                    style={{
                      width: "16px",
                      height: "16px",
                      cursor: "pointer",
                      verticalAlign: "middle",
                    }}
                  />
                </th>
              )}
              <th style={{ width: "42px", paddingLeft: "6px", paddingRight: "8px" }}>
                Bil.
              </th>
              <th>Nama Ketua Keluarga</th>
              <th>No. KP</th>
              <th>Telefon</th>
              <th>Zon</th>
              <th>Status</th>
              <th>Tindakan</th>
            </tr>
          </thead>
          <tbody>
            {baris.map((item, idx) => {
              const nombor = indeksMula + idx + 1;
              const barisDipilih = dipilih.includes(item.id);
              return (
                <tr
                  key={item.id}
                  style={
                    barisDipilih ? { background: "var(--utama-cair, #f0f9fa)" } : undefined
                  }
                >
                  {bolehPadam && (
                    <td
                      style={{
                        ...gayaSelAtas,
                        width: "40px",
                        paddingRight: "6px",
                        textAlign: "center",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={barisDipilih}
                        onChange={() => togolSatu(item.id)}
                        aria-label={`Pilih ${item.nama_ketua}`}
                        style={{
                          width: "16px",
                          height: "16px",
                          marginTop: "2px",
                          cursor: "pointer",
                        }}
                      />
                    </td>
                  )}
                  <td
                    style={{
                      ...gayaSelAtas,
                      width: "42px",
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
                      {item.nama_ketua}
                    </strong>
                    {item.alamat && (
                      <div
                        style={{
                          marginTop: "2px",
                          fontSize: "0.82rem",
                          lineHeight: 1.4,
                          color: "var(--teks-sederhana, #475569)",
                        }}
                      >
                        {item.alamat}
                      </div>
                    )}
                  </td>
                  <td style={{ ...gayaSelAtas, whiteSpace: "nowrap" }}>
                    {topengKP(item.no_kp)}
                  </td>
                  <td style={{ ...gayaSelAtas, whiteSpace: "nowrap" }}>
                    {item.telefon}
                  </td>
                  <td style={gayaSelAtas}>{item.zon?.nama || "-"}</td>
                  <td style={gayaSelAtas}>
                    <span className={kelasStatus(item.status_rekod)}>
                      {labelStatus(item.status_rekod)}
                    </span>
                  </td>
                  <td style={{ ...gayaSelAtas, whiteSpace: "nowrap" }}>
                   <Link
  href={`/isi-rumah/${item.id}`}
  className={gaya.pautanJadual}
>
  Lihat Profil →
</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}