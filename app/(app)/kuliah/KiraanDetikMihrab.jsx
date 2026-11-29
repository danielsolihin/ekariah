"use client";

import { useEffect, useMemo, useState } from "react";
import gaya from "./kuliah.module.css";

function duaDigit(nombor) {
  return String(Math.max(0, nombor)).padStart(2, "0");
}

export default function KiraanDetikMihrab({ senaraiSesi = [] }) {
  const [masaSemasa, setMasaSemasa] = useState(null);

  useEffect(() => {
    const kemaskini = () => setMasaSemasa(Date.now());
    const idSegera = setTimeout(kemaskini, 0);
    const pemasa = setInterval(kemaskini, 1000);

    return () => {
      clearTimeout(idSegera);
      clearInterval(pemasa);
    };
  }, []);

  const sesiSeterusnya = useMemo(() => {
    if (masaSemasa === null) {
      return senaraiSesi.find((s) => s.status_sesi !== "batal") || null;
    }
    return (
      senaraiSesi.find(
        (s) =>
          s.status_sesi !== "batal" &&
          new Date(s.tamat_pada).getTime() > masaSemasa
      ) || null
    );
  }, [senaraiSesi, masaSemasa]);

  if (!sesiSeterusnya) {
    return (
      <div className={gaya.bungkusMihrab}>
        <div className={gaya.mihrab}>
          <span className={gaya.labelMihrab}>Jadual Pengajian Masjid</span>
          <h2 className={gaya.tajukMihrab}>Tiada Sesi Kuliah Terdekat</h2>
          <p className={gaya.penceramahMihrab} style={{ marginBottom: 0 }}>
            Sila rujuk senarai siri pengajian tetap mingguan di bawah.
          </p>
        </div>
      </div>
    );
  }

  const mulaMs = new Date(sesiSeterusnya.mula_pada).getTime();
  const sedangBerlangsung = masaSemasa !== null && masaSemasa >= mulaMs;
  const bakiSaat =
    masaSemasa === null
      ? 0
      : Math.max(0, Math.floor((mulaMs - masaSemasa) / 1000));

  const hari = Math.floor(bakiSaat / 86400);
  const jam = Math.floor((bakiSaat % 86400) / 3600);
  const minit = Math.floor((bakiSaat % 3600) / 60);
  const saat = bakiSaat % 60;

  const namaPenuhPenceramah = sesiSeterusnya.nama_penceramah
    ? `${
        sesiSeterusnya.gelaran_penceramah
          ? `${sesiSeterusnya.gelaran_penceramah} `
          : ""
      }${sesiSeterusnya.nama_penceramah}`
    : "Penceramah Jemputan";

  const tarikhPapar = new Intl.DateTimeFormat("ms-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(sesiSeterusnya.mula_pada));

  return (
    <div className={gaya.bungkusMihrab}>
      <div className={gaya.mihrab} aria-live="polite">
        <span className={gaya.labelMihrab}>
          🕌 {sesiSeterusnya.jenis}
          {sesiSeterusnya.status_sesi === "ganti" ? " • Penceramah Ganti" : ""}
        </span>

        <h2 className={gaya.tajukMihrab}>{sesiSeterusnya.tajuk}</h2>
        <div className={gaya.penceramahMihrab}>
          {namaPenuhPenceramah}
          {sesiSeterusnya.kitab ? ` • Kitab: ${sesiSeterusnya.kitab}` : ""}
        </div>

        {sedangBerlangsung ? (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: "12px",
              background: "rgba(200, 155, 60, 0.24)",
              border: "1px solid rgba(245, 208, 138, 0.45)",
              color: "#fde68a",
              fontWeight: 800,
              fontSize: "1.05rem",
            }}
          >
            🔴 Sedang Berlangsung Sekarang
          </div>
        ) : (
          <div className={gaya.barisDetik}>
            {hari > 0 && (
              <div className={gaya.kotakMasa}>
                <div className={gaya.angkaDetik}>{duaDigit(hari)}</div>
                <div className={gaya.unitDetik}>Hari</div>
              </div>
            )}
            <div className={gaya.kotakMasa}>
              <div className={gaya.angkaDetik}>
                {masaSemasa === null ? "--" : duaDigit(jam)}
              </div>
              <div className={gaya.unitDetik}>Jam</div>
            </div>
            <div className={gaya.kotakMasa}>
              <div className={gaya.angkaDetik}>
                {masaSemasa === null ? "--" : duaDigit(minit)}
              </div>
              <div className={gaya.unitDetik}>Minit</div>
            </div>
            <div className={gaya.kotakMasa}>
              <div className={gaya.angkaDetik}>
                {masaSemasa === null ? "--" : duaDigit(saat)}
              </div>
              <div className={gaya.unitDetik}>Saat</div>
            </div>
          </div>
        )}

        <div
          style={{ fontSize: "0.86rem", color: "#bae6fd", marginTop: "8px" }}
        >
          {tarikhPapar}
        </div>
      </div>
    </div>
  );
}