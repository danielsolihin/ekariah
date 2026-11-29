"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  labelSasaranHebahan,
  SENARAI_KATEGORI_HEBAHAN,
} from "@/lib/hebahan";
import gaya from "./hebahan.module.css";

function kelasKategori(kategori) {
  if (kategori === "Penting")
    return `${gaya.lencanaKategori} ${gaya.katPenting}`;
  if (kategori === "Bantuan")
    return `${gaya.lencanaKategori} ${gaya.katBantuan}`;
  if (kategori === "Aktiviti")
    return `${gaya.lencanaKategori} ${gaya.katAktiviti}`;
  if (kategori === "Khairat")
    return `${gaya.lencanaKategori} ${gaya.katKhairat}`;
  if (kategori === "Kesihatan")
    return `${gaya.lencanaKategori} ${gaya.katKesihatan}`;
  return `${gaya.lencanaKategori} ${gaya.katKuliah}`;
}

function formatTarikhRingkas(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("ms-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export default function SenaraiHebahanAhli({
  senaraiHebahan = [],
  petaZon = {},
}) {
  const [kategoriAktif, setKategoriAktif] = useState("Semua");

  const senaraiPil = useMemo(() => {
    const semua = {
      kunci: "Semua",
      label: "Semua Kategori",
      bilangan: senaraiHebahan.length,
    };

    const pecahan = SENARAI_KATEGORI_HEBAHAN.map((kat) => ({
      kunci: kat,
      label: kat,
      bilangan: senaraiHebahan.filter((h) => h.kategori === kat).length,
    }));

    return [semua, ...pecahan];
  }, [senaraiHebahan]);

  const hebahanDitapis = useMemo(() => {
    if (kategoriAktif === "Semua") return senaraiHebahan;
    return senaraiHebahan.filter((h) => h.kategori === kategoriAktif);
  }, [senaraiHebahan, kategoriAktif]);

  return (
    <div className={gaya.halaman}>
      <div className={gaya.barPil} role="tablist" aria-label="Kategori hebahan">
        {senaraiPil.map((pil) => {
          const aktif = kategoriAktif === pil.kunci;
          return (
            <button
              key={pil.kunci}
              type="button"
              onClick={() => setKategoriAktif(pil.kunci)}
              className={aktif ? `${gaya.pil} ${gaya.pilAktif}` : gaya.pil}
            >
              <span>{pil.label}</span>
              <span className={gaya.lencanaBil}>{pil.bilangan}</span>
            </button>
          );
        })}
      </div>

      {hebahanDitapis.length === 0 ? (
        <div className={gaya.kotakKosong}>
          Tiada hebahan aktif dalam kategori ini buat masa sekarang.
        </div>
      ) : (
        <div className={gaya.senaraiKad}>
          {hebahanDitapis.map((hb) => (
            <article
              key={hb.id}
              className={
                hb.disematkan ? `${gaya.kad} ${gaya.kadSemat}` : gaya.kad
              }
            >
              {hb.gambar_url && (
                <Image
                  src={hb.gambar_url}
                  alt={hb.tajuk}
                  width={680}
                  height={380}
                  unoptimized
                  className={gaya.gambar}
                />
              )}

              <div className={gaya.badanKad}>
                <div className={gaya.barLencana}>
                  {hb.disematkan && (
                    <span className={gaya.lencanaSemat}>📌 Disematkan</span>
                  )}
                  <span className={kelasKategori(hb.kategori)}>
                    {hb.kategori}
                  </span>
                  {hb.sasaran && hb.sasaran !== "semua" && (
                    <span className={gaya.lencanaSasaran}>
                      🎯 {labelSasaranHebahan(hb.sasaran, petaZon)}
                    </span>
                  )}
                </div>

                <h2 className={gaya.tajukKad}>{hb.tajuk}</h2>
                <p className={gaya.kandungan}>{hb.kandungan}</p>

                <div className={gaya.meta}>
                  <span>
                    Diterbitkan: {formatTarikhRingkas(hb.terbit_pada)}
                  </span>
                  {hb.tamat_pada && (
                    <span>
                      Sah hingga: {formatTarikhRingkas(hb.tamat_pada)}
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}