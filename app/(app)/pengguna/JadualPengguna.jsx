"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import BarisKemaskiniPengguna from "./BarisKemaskiniPengguna";
import { padamBanyakPengguna } from "./actions";
import gaya from "./pengguna.module.css";

function formatTarikhMalaysia(nilaiTarikh) {
  if (!nilaiTarikh) return "-";
  try {
    return new Intl.DateTimeFormat("ms-MY", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kuala_Lumpur",
    }).format(new Date(nilaiTarikh));
  } catch {
    return "-";
  }
}

function maklumatLencanaPeranan(peranan) {
  switch (peranan) {
    case "pentadbir":
      return { label: "Pentadbir", kelas: gaya.lencanaPentadbir };
    case "ajk_kebajikan":
      return { label: "AJK Kebajikan", kelas: gaya.lencanaAjk };
    case "wakil_zon":
      return { label: "Wakil Zon", kelas: gaya.lencanaWakil };
    default:
      return { label: "Ahli", kelas: gaya.lencanaAhli };
  }
}

export default function JadualPengguna({
  baris = [],
  senaraiZon = [],
  idPenggunaSemasa = "",
}) {
  const router = useRouter();
  const [dipilih, setDipilih] = useState([]);
  const [sedangPadam, setSedangPadam] = useState(false);
  const [notis, setNotis] = useState({ jenis: "", mesej: "" });

  // Hanya akaun selain pentadbir semasa boleh ditanda untuk padam
  const barisBolehPadam = baris.filter((item) => item.id !== idPenggunaSemasa);
  const semuaDipilih =
    barisBolehPadam.length > 0 &&
    barisBolehPadam.every((item) => dipilih.includes(item.id));

  function togolSemua() {
    setNotis({ jenis: "", mesej: "" });
    if (semuaDipilih) {
      setDipilih([]);
    } else {
      setDipilih(barisBolehPadam.map((item) => item.id));
    }
  }

  function togolSatu(id) {
    if (id === idPenggunaSemasa) return;
    setNotis({ jenis: "", mesej: "" });
    setDipilih((semasa) =>
      semasa.includes(id) ? semasa.filter((x) => x !== id) : [...semasa, id]
    );
  }

  async function kendaliPadamPukal() {
    if (dipilih.length === 0) return;

    const sah = window.confirm(
      `Adakah anda pasti mahu memadam ${dipilih.length} pengguna yang dipilih? Tindakan ini tidak boleh diundur.`
    );
    if (!sah) return;

    setSedangPadam(true);
    setNotis({ jenis: "", mesej: "" });

    try {
      const keputusan = await padamBanyakPengguna(dipilih);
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
        mesej: "Ralat sambungan berlaku semasa memadam pengguna.",
      });
    } finally {
      setSedangPadam(false);
    }
  }

  return (
    <div>
      {dipilih.length > 0 && (
        <div className={gaya.barTindakanPukal}>
          <div className={gaya.infoPilihan}>
            <strong>{dipilih.length} pengguna dipilih</strong>
            <button
              type="button"
              onClick={() => setDipilih([])}
              className={gaya.butangBatalPilihan}
            >
              Batal pilihan
            </button>
          </div>
          <button
            type="button"
            onClick={kendaliPadamPukal}
            disabled={sedangPadam}
            className={gaya.butangPadamPukal}
          >
            {sedangPadam ? "Memadam..." : `🗑️ Padam Dipilih (${dipilih.length})`}
          </button>
        </div>
      )}

      {notis.jenis === "berjaya" && (
        <div
          role="status"
          className={gaya.notisBerjaya}
          style={{ marginBottom: "14px" }}
        >
          {notis.mesej}
        </div>
      )}

      {notis.jenis === "ralat" && (
        <div
          role="alert"
          className={gaya.notisRalat}
          style={{ marginBottom: "14px" }}
        >
          {notis.mesej}
        </div>
      )}

      <div className={gaya.jadualBungkus}>
        <table className={gaya.jadual}>
          <thead>
            <tr>
              <th className={gaya.lajurSemak}>
                <input
                  type="checkbox"
                  checked={semuaDipilih}
                  onChange={togolSemua}
                  disabled={barisBolehPadam.length === 0}
                  aria-label="Pilih semua pengguna"
                  className={gaya.kotakSemak}
                />
              </th>
              <th className={gaya.lajurBil}>Bil.</th>
              <th>Pengguna &amp; E-mel</th>
              <th>Peranan</th>
              <th>Zon Kariah</th>
              <th>Tarikh Daftar</th>
              <th>Kemas Kini Peranan &amp; Zon</th>
            </tr>
          </thead>
          <tbody>
            {baris.map((item, idx) => {
              const nombor = idx + 1;
              const ialahDiriSendiri = item.id === idPenggunaSemasa;
              const barisDipilih = dipilih.includes(item.id);
              const infoPeranan = maklumatLencanaPeranan(item.peranan);

              return (
                <tr
                  key={item.id}
                  className={barisDipilih ? gaya.barisAktif : undefined}
                >
                  <td className={gaya.lajurSemak}>
                    <input
                      type="checkbox"
                      checked={barisDipilih}
                      disabled={ialahDiriSendiri}
                      onChange={() => togolSatu(item.id)}
                      title={
                        ialahDiriSendiri
                          ? "Akaun anda sendiri tidak boleh dipadam"
                          : `Pilih ${item.nama || item.emel}`
                      }
                      aria-label={`Pilih ${item.nama || item.emel}`}
                      className={gaya.kotakSemak}
                    />
                  </td>

                  <td className={gaya.lajurBil}>{nombor}.</td>

                  <td>
                    <div className={gaya.barisNama}>
                      <strong className={gaya.namaPengguna}>
                        {item.nama || "Tanpa Nama"}
                      </strong>
                      {ialahDiriSendiri && (
                        <span className={gaya.tagDiriSendiri}>Anda</span>
                      )}
                    </div>
                    <div className={gaya.emelTeks}>{item.emel || "-"}</div>
                  </td>

                  <td className={gaya.selSebaris}>
                    <span
                      className={`${gaya.lencanaPeranan} ${infoPeranan.kelas}`}
                    >
                      {infoPeranan.label}
                    </span>
                  </td>

                  <td className={gaya.selSebaris}>
                    <span
                      className={
                        item.nama_zon ? gaya.tagZonAktif : gaya.tagTiadaZon
                      }
                    >
                      {item.nama_zon || "Tiada Zon"}
                    </span>
                  </td>

                  <td className={gaya.selTarikh}>
                    {formatTarikhMalaysia(item.dicipta_pada)}
                  </td>

                  <td>
                    <BarisKemaskiniPengguna
                      pengguna={item}
                      senaraiZon={senaraiZon}
                    />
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