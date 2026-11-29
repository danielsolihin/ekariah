"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { batalPenyertaanAktiviti, sertaiAktiviti } from "./actions";
import gaya from "./aktiviti.module.css";

function formatTarikhMasa(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ms-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function SenaraiAktivitiAhli({ senaraiAktiviti = [] }) {
  const router = useRouter();
  const [senarai, setSenarai] = useState(senaraiAktiviti);
  const [asalAktiviti, setAsalAktiviti] = useState(senaraiAktiviti);
  const [sedangProsesId, setSedangProsesId] = useState(null);
  const [notis, setNotis] = useState({ jenis: "", mesej: "" });

  if (senaraiAktiviti !== asalAktiviti) {
    setAsalAktiviti(senaraiAktiviti);
    setSenarai(senaraiAktiviti);
  }

  async function kendaliSertai(id) {
    setSedangProsesId(id);
    setNotis({ jenis: "", mesej: "" });

    try {
      const res = await sertaiAktiviti(id);
      setNotis({ jenis: res.status, mesej: res.mesej });

      if (res.status === "berjaya") {
        setSenarai((semasa) =>
          semasa.map((ak) =>
            ak.id === id && !ak.disertai
              ? { ...ak, disertai: true, kiraan_peserta: ak.kiraan_peserta + 1 }
              : ak
          )
        );
        router.refresh();
      }
    } catch {
      setNotis({ jenis: "ralat", mesej: "Ralat sambungan berlaku." });
    } finally {
      setSedangProsesId(null);
    }
  }

  async function kendaliBatal(id) {
    setSedangProsesId(id);
    setNotis({ jenis: "", mesej: "" });

    try {
      const res = await batalPenyertaanAktiviti(id);
      setNotis({ jenis: res.status, mesej: res.mesej });

      if (res.status === "berjaya") {
        setSenarai((semasa) =>
          semasa.map((ak) =>
            ak.id === id && ak.disertai
              ? {
                  ...ak,
                  disertai: false,
                  kiraan_peserta: Math.max(0, ak.kiraan_peserta - 1),
                }
              : ak
          )
        );
        router.refresh();
      }
    } catch {
      setNotis({ jenis: "ralat", mesej: "Ralat sambungan berlaku." });
    } finally {
      setSedangProsesId(null);
    }
  }

  if (senarai.length === 0) {
    return (
      <div className={gaya.kotakKosong}>
        Tiada aktiviti kariah akan datang dijadualkan buat masa ini.
      </div>
    );
  }

  return (
    <div className={gaya.halaman}>
      {notis.mesej && (
        <div
          role={notis.jenis === "ralat" ? "alert" : "status"}
          className={`${gaya.notis} ${
            notis.jenis === "ralat" ? gaya.notisRalat : gaya.notisBerjaya
          }`}
        >
          {notis.mesej}
        </div>
      )}

      <div className={gaya.gridKad}>
        {senarai.map((ak) => {
          const adaHad = Number(ak.had_peserta) > 0;
          const penuh = adaHad && ak.kiraan_peserta >= ak.had_peserta;
          const peratus = adaHad
            ? Math.min(
                100,
                Math.round((ak.kiraan_peserta / ak.had_peserta) * 100)
              )
            : 0;
          const sibuk = sedangProsesId === ak.id;

          return (
            <article key={ak.id} className={gaya.kad}>
              {ak.gambar_url && (
                <Image
                  src={ak.gambar_url}
                  alt={ak.tajuk}
                  width={640}
                  height={360}
                  unoptimized
                  className={gaya.gambar}
                />
              )}

              <div className={gaya.badan}>
                <div
                  style={{ display: "flex", gap: "8px", alignItems: "center" }}
                >
                  {ak.disertai && (
                    <span
                      style={{
                        padding: "3px 9px",
                        borderRadius: "999px",
                        background: "#dcfce7",
                        color: "#166534",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                      }}
                    >
                      ✓ Telah Disertai
                    </span>
                  )}
                  {penuh && !ak.disertai && (
                    <span
                      style={{
                        padding: "3px 9px",
                        borderRadius: "999px",
                        background: "#fee2e2",
                        color: "#991b1b",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                      }}
                    >
                      Penuh
                    </span>
                  )}
                </div>

                <h2 className={gaya.tajukKad}>{ak.tajuk}</h2>

                <div className={gaya.infoBaris}>
                  <div>🗓️ Mula: {formatTarikhMasa(ak.mula)}</div>
                  {ak.tamat && <div>🏁 Tamat: {formatTarikhMasa(ak.tamat)}</div>}
                  <div>📍 Tempat: {ak.tempat}</div>
                </div>

                {ak.keterangan && (
                  <p className={gaya.keterangan}>{ak.keterangan}</p>
                )}

                <div className={gaya.kotakKapasiti}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.86rem",
                      fontWeight: 600,
                    }}
                  >
                    <span>Penyertaan Ahli</span>
                    <span>
                      {adaHad
                        ? `${ak.kiraan_peserta} / ${ak.had_peserta} peserta`
                        : `${ak.kiraan_peserta} peserta (Terbuka)`}
                    </span>
                  </div>

                  {adaHad && (
                    <div className={gaya.barKapasitiLuar}>
                      <div
                        className={
                          penuh
                            ? `${gaya.barKapasitiDalam} ${gaya.barPenuh}`
                            : gaya.barKapasitiDalam
                        }
                        style={{ width: `${peratus}%` }}
                      />
                    </div>
                  )}

                  {ak.disertai ? (
                    <button
                      type="button"
                      disabled={sibuk}
                      onClick={() => kendaliBatal(ak.id)}
                      className={gaya.butangBatal}
                    >
                      {sibuk ? "Memproses..." : "Batal Penyertaan"}
                    </button>
                  ) : penuh ? (
                    <button type="button" disabled className={gaya.butangPenuh}>
                      Penyertaan Penuh
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={sibuk}
                      onClick={() => kendaliSertai(ak.id)}
                      className={gaya.butangSertai}
                    >
                      {sibuk ? "Mendaftar..." : "Sertai Aktiviti"}
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}